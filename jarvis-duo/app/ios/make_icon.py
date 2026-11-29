"""Render the pixel robot app icon as PNGs (no third-party imaging libraries)."""
import struct
import sys
import zlib
from pathlib import Path

ROBOT = [
    ".......yy.......", "........k.......", "..kkkkkkkkkkkk..", ".kssssssssssssk.", ".ksddddddddddsk.",
    ".ksdccddddccdsk.", ".ksdccddddccdsk.", ".ksddddddddddsk.", ".ksddpddddpddsk.", ".ksdddppppdddsk.",
    ".ksddddddddddsk.", ".kssssssssssssk.", "..kkkkkkkkkkkk..", "....kssssssk....", "...kkkkkkkkkk...",
]
PAL = {"k": (11, 10, 20), "s": (216, 207, 240), "d": (27, 42, 74), "c": (94, 242, 224), "p": (255, 94, 138), "y": (255, 201, 77)}
BG = (22, 19, 41)
GRID = 24  # robot (16x15) centred on a 24x24 pixel grid


def render(size):
    px = [[BG] * GRID for _ in range(GRID)]
    for y in range(GRID):
        for x in range(GRID):
            if (x + y) % 6 == 0:
                px[y][x] = (32, 28, 60)
    ox, oy = 4, 5
    for y, row in enumerate(ROBOT):
        for x, ch in enumerate(row):
            if ch in PAL:
                px[oy + y][ox + x] = PAL[ch]
    raw = bytearray()
    for Y in range(size):
        raw.append(0)
        gy = Y * GRID // size
        for X in range(size):
            raw.extend(px[gy][X * GRID // size])
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b""))


def main(out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    for name, size in (("AppIcon60x60@2x.png", 120), ("AppIcon60x60@3x.png", 180), ("icon-1024.png", 1024)):
        (out / name).write_bytes(render(size))
    print("icons ->", out)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
