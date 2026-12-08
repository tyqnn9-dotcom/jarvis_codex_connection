"""Pack 33 opening poses followed by seven full-open flutter poses."""

import argparse
from pathlib import Path


def pack(frames, output):
    from PIL import Image

    with Image.open(frames / "00.png") as first:
        size = first.size
    images = []
    bounds = []
    for index in range(40):
        with Image.open(frames / f"{index:02}.png") as source:
            if source.size != size:
                raise ValueError("All poses must use the same camera and image dimensions")
            image = source.convert("RGBA")
            images.append(image)
            if box := image.getchannel("A").getbbox():
                bounds.append(box)
    if not bounds:
        raise ValueError("The frames are empty")
    x0, y0 = (min(b[i] for b in bounds) for i in (0, 1))
    x1, y1 = (max(b[i] for b in bounds) for i in (2, 3))
    crop = (max(0, x0 - 3), max(0, y0 - 3), min(size[0], x1 + 3), min(size[1], y1 + 3))
    scale = min(496 / (crop[2] - crop[0]), 408 / (crop[3] - crop[1]))
    tile = (max(1, round((crop[2] - crop[0]) * scale)), max(1, round((crop[3] - crop[1]) * scale)))
    atlas = Image.new("RGBA", (tile[0] * 8, tile[1] * 5))
    for i, frame in enumerate(images):
        atlas.paste(frame.crop(crop).resize(tile, Image.Resampling.LANCZOS),
                    ((i % 8) * tile[0], (i // 8) * tile[1]))
    temp = output.with_suffix(".tmp")
    atlas.save(temp, "WEBP", quality=85, method=4, alpha_quality=100)
    if temp.stat().st_size > 8 * 1024 * 1024:
        temp.unlink()
        raise ValueError("Atlas exceeds the 8 MB limit")
    temp.replace(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("frames", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    pack(args.frames, args.output)
