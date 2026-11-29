"""Extract tablet reply cards from explicit Markdown links."""

import base64
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit


LINK = re.compile(
    r'(?P<image>!)?\[(?P<label>[^\]\n]*)\]\(\s*(?:<(?P<angle>[^>\n]+)>|(?P<url>[^)\s]+))\s*\)'
    r'|(?P<bare>https?://[^\s<>\])，。；、！？]+)'
)
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
MAX_IMAGE = 4 * 1024 * 1024
SIGNATURES = (b"\x89PNG\r\n\x1a\n", b"\xff\xd8\xff", b"GIF87a", b"GIF89a", b"BM")


def local_image(target):
    path = Path(unquote(target))
    if not path.is_absolute() or path.drive.startswith("\\\\") or path.suffix.lower() not in IMAGE_EXTENSIONS:
        return ""
    try:
        with path.open("rb") as source:
            data = source.read(MAX_IMAGE + 1)
    except (OSError, ValueError):
        return ""
    webp = data.startswith(b"RIFF") and data[8:12] == b"WEBP"
    if len(data) > MAX_IMAGE or not (data.startswith(SIGNATURES) or webp):
        return ""
    return base64.b64encode(data).decode("ascii")


def tablet_reply(text):
    cards, seen = [], set()
    budget = MAX_IMAGE * 4 // 3

    def replace(match):
        nonlocal budget
        raw = match.group("bare") or match.group("angle") or match.group("url")
        target = raw.rstrip("，。；、！？，.!;:") if match.group("bare") else raw.strip()
        tail = raw[len(target):] if match.group("bare") else ""
        label = (match.group("label") or "").strip()
        if target in seen:
            return label + tail
        if len(cards) >= 8:
            return match.group()
        try:
            address = urlsplit(target)
            is_web = address.scheme in {"http", "https"} and bool(address.hostname)
        except ValueError:
            return match.group()
        if is_web and len(target) <= 2048:
            image = bool(match.group("image")) or Path(address.path).suffix.lower() in IMAGE_EXTENSIONS
            cards.append({"title": (label or ("图片" if image else address.hostname))[:180],
                          "url": target, "kind": "image" if image else "web"})
        elif match.group("image"):
            data = local_image(target) if budget else ""
            if not data or len(data) > budget:
                return label or "查看电脑端图片"
            budget -= len(data)
            cards.append({"title": (label or "图片")[:180], "data": data, "kind": "image"})
        else:
            return match.group()
        seen.add(target)
        return (label if not match.group("image") else "") + tail

    body = LINK.sub(replace, text[:12000]).strip()
    return {"body": body, "cards": cards}
