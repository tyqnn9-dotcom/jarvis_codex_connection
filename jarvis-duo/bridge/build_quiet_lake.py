"""Assemble the built-in cartridge and the package consumed by game_cartridges.py."""

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from game_cartridges import MAX_SOURCE, apply_selection_policy, load_cartridge


GAMES = Path(__file__).resolve().parents[1] / "app" / "www" / "games"


def compact_js(source, *, locals_only=False):
    """Strip JS whitespace with a parser so embedded GLSL and templates stay intact."""
    executable = shutil.which("esbuild")
    if not executable:
        cached = Path(tempfile.gettempdir()) / "jarvis-duo-esbuild" / "package" / "esbuild.exe"
        # Only trust the pinned @esbuild/win32-x64 0.25.12 binary in the temp cache.
        checksum = "cae1bbc86f4df800b01d99e28aea0a154b02243de6797e98f48a9b88a64a7be0"
        if not cached.is_file() or hashlib.sha256(cached.read_bytes()).hexdigest() != checksum:
            raise SystemExit("Install esbuild on PATH with npm install -g esbuild@0.25.12")
        executable = str(cached)
    result = subprocess.run(
        [executable, *(["--minify-identifiers", "--minify-syntax"] if locals_only else []),
         "--minify-whitespace", "--legal-comments=none", "--charset=utf8"],
        input=source, stdout=subprocess.PIPE, encoding="utf-8", check=True,
    )
    return "/* duo-half-fold */\n" + result.stdout


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", required=True, type=int)
    parser.add_argument("--output", required=True, type=Path, help="Directory for the OTA package")
    args = parser.parse_args()

    source = (GAMES / "quiet-lake.js").read_text(encoding="utf-8")
    pixel = "\n".join(
        (GAMES / "quiet-lake-data" / name).read_text(encoding="utf-8-sig")
        for name in ("pixel-fish.js", "pixel-boat.js", "pixel-sail.js", "pixel-world.js", "live-water.js")
    )
    entry = "\nbootQuietLake(MAPS,SPECIES);"
    if source.count(entry) != 1:
        parser.error("Could not locate the cartridge entry point.")
    # Compact renderer locals separately. Keep cross-module names and the
    # main loop stable so exported cartridge hooks remain inspectable.
    start = source.index("function createWaterFX()")
    end = source.index("function bootQuietLake(")
    source = source[:start] + compact_js(source[start:end], locals_only=True) + source[end:]
    source = source.replace(entry, "\n" + compact_js(pixel, locals_only=True) + entry)
    css = (GAMES / "quiet-lake.css").read_text(encoding="utf-8")
    css = re.sub(r"/\*[^*]*\*+(?:[^/*][^*]*\*+)*/", "", css)
    css = "\n".join(line.strip() for line in css.splitlines() if line.strip())
    package = dict(
        id="quiet-lake",
        title="静湖垂钓",
        version=args.version,
        halfFold=True,
        js=compact_js(source),
        css=css,
    )
    apply_selection_policy(package)
    if len(package["js"]) + len(package["css"]) > MAX_SOURCE:
        parser.error("Cartridge exceeds the bridge source size limit.")
    encoded = json.dumps(package, ensure_ascii=False, separators=(",", ":"))
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "quiet-lake.json").write_text(encoded, encoding="utf-8")
    if not load_cartridge(args.output, "quiet-lake"):
        parser.error("The bridge cannot load the generated package.")
    (GAMES / "quiet-lake-builtin.js").write_text(
        f"window.duoQuietLakeCartridge = {encoded};\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()
