"""Route the tablet's same-turn supplements to the Desktop-owned app server."""

import json
from multiprocessing import AuthenticationError
from multiprocessing.connection import Client, Listener
import os
from pathlib import Path
from queue import Empty, Queue
import subprocess
import sys
from threading import Lock, Thread
from uuid import UUID, uuid4


ROOT = Path(__file__).resolve().parent
PIPE = r"\\.\pipe\jarvis-codex-active-turn"
KEY = Path(os.environ["LOCALAPPDATA"]) / "JarvisCodexBridge" / "relay.key"
MAX_REQUEST = 8192


def call_relay(turn_id=None, text=None, *, address=PIPE, key_file=KEY):
    key = key_file.read_bytes()
    request = {"probe": True} if turn_id is None else {"turnId": turn_id, "text": text}
    with Client(address, family="AF_PIPE", authkey=key) as pipe:
        pipe.send_bytes(json.dumps(request, ensure_ascii=False).encode("utf-8"))
        if not pipe.poll(10):
            return "unknown"
        return pipe.recv_bytes(256).decode("ascii")


def call_relay_interrupt(turn_id, *, address=PIPE, key_file=KEY):
    key = key_file.read_bytes()
    with Client(address, family="AF_PIPE", authkey=key) as pipe:
        pipe.send_bytes(json.dumps({"action": "interrupt", "turnId": turn_id}).encode("utf-8"))
        if not pipe.poll(10):
            return "unknown"
        return pipe.recv_bytes(256).decode("ascii")


class DesktopRelay:
    def __init__(self, core, marker):
        self.core = core
        self.marker = marker
        self.input_lock = Lock()
        self.pending_lock = Lock()
        self.pending = {}

    def send(self, line):
        with self.input_lock:
            self.core.stdin.write(line)
            self.core.stdin.flush()

    def desktop_input(self):
        try:
            for line in sys.stdin.buffer:
                self.send(line)
        except OSError:
            pass
        finally:
            with self.input_lock:
                self.core.stdin.close()

    def core_output(self):
        for line in self.core.stdout:
            # Relay replies are identified by their private RPC request ID.
            if b"jarvis-steer-" in line:
                try:
                    message = json.loads(line)
                except ValueError:
                    message = {}
                request_id = message.get("id")
                if isinstance(request_id, str) and request_id.startswith("jarvis-steer-") and "method" not in message:
                    with self.pending_lock:
                        waiting = self.pending.get(request_id)
                        if waiting is not None:
                            waiting.put_nowait(message)
                    continue
            sys.stdout.buffer.write(line)
            sys.stdout.buffer.flush()

    def steer(self, request):
        if not isinstance(request, dict) or not isinstance(request.get("text"), str):
            return "invalid"
        text = request["text"].strip()
        if not text or len(text) > 500:
            return "invalid"
        try:
            turn_id = str(UUID(request.get("turnId", "")))
        except (AttributeError, TypeError, ValueError):
            return "invalid"
        thread_id = str(UUID(self.marker.read_text(encoding="utf-8").strip()))
        request_id = f"jarvis-steer-{uuid4()}"
        waiting = Queue(maxsize=1)
        with self.pending_lock:
            self.pending[request_id] = waiting
        try:
            message = {"id": request_id, "method": "turn/steer", "params": {
                "threadId": thread_id, "expectedTurnId": turn_id, "clientUserMessageId": str(uuid4()),
                "input": [{"type": "text", "text": text, "text_elements": []}],
            }}
            self.send(json.dumps(message, ensure_ascii=False).encode("utf-8") + b"\n")
            response = waiting.get(timeout=8)
            if response.get("result", {}).get("turnId") == turn_id:
                return "accepted"
            return "rejected" if "error" in response else "unknown"
        except Empty:
            return "unknown"
        finally:
            with self.pending_lock:
                self.pending.pop(request_id, None)

    def interrupt(self, request):
        try:
            turn_id = str(UUID(request.get("turnId", "")))
        except (AttributeError, TypeError, ValueError):
            return "invalid"
        thread_id = str(UUID(self.marker.read_text(encoding="utf-8").strip()))
        request_id = f"jarvis-steer-stop-{uuid4()}"
        waiting = Queue(maxsize=1)
        with self.pending_lock:
            self.pending[request_id] = waiting
        try:
            message = {"id": request_id, "method": "turn/interrupt",
                       "params": {"threadId": thread_id, "turnId": turn_id}}
            self.send(json.dumps(message, ensure_ascii=False).encode("utf-8") + b"\n")
            response = waiting.get(timeout=8)
            return "rejected" if "error" in response else "accepted"
        except Empty:
            return "unknown"
        finally:
            with self.pending_lock:
                self.pending.pop(request_id, None)

    def local_requests(self, pipe_server):
        while True:
            try:
                with pipe_server.accept() as pipe:
                    if not pipe.poll(3):
                        continue
                    request = json.loads(pipe.recv_bytes(MAX_REQUEST))
                    if request == {"probe": True}:
                        result = "ready"
                    elif isinstance(request, dict) and request.get("action") == "interrupt":
                        result = self.interrupt(request)
                    else:
                        result = self.steer(request)
                    pipe.send_bytes(result.encode("ascii"))
            except (AuthenticationError, OSError, EOFError, ValueError):
                continue


def run(arguments, address=PIPE, key_file=KEY, marker=ROOT / "work-conversation.id"):
    core = subprocess.Popen(arguments, stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    relay = DesktopRelay(core, marker)
    server = None
    try:
        try:
            server = Listener(address, family="AF_PIPE", authkey=key_file.read_bytes())
            Thread(target=relay.local_requests, args=(server,), daemon=True).start()
        except OSError as error:
            print(f"Jarvis relay unavailable: {error}", file=sys.stderr, flush=True)
        Thread(target=relay.desktop_input, daemon=True).start()
        relay.core_output()
    finally:
        if server is not None:
            server.close()
        if core.poll() is None:
            core.terminate()
        core.wait(timeout=8)
    return core.returncode


if __name__ == "__main__":
    raise SystemExit(run(sys.argv[1:]))
