import json, sys, time, urllib.request, wave
from pathlib import Path

B = "http://127.0.0.1:8764"


def call(path, data=None, token=None, method=None, raw=None):
    headers = {}
    body = None
    if data is not None:
        body = json.dumps(data).encode()
        headers["Content-Type"] = "application/json"
    if raw is not None:
        body = raw
        headers["Content-Type"] = "application/octet-stream"
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(B + path, data=body, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())


code = call("/api/local/paircode")["code"]
tok = call("/api/pair", {"code": code, "name": "selftest"})["token"]
Path(__file__).with_name("token.txt").write_text(tok)
st = call("/api/state", token=tok)
print("thread", st["thread"], "relay", st["relay"], "err", st["error"])
print("quota", st["quota"])
print("turns", len(st["turns"]))
for t in st["turns"][:3]:
    print(" -", t["state"], t["source"], t["user"][:40], "| steps", len(t["steps"]), "| reply", t["reply"][:60].replace("\n", " "), "| cards", len(t["cards"]))
print("cards", [c["title"] for c in st["cards"]])
print("threads", [(x["title"][:16], x["enabled"]) for x in call("/api/threads", token=tok)][:6])
wavs = sorted((Path(__file__).resolve().parents[3] / "mix3-voice/models/sherpa-onnx-streaming-zipformer-small-bilingual-zh-en-2023-02-16/test_wavs").glob("*.wav"))
for w in wavs[:2]:
    with wave.open(str(w)) as f:
        pcm = f.readframes(f.getnframes())
        print(w.name, f.getframerate(), f.getnchannels(), f.getsampwidth())
    print("stt", call("/api/stt", raw=pcm, token=tok))
try:
    call("/api/state")
except Exception as e:
    print("no-token ->", e)
