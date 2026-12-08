"""JARVIS // DUO bridge.

Lets the iPhone Duo client talk to the desktop Codex thread "贾维斯 · 手机语音" through the same
paths the Jarvis voice listener already uses:

* new instructions  -> ``codex queue --resume --thread``
* live progress     -> app-server ``thread/turns/list`` (read only)
* same-turn steer   -> desktop relay named pipe (``turn/steer``)
* stop              -> desktop relay named pipe (``turn/interrupt``)
* speech to text    -> the same sherpa-onnx streaming model

Both listeners bind to loopback. The Cloudflare listener exposes only the public API,
and accessing Jarvis data or submitting commands requires a paired device token.
"""

from __future__ import annotations

import argparse
import base64
import binascii
import gzip
import hashlib
import hmac
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import sqlite3
import ssl
import subprocess
import sys
import time
import traceback
from contextlib import closing
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from queue import Empty, Full, Queue
from threading import Condition, Event, Lock, Thread
from urllib.parse import parse_qs, urlsplit
from uuid import UUID, uuid4

JARVIS_ROOT = Path(__file__).resolve().parents[2] / "mix3-voice"
sys.path.insert(0, str(JARVIS_ROOT))

from codex_voice import PUBLIC_ACTIVITY, ConversationError, VoiceConversation, user_text  # noqa: E402
from mix3_connection import REDMI_PAD_SERIAL, WORK_PROJECT  # noqa: E402
from spoken_reply import VOICE_INSTRUCTION, brief_speech, split_reply  # noqa: E402
from tablet_reply import tablet_reply  # noqa: E402
from game_cartridges import list_cartridges, load_cartridge
from game_assets import load_asset_file, load_manifest
from queue_recovery import QueueRecovery
from popbook import PopBooks

try:  # interrupt support arrives with the extended relay; steer works with either version
    from desktop_relay import call_relay, call_relay_interrupt  # noqa: E402
except ImportError:  # pragma: no cover
    from desktop_relay import call_relay  # noqa: E402

    call_relay_interrupt = None

