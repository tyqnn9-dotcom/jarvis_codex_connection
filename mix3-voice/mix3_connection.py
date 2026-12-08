import argparse
import os
import tomllib
from ipaddress import IPv4Address, IPv4Network
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
LOCAL_CONFIG = ROOT / "devices.local.toml"
CONFIG = tomllib.loads(LOCAL_CONFIG.read_text(encoding="utf-8")) if LOCAL_CONFIG.is_file() else {}
ADB = Path(os.environ.get("JARVIS_ADB") or CONFIG.get("adb") or ROOT.parent / "android-tools" / "platform-tools" / "adb.exe")
USB_SERIAL = os.environ.get("JARVIS_MIX3_SERIAL") or CONFIG.get("mix3_serial", "")
REDMI_PAD_SERIAL = os.environ.get("JARVIS_PAD_SERIAL") or CONFIG.get("pad_serial", "")
WORK_PROJECT = Path(os.environ.get("JARVIS_WORK_PROJECT") or CONFIG.get("work_project") or Path.home() / "Documents" / "ChatGPT" / "手机语音会话")
WIFI_ADDRESS = ROOT / "wifi-adb.txt"
LOCAL_NETWORKS = tuple(IPv4Network(block) for block in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))


def adb(*args, serial=None, check=True, timeout=15):
    target = ["-s", serial] if serial is not None else []
    return subprocess.run(
        [str(ADB), *target, *args], check=check, capture_output=True,
        encoding="utf-8", errors="replace", timeout=timeout,
        creationflags=subprocess.CREATE_NO_WINDOW,
    )


def _wifi_target():
    if not WIFI_ADDRESS.exists():
        return None
    try:
        address = IPv4Address(WIFI_ADDRESS.read_text(encoding="ascii").strip())
    except ValueError:
        raise RuntimeError("wifi-adb.txt 应只包含 MIX 3 的 IPv4 地址") from None
    if not any(address in network for network in LOCAL_NETWORKS):
        raise RuntimeError("无线 ADB 仅使用本地私有网络地址")
    return f"{address}:5555"


def matches_device(target, expected_serial):
    try:
        identity = adb("shell", "getprop", "ro.serialno", serial=target, check=False, timeout=3)
    except subprocess.TimeoutExpired:
        return False
    return identity.returncode == 0 and identity.stdout.strip() == expected_serial


def _is_mix3(target):
    return matches_device(target, USB_SERIAL)


def wifi_serial():
    if not USB_SERIAL:
        return None
    wireless = _wifi_target()
    if wireless is not None:
        if _is_mix3(wireless):
            return wireless
        try:
            # ADB can keep a dead transport and answer "already connected".
            rows = adb("devices", check=False, timeout=3).stdout.splitlines()
            if any(line.split()[:2] == [wireless, "offline"] for line in rows):
                adb("disconnect", wireless, check=False, timeout=3)
            adb("connect", wireless, check=False, timeout=4)
        except subprocess.TimeoutExpired:
            pass
        if _is_mix3(wireless):
            return wireless
    return None


def device_serial():
    if not USB_SERIAL:
        raise ConnectionError("请在 devices.local.toml 中配置 MIX 3 序列号。")
    wireless = wifi_serial()
    if wireless is not None:
        return wireless
    if _is_mix3(USB_SERIAL):
        return USB_SERIAL
    raise ConnectionError("找不到 MIX 3，请确认手机的 Wi-Fi 和无线 ADB，或接回 USB。")


def local_wifi_target(target):
    address, _, port = target.rpartition(":")
    try:
        ip = IPv4Address(address)
        return 0 < int(port) <= 65535 and any(ip in network for network in LOCAL_NETWORKS)
    except ValueError:
        return False


def paired_wifi_serial(expected_serial):
    for line in adb("devices", timeout=5).stdout.splitlines():
        fields = line.split()
        if (len(fields) >= 2 and fields[1] == "device" and local_wifi_target(fields[0])
                and matches_device(fields[0], expected_serial)):
            return fields[0]

    services = adb("mdns", "services", timeout=5).stdout.splitlines()
    for line in services:
        fields = line.split()
        if len(fields) != 3:
            continue
        name, service, target = fields
        if service.rstrip(".") != "_adb-tls-connect._tcp" or not name.startswith(f"adb-{expected_serial}-"):
            continue
        if not local_wifi_target(target):
            continue
        if not matches_device(target, expected_serial):
            adb("connect", target, check=False, timeout=5)
        if matches_device(target, expected_serial):
            return target
    raise ConnectionError(f"找不到已配对的无线调试设备 {expected_serial}，请确认设备在线且无线调试已开启。")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    target = parser.add_mutually_exclusive_group()
    target.add_argument("--wifi-device", help="已配对的安卓设备序列号")
    target.add_argument("--tablet", action="store_true", help="使用本机配置中的 REDMI Pad")
    args = parser.parse_args()
    try:
        if args.tablet and not REDMI_PAD_SERIAL:
            parser.error("请在 devices.local.toml 中配置平板序列号。")
        serial = REDMI_PAD_SERIAL if args.tablet else args.wifi_device
        print(paired_wifi_serial(serial) if serial else device_serial())
    except (OSError, RuntimeError, subprocess.SubprocessError) as error:
        print(error, file=sys.stderr)
        raise SystemExit(1) from None
