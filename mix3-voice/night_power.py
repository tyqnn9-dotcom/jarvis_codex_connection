"""Pause Jarvis on the MIX 3 and restore its original battery saver setting."""

from listener_health import ROOT, read, record
from mix3_connection import adb, device_serial
from mix3_virtual_display import resumed_activities


NIGHT_POWER = ROOT / "night-power.json"
JARVIS = "com.apethor.micmini"


def battery_saver(serial):
    value = adb("shell", "settings", "get", "global", "low_power", serial=serial, timeout=5).stdout.strip()
    if value not in ("0", "1", "null"):
        raise RuntimeError("无法读取 MIX 3 的省电模式。")
    return value == "1"


def prepare_night(date):
    state = read(NIGHT_POWER)
    if state.get("date") == date and state.get("prepared"):
        return state

    serial = device_serial()
    if not state:
        state = {"date": date, "original_saver": battery_saver(serial), "prepared": False}
        record(NIGHT_POWER, state)
    elif state.get("date") != date:
        state["date"] = date
        state["prepared"] = False
        record(NIGHT_POWER, state)

    if resumed_activities(serial).get(0, "").startswith(JARVIS + "/"):
        adb("shell", "input", "keyevent", "KEYCODE_SLEEP", serial=serial, timeout=5)
    adb("shell", "am", "force-stop", JARVIS, serial=serial, timeout=5)
    if not battery_saver(serial):
        adb("shell", "cmd", "power", "set-mode", "1", serial=serial, timeout=5)
    state["battery_saver"] = battery_saver(serial)
    state["prepared"] = True
    record(NIGHT_POWER, state)
    return state


def restore_morning(serial):
    state = read(NIGHT_POWER)
    if not state:
        return
    if not state["original_saver"] and battery_saver(serial):
        adb("shell", "cmd", "power", "set-mode", "0", serial=serial, timeout=5)
        if battery_saver(serial):
            raise RuntimeError("MIX 3 仍处于夜间省电模式。")
    NIGHT_POWER.unlink(missing_ok=True)
