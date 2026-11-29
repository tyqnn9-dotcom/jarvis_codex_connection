from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import json
import msvcrt
from pathlib import Path
import shlex
import subprocess
import sys
import time

from codex_voice import ConversationError, VoiceConversation
from listener_health import HALT, HEARTBEAT, ROOT, read, record
from mix3_connection import adb, wifi_serial
from night_power import prepare_night, restore_morning

ENTRY = ROOT / "voice.py"
ADOPTED = ROOT / "watchdog-adoption.json"
MAX_ATTEMPTS = 3
FRESH_SECONDS = 20
BEIJING = timezone(timedelta(hours=8))


def windows_shell(command):
    return subprocess.run(
        ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command",
         "[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false); " + command],
        capture_output=True, encoding="utf-8", errors="replace",
        timeout=9, check=True, creationflags=subprocess.CREATE_NO_WINDOW,
    ).stdout.strip()


def listener_pids(wifi_device=None):
    rows = json.loads(windows_shell(
        "$items = @(Get-CimInstance Win32_Process -Filter "
        "\"Name='python.exe' OR Name='pythonw.exe'\" | Select-Object ProcessId,CommandLine); "
        "ConvertTo-Json -InputObject $items -Compress"
    ))
    result = []
    for row in rows:
        args = [arg.strip('"') for arg in shlex.split(row.get("CommandLine") or "", posix=False)]
        if wifi_device is None:
            if any(arg.partition("=")[0] in ("--usb-device", "--wifi-device") for arg in args):
                continue
        elif (f"--wifi-device={wifi_device}" not in args
                and ("--wifi-device", wifi_device) not in zip(args, args[1:])):
            continue
        for path, mode in zip(args, args[1:]):
            if mode in ("listen", "start") and Path(path) == ENTRY:
                result.append(int(row["ProcessId"]))
                break
    return result


def microphone_healthy(serial, pids, heartbeat_file=HEARTBEAT):
    heartbeat = read(heartbeat_file)
    age = time.time() - heartbeat.get("updated", 0)
    if heartbeat.get("pid") in pids and heartbeat.get("serial") == serial and 0 <= age <= FRESH_SECONDS:
        port = heartbeat["port"]
    else:
        if heartbeat_file != HEARTBEAT:
            return False
        previous = read(ADOPTED)
        if heartbeat or previous.get("serial") != serial or not set(previous.get("pids", ())).issubset(pids):
            return False
        if not previous.get("pids"):
            return False
        audio = adb("shell", "dumpsys", "audio", serial=serial, check=False, timeout=5).stdout
        if not any("source client=MIC" in line and "pack:com.apethor.micmini" in line and "silenced:false" in line
                   for line in audio.splitlines()):
            return False
        port = previous["port"]
    routes = adb("forward", "--list", check=False, timeout=5).stdout.splitlines()
    return any(line.split() == [serial, f"tcp:{port}", "tcp:6000"] for line in routes)


def desktop_running():
    return windows_shell("if (Get-Process -Name ChatGPT -ErrorAction SilentlyContinue) { 'running' }") == "running"


def desktop_healthy(executable, workspace, marker):
    if not desktop_running():
        return False
    try:
        with VoiceConversation(executable, workspace, marker) as conversation:
            conversation.prepare()
            return bool(conversation.thread_id)
    except (OSError, ConversationError, subprocess.SubprocessError):
        return False


def start_desktop(executable, workspace):
    subprocess.run(
        [executable, "app", str(workspace)], check=True, timeout=12,
        stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW,
    )


def stop_listeners(pids):
    if pids:
        ids = ",".join(str(pid) for pid in pids)
        windows_shell(f"Stop-Process -Id {ids} -ErrorAction SilentlyContinue")


def restart_listener(pids, wifi_device=None, log_file=None):
    stop_listeners(pids)
    command = [str(Path(sys.executable).with_name("pythonw.exe")), "-X", "utf8", "-u", str(ENTRY), "listen"]
    if wifi_device is not None:
        command.extend(("--wifi-device", wifi_device))
    if log_file is not None:
        command.extend(("--log-file", str(log_file)))
    subprocess.Popen(
        command, cwd=ROOT,
        stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW | subprocess.CREATE_NEW_PROCESS_GROUP,
    )