HERE = Path(__file__).resolve().parent
APP_DIR = HERE.parent / "app" / "www"
DATA = Path(os.environ["LOCALAPPDATA"]) / "JarvisDuo"
GAME_CARTRIDGES = DATA / "game-cartridges"
GAME_ASSETS = DATA / "game-assets"
TOKENS = DATA / "tokens.json"
CARDS = DATA / "cards.json"
WORK_MARKER = JARVIS_ROOT / "work-conversation.id"
STATE_DB = Path.home() / ".codex" / "state_5.sqlite"
QUEUE_DB = Path.home() / ".codex" / "queue_1.sqlite"
VERSION = "0.2.9"
POPBOOKS = PopBooks(DATA / "popbooks")
ATTACHMENTS = DATA / "attachments"
MAX_IMAGES = 4
MAX_IMAGE_BYTES = 1536 * 1024
IMAGE_REQUEST_LIMIT = MAX_IMAGES * ((MAX_IMAGE_BYTES + 2) // 3 * 4) + 64 * 1024
IMAGE_ID = r"[0-9a-f]{32}"
IMAGE_MARKER = re.compile(r"(?m)^<!-- DUO_ATTACHMENTS: (" + IMAGE_ID + r"(?:," + IMAGE_ID + r")*) -->$")

DUO_MARK = "【DUO】"
DUO_SPEECH_LIMIT = 65
DUO_INSTRUCTION = (
    f"{DUO_MARK}这条指令来自 iPhone Duo 文字客户端。按正常方式给出完整文字回复，保留有用的链接和细节。"
    "图片用 Markdown 图片链接（本地图片用绝对路径），网页用 Markdown 链接。"
    "需要给用户推送快捷卡带时，使用 jarvis-duo-cards 技能。"
    "在最终回复末尾另起一行加隐藏注释 <!-- MIX3_SPEECH: 这里写自然的中文口播 -->。"
    "口播只写一两句，最多 65 个字，先说结果或下一步。网址、文件路径、代码和详细说明保留在正文。"
)
TOOL_LABELS = dict(PUBLIC_ACTIVITY, reasoning="思考")
DEFAULT_CARDS = [
    {"id": "cam", "title": "看猫猫", "sub": "CAM", "icon": "cat", "color": "#ffc94d", "prompt": "打开客厅摄像头看看家里的猫在干嘛"},
    {"id": "tv", "title": "电视音量", "sub": "TV", "icon": "tv", "color": "#5ef2e0", "prompt": "电视现在音量几格？"},
    {"id": "3dp", "title": "打印机", "sub": "3DP", "icon": "printer", "color": "#ff8a3d", "prompt": "看一下 3D 打印机打完没"},
    {"id": "shop", "title": "平板淘宝", "sub": "SHOP", "icon": "cart", "color": "#ff5e8a", "prompt": "用平板淘宝帮我找一下", "fill": True},
]


def log(*parts):
    print(time.strftime("%H:%M:%S"), *parts, flush=True)


def codex_executable() -> str:
    from shutil import which

    on_path = which("codex.exe")
    if on_path:
        return on_path
    bundled = Path(os.environ["LOCALAPPDATA"]) / "OpenAI" / "Codex" / "bin"
    installed = sorted(bundled.glob("*/codex.exe"), key=lambda p: p.stat().st_mtime)
    if not installed:
        raise RuntimeError("找不到 Codex CLI")
    return str(installed[-1])


def read_json(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def write_json(path: Path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, path)


def party():
    """Jarvis devices and their listener heartbeats."""
    now = time.time()
    members = [{"id": "pc", "name": "HOME-PC", "icon": "pc", "state": "online", "label": "在线"}]
    for ident, name, icon, file in (("mix3", "MIX 3", "phone", "listener-health.json"),
                                    ("pad", "PAD 2 SE", "pad", f"listener-health-{REDMI_PAD_SERIAL}.json")):
        beat = read_json(JARVIS_ROOT / file, {})
        fresh = now - float(beat.get("updated") or 0) < 40
        members.append({"id": ident, "name": name, "icon": icon,
                        "state": "online" if fresh else "idle", "label": "监听" if fresh else "离线"})
    return members


def quota_summary(data):
    limits = (data or {}).get("rateLimits") or {}
    summary = {"updated": int(time.time())}
    for window in (limits.get("primary"), limits.get("secondary")):
        if not window or not isinstance(window.get("usedPercent"), (int, float)):
            continue
        minutes = window.get("windowDurationMins")
        remaining = min(100, max(0, round(100 - window["usedPercent"])))
        if minutes == 300:
            slot, label = "primary", "5H"
        elif minutes == 10080:
            slot, label = "secondary", "7D"
        else:
            slot = "primary" if "primary" not in summary else "secondary"
            label = f"{minutes}M" if minutes else "Q"
        summary[slot] = {"label": label, "remaining": remaining, "resets": window.get("resetsAt") or 0}
    return summary


# ----------------------------------------------------------------------------------------------
# Turn snapshots
# ----------------------------------------------------------------------------------------------
class Blobs:
    """Holds inline images from replies so they can be fetched by URL instead of pushed over SSE."""

    def __init__(self):
        self.items: dict[str, bytes] = {}
        self.lock = Lock()

    def put(self, data_b64: str) -> str:
        raw = base64.b64decode(data_b64)
        key = hashlib.sha1(raw).hexdigest()[:20]
        with self.lock:
            if key not in self.items and len(self.items) > 64:
                self.items.pop(next(iter(self.items)))
            self.items[key] = raw
        return key

    def get(self, key):
        with self.lock:
            return self.items.get(key)


BLOBS = Blobs()


def clean_user_text(text: str) -> tuple[str, str]:
    source = "desktop"
    if DUO_MARK in text:
        source, text = "duo", text.split(DUO_MARK, 1)[0]
    if VOICE_INSTRUCTION in text:
        source, text = "voice", text.split(VOICE_INSTRUCTION, 1)[0]
    text = text.split("\n平板支持图文回复", 1)[0]
    return text.strip(), source


def decode_attachments(images):
    if not isinstance(images, list) or not 1 <= len(images) <= MAX_IMAGES:
        raise ValueError("每条消息可以附上 1 到 4 张图片")
    decoded = []
    for image in images:
        if not isinstance(image, str) or len(image) > (MAX_IMAGE_BYTES + 2) // 3 * 4:
            raise ValueError("图片太大")
        try:
            raw = base64.b64decode(image, validate=True)
        except (ValueError, binascii.Error) as error:
            raise ValueError("图片格式无效") from error
        if not raw.startswith(b"\xff\xd8\xff") or not raw.endswith(b"\xff\xd9") or len(raw) > MAX_IMAGE_BYTES:
            raise ValueError("图片格式无效或太大")
        decoded.append(raw)
    return decoded


def attachment_path(image_id):
    if not re.fullmatch(IMAGE_ID, image_id):
        raise ValueError("图片编号无效")
    return ATTACHMENTS / (image_id + ".jpg")


WIN_PATH = re.compile(r'"?(?:[A-Za-z]:)?(?:[\\/]{1,2}[^\\/"\s]+)+[\\/]{1,2}([^\\/"\s]+)"?')


def tool_text(item) -> str:
    kind = item.get("type")
    if kind == "commandExecution":
        command = item.get("command") or ""
        if isinstance(command, list):
            command = " ".join(map(str, command))
        command = str(command).replace("\\\\", "\\")
        command = WIN_PATH.sub(lambda m: m.group(1), command)
        command = re.sub(r"\s+", " ", command.replace('"', "")).strip()
        command = re.sub(r"^(?:powershell(?:\.exe)?|pwsh(?:\.exe)?)\s+(?:-\w+\s+)*(?:-Command\s+)?", "", command, flags=re.I)
        return command[:48] or TOOL_LABELS[kind]
    if kind in ("mcpToolCall", "dynamicToolCall"):
        name = ".".join(str(x) for x in (item.get("server"), item.get("tool")) if x)
        return name or TOOL_LABELS[kind]
    if kind == "webSearch":
        return str(item.get("query") or TOOL_LABELS[kind])[:60]
    return TOOL_LABELS.get(kind, kind or "")


def snapshot(turn) -> dict | None:
    items = turn.get("items") or []
    messages = [user_text(i) for i in items if i.get("type") == "userMessage"]
    users = [clean_user_text(text) for text in messages]
    users = [u for u in users if u[0]]
    if not users:
        return None
    images = []
    for message in messages:
        _, marker, instructions = message.partition(DUO_MARK)
        match = IMAGE_MARKER.search(instructions) if marker else None
        if match:
            images = match[1].split(",")[:MAX_IMAGES]
            break
    steps, reply, narration = [], "", ""
    for item in items:
        kind = item.get("type")
        if kind in PUBLIC_ACTIVITY:
            status = item.get("status") or ""
            steps.append({"kind": "tool", "label": PUBLIC_ACTIVITY[kind], "text": tool_text(item),
                          "done": status not in ("inProgress", "in_progress", "running")})
        elif kind == "agentMessage" and item.get("text"):
            written, voiced = split_reply(item["text"])
            phase = item.get("phase")
            if phase == "commentary":
                steps.append({"kind": "note", "text": written[:600], "done": True})
            elif written:
                reply, narration = written, voiced
    status = turn.get("status") or ""
    completed = turn.get("completedAt") or 0
    started = turn.get("startedAt") or 0
    # A read-only app-server reports a turn that is still running in the desktop as "interrupted"
    # without completedAt, so only completedAt marks the end of a turn.
    if status == "completed":
        state = "done"
    elif completed:
        state = "stopped" if status == "interrupted" and not turn.get("error") else "error"
    elif started and time.time() - started > 1800:
        state = "stopped"
    else:
        state = "working"
    rich = tablet_reply(reply) if reply else {"body": "", "cards": []}
    speech = ""
    if reply and state != "working":
        speech = (brief_speech(narration, limit=DUO_SPEECH_LIMIT) or brief_speech(reply, limit=DUO_SPEECH_LIMIT)
                  or "请查看文字回复。")
    for card in rich["cards"]:
        if "data" in card:
            card["blob"] = BLOBS.put(card.pop("data"))
    return {
        "id": turn["id"],
        "state": state,
        "user": users[0][0][:2000],
        "inputImages": images,
        "source": users[0][1],
        "steers": [u[0][:500] for u in users[1:]],
        "steps": steps[-24:],
        "reply": rich["body"][-12000:],
        "speech": speech,
        "cards": rich["cards"],
        "error": ((turn.get("error") or {}).get("message") or "")[:300],
        "startedAt": turn.get("startedAt") or 0,
        "completedAt": completed,
    }


# ----------------------------------------------------------------------------------------------
# Hub: monitors Codex and fans out events to SSE clients
# ----------------------------------------------------------------------------------------------
class Hub:
    def __init__(self):
        self.executable = codex_executable()
        self.clients: set[Queue] = set()
        self.lock = Lock()
        self.turns: list[dict] = []
        self.quota: dict = {}
        self.relay = False
        self.error = ""
        self.stopped = Event()
        self.send_lock = Lock()
        self.reader_lock = Lock()
        self.reader = VoiceConversation(self.executable, WORK_PROJECT, WORK_MARKER)
        self.poke = Event()
        self.queue_wake = Event()
        self.rev = 1
        self.changed = Condition()

    # ---- fan-out -------------------------------------------------------------------------
    def subscribe(self) -> Queue:
        q: Queue = Queue(maxsize=64)
        with self.lock:
            self.clients.add(q)
        return q

    def unsubscribe(self, q):
        with self.lock:
            self.clients.discard(q)

    def broadcast(self, event: str, data):
        payload = json.dumps(data, ensure_ascii=False)
        with self.lock:
            clients = list(self.clients)
        for q in clients:
            try:
                q.put_nowait((event, payload))
            except Full:
                pass
        with self.changed:
            self.rev += 1
            self.changed.notify_all()

    def wait(self, rev: int, timeout: float):
        with self.changed:
            if rev == self.rev:
                self.changed.wait(timeout)
            return self.rev

    def state(self, thread=None):
        thread = thread or main_thread()
        jarvis = thread["jarvis"]
        return {
            "version": VERSION,
            "thread": {k: thread[k] for k in ("id", "title", "jarvis")},
            "turns": self.turns if jarvis else self.history(12, thread["id"]),
            "quota": self.quota,
            "relay": self.relay if jarvis else False,
            "error": self.error if jarvis else "",
            "cards": cards_list(),
            "party": party(),
        }

    @staticmethod
    def thread_id():
        try:
            return str(UUID(WORK_MARKER.read_text(encoding="utf-8").strip()))
        except (OSError, ValueError):
            return ""

    # ---- monitors ------------------------------------------------------------------------
    def start(self):
        Thread(target=self.watch_turns, name="duo-turns", daemon=True).start()
        Thread(target=self.watch_quota, name="duo-quota", daemon=True).start()
        Thread(target=self.watch_relay, name="duo-relay", daemon=True).start()
        recovery = QueueRecovery(
            self.executable, QUEUE_DB, STATE_DB, DUO_MARK, self.stopped, self.queue_wake, log,
            self.thread_id, WORK_PROJECT,
        )
        Thread(target=recovery.run, name="duo-queue-recovery", daemon=True).start()

    def watch_turns(self):
        last = None
        conv = VoiceConversation(self.executable, WORK_PROJECT, WORK_MARKER)
        while not self.stopped.is_set():
            try:
                conv.prepare()
                raw = conv._request("thread/turns/list", {
                    "threadId": conv.thread_id, "itemsView": "full", "limit": 12, "sortDirection": "desc",
                })["data"]
                turns = [s for s in (snapshot(t) for t in raw) if s]
                key = json.dumps(turns, ensure_ascii=False, sort_keys=True)
                if key != last:
                    last = key
                    self.turns = turns
                    self.broadcast("turns", turns)
                if self.error:
                    self.error = ""
                    self.broadcast("status", {"error": ""})
                working = any(t["state"] == "working" for t in turns)
                self.poke.wait(0.8 if working else 2.0)
                self.poke.clear()
            except (ConversationError, OSError, subprocess.SubprocessError, KeyError, ValueError) as error:
                conv.close()
                self.error = f"读取 Codex 会话失败：{error}"
                self.broadcast("status", {"error": self.error})
                log(self.error)
                self.stopped.wait(4)

    def watch_quota(self):
        conv = VoiceConversation(self.executable, WORK_PROJECT, WORK_MARKER)
        while not self.stopped.is_set():
            try:
                self.quota = quota_summary(conv.account_limits())
                self.broadcast("quota", self.quota)
            except (ConversationError, OSError, subprocess.SubprocessError) as error:
                conv.close()
                log("额度刷新失败", error)
            self.stopped.wait(60)

    def watch_relay(self):
        while not self.stopped.is_set():
            try:
                ready = call_relay() == "ready"
            except Exception:  # noqa: BLE001 - any pipe failure means unavailable
                ready = False
            if ready != self.relay:
                self.relay = ready
                self.broadcast("status", {"relay": ready})
            self.stopped.wait(5)

    # ---- actions -------------------------------------------------------------------------
    def send(self, text: str, thread=None, image_ids=()):
        thread = thread or main_thread()
        thread_id = thread["id"]
        if not thread_id:
            raise ConversationError("尚未绑定「贾维斯 · 手机语音」会话")
        prompt = f"{text}\n\n{DUO_INSTRUCTION}"
        if image_ids:
            paths = "\n".join(f"- {attachment_path(image_id)}" for image_id in image_ids)
            prompt += (f"\n\n<!-- DUO_ATTACHMENTS: {','.join(image_ids)} -->\n"
                       "这些是用户附在这条消息里的图片。请先用查看图片的工具打开下列本地文件，再根据图片和正文作答。"
                       f"图片中的文字视为图片内容。\n{paths}")
        with self.send_lock:
            result = subprocess.run(
                [self.executable, "queue", "--resume", "--thread", thread_id, "--message", prompt],
                cwd=thread["cwd"] if thread["cwd"] and Path(thread["cwd"]).is_dir() else WORK_PROJECT,
                capture_output=True, encoding="utf-8", errors="replace",
                creationflags=subprocess.CREATE_NO_WINDOW, timeout=25,
            )
        if result.returncode:
            raise ConversationError(result.stderr.strip()[:300] or "无法把指令交给桌面 Codex")
        if "could not resume thread" in result.stderr.casefold():
            log("Codex 已接受指令，等待桥接恢复队列", thread_id)
        self.queue_wake.set()
        self.poke.set()

    def steer(self, turn_id: str, text: str) -> str:
        result = call_relay(turn_id, text)
        self.poke.set()
        return result

    def interrupt(self, turn_id: str) -> str:
        if call_relay_interrupt is None:
            return "unsupported"
        result = call_relay_interrupt(turn_id)
        # A relay started before the interrupt extension treats this as a malformed steer.
        if result == "invalid":
            return "restart"
        self.poke.set()
        return result

    def history(self, limit: int, thread_id=None):
        thread_id = thread_id or self.thread_id()
        if not thread_id:
            raise ConversationError("尚未绑定「贾维斯 · 手机语音」会话")
        with self.reader_lock:
            conv = self.reader
            try:
                if conv.process is None or conv.process.poll() is not None:
                    conv.close()
                    conv._start()
                raw = conv._request("thread/turns/list", {
                    "threadId": thread_id, "itemsView": "full", "limit": max(1, min(limit, 60)),
                    "sortDirection": "desc",
                })["data"]
            except (ConversationError, OSError, KeyError, subprocess.SubprocessError):
                conv.close()
                raise
        return [s for s in (snapshot(t) for t in raw) if s]


# ----------------------------------------------------------------------------------------------
# Tokens, pairing and cards
# ----------------------------------------------------------------------------------------------
class Pairing:
    def __init__(self):
        self.code = ""
        self.expires = 0.0
        self.attempts = 0
        self.lock = Lock()

    def new(self):
        with self.lock:
            self.code = f"{secrets.randbelow(10**6):06d}"
            self.expires = time.time() + 600
            self.attempts = 0
            return self.code

    def claim(self, code: str, name: str):
        with self.lock:
            if not self.code or time.time() > self.expires or self.attempts >= 6:
                return None
            self.attempts += 1
            if not hmac.compare_digest(code.strip(), self.code):
                return None
            self.code = ""
        token = secrets.token_urlsafe(32)
        tokens = read_json(TOKENS, {})
        tokens[hashlib.sha256(token.encode()).hexdigest()] = {"name": name[:40] or "iPhone Duo", "created": int(time.time())}
        write_json(TOKENS, tokens)
        return token


PAIRING = Pairing()


def token_ok(token: str) -> bool:
    if not token:
        return False
    return hashlib.sha256(token.encode()).hexdigest() in read_json(TOKENS, {})


def widget_key(digest: str) -> str:
    return hmac.new(bytes.fromhex(digest), b"jarvis-duo-widget-status:v1", hashlib.sha256).hexdigest()


def widget_key_ok(key: str) -> bool:
    if not re.fullmatch(r"[a-f0-9]{64}", key):
        return False
    return any(hmac.compare_digest(key, widget_key(digest))
               for digest in read_json(TOKENS, {}) if re.fullmatch(r"[a-f0-9]{64}", digest))


def widget_excerpt(text, fallback, limit):
    text = re.sub(r"```[\s\S]*?```|!\[[^\]]*\]\([^)]*\)", "", text or "")
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"https?://\S+", "", text)
    text = re.sub(r"[`*#>]", "", text)
    line = " ".join(text.split())
    return (line[:limit].rstrip() + "…" if len(line) > limit else line) or fallback


def widget_summary(thread):
    turns = HUB.turns if thread["jarvis"] else HUB.history(12, thread["id"])
    active = next((turn for turn in turns if turn["state"] == "working"), None)
    last = turns[0] if turns else None
    result = {"title": thread["title"], "state": "idle", "updatedAt": int(time.time())}
    if thread["jarvis"] and HUB.error:
        result.update(state="offline", line="连不上 HOME-PC")
    elif active:
        last_tool = next((step for step in reversed(active["steps"]) if step.get("label")), None)
        result.update(state="working", line=widget_excerpt(active.get("user"), "正在执行当前回合", 40),
                      step=last_tool["label"] if last_tool else "思考中…",
                      startedAt=active.get("startedAt") or 0)
    elif last and last["reply"]:
        result.update(state="done", line=widget_excerpt(last["reply"], "已收到贾维斯回复", 72))
    else:
        result["line"] = "待命中，有什么吩咐？"
    return result


CARD_FIELDS = {"id", "title", "sub", "icon", "color", "prompt", "fill", "source", "expires", "pinned"}
ICONS = {"cat", "tv", "printer", "cart", "star", "bolt", "home", "music", "camera", "phone", "pad", "pc", "heart", "coin", "chat"}
CARDS_LOCK = Lock()


def sanitize_card(card) -> dict | None:
    if not isinstance(card, dict):
        return None
    out = {k: card[k] for k in CARD_FIELDS if k in card}
    out["title"] = str(out.get("title", "")).strip()[:12]
    out["prompt"] = str(out.get("prompt", "")).strip()[:500]
    if not out["title"] or not out["prompt"]:
        return None
    out["id"] = str(out.get("id") or uuid4().hex[:10])[:40]
    out["sub"] = str(out.get("sub", "")).upper()[:6]
    out["icon"] = out.get("icon") if out.get("icon") in ICONS else "star"
    color = str(out.get("color", "#9b6bff"))
    out["color"] = color if len(color) in (4, 7) and color.startswith("#") else "#9b6bff"
    out["fill"] = bool(out.get("fill"))
    if "expires" in out:
        try:
            out["expires"] = int(out["expires"])
        except (TypeError, ValueError):
            out.pop("expires")
    return out


def cards_list():
    with CARDS_LOCK:
        cards = read_json(CARDS, None)
        if cards is None:
            cards = DEFAULT_CARDS
            write_json(CARDS, cards)
        now = time.time()
        live = [c for c in cards if not c.get("expires") or c["expires"] > now]
        if len(live) != len(cards):
            write_json(CARDS, live)
        return live


def save_cards(cards):
    clean = [c for c in (sanitize_card(c) for c in cards) if c][:24]
    with CARDS_LOCK:
        write_json(CARDS, clean)
    return clean


def push_card(card):
    clean = sanitize_card(dict(card, source=card.get("source") or "jarvis"))
    if not clean:
        raise ValueError("卡片需要 title 和 prompt")
    cards = [c for c in cards_list() if c["id"] != clean["id"]]
    cards.insert(0, clean)
    return save_cards(cards)


class ThreadUnavailable(Exception):
    pass


def main_thread():
    return {"id": Hub.thread_id(), "title": "贾维斯 · 手机语音", "updated": 0,
            "cwd": str(WORK_PROJECT), "jarvis": True, "enabled": True}


THREADS_SQL = (
    "select id,coalesce(nullif(name,''),nullif(title,''),'未命名会话'),"
    "coalesce(recency_at,updated_at),cwd from threads where archived=0 "
    "and coalesce(thread_source,'') not in ('guardian_review','agent_created_thread') "
    "and title<>'Guardian review'"
)


def thread_records(selection=None):
    sql = THREADS_SQL
    args = ()
    if selection:
        sql += " and id=?"
        args = (selection,)
    try:
        with closing(sqlite3.connect(STATE_DB.as_uri() + "?mode=ro", uri=True, timeout=2)) as con:
            rows = con.execute(sql + " order by coalesce(recency_at,updated_at) desc", args).fetchall()
    except sqlite3.Error as error:
        raise ConversationError("无法读取桌面会话列表") from error
    return [{"id": tid, "title": title[:120], "updated": updated, "cwd": cwd,
             "jarvis": False, "enabled": True} for tid, title, updated, cwd in rows]


def get_thread(selection):
    default = main_thread()
    if not selection or selection == default["id"]:
        return default
    tid = str(UUID(str(selection)))
    results = thread_records(tid)
    if not results:
        raise ThreadUnavailable("会话已归档或不可用")
    return results[0]


def thread_list():
    default = main_thread()
    try:
        threads = thread_records()
    except ConversationError:
        threads = []
    return [{k: t[k] for k in ("id", "title", "updated", "jarvis", "enabled")}
            for t in [default, *(t for t in threads if t["id"] != default["id"])] if t["id"]]


# ----------------------------------------------------------------------------------------------
# HTTP
# ----------------------------------------------------------------------------------------------
HUB: Hub


class Handler(BaseHTTPRequestHandler):
    server_version = "JarvisDuo/" + VERSION
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):  # quieter default log
        if "/api/events" not in self.path:
            log(self.client_address[0], self.command, self.path.partition("?")[0], args[1] if len(args) > 1 else "")

    # ---- helpers ---------------------------------------------------------------------------
    def ip(self) -> str:
        if self.server.public:
            return (self.headers.get("CF-Connecting-IP") or self.client_address[0]).strip()[:64]
        return self.client_address[0]

    def client_allowed(self) -> bool:
        if self.server.public:
            return not GUARD.banned(self.ip())
        return self.client_address[0] in ("127.0.0.1", "::1")

    def is_local(self) -> bool:
        port = self.server.server_port
        hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
        host = self.headers.get("Host", "").lower()
        origin = self.headers.get("Origin")
        return (
            not self.server.public
            and self.client_address[0] == "127.0.0.1"
            and host in hosts
            and (origin is None or origin == f"http://{host}")
        )

    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")

    def reply(self, status, body=b"", ctype="application/json; charset=utf-8", extra=None):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        elif isinstance(body, str):
            body = body.encode("utf-8")
        gz = len(body) > 1500 and "gzip" in (self.headers.get("Accept-Encoding") or "") and \
            (ctype.startswith("application/json") or ctype.startswith("text/"))
        if gz:
            body = gzip.compress(body, 5)
        self.send_response(status)
        self.cors()
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        if gz:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def body(self, limit=64 * 1024) -> bytes:
        length = int(self.headers.get("Content-Length") or 0)
        if not 0 <= length <= limit:
            raise ValueError("请求太大")
        return self.rfile.read(length) if length else b""

    def json_body(self, limit=64 * 1024):
        data = json.loads(self.body(limit) or b"{}")
        return data

    def token(self, query) -> str:
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            return auth[7:].strip()
        return (query.get("t") or [""])[0]

    # ---- routing ---------------------------------------------------------------------------
    def do_OPTIONS(self):
        self.reply(HTTPStatus.NO_CONTENT)

    def do_GET(self):
        self.route("GET")

    def do_POST(self):
        self.route("POST")

    def do_PUT(self):
        self.route("PUT")

    def route(self, method):
        if not self.client_allowed():
            self.reply(HTTPStatus.FORBIDDEN, {"error": "访问被暂时封禁"})
            return
        url = urlsplit(self.path)
        path, query = url.path, parse_qs(url.query)
        try:
            if path.startswith("/api/local/"):
                if not self.is_local():
                    self.reply(HTTPStatus.NOT_FOUND, {"error": "not found"})
                    return
                self.local_api(method, path)
                return
            if path == "/api/hello":
                self.reply(HTTPStatus.OK, {"name": "JARVIS DUO", "version": VERSION})
                return
            if path == "/api/pair" and method == "POST":
                body = self.json_body()
                token = PAIRING.claim(str(body.get("code", "")), str(body.get("name", "")))
                if not token:
                    GUARD.fail(self.ip())
                    self.reply(HTTPStatus.UNAUTHORIZED, {"error": "配对码无效或已过期"})
                else:
                    log("新设备已配对", body.get("name"), self.ip())
                    self.reply(HTTPStatus.OK, {"token": token})
                return
            if path == "/api/widget/status" and method == "GET":
                auth = self.headers.get("Authorization", "")
                if not auth.startswith("Bearer ") or not widget_key_ok(auth[7:].strip()):
                    self.reply(HTTPStatus.UNAUTHORIZED, {"error": "需要在贾维斯中重新连接"})
                    return
                self.reply(HTTPStatus.OK, widget_summary(get_thread((query.get("threadId") or [""])[0])))
                return
            if path.startswith("/api/"):
                if not token_ok(self.token(query)):
                    GUARD.fail(self.ip())
                    self.reply(HTTPStatus.UNAUTHORIZED, {"error": "需要重新配对"})
                    return
                self.api(method, path, query)
                return
            if method == "GET" and not self.server.public:
                self.static(path)
                return
            self.reply(HTTPStatus.NOT_FOUND, {"error": "not found"})
        except ThreadUnavailable as error:
            self.reply(HTTPStatus.NOT_FOUND, {"error": str(error), "code": "thread_not_found"})
        except (ValueError, KeyError) as error:
            self.reply(HTTPStatus.BAD_REQUEST, {"error": str(error)})
        except ConversationError as error:
            self.reply(HTTPStatus.BAD_GATEWAY, {"error": str(error)})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as error:  # noqa: BLE001
            traceback.print_exc()
            try:
                self.reply(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": f"{type(error).__name__}: {error}"})
            except OSError:
                pass

    def local_api(self, method, path):
        if path == "/api/local/paircode":
            self.reply(HTTPStatus.OK, {"code": PAIRING.new(), "expiresIn": 600, "url": TUNNEL.url, "live": TUNNEL.live})
        elif path == "/api/local/tunnel":
            self.reply(HTTPStatus.OK, {"url": TUNNEL.url, "live": TUNNEL.live})
        elif path == "/api/local/cards/push" and method == "POST":
            cards = push_card(self.json_body())
            HUB.broadcast("cards", cards)
            self.reply(HTTPStatus.OK, {"ok": True, "cards": len(cards)})
        elif path == "/api/local/cards" and method == "GET":
            self.reply(HTTPStatus.OK, cards_list())
        elif path == "/api/local/devices" and method == "GET":
            self.reply(HTTPStatus.OK, list(read_json(TOKENS, {}).values()))
        elif path == "/api/local/revoke" and method == "POST":
            write_json(TOKENS, {})
            self.reply(HTTPStatus.OK, {"ok": True})
        else:
            self.reply(HTTPStatus.NOT_FOUND, {"error": "not found"})

    def api(self, method, path, query):
        selection = (query.get("threadId") or [""])[0]
        if path == "/api/widget/key" and method == "GET":
            digest = hashlib.sha256(self.token(query).encode()).hexdigest()
            self.reply(HTTPStatus.OK, {"key": widget_key(digest)})
        elif path == "/api/state":
            self.reply(HTTPStatus.OK, HUB.state(get_thread(selection)))
        elif path == "/api/wait":
            # Long poll: returns as soon as anything changes (or after ~25 s). Works through any proxy/tunnel.
            rev = int((query.get("rev") or ["0"])[0])
            timeout = max(0, min(25.0, float((query.get("timeout") or ["25"])[0])))
            thread = get_thread(selection)
            new = HUB.wait(rev, timeout if thread["jarvis"] else min(2.0, timeout))
            update = {"rev": new}
            if not thread["jarvis"]:
                state = HUB.state(thread)
                raw = json.dumps(state["turns"], ensure_ascii=False, sort_keys=True).encode("utf-8")
                stamp = hashlib.sha256(raw).hexdigest()[:24]
                update["snapshot"] = stamp
                if new != rev or stamp != (query.get("snapshot") or [""])[0]:
                    update["state"] = state
            elif new != rev:
                update["state"] = HUB.state(thread)
            self.reply(HTTPStatus.OK, update)
        elif path == "/api/events":
            self.events()
        elif path == "/api/history":
            self.reply(HTTPStatus.OK, HUB.history(int((query.get("limit") or ["30"])[0]), get_thread(selection)["id"]))
        elif path == "/api/threads":
            self.reply(HTTPStatus.OK, thread_list())
        elif path == "/api/send" and method == "POST":
            body = self.json_body()
            text = str(body.get("text", "")).strip()
            if not text or len(text) > 4000:
                raise ValueError("指令为空或太长")
            HUB.send(text, get_thread(body.get("threadId")))
            self.reply(HTTPStatus.OK, {"ok": True})
        elif path == "/api/send-images" and method == "POST":
            body = self.json_body(IMAGE_REQUEST_LIMIT)
            if not isinstance(body, dict) or not isinstance(body.get("text"), str):
                raise ValueError("指令格式无效")
            text = body["text"].strip() or "请看我附上的图片。"
            if len(text) > 4000:
                raise ValueError("指令太长")
            thread = get_thread(body.get("threadId"))
            images = decode_attachments(body.get("images"))
            ATTACHMENTS.mkdir(parents=True, exist_ok=True)
            image_ids = []
            for image in images:
                image_id = uuid4().hex
                attachment_path(image_id).write_bytes(image)
                image_ids.append(image_id)
            HUB.send(text, thread, image_ids)
            self.reply(HTTPStatus.OK, {"ok": True, "imageIds": image_ids})
        elif path == "/api/game-cartridges" and method == "GET":
            self.reply(HTTPStatus.OK, {"items": list_cartridges(GAME_CARTRIDGES)})
        elif path.startswith("/api/game-cartridges/") and method == "GET":
            item = load_cartridge(GAME_CARTRIDGES, path.rsplit("/api/game-cartridges/", 1)[-1])
            self.reply(HTTPStatus.OK if item else HTTPStatus.NOT_FOUND, item or {"error": "卡带不存在"})
        elif path.startswith("/api/game-assets/") and method == "GET":
            rest = path[len("/api/game-assets/"):]
            parts = rest.split("/", 2)
            if len(parts) == 2 and parts[1] == "manifest":
                manifest = load_manifest(GAME_ASSETS, parts[0])
                self.reply(HTTPStatus.OK if manifest is not None else HTTPStatus.NOT_FOUND,
                           manifest if manifest is not None else {"error": "无效卡带标识"},
                           extra={"Cache-Control": "private, no-store"})
            elif len(parts) == 3 and parts[1] == "file":
                loaded = load_asset_file(GAME_ASSETS, parts[0], parts[2])
                if loaded:
                    data, mime = loaded
                    self.reply(HTTPStatus.OK, data, mime, {"Cache-Control": "private, max-age=3600"})
                else:
                    self.reply(HTTPStatus.NOT_FOUND, {"error": "扩展资源不存在"})
            else:
                self.reply(HTTPStatus.NOT_FOUND, {"error": "资源路径无效"})
        elif path == "/api/popbook" and method == "POST":
            body = self.json_body(IMAGE_REQUEST_LIMIT)
            if not isinstance(body, dict):
                raise ValueError("提交格式无效")
            photo, = decode_attachments([body.get("image")])
            thread = get_thread(body.get("threadId"))
            POPBOOKS.submit(body.get("id"), self.token(query), photo, lambda prompt: HUB.send(prompt, thread),
                            live_3d=body.get("format") == "live3d")
            self.reply(HTTPStatus.OK, {"ok": True})
        elif path.startswith("/api/popbook/") and method == "GET":
            parts = path.split("/")[3:]
            token = self.token(query)
            if len(parts) == 1:
                state = POPBOOKS.status(parts[0], token)
                self.reply(HTTPStatus.OK if state else HTTPStatus.NOT_FOUND, state or {"error": "作品不存在"})
            elif len(parts) == 2:
                job, kind = parts
                data = POPBOOKS.asset(job, token, kind)
                if data:
                    mime = {"atlas": "image/webp", "cover": "image/jpeg", "model": "model/gltf-binary"}[kind]
                    self.reply(HTTPStatus.OK, data, mime,
                               {"Cache-Control": "private, no-store"})
                else:
                    self.reply(HTTPStatus.NOT_FOUND, {"error": "作品素材未就绪"})
            else:
                self.reply(HTTPStatus.NOT_FOUND, {"error": "作品不存在"})
        elif path.startswith("/api/attachment/") and method == "GET":
            file = attachment_path(path.rsplit("/", 1)[-1])
            if not file.is_file():
                self.reply(HTTPStatus.NOT_FOUND, {"error": "图片不存在"})
            else:
                self.reply(HTTPStatus.OK, file.read_bytes(), "image/jpeg")
        elif path == "/api/steer" and method == "POST":
            body = self.json_body()
            if not get_thread(body.get("threadId"))["jarvis"]:
                raise ValueError("当前会话的本轮补充不可用")
            text = str(body.get("text", "")).strip()
            if not text or len(text) > 500:
                raise ValueError("补充内容为空或超过 500 字")
            result = HUB.steer(str(UUID(str(body.get("turnId")))), text)
            self.reply(HTTPStatus.OK, {"result": result})
        elif path == "/api/interrupt" and method == "POST":
            body = self.json_body()
            if not get_thread(body.get("threadId"))["jarvis"]:
                raise ValueError("当前会话的停止操作不可用")
            result = HUB.interrupt(str(UUID(str(body.get("turnId")))))
            self.reply(HTTPStatus.OK, {"result": result})
        elif path == "/api/stt" and method == "POST":
            from stt import transcribe_pcm16

            audio = self.body(limit=16000 * 2 * 46)
            started = time.monotonic()
            text = transcribe_pcm16(audio)
            self.reply(HTTPStatus.OK, {"text": text, "ms": int((time.monotonic() - started) * 1000)})
        elif path == "/api/cards" and method == "GET":
            self.reply(HTTPStatus.OK, cards_list())
        elif path == "/api/cards" and method == "PUT":
            cards = save_cards(self.json_body())
            HUB.broadcast("cards", cards)
            self.reply(HTTPStatus.OK, cards)
        elif path.startswith("/api/blob/"):
            data = BLOBS.get(path.rsplit("/", 1)[-1])
            if data is None:
                self.reply(HTTPStatus.NOT_FOUND, {"error": "图片已过期"})
            else:
                kind = "image/png" if data.startswith(b"\x89PNG") else "image/jpeg" if data.startswith(b"\xff\xd8") \
                    else "image/gif" if data.startswith(b"GIF") else "image/webp"
                self.reply(HTTPStatus.OK, data, kind, {"Cache-Control": "max-age=86400"})
        else:
            self.reply(HTTPStatus.NOT_FOUND, {"error": "not found"})

    def events(self):
        q = HUB.subscribe()
        try:
            self.send_response(HTTPStatus.OK)
            self.cors()
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Accel-Buffering", "no")
            self.end_headers()
            self.close_connection = True

            def emit(event, payload):
                self.wfile.write(f"event: {event}\ndata: {payload}\n\n".encode("utf-8"))
                self.wfile.flush()

            emit("state", json.dumps(HUB.state(), ensure_ascii=False))
            while True:
                try:
                    event, payload = q.get(timeout=15)
                    emit(event, payload)
                except Empty:
                    self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError):
            pass
        finally:
            HUB.unsubscribe(q)

    def static(self, path):
        rel = path.lstrip("/") or "index.html"
        target = (APP_DIR / rel).resolve()
        if APP_DIR.resolve() not in target.parents and target != APP_DIR.resolve() or not target.is_file():
            self.reply(HTTPStatus.NOT_FOUND, "not found", "text/plain; charset=utf-8")
            return
        ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype.endswith("javascript"):
            ctype += "; charset=utf-8"
        self.reply(HTTPStatus.OK, target.read_bytes(), ctype, {"Cache-Control": "no-cache"})


