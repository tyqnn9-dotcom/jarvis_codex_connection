"""Release empty background app processes while the MIX 3 screen is off."""

from collections import Counter
import re
import subprocess

from mix3_connection import adb, device_serial


KEEP = {
    "com.apethor.micmini",          # 贾维斯
    "com.xiaomi.smarthome",         # 米家
    "com.narwel.narwelrobots",      # 云鲸智能
    "com.netease.cloudmusic",       # 网易云音乐
}
PACKAGE = re.compile(r"^package:([a-zA-Z0-9_.]+) uid:(\d+)$", re.MULTILINE)
UID_STATE = re.compile(r"^(\d+) \d+ \(([A-Z_]+)\)$", re.MULTILINE)


def candidates(all_packages, user_apps, states):
    uid_counts = Counter(uid for _, uid in all_packages)
    return [
        (package, uid)
        for package, uid in user_apps
        if package not in KEEP and uid_counts[uid] == 1 and states.get(uid) == "CACHED_EMPTY"
    ]


def clean(serial):
    def shell(*command):
        return adb("shell", *command, serial=serial).stdout

    if not re.search(r"Display Power: state=OFF\b", shell("dumpsys", "power")):
        print("跳过：手机屏幕未熄灭。")
        return

    user = int(shell("am", "get-current-user").strip())
    all_packages = PACKAGE.findall(shell("pm", "list", "packages", "-U", "--user", str(user)))
    user_apps = PACKAGE.findall(shell("pm", "list", "packages", "-3", "-U", "--user", str(user)))
    if not all_packages or not user_apps:
        print("跳过：无法可靠识别应用列表。")
        return

    uid_checks = "\n".join(f"printf '{uid} '; cmd activity get-uid-state {uid}"
                           for uid in sorted({uid for _, uid in user_apps}))
    states = dict(UID_STATE.findall(shell(uid_checks)))
    selected = candidates(all_packages, user_apps, states)
    released = []
    for package, uid in selected:
        result = shell(
            "if dumpsys power | grep -q 'Display Power: state=OFF' && "
            f"cmd activity get-uid-state {uid} | grep -q '(CACHED_EMPTY)'; then "
            f"cmd activity kill --user {user} {package} && echo RELEASE_REQUESTED; fi"
        )
        if "RELEASE_REQUESTED" in result:
            state = shell("cmd", "activity", "get-uid-state", uid)
            if "(NONEXISTENT)" in state:
                released.append(package)
    if released:
        print("已释放空闲后台进程：" + "、".join(released))
    elif selected:
        print("未确认释放后台进程，手机状态可能已变化。")
    else:
        print("没有符合清理条件的后台进程。")


if __name__ == "__main__":
    try:
        device = device_serial()
    except ConnectionError:
        print("跳过：MIX 3 当前未连接。")
    else:
        try:
            clean(device)
        except (OSError, ValueError, subprocess.SubprocessError) as error:
            raise SystemExit(f"后台清理未能完成：{error}") from None
