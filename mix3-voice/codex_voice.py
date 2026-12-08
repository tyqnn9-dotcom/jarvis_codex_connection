import json
from pathlib import Path
from queue import Empty, Queue
import subprocess
from threading import Thread
import time
from uuid import UUID

from spoken_reply import VOICE_INSTRUCTION


class ConversationError(RuntimeError):
    pass


PUBLIC_ACTIVITY = {
    "commandExecution": "运行命令",
    "fileChange": "更新文件",
    "mcpToolCall": "调用工具",
    "dynamicToolCall": "调用工具",
    "webSearch": "查找网页",
    "imageGeneration": "生成图片",
}


def user_text(item):
    return "".join(part.get("text", "") for part in item.get("content", []) if part.get("type") == "text")


class VoiceConversation:
    def __init__(self, executable, workspace, marker):
        self.executable = executable
        self.workspace = workspace
        self.marker = marker
        self.process = None
        self.messages = None
        self.next_id = 0
        self.thread_id = None

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()

    def close(self):
        process, self.process = self.process, None
        if process is None:
            return
        if process.poll() is None:
            process.terminate()
        try:
            process.wait(timeout=4)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
        process.stdin.close()

    @staticmethod
    def _read(stdout, messages):
        with stdout:
            try:
                for line in stdout:
                    messages.put(json.loads(line))
            except (OSError, ValueError) as error:
                messages.put(ConversationError(f"无法读取 Codex 事件：{error}"))
            finally:
                messages.put(ConversationError("Codex 的只读连接已关闭"))

    def _send(self, message):
        self.process.stdin.write(json.dumps(message, ensure_ascii=False) + "\n")
        self.process.stdin.flush()

    def _request(self, method, params):
        self.next_id += 1
        request_id = self.next_id
        self._send({"id": request_id, "method": method, "params": params})
        deadline = time.monotonic() + 12
        while True:
            try:
                event = self.messages.get(timeout=max(0, deadline - time.monotonic()))
            except Empty:
                raise ConversationError("等待 Codex 桌面进度超时") from None
            if isinstance(event, Exception):
                raise event
            if event.get("id") != request_id or "method" in event:
                continue
            if "error" in event:
                raise ConversationError(event["error"].get("message", "Codex 请求失败"))
            return event["result"]

    def prepare(self):
        if self.process is not None and self.process.poll() is None and self.thread_id:
            return
        self.close()
        self.thread_id = None
        if not self.workspace.is_dir():
            raise ConversationError("找不到「手机语音会话」项目目录")
        try:
            thread_id = str(UUID(self.marker.read_text(encoding="utf-8").strip()))
        except (OSError, ValueError):
            raise ConversationError("尚未绑定「手机语音会话」桌面会话") from None

        self._start()
        thread = self._request("thread/read", {"threadId": thread_id})["thread"]
        if Path(thread["cwd"]).resolve() != self.workspace.resolve():
            raise ConversationError("已绑定会话的工作目录与「手机语音会话」不一致")
        self.thread_id = thread_id

    def _start(self):
        self.process = subprocess.Popen(
            [self.executable, "app-server", "--stdio"],
            cwd=self.workspace, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL, encoding="utf-8", errors="replace",
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
        self.messages = Queue()
        Thread(target=self._read, args=(self.process.stdout, self.messages), daemon=True).start()
        self._request("initialize", {"clientInfo": {"name": "mix3_observer", "title": "MIX 3 Voice", "version": "2"}})
        self._send({"method": "initialized"})

    def account_limits(self):
        if self.process is None or self.process.poll() is not None:
            self.close()
            self._start()
        return self._request("account/rateLimits/read", None)

    def _turns(self):
        return self._request("thread/turns/list", {
            "threadId": self.thread_id, "itemsView": "full", "limit": 6, "sortDirection": "desc",
        })["data"]

    def _enqueue(self, prompt):
        result = subprocess.run(
            [self.executable, "queue", "--resume", "--thread", self.thread_id, "--message", prompt],
            cwd=self.workspace, capture_output=True, encoding="utf-8", errors="replace",
            creationflags=subprocess.CREATE_NO_WINDOW, timeout=20,
        )
        if result.returncode:
            raise ConversationError(result.stderr.strip() or "无法将指令交给桌面 Codex")

    def turn(self, prompt, submitted, append_text, append_progress, steering=None, activity=None):
        queued_prompt = f"{prompt}\n\n{VOICE_INSTRUCTION}"
        if activity:
            queued_prompt += "\n平板支持图文回复。图片用 Markdown 图片链接（本地图片用绝对路径），网页用 Markdown 链接。"
        try:
            self.prepare()
            before = {turn["id"] for turn in self._turns()}
            try:
                self._enqueue(queued_prompt)
            except subprocess.TimeoutExpired:
                raise ConversationError("无法确认桌面是否收到指令，请先查看会话再重试") from None
            submitted()
            return self._observe(queued_prompt, before, append_text, append_progress, steering, activity)
        except (ConversationError, OSError):
            self.close()
            raise

    def _steer(self, turn_id, steering, activity):
        try:
            text = steering.get_nowait()
        except Empty:
            return
        try:
            self._request("turn/steer", {
                "threadId": self.thread_id,
                "expectedTurnId": turn_id,
                "input": [{"type": "text", "text": text, "text_elements": []}],
            })
        except (ConversationError, OSError):
            activity("steerStatus", "当前桌面会话未接受插话。可在本轮结束后重新发送。")
        else:
            activity("steerStatus", "已补充到本轮。")

    def _observe(self, prompt, before, append_text, append_progress, steering=None, activity=None):
        turn_id = None
        seen = set()
        public_seen = set()
        deadline = time.monotonic() + 65
        while time.monotonic() < deadline:
            for turn in self._turns():
                if turn_id is None:
                    if turn["id"] in before or not any(
                        item["type"] == "userMessage" and user_text(item).strip() == prompt.strip()
                        for item in turn["items"]
                    ):
                        continue
                    turn_id = turn["id"]
                    deadline = time.monotonic() + 900
                    if activity:
                        activity("insert", turn_id)
                if turn["id"] != turn_id:
                    continue
                for item in turn["items"]:
                    if activity and item["type"] in PUBLIC_ACTIVITY:
                        item_id = item["id"]
                        if item_id not in public_seen:
                            public_seen.add(item_id)
                            activity("activity", PUBLIC_ACTIVITY[item["type"]])
                    if item["type"] != "agentMessage" or item["id"] in seen:
                        continue
                    text = item.get("text", "")
                    if not text:
                        continue
                    phase = item.get("phase")
                    if phase == "partial_answer":
                        append_text(text)
                    elif phase == "commentary":
                        append_progress(text)
                    seen.add(item["id"])
                if turn["status"] == "completed":
                    messages = [item for item in turn["items"]
                                if item["type"] == "agentMessage" and item.get("text")]
                    finals = [item["text"] for item in messages if item.get("phase") == "final_answer"]
                    if finals:
                        for text in finals:
                            append_text(text)
                        return finals[-1]
                    legacy = [item["text"] for item in messages if not item.get("phase")]
                    if legacy:
                        append_text(legacy[-1])
                        return legacy[-1]
                    partials = [item["text"] for item in messages if item.get("phase") == "partial_answer"]
                    return partials[-1] if partials else None
                if turn.get("error") or (turn["status"] == "interrupted" and turn.get("completedAt")):
                    raise ConversationError((turn.get("error") or {}).get("message", "桌面 Codex 已中断此轮任务"))
                if steering is not None:
                    self._steer(turn_id, steering, activity)
                break
            time.sleep(.6)
        if turn_id is None:
            raise ConversationError("指令已排队，尚未确认桌面开始执行。请查看「贾维斯 · 手机语音」会话")
        raise ConversationError("任务仍在桌面运行，语音端已结束本轮等待")