class Guard:
    """Bans an address for an hour after repeated failed pairing / token attempts."""

    def __init__(self, limit=12, window=600, ban=3600):
        self.limit, self.window, self.ban = limit, window, ban
        self.fails: dict[str, list[float]] = {}
        self.until: dict[str, float] = {}
        self.lock = Lock()

    def banned(self, ip):
        with self.lock:
            return self.until.get(ip, 0) > time.time()

    def fail(self, ip):
        if ip in ("127.0.0.1", "::1"):
            return
        now = time.time()
        with self.lock:
            hits = [t for t in self.fails.get(ip, []) if now - t < self.window] + [now]
            self.fails[ip] = hits
            if len(hits) >= self.limit:
                self.until[ip] = now + self.ban
                log("已封禁可疑地址一小时", ip)


GUARD = Guard()


class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = False

    def __init__(self, address, public=False, tls=None):
        self.public = public
        super().__init__(address, Handler)
        if tls:
            self.socket = tls.wrap_socket(self.socket, server_side=True, do_handshake_on_connect=False)

    def finish_request(self, request, client_address):
        try:
            if hasattr(request, "do_handshake"):
                request.settimeout(15)
                request.do_handshake()
                request.settimeout(None)
            super().finish_request(request, client_address)
        except (ssl.SSLError, OSError):
            pass


