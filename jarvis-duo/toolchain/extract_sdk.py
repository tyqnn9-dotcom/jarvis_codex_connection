import stat
import zipfile
from pathlib import PurePosixPath, Path

root = Path(__file__).resolve().parent
want = "iPhoneOS16.5.sdk"
out = root / "sdk"
links = []
n = 0
with zipfile.ZipFile(root / "sdks.zip") as z:
    for info in z.infolist():
        parts = PurePosixPath(info.filename).parts
        if len(parts) < 2 or parts[1] != want:
            continue
        rel = Path(*parts[1:])
        dest = out / rel
        mode = info.external_attr >> 16
        if info.is_dir():
            dest.mkdir(parents=True, exist_ok=True)
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        data = z.read(info)
        if stat.S_ISLNK(mode):
            links.append((dest, data.decode()))
            continue
        dest.write_bytes(data)
        n += 1
# resolve symlinks by copying their targets (Windows-friendly)
for _ in range(3):
    pending = []
    for dest, target in links:
        src = (dest.parent / target).resolve()
        if src.is_file():
            dest.write_bytes(src.read_bytes())
        elif src.is_dir():
            import shutil
            shutil.copytree(src, dest, dirs_exist_ok=True)
        else:
            pending.append((dest, target))
    links = pending
print("files", n, "unresolved links", len(links))
for d, t in links[:10]:
    print(" ", d, "->", t)
