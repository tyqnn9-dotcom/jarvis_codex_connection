"""Read, serve, and publish incremental OTA map/species/asset expansions for Jarvis Duo games."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
from tempfile import NamedTemporaryFile

GAME_ID = re.compile(r"[a-z][a-z0-9-]{0,47}\Z")
REL_SEG = re.compile(r"[A-Za-z0-9._-]{1,80}\Z")
MAX_ASSET_BYTES = 15 * 1024 * 1024
MAX_MANIFEST_BYTES = 2 * 1024 * 1024

MIME_BY_EXT = {
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".json": "application/json",
}


def default_store_root() -> Path:
    return Path(os.environ["LOCALAPPDATA"]) / "JarvisDuo" / "game-assets"


def safe_rel_path(rel: str) -> str | None:
    if not isinstance(rel, str) or not rel or len(rel) > 180:
        return None
    if rel.startswith("/") or rel.endswith("/") or "\\" in rel or ".." in rel or "//" in rel:
        return None
    parts = rel.split("/")
    if not 1 <= len(parts) <= 3:
        return None
    for seg in parts:
        if seg in (".", "..") or not REL_SEG.fullmatch(seg):
            return None
    ext = Path(parts[-1]).suffix.lower()
    if ext not in MIME_BY_EXT:
        return None
    return "/".join(parts)


def load_manifest(root_dir: Path, game_id: str) -> dict | None:
    if not GAME_ID.fullmatch(game_id):
        return None
    empty = {"game": game_id, "version": 0, "maps": [], "species": [], "audio": {}, "files": {}}
    path = root_dir / game_id / "manifest.json"
    if not path.is_file() or path.is_symlink():
        return empty
    try:
        raw = path.read_bytes()
        if len(raw) > MAX_MANIFEST_BYTES:
            return empty
        data = json.loads(raw)
    except (OSError, ValueError):
        return empty
    if not isinstance(data, dict):
        return empty
    version = data.get("version", 0)
    maps = data.get("maps", [])
    species = data.get("species", [])
    audio = data.get("audio", {})
    files = data.get("files", {})
    if type(version) is not int or version < 0:
        return empty
    if not isinstance(maps, list) or not isinstance(species, list) or not isinstance(audio, dict) or not isinstance(files, dict):
        return empty
    clean_files = {}
    for k, meta in files.items():
        rel = safe_rel_path(k)
        if not rel or not isinstance(meta, dict):
            continue
        sha = meta.get("sha256")
        size = meta.get("bytes")
        if isinstance(sha, str) and len(sha) >= 8 and isinstance(size, int) and 0 < size <= MAX_ASSET_BYTES:
            clean_files[rel] = {"sha256": sha, "bytes": size}
    return {
        "game": game_id,
        "version": version,
        "maps": maps,
        "species": species,
        "audio": audio,
        "files": clean_files,
    }


def load_asset_file(root_dir: Path, game_id: str, rel_path: str) -> tuple[bytes, str] | None:
    if not GAME_ID.fullmatch(game_id):
        return None
    rel = safe_rel_path(rel_path)
    if not rel:
        return None
    game_root = (root_dir / game_id).resolve()
    target = (game_root / rel).resolve()
    try:
        target.relative_to(game_root)
    except ValueError:
        return None
    if not target.is_file() or target.is_symlink():
        return None
    try:
        size = target.stat().st_size
        if size <= 0 or size > MAX_ASSET_BYTES:
            return None
        data = target.read_bytes()
    except OSError:
        return None
    mime = MIME_BY_EXT.get(target.suffix.lower(), "application/octet-stream")
    return data, mime


def _sha256_file(path: Path) -> tuple[str, int]:
    h = hashlib.sha256()
    size = 0
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
            size += len(chunk)
    return h.hexdigest(), size


def _atomic_write_json(target: Path, payload: dict) -> None:
    encoded = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=target.parent, suffix=".tmp", delete=False) as tmp:
        staged = Path(tmp.name)
        tmp.write(encoded)
    try:
        staged.replace(target)
    finally:
        staged.unlink(missing_ok=True)


def publish_expansion(
    game_id: str,
    maps_file: Path | None = None,
    species_file: Path | None = None,
    audio_file: Path | None = None,
    assets_dir: Path | None = None,
    replace: bool = False,
    store_root: Path | None = None,
) -> dict:
    """Merge new/updated maps, species, music/SFX config, and binary art/audio files into the local OTA asset store."""
    if not GAME_ID.fullmatch(game_id):
        raise ValueError(f"Invalid game id: {game_id}")
    root = store_root or default_store_root()
    game_dir = root / game_id
    game_dir.mkdir(parents=True, exist_ok=True)

    current = (
        {"game": game_id, "version": 0, "maps": [], "species": [], "audio": {}, "files": {}}
        if replace
        else (load_manifest(root, game_id) or {"game": game_id, "version": 0, "maps": [], "species": [], "audio": {}, "files": {}})
    )
    prev_version = current["version"]

    # Merge maps by unique string id
    maps_by_id = {m["id"]: m for m in current["maps"] if isinstance(m, dict) and isinstance(m.get("id"), str)}
    if maps_file:
        incoming_maps = json.loads(maps_file.read_text(encoding="utf-8"))
        if not isinstance(incoming_maps, list):
            raise ValueError("maps file must contain a JSON array")
        for m in incoming_maps:
            if not isinstance(m, dict) or not isinstance(m.get("id"), str) or not m.get("name"):
                raise ValueError(f"Invalid map entry: {m!r}")
            maps_by_id[m["id"]] = m

    # Merge species by unique integer id
    sp_by_id = {int(s["id"]): s for s in current["species"] if isinstance(s, dict) and "id" in s}
    if species_file:
        incoming_sp = json.loads(species_file.read_text(encoding="utf-8"))
        if not isinstance(incoming_sp, list):
            raise ValueError("species file must contain a JSON array")
        for s in incoming_sp:
            if not isinstance(s, dict) or not isinstance(s.get("id"), int) or not s.get("n"):
                raise ValueError(f"Invalid species entry: {s!r}")
            sp_by_id[int(s["id"])] = s

    # Merge optional music / SFX routing overrides (bgm, bgmVolume, sfx, ambience)
    audio_cfg = dict(current.get("audio") or {})
    if audio_file:
        incoming_audio = json.loads(audio_file.read_text(encoding="utf-8"))
        if not isinstance(incoming_audio, dict):
            raise ValueError("audio file must contain a JSON object")
        for key in ("bgm", "bgmVolume"):
            if key in incoming_audio:
                audio_cfg[key] = incoming_audio[key]
        for subkey in ("sfx", "ambience", "bgmByMap"):
            if isinstance(incoming_audio.get(subkey), dict):
                merged_sub = dict(audio_cfg.get(subkey) or {})
                merged_sub.update(incoming_audio[subkey])
                audio_cfg[subkey] = merged_sub

    # Stage binary asset files
    if assets_dir:
        if not assets_dir.is_dir():
            raise ValueError(f"Assets directory not found: {assets_dir}")
        for src in assets_dir.rglob("*"):
            if not src.is_file():
                continue
            rel = src.relative_to(assets_dir).as_posix()
            if rel == "manifest.json":
                continue
            safe = safe_rel_path(rel)
            if not safe:
                raise ValueError(f"Unsupported asset path or extension: {rel}")
            if src.stat().st_size > MAX_ASSET_BYTES:
                raise ValueError(f"Asset exceeds 15 MiB limit: {rel}")
            dest = game_dir / safe
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dest)

    # Re-index every valid asset file present in game_dir
    files_index = {}
    for f in sorted(game_dir.rglob("*")):
        if not f.is_file():
            continue
        rel = f.relative_to(game_dir).as_posix()
        if rel == "manifest.json":
            continue
        safe = safe_rel_path(rel)
        if not safe:
            continue
        sha, size = _sha256_file(f)
        files_index[safe] = {"sha256": sha, "bytes": size}

    manifest = {
        "game": game_id,
        "version": prev_version + 1,
        "maps": list(maps_by_id.values()),
        "species": [sp_by_id[k] for k in sorted(sp_by_id)],
        "audio": audio_cfg,
        "files": files_index,
    }
    _atomic_write_json(game_dir / "manifest.json", manifest)
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(description="Publish OTA map/species/music/SFX expansions for Jarvis Duo games.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    pub = sub.add_parser("publish", help="Merge maps, species, music/SFX, and/or asset files into the local OTA store")
    pub.add_argument("--game", default="quiet-lake", help="Target game cartridge id (default: quiet-lake)")
    pub.add_argument("--maps", type=Path, help="JSON file containing an array of map definitions")
    pub.add_argument("--species", type=Path, help="JSON file containing an array of species definitions")
    pub.add_argument("--audio", type=Path, help="JSON file with music/SFX overrides (bgm, bgmVolume, bgmByMap, ambience, sfx)")
    pub.add_argument("--assets", type=Path, help="Directory with maps/, fish/, audio/, sprites/ assets to publish")
    pub.add_argument("--replace", action="store_true", help="Replace previous manifest entries instead of merging")

    st = sub.add_parser("status", help="Inspect the currently published OTA expansion manifest")
    st.add_argument("--game", default="quiet-lake")

    args = parser.parse_args()
    if args.cmd == "status":
        m = load_manifest(default_store_root(), args.game)
        print(json.dumps(m, ensure_ascii=False, indent=2))
    elif args.cmd == "publish":
        m = publish_expansion(
            game_id=args.game,
            maps_file=args.maps,
            species_file=args.species,
            audio_file=args.audio,
            assets_dir=args.assets,
            replace=args.replace,
        )
        print(
            f"Published OTA expansion for {m['game']} v{m['version']}: "
            f"{len(m['maps'])} map(s), {len(m['species'])} species, "
            f"{len(m.get('audio') or {})} audio cfg key(s), {len(m['files'])} asset file(s)."
        )


if __name__ == "__main__":
    main()
