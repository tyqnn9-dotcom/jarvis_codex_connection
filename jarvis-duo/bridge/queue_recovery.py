"""Wake already queued Duo turns when the desktop does not pick them up."""

from contextlib import closing
import json
from pathlib import Path
from queue import Empty
import sqlite3
import subprocess
from threading import Thread
from time import monotonic, time
from uuid import UUID

from codex_voice import ConversationError, VoiceConversation
from spoken_reply import VOICE_INSTRUCTION


QUEUE_GRACE = 12
RETRY_DELAY = 30
IDLE_RELEASE = 12
ROLLOUT_TAIL = 512 * 1024
TURN_START = {"task_started", "turn_started"}
TURN_END = {"task_complete", "turn_completed", "turn_aborted"}


def read_pending(db, marker, voice_thread=None):
    if not db.is_file():
        return {}
    with closing(sqlite3.connect(db.as_uri() + "?mode=ro", uri=True, timeout=2)) as connection:
        rows = connection.execute(
            "SELECT thread_id, min(created_at_ms) FROM queued_items "
            "WHERE instr(payload_json, ?) > 0 "
            "OR (thread_id = ? AND instr(payload_json, ?) > 0) GROUP BY thread_id",
            (marker, voice_thread, VOICE_INSTRUCTION),
        ).fetchall()
    return dict(rows)


def thread_location(db, thread_id, voice_thread=None, voice_workspace=None):
    try:
        if str(UUID(thread_id)) != thread_id:
            return None
    except ValueError:
        return None
    with closing(sqlite3.connect(db.as_uri() + "?mode=ro", uri=True, timeout=2)) as connection:
        row = connection.execute(
            "SELECT cwd, rollout_path, thread_source FROM threads WHERE id = ? AND archived = 0",
            (thread_id,),
        ).fetchone()
    if not row:
        return None
    cwd, rollout, source = row
    if source == "guardian_review":
        return None
    if source == "agent_created_thread":
        if thread_id != voice_thread or not cwd or voice_workspace is None:
            return None
        try:
            if not Path(cwd).samefile(voice_workspace):
                return None
        except OSError:
            return None
    return cwd, rollout


def rollout_busy(path):
    """The read-only app-server can label another process's live turn interrupted."""
    with path.open("rb") as file:
        start = max(0, file.seek(0, 2) - ROLLOUT_TAIL)
        file.seek(start)
        if start:
            file.readline()
        for line in reversed(file.read().splitlines()):
            if b'"event_msg"' not in line:
                continue
            try:
                event = json.loads(line)
            except ValueError:
                continue
            if event.get("type") == "event_msg":
                name = event.get("payload", {}).get("type")
                if name in TURN_START:
                    return True
                if name in TURN_END:
                    return False
    # A truncated tail without a lifecycle marker cannot establish that a turn ended.
    return start > 0


class QueueRecovery:
    def __init__(self, executable, queue_db, state_db, marker, stopped, wake, log,
                 voice_thread_id, voice_workspace):
        self.executable = executable
        self.queue_db = queue_db
        self.state_db = state_db
        self.marker = marker
        self.stopped = stopped
        self.wake = wake
        self.log = log
        self.voice_thread_id = voice_thread_id
        self.voice_workspace = voice_workspace
        self.workers = {}
        self.retry_at = {}

    def run(self):
        while not self.stopped.is_set():
            self.wake.clear()
            try:
                self.scan()
            except (OSError, sqlite3.Error) as error:
                self.log("检查贾维斯队列失败", error)
            self.wake.wait(3)
        for worker in self.workers.values():
            worker.join(timeout=15)

    def scan(self):
        voice_thread = self.voice_thread_id()
        pending = read_pending(self.queue_db, self.marker, voice_thread)
        now = monotonic()
        for thread_id, worker in tuple(self.workers.items()):
            if not worker.is_alive():
                del self.workers[thread_id]
                self.retry_at[thread_id] = now + RETRY_DELAY
        for thread_id in self.retry_at.keys() - pending.keys():
            del self.retry_at[thread_id]
        for thread_id, created in pending.items():
            recently_queued = time() * 1000 - created < QUEUE_GRACE * 1000
            if thread_id in self.workers or now < self.retry_at.get(thread_id, 0) or recently_queued:
                continue
            location = thread_location(self.state_db, thread_id, voice_thread, self.voice_workspace)
            if not location or not all(location):
                continue
            cwd, path = map(Path, location)
            if not cwd.is_dir() or not path.is_file() or rollout_busy(path):
                continue
            worker = Thread(target=self.resume, args=(thread_id, cwd, path), name="duo-queue-turn", daemon=True)
            self.workers[thread_id] = worker
            worker.start()

    def resume(self, thread_id, cwd, path):
        # Keep the same app-server connection alive for the last turn's completion.
        # Never submit another prompt: the existing item is claimed by Codex itself.
        try:
            with VoiceConversation(self.executable, cwd, None) as connection:
                connection._start()
                pending = read_pending(self.queue_db, self.marker, self.voice_thread_id())
                if self.stopped.is_set() or thread_id not in pending or rollout_busy(path):
                    return
                connection._request("thread/resume", {"threadId": thread_id, "excludeTurns": True})
                self.log("已恢复贾维斯队列", thread_id)
                self.wait_for_idle(connection, thread_id, path)
        except (ConversationError, OSError, sqlite3.Error, subprocess.SubprocessError) as error:
            self.log("恢复贾维斯队列失败", thread_id, error)

    def wait_for_idle(self, connection, thread_id, path):
        idle_at = None
        no_progress_at = None
        running = False
        while not self.stopped.is_set():
            try:
                event = connection.messages.get(timeout=2)
            except Empty:
                event = {}
            if isinstance(event, Exception):
                raise event
            method = event.get("method")
            if method == "turn/started":
                running = True
            elif method == "turn/completed":
                running = False
            if event:
                continue
            now = monotonic()
            busy = running or rollout_busy(path)
            pending = thread_id in read_pending(self.queue_db, self.marker, self.voice_thread_id())
            if busy:
                idle_at = no_progress_at = None
            elif pending:
                idle_at = None
                if no_progress_at is None:
                    no_progress_at = now
                elif now - no_progress_at >= RETRY_DELAY:
                    self.log("恢复后仍未取走任务，将重试", thread_id)
                    return
            else:
                no_progress_at = None
                if idle_at is None:
                    idle_at = now
                elif now - idle_at >= IDLE_RELEASE:
                    return
