"""Read and publish locally managed game cartridges."""

import argparse
import json
import os
from pathlib import Path
import re
from tempfile import NamedTemporaryFile


ID = re.compile(r"[a-z][a-z0-9-]{0,47}\Z")
MAX_SOURCE = 262144
MAX_FILE = 2 * MAX_SOURCE
CATALOG_LIMIT = 48
SELECTION_MARK = "/* duo-no-selection */"
SELECTION_CSS = """
html, body, body * {
    -webkit-touch-callout: none !important;
    -webkit-user-select: none !important;
    user-select: none !important;
}
"""
SELECTION_JS = """
(() => {
  const block = event => event.preventDefault();
  for (const type of ['contextmenu', 'selectstart', 'copy', 'cut']) {
    document.addEventListener(type, block, true);
  }
  document.addEventListener('selectionchange', () => {
    const selection = document.getSelection();
    if (selection && !selection.isCollapsed) selection.removeAllRanges();
  });
  const composing = new WeakSet();
  document.addEventListener('compositionstart', event => composing.add(event.target), true);
  document.addEventListener('compositionend', event => composing.delete(event.target), true);
  document.addEventListener('select', event => {
    const field = event.target;
    if (composing.has(field) || typeof field.selectionStart !== 'number' ||
        field.selectionStart === field.selectionEnd) return;
    field.setSelectionRange(field.selectionEnd, field.selectionEnd);
  }, true);
})();
"""


def load_cartridge(directory, cartridge_id):
    if not ID.fullmatch(cartridge_id):
        return None
    path = directory / f"{cartridge_id}.json"
    try:
        if not path.is_file() or path.is_symlink():
            return None
        with path.open("rb") as stream:
            raw = stream.read(MAX_FILE + 1)
        if len(raw) > MAX_FILE:
            return None
        item = json.loads(raw)
    except (OSError, ValueError, RecursionError):
        return None
    if not isinstance(item, dict):
        return None
    title, version, js, css = (item.get(field) for field in ("title", "version", "js", "css"))
    if item.get("id") != cartridge_id or not isinstance(title, str) or not 0 < len(title) <= 40:
        return None
    if type(version) is not int or not 0 < version < 2**53:
        return None
    if not isinstance(js, str) or not js or not isinstance(css, str) or len(js) + len(css) > MAX_SOURCE:
        return None
    if "</script" in js.lower() or "</style" in css.lower():
        return None
    cover_camera = item.get("coverCamera", False)
    if type(cover_camera) is not bool:
        return None
    half_fold = item.get("halfFold", False)
    if type(half_fold) is not bool:
        return None
    cartridge = dict(id=cartridge_id, title=title, version=version, js=js, css=css)
    if cover_camera:
        cartridge["coverCamera"] = True
    if half_fold:
        cartridge["halfFold"] = True
    return cartridge


def list_cartridges(directory):
    if not directory.is_dir():
        return []
    items = []
    for path in sorted(directory.glob("*.json")):
        item = load_cartridge(directory, path.stem)
        if item:
            entry = {field: item[field] for field in ("id", "title", "version")}
            if item.get("halfFold"):
                entry["halfFold"] = True
            items.append(entry)
            if len(items) == CATALOG_LIMIT:
                break
    return items


def apply_selection_policy(item):
    for field, suffix in (("css", SELECTION_CSS), ("js", SELECTION_JS)):
        # Repackaging a previously published file should not duplicate handlers.
        ending = "\n" + SELECTION_MARK + "\n" + suffix
        if not item[field].endswith(ending):
            item[field] += ending


def main():
    parser = argparse.ArgumentParser(description="Publish a trusted game cartridge to the local Duo bridge.")
    parser.add_argument("package", type=Path, help="JSON package containing id, title, version, js and css")
    args = parser.parse_args()
    item = load_cartridge(args.package.parent, args.package.stem)
    if args.package.suffix != ".json" or not item:
        parser.error("Invalid cartridge. File name must match the id and end with .json.")
    apply_selection_policy(item)
    if len(item["js"]) + len(item["css"]) > MAX_SOURCE:
        parser.error("Cartridge source exceeds the limit after applying the touch policy.")
    encoded = json.dumps(item, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if len(encoded) > MAX_FILE:
        parser.error("Cartridge package exceeds the file size limit.")
    directory = Path(os.environ["LOCALAPPDATA"]) / "JarvisDuo" / "game-cartridges"
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / args.package.name
    current = load_cartridge(directory, item["id"])
    if current and current["version"] >= item["version"]:
        parser.error("The published version must increase.")
    with NamedTemporaryFile(dir=directory, suffix=".tmp", delete=False) as stream:
        staged = Path(stream.name)
        try:
            stream.write(encoded)
        except Exception:
            stream.close()
            staged.unlink(missing_ok=True)
            raise
    try:
        staged.replace(target)
    finally:
        staged.unlink(missing_ok=True)
    print(target)


if __name__ == "__main__":
    main()