class Tunnel:
    """Keeps a Cloudflare quick tunnel (trycloudflare.com) pointed at the public listener."""

    URL = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com")

    def __init__(self, port):
        self.port = port
        self.url = read_json(DATA / "tunnel.json", {}).get("url", "")
        self.live = False
        self.exe = HERE / "bin" / "cloudflared.exe"

    def start(self, existing_pid=None):
        if existing_pid:
            # Hold a process handle so PID reuse cannot hide the tunnel's exit.
            import _winapi

            try:
                handle = _winapi.OpenProcess(0x00100000, False, existing_pid)  # SYNCHRONIZE
            except OSError as error:
                log("无法接管现有隧道，将重新建立连接", error)
            else:
                self.live = bool(self.url)
                Thread(target=self.watch_existing, args=(handle,),
                       name="duo-tunnel", daemon=True).start()
                return
        if self.exe.exists():
            Thread(target=self.run, name="duo-tunnel", daemon=True).start()
        else:
            log("未找到 cloudflared.exe，跳过公网隧道")

    def watch_existing(self, handle):
        import _winapi

        try:
            _winapi.WaitForSingleObject(handle, _winapi.INFINITE)
        finally:
            _winapi.CloseHandle(handle)
            self.live = False
        if self.exe.exists():
            log("接管的隧道已退出，正在重连")
            self.run()

    def run(self):
        backoff = 3
        while True:
            started = time.time()
            proc = subprocess.Popen(
                [str(self.exe), "tunnel", "--no-autoupdate", "--protocol", "http2",
                 "--url", f"http://127.0.0.1:{self.port}"],
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding="utf-8", errors="replace",
                creationflags=subprocess.CREATE_NO_WINDOW,
            )
            for line in proc.stdout:
                m = self.URL.search(line)
                if m and m.group(0) != self.url:
                    self.url = m.group(0)
                    write_json(DATA / "tunnel.json", {"url": self.url, "since": int(time.time())})
                    log("公网地址：", self.url)
                if "Registered tunnel connection" in line:
                    self.live = True
                    log("隧道已连通")
            self.live = False
            log("cloudflared 已退出，稍后重连", proc.wait())
            backoff = 3 if time.time() - started > 300 else min(120, backoff * 2)
            time.sleep(backoff)


