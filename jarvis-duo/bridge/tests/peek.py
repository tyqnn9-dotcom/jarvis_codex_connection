import json, sys, urllib.request
from pathlib import Path
tok = Path(__file__).with_name("token.txt").read_text().strip()
req = urllib.request.Request("http://127.0.0.1:8764/api/state", headers={"Authorization": "Bearer " + tok})
st = json.loads(urllib.request.urlopen(req).read())
for t in st["turns"][:5]:
    print(t["id"], t["state"], t["source"], repr(t["user"][:30]), "steps", len(t["steps"]), "reply", repr(t["reply"][:40]), "err", t["error"][:80])
sys.path.insert(0, str(P(__file__).resolve().parents[3] / "mix3-voice"))
from mix3_connection import ROOT, WORK_PROJECT
from codex_voice import VoiceConversation
import os
from pathlib import Path as P
exe = sorted((P(os.environ["LOCALAPPDATA"]) / "OpenAI" / "Codex" / "bin").glob("*/codex.exe"), key=lambda p: p.stat().st_mtime)[-1]
c = VoiceConversation(str(exe), WORK_PROJECT, ROOT / "work-conversation.id")
c.prepare()
raw = c._request("thread/turns/list", {"threadId": c.thread_id, "itemsView": "full", "limit": 3, "sortDirection": "desc"})["data"]
for t in raw:
    print(t["id"], t.get("status"), t.get("error"), t.get("startedAt"), t.get("completedAt"), [i["type"] + ":" + str(i.get("phase") or i.get("status") or "") for i in t["items"]][-6:])
c.close()