def quiet_hours(now=None):
    local_time = datetime.now(BEIJING) if now is None else now.astimezone(BEIJING)
    return 2 <= local_time.hour < 8


def pause_for_night():
    pids = listener_pids()
    heartbeat = read(HEARTBEAT) if pids else {}
    if pids:
        stop_listeners(pids)
        if listener_pids():
            raise RuntimeError("仍有语音监听进程在运行。")
    if heartbeat.get("pid") in pids and "serial" in heartbeat and "port" in heartbeat:
        serial = heartbeat["serial"]
        port = f'tcp:{heartbeat["port"]}'
        routes = adb("forward", "--list", check=False, timeout=5).stdout.splitlines()
        if any(line.split() == [serial, port, "tcp:6000"] for line in routes):
            adb("forward", "--remove", port, serial=serial, check=False, timeout=5)
    power = prepare_night(datetime.now(BEIJING).date().isoformat())
    return {"state": "night_paused", "battery_saver": power["battery_saver"]}


def stopped(reason, attempts):
    record(HALT, {"reason": reason, "attempts": attempts, "updated": time.time()})
    return {"state": "stop", "reason": reason, "attempts": attempts}


@contextmanager
def single_run():
    with (ROOT / "watchdog.lock").open("a+b") as file:
        file.seek(0)
        try:
            msvcrt.locking(file.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            yield False
        else:
            try:
                yield True
            finally:
                file.seek(0)
                msvcrt.locking(file.fileno(), msvcrt.LK_UNLCK, 1)


def watchdog():
    if quiet_hours():
        return pause_for_night()

    from voice import WORK_MARKER, WORK_PROJECT, codex_executable

    previous = read(HALT)
    if HALT.exists():
        return {
            "state": "stop", "reason": previous.get("reason", "已经停止，等待人工重启"),
            "attempts": previous.get("attempts", 0),
        }
    executable = codex_executable()
    serial = wifi_serial()
    if serial is None:
        return stopped("局域网找不到已配置的 MIX 3", 0)
    try:
        restore_morning(serial)
    except (OSError, RuntimeError, subprocess.SubprocessError) as error:
        print(f"未恢复手机原省电设置，仍将恢复语音监听：{error}", file=sys.stderr)

    mic_ok = microphone_healthy(serial, listener_pids())
    desktop_ok = desktop_healthy(executable, WORK_PROJECT, WORK_MARKER)
    if mic_ok and desktop_ok:
        return {"state": "healthy", "device": serial}

    last_error = ""
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            if not desktop_ok and not desktop_running():
                start_desktop(executable, WORK_PROJECT)
            if not mic_ok:
                restart_listener(listener_pids())
            deadline = time.monotonic() + 12
            while time.monotonic() < deadline:
                mic_ok = microphone_healthy(serial, listener_pids())
                if mic_ok and desktop_running():
                    desktop_ok = desktop_healthy(executable, WORK_PROJECT, WORK_MARKER)
                    if desktop_ok:
                        return {"state": "recovered", "device": serial, "attempts": attempt}
                    break
                time.sleep(1.5)
        except (OSError, RuntimeError, subprocess.SubprocessError) as error:
            last_error = str(error)
        if wifi_serial() is None:
            return stopped("局域网找不到已配置的 MIX 3", attempt)

    missing = "麦克风监听" if not mic_ok else "桌面 Codex 会话"
    reason = f"尝试 {MAX_ATTEMPTS} 次后仍未恢复{missing}"
    if last_error:
        reason += f"（{last_error}）"
    return stopped(reason, MAX_ATTEMPTS)


if __name__ == "__main__":
    with single_run() as acquired:
        try:
            result = watchdog() if acquired else {"state": "busy"}
        except (OSError, RuntimeError, subprocess.SubprocessError) as error:
            if quiet_hours():
                result = {"state": "night_error", "reason": str(error)}
            else:
                result = stopped(f"巡检无法继续：{error}", 0)
        print(json.dumps(result, ensure_ascii=False))