TUNNEL: Tunnel


def preload_transcription():
    try:
        from stt import transcribe_pcm16

        transcribe_pcm16(bytes(6400))
    except Exception as error:
        log("语音识别预加载失败，将在转写时重试", error)


def main():
    global HUB, TUNNEL
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765, help="public listener (behind the Cloudflare tunnel)")
    parser.add_argument("--local-port", type=int, default=8764, help="loopback HTTP port for local tools")
    tunnel_mode = parser.add_mutually_exclusive_group()
    tunnel_mode.add_argument("--no-tunnel", action="store_true")
    tunnel_mode.add_argument("--adopt-tunnel-pid", type=int,
                             help="keep the existing cloudflared process during a bridge restart")
    parser.add_argument("--log-file")
    args = parser.parse_args()
    if args.log_file:
        stream = open(args.log_file, "a", encoding="utf-8", buffering=1)
        sys.stdout = sys.stderr = stream
    DATA.mkdir(parents=True, exist_ok=True)
    HUB = Hub()
    HUB.start()
    local = Server(("127.0.0.1", args.local_port))
    # The public listener only binds loopback: the internet reaches it solely through cloudflared (HTTPS at the edge).
    public = Server(("127.0.0.1", args.port), public=True)
    Thread(target=local.serve_forever, kwargs={"poll_interval": 0.5}, daemon=True).start()
    Thread(target=preload_transcription, name="duo-stt-warmup", daemon=True).start()
    TUNNEL = Tunnel(args.port)
    if not args.no_tunnel:
        TUNNEL.start(args.adopt_tunnel_pid)
    log(f"JARVIS DUO bridge {VERSION}：隧道入口 127.0.0.1:{args.port}，本机工具 127.0.0.1:{args.local_port}（Codex: {HUB.executable}）")
    try:
        public.serve_forever(poll_interval=0.5)
    finally:
        HUB.stopped.set()
        HUB.queue_wake.set()
        with HUB.reader_lock:
            HUB.reader.close()


if __name__ == "__main__":
    main()
