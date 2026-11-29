"""Capture the living-room Mi Home preview in an isolated MIX 3 display."""

import argparse
from pathlib import Path
import subprocess
import sys
from time import monotonic, sleep

sys.path.insert(0, "{{JARVIS_ROOT}}/mix3-voice")
from mix3_virtual_display import adb, resumed_activities, virtual_display


MI_HOME = "com.xiaomi.smarthome"
JARVIS = "com.apethor.micmini/"
CAMERA_CARD = (27, 447, 693, 823)


def camera_home(image):
    if image.size != (720, 1560):
        return False
    # The tested Mi Home theme has a blue header and a white selected room tab.
    red, green, blue = image.getpixel((290, 290))[:3]
    return blue > red + 25 and green > red + 18


def play_button(image):
    # White interior of the play triangle, with non-white pixels beyond its tip.
    bright = [(352, 628), (352, 641), (361, 635), (367, 635)]
    outside = [(375, 626), (375, 644), (344, 635)]
    return (all(min(image.getpixel(point)[:3]) > 224 for point in bright)
            and all(min(image.getpixel(point)[:3]) < 224 for point in outside))


def preview(serial, display, current_frame, output):
    if display == 0:
        raise RuntimeError("独立显示区不可用。")
    deadline = monotonic() + 5
    while monotonic() < deadline:
        image = current_frame()
        if camera_home(image) and play_button(image):
            break
        sleep(0.2)
    else:
        raise RuntimeError("米家首页与已验证布局不符，请在独立显示区查看后手动打开。")

    before = resumed_activities(serial)
    if not before.get(0, "").startswith(JARVIS) or not before.get(display, "").startswith(MI_HOME + "/"):
        raise RuntimeError("手机实体屏或独立画面的状态已变化，请重新核验。")
    adb("shell", "input", "-d", str(display), "tap", "359", "635", serial=serial, timeout=4)
    sleep(2)
    image = current_frame()
    after = resumed_activities(serial)
    if after.get(0) != before.get(0):
        adb("shell", "am", "start", "--display", "0", "-n", before[0], serial=serial, timeout=4)
        raise RuntimeError("米家切换了实体屏，已恢复贾维斯。")
    if not after.get(display, "").startswith(MI_HOME + "/") or not camera_home(image) or play_button(image):
        raise RuntimeError("预览未能确认打开，请在独立显示区查看。")
    with output.open("xb") as preview_file:
        image.crop(CAMERA_CARD).save(preview_file, format="PNG")
    print(output, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    options = parser.parse_args()
    try:
        virtual_display(MI_HOME, on_ready=lambda *args: preview(*args, options.output))
    except (OSError, RuntimeError, subprocess.SubprocessError) as error:
        raise SystemExit(str(error)) from None
