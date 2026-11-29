"""Push a cartridge card to the JARVIS // DUO bridge (localhost only)."""
import argparse
import json
import sys
import time
import urllib.error
import urllib.request

BRIDGE = "http://127.0.0.1:8764/api/local/cards/push"


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--title", required=True)
    p.add_argument("--prompt", required=True)
    p.add_argument("--sub", default="")
    p.add_argument("--icon", default="star")
    p.add_argument("--color", default="#9b6bff")
    p.add_argument("--fill", action="store_true")
    p.add_argument("--ttl-hours", type=float)
    p.add_argument("--id")
    a = p.parse_args()
    card = {"title": a.title, "prompt": a.prompt, "sub": a.sub, "icon": a.icon, "color": a.color,
            "fill": a.fill, "source": "jarvis"}
    if a.id:
        card["id"] = a.id
    if a.ttl_hours:
        card["expires"] = int(time.time() + a.ttl_hours * 3600)
    req = urllib.request.Request(BRIDGE, data=json.dumps(card, ensure_ascii=False).encode("utf-8"),
                                 headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            print(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        print(json.dumps({"ok": False, "error": e.read().decode("utf-8", "replace")}, ensure_ascii=False))
        sys.exit(1)
    except OSError as e:
        print(json.dumps({"ok": False, "error": f"连不上 Duo 桥接服务：{e}"}, ensure_ascii=False))
        sys.exit(1)


if __name__ == "__main__":
    main()
