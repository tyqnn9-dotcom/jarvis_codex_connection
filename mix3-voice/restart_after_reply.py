"""Restart a voice listener after the current reply and completion cue play."""

import argparse
from pathlib import Path
import re
import subprocess
import time

from listener_health import HEARTBEAT, ROOT, read
from mix3_connection import adb, paired_wifi_serial
from voice import ANDROID_APP, RATE, REDMI_PAD_SERIAL, open_phone_panel
from watchdog import listener_pids, microphone_healthy, restart_listener, single_run, stop_listeners, windows_shell


SUBMITTED = re.compile(r"(?m)已提交给[^：\r\n]*：")
PLAYED = re.compile(r"^\s*(\d+\.\d+).*Reply played (\d+)/(\d+) frames", re.MULTILINE)
CUE_FRAMES = int(RATE * 0.19)
SUBMIT_FRAMES = CUE_FRAMES * 2


def reply_and_cue_played(output, since):
    last_spoken = None
    for timestamp, played, expected in PLAYED.findall(output):
        timestamp, played, expected = float(timestamp), int(played), int(expected)
        if timestamp < since or played < expected:
            continue
        if expected == CUE_FRAMES and last_spoken is not None:
            return True
        if expected > SUBMIT_FRAMES:
            last_spoken = timestamp
    return False


def heartbeat_path(wifi_device):
    return ROOT / f"listener-health-{wifi_device}.json" if wifi_device else HEARTBEAT


def restart_and_verify(old, wifi_device=None, tablet_apk=None):
    heartbeat = heartbeat_path(wifi_device)
    with single_run() as acquired:
        pids = listener_pids(wifi_device)
        if not acquired or old["pid"] not in pids:
            raise RuntimeError("监听进程或巡检状态已变化，未执行重启。")
        name = f"windowless-voice-{wifi_device}" if wifi_device else "windowless-voice"
        stem = ROOT / "runtime" / (name + time.strftime("-%Y%m%d-%H%M%S"))
        install_error = None
        if tablet_apk:
            serial = paired_wifi_serial(REDMI_PAD_SERIAL)
            if serial != old["serial"]:
                raise RuntimeError("平板地址已变更，未安装更新。")
            stop_listeners(pids)
            pids = listener_pids(wifi_device)
            if pids:
                raise RuntimeError("旧平板监听未退出，未安装更新。")
            try:
                result = adb("install", "-r", str(tablet_apk), serial=serial, timeout=55)
                if "Success" not in result.stdout:
                    raise RuntimeError(f"平板安装未成功：{result.stdout.strip()}")
                open_phone_panel(serial)
            except (OSError, RuntimeError, subprocess.SubprocessError) as error:
                install_error = error
        restart_listener(pids, wifi_device, stem.with_suffix(".log"))
        deadline = time.monotonic() + 25
        while time.monotonic() < deadline:
            time.sleep(0.7)
            current = read(heartbeat)
            if current.get("pid") == old["pid"] or not microphone_healthy(
                    old["serial"], listener_pids(wifi_device), heartbeat):
                continue
            if current.get("port") != old["port"]:
                adb("forward", "--remove", f'tcp:{old["port"]}', serial=old["serial"], check=False, timeout=5)
            window = windows_shell(f"(Get-Process -Id {int(current['pid'])}).MainWindowHandle.ToInt64()")
            if window != "0":
                raise RuntimeError("新监听已在线，但 Windows 仍报告它有主窗口。")
            print("静默重启后已收到设备麦克风数据。", flush=True)
            if install_error:
                raise RuntimeError(f"平板监听已恢复，安装未确认：{install_error}")
            if tablet_apk:
                package = adb("shell", "dumpsys", "package", ANDROID_APP, serial=old["serial"], timeout=5)
                if "versionName=2.4-tablet" not in package.stdout:
                    raise RuntimeError("平板监听已恢复，应用版本未核对到 2.4。")
                activities = adb("shell", "dumpsys", "activity", "activities", serial=old["serial"], timeout=5)
                foreground = next((line for line in activities.stdout.splitlines() if "topResumedActivity=" in line), "")
                if ANDROID_APP + "/.MainActivity" not in foreground:
                    raise RuntimeError("平板监听已恢复，贾维斯面板未在前台。")
                print("平板 2.4 面板已在前台，麦克风正在发送数据。", flush=True)
            return
        raise RuntimeError("重启后未收到手机麦克风数据，请检查监听日志。")


def wait_for_reply(log, marker, serial):
    original = log.read_text(encoding="utf-8")
    submissions = list(SUBMITTED.finditer(original))
    if not submissions:
        raise RuntimeError("未找到当前语音任务。")
    start = submissions[-1].start()
    print("正在等待本轮回复与完成提示音播完。", flush=True)
    deadline = time.monotonic() + 180
    since = None
    while time.monotonic() < deadline:
        recent = log.read_text(encoding="utf-8")
        if list(SUBMITTED.finditer(recent))[-1].start() != start:
            raise RuntimeError("已有新的语音任务，未执行重启。")
        index = recent.find(marker, len(original))
        if index < 0:
            time.sleep(0.45)
            continue
        if since is None:
            since = log.stat().st_mtime - 1.0
        if "已唤醒，请说指令。" in recent[index:]:
            raise RuntimeError("下一轮已唤醒，未执行重启。")
        output = adb("logcat", "-d", "-v", "epoch", "-s", "MicMini:I", "*:S",
                     serial=serial, timeout=5).stdout
        if reply_and_cue_played(output, since):
            return
        time.sleep(0.45)
    raise RuntimeError("未核对到回复和完成提示音，监听保持运行。")


def wait_and_restart(log, marker, wifi_device=None, tablet_apk=None):
    old = read(heartbeat_path(wifi_device))
    if not old.get("pid") or old["pid"] not in listener_pids(wifi_device):
        raise RuntimeError("未找到当前语音任务对应的监听进程。")
    wait_for_reply(log, marker, old["serial"])
    restart_and_verify(old, wifi_device, tablet_apk)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("log", type=Path)
    parser.add_argument("marker")
    parser.add_argument("--wifi-device")
    parser.add_argument("--tablet-apk", type=Path)
    options = parser.parse_args()
    if options.wifi_device and not re.fullmatch(r"[A-Za-z0-9-]+", options.wifi_device):
        parser.error("Invalid paired device serial.")
    if options.tablet_apk and (options.wifi_device != REDMI_PAD_SERIAL or not options.tablet_apk.is_file()):
        parser.error("Tablet installation requires the REDMI Pad device and an existing APK.")
    wait_and_restart(options.log, options.marker, options.wifi_device, options.tablet_apk)
