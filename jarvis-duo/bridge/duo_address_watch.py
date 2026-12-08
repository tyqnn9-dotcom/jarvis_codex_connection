"""Queue a WeChat self-message when the Duo bridge URL changes."""

import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time

from duo_bridge import codex_executable

ROOT = Path(os.environ["LOCALAPPDATA"]) / "JarvisDuo"
TUNNEL = ROOT / "tunnel.json"
STATE = ROOT / "wechat-address-watch.json"
WORK_THREAD = os.environ.get("JARVIS_WORK_THREAD")
URL_PATTERN = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com")


def save(path, state):
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as f:
        temporary = Path(f.name)
        json.dump(state, f, indent=2)
        f.write("\n")
    try:
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def tunnel_address():
    address = json.loads(TUNNEL.read_text(encoding="utf-8"))["url"]
    if not URL_PATTERN.fullmatch(address):
        raise ValueError("无效的 Duo 快速隧道地址")
    return address


def check():
    if not WORK_THREAD:
        raise ValueError("设置 JARVIS_WORK_THREAD 后再运行换址通知")
    address = tunnel_address()
    state = json.loads(STATE.read_text(encoding="utf-8"))
    if address == state["last_sent"]:
        return
    if address == state.get("pending") and time.time() - state["queued_at"] < 5 * 3600:
        return
    prompt = (
        "这是用户在贾维斯语音会话授权的 Duo 换址通知。"
        "请读 %LOCALAPPDATA%/JarvisDuo/tunnel.json 和 wechat-address-watch.json。"
        f"只有当前地址仍为 {address} 且 last_sent 不等于该地址才继续。"
        "先用只读请求确认新地址可访问 Duo（匿名 GET /api/wait 返回 401 是正常结果）。"
        "用电脑操作技能把链接发给用户自己的微信「文件传输助手」，注明在 iPhone 贾维斯里替换旧地址、配对码留空。"
        "只发这个地址与说明。确认发出后，运行 "
        f"\"{Path(sys.executable).as_posix()}\" -B -X utf8 {Path(__file__).as_posix()} --sent {address} "
        "记录回执。若无法发送，不要记录成功，也不要发到其他会话或联系人。"
    )
    save(STATE, {**state, "pending": address, "queued_at": time.time()})
    try:
        subprocess.run(
            [codex_executable(), "queue", "--resume", "--thread", WORK_THREAD, "--message", prompt],
            check=True, timeout=40, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
    except (OSError, subprocess.CalledProcessError):
        current = json.loads(STATE.read_text(encoding="utf-8"))
        if current.get("pending") == address:
            save(STATE, state)
        raise


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--sent")
    mode.add_argument("--initialize", action="store_true")
    args = parser.parse_args()
    if args.initialize:
        if not STATE.exists():
            save(STATE, {"last_sent": tunnel_address()})
    elif args.sent:
        if not URL_PATTERN.fullmatch(args.sent):
            parser.error("无效的 Duo 快速隧道地址")
        save(STATE, {"last_sent": args.sent})
    else:
        check()


if __name__ == "__main__":
    main()
