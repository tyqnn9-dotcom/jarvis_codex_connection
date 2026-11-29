import json
from pathlib import Path
import os
import time

ROOT = Path(__file__).resolve().parent
HEARTBEAT = ROOT / "listener-health.json"
HALT = ROOT / "watchdog-stopped.json"


def record(file, payload):
    temporary = file.with_name(f"{file.name}.{os.getpid()}.tmp")
    try:
        temporary.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        temporary.replace(file)
    finally:
        temporary.unlink(missing_ok=True)


def read(file):
    try:
        return json.loads(file.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def observed_frames(source, serial, port, heartbeat=HEARTBEAT):
    last = float("-inf")
    pid = os.getpid()
    try:
        for frame in source:
            now = time.monotonic()
            if now - last >= 8:
                try:
                    record(heartbeat, {"pid": pid, "serial": serial, "port": port, "updated": time.time()})
                    last = now
                except OSError:
                    pass
            yield frame
    finally:
        if read(heartbeat).get("pid") == pid:
            heartbeat.unlink(missing_ok=True)
