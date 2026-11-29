"""End-to-end: send a harmless Duo instruction into the Jarvis thread and watch it complete."""
import json, time, urllib.request
from pathlib import Path

B = "http://127.0.0.1:8764"
tok = Path(__file__).with_name("token.txt").read_text().strip()


def call(path, data=None):
    req = urllib.request.Request(B + path, data=None if data is None else json.dumps(data).encode(),
                                 headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read())


text = "Duo 链路自检：请只回复一句「DUO 链路正常」，不要使用任何工具。"
busy = [t for t in call("/api/state")["turns"] if t["state"] == "working"]
print("busy before:", len(busy))
print("send:", call("/api/send", {"text": text}))
t0 = time.time()
seen = None
while time.time() - t0 < 240:
    turns = call("/api/state")["turns"]
    mine = next((t for t in turns if t["user"].strip() == text), None)
    if mine and (seen is None or mine["state"] != seen):
        seen = mine["state"]
        print(f"{time.time()-t0:5.1f}s", mine["id"], mine["state"], mine["source"], repr(mine["reply"][:60]))
    if mine and mine["state"] != "working":
        break
    time.sleep(1.5)
print("interrupt probe (finished turn):", call("/api/interrupt", {"turnId": mine["id"] if mine else "00000000-0000-0000-0000-000000000000"}))
