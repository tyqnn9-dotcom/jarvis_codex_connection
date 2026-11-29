import sys
import tarfile
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / "llvm.tar.xz"
want_bin = {"clang.exe", "lld.exe", "ld64.lld.exe", "llvm-ar.exe", "llvm-lipo.exe", "llvm-otool.exe", "llvm-objdump.exe"}
out = root / "llvm"
n = 0
with tarfile.open(src, "r|xz") as tar:
    for m in tar:
        parts = m.name.split("/")
        if len(parts) < 3:
            continue
        rel = "/".join(parts[1:])
        keep = (parts[1] == "bin" and parts[-1] in want_bin) or rel.startswith("lib/clang/")
        if not keep or not (m.isfile() or m.issym() or m.islnk()):
            continue
        m.name = rel
        tar.extract(m, out, filter="data") if sys.version_info >= (3, 12) else tar.extract(m, out)
        n += 1
print("extracted", n)
for p in sorted((out / "bin").glob("*")):
    print(p.name, p.stat().st_size)
