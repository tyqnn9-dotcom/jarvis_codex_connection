"""Build the Duo pinyin dictionary from AOSP PinyinIME's rawdict (Apache-2.0).

Output format (dict/pinyin.txt): one line per pinyin key (syllables concatenated, no tones),
``key<TAB>word word word`` with words ordered by frequency (highest first).
"""
import base64
from collections import defaultdict
from pathlib import Path
import urllib.request

OUT = Path(__file__).resolve().parents[1] / "www" / "dict" / "pinyin.txt"
URLS = [
    "https://android.googlesource.com/platform/packages/inputmethods/PinyinIME/+/refs/heads/main/jni/data/rawdict_utf16_65105_freq.txt?format=TEXT",
    "https://android.googlesource.com/platform/packages/inputmethods/PinyinIME/+/refs/heads/master/jni/data/rawdict_utf16_65105_freq.txt?format=TEXT",
]


def fetch():
    for url in URLS:
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return base64.b64decode(r.read())
        except OSError as error:
            print("failed", url, error)
    raise SystemExit("cannot download rawdict")


def main():
    raw = fetch().decode("utf-16")
    table = defaultdict(list)
    for line in raw.splitlines():
        parts = line.split()
        if len(parts) < 4:
            continue
        word, freq, _flag, *syllables = parts
        if len(syllables) != len(word):
            continue
        key = "".join(syllables).lower().replace("ü", "v")
        table[key].append((float(freq), word))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", encoding="utf-8", newline="\n") as out:
        for key in sorted(table):
            words = [w for _, w in sorted(table[key], key=lambda x: -x[0])]
            seen = []
            for w in words:
                if w not in seen:
                    seen.append(w)
            out.write(f"{key}\t{' '.join(seen[:60])}\n")
    print("keys", len(table), "bytes", OUT.stat().st_size)


if __name__ == "__main__":
    main()
