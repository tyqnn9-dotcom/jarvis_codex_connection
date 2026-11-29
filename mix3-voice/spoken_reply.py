import re


VOICE_INSTRUCTION = (
    "这是贾维斯语音会话。按正常方式给出完整文字回复，保留有用的链接和细节。"
    "在最终回复末尾另起一行，加一个 Markdown 隐藏注释："
    "<!-- MIX3_SPEECH: 这里写自然的中文口播 -->。"
    "在注释里只写一两句，最好不超过 65 个字，先说实际结果或需要用户做什么。"
    "网址、链接标记、文件路径、代码和引用放在正文里，口播只在有必要时提醒用户看文字。"
)

SPEECH_COMMENT = re.compile(r"<!--\s*MIX3_SPEECH\s*[:：]\s*(.*?)\s*-->", re.IGNORECASE | re.DOTALL)
MARKDOWN_LINK = re.compile(
    r"!?\[((?:[^\[\]\n]|\[[^\]\n]*\])*)\]"
    r"\(\s*(?:<[^>\n]*>|(?:[^()\n]|\((?:[^()\n]|\([^()\n]*\))*\))*)\)"
)
REFERENCE_DEFINITION = re.compile(r"(?m)^\s{0,3}\[[^\]\n]+\]:[^\n]*")
REFERENCE_LINK = re.compile(r"!?\[([^\]\n]+)\]\[[^\]\n]*\]")
URL = re.compile(
    r"(?:[a-z][a-z0-9+.-]*://|mailto:|www\.)[^\s<>。，、；：！？「」『』【】（）]+",
    re.IGNORECASE,
)
DOMAIN = re.compile(
    r"(?<![a-z0-9_.@-])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+"
    r"(?:com|net|org|dev|cn|io|app|ai|edu|gov|co|me|info|uk|jp)"
    r"(?![a-z0-9-])(?::\d{1,5})?(?:[/?#][^\s<>。，、；：！？「」『』【】（）]*)?",
    re.IGNORECASE,
)
IP_ADDRESS = re.compile(
    r"(?<![a-zA-Z0-9_.])(?:\d{1,3}\.){3}\d{1,3}(?![a-zA-Z0-9_.])(?::\d{1,5})?"
    r"(?:[/?#][^\s<>。，、；：！？「」『』【】（）]*)?"
)
FILE_PATH = re.compile(
    r"(?:[A-Za-z]:[\\/]|/(?:Users|home|mnt|tmp|workspace)/)[^\s<>。，、；：！？「」『』【】（）]+"
)
FENCED_CODE = re.compile(r"(?m)^\s*(?:```[\s\S]*?(?:^```[^\n]*|\Z)|~~~[\s\S]*?(?:^~~~[^\n]*|\Z))")
LIST_PREFIX = re.compile(r"(?m)^\s*(?:#{1,6}\s+|[-+*>]\s+|\d+[.)]\s+)")
SENTENCE = re.compile(r"[^。！？!?；;\n]+[。！？!?；;]?")


def split_reply(text):
    """Return the written reply and, when supplied, its dedicated narration."""
    matches = SPEECH_COMMENT.findall(text)
    written = SPEECH_COMMENT.sub("", text)
    written = re.sub(r"<!--\s*MIX3_SPEECH\s*[:：][\s\S]*\Z", "", written, flags=re.IGNORECASE)
    return written.strip(), matches[-1].strip() if matches else ""


def clean_speech(text):
    text = FENCED_CODE.sub("", text)
    text = re.sub(r"<!--.*?(?:-->|\Z)", "", text, flags=re.DOTALL)
    text = REFERENCE_DEFINITION.sub("", text)
    text = MARKDOWN_LINK.sub(r"\1", text)
    text = REFERENCE_LINK.sub(r"\1", text)
    text = URL.sub("", text)
    text = DOMAIN.sub("", text)
    text = IP_ADDRESS.sub("", text)
    text = FILE_PATH.sub("", text)
    text = re.sub(r"<[/!]?[a-z][^>\n]*>|<>", "", text, flags=re.IGNORECASE)
    text = LIST_PREFIX.sub("", text)
    text = re.sub(r"\[\^[^\]\n]+\]|\(\s*\)|（\s*）", "", text)
    text = re.sub(r"[`*_~#|\[\]{}<>]+", "", text)
    return re.sub(r"[ \t]+", " ", text).strip()


def brief_speech(text, *, limit=80, sentences=2):
    cleaned = clean_speech(text)
    picked = []
    available = limit
    for part in SENTENCE.findall(cleaned):
        part = part.strip(" \t，、：:。.")
        if not any(letter.isalnum() for letter in part):
            continue
        if len(part) + 1 > available:
            if not picked:
                cut = max(part.rfind(separator, 0, available) for separator in "，、 ")
                picked.append(part[:cut if cut >= available // 2 else available - 1].rstrip() + "。")
            break
        end = "" if part.endswith(("！", "？", "!", "?", "；", ";")) else "。"
        picked.append(part + end)
        available -= len(picked[-1])
        if len(picked) == sentences:
            break
    return "".join(picked)


def final_speech(text):
    written, voiced = split_reply(text)
    return brief_speech(voiced) or brief_speech(written) or "请查看文字回复。"
