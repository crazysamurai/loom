"""Generate the static, transparent bottom-up patterns used by PageView."""
import math
import random
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COLUMNS, ROWS, CELL, SCALE = 64, 128, 6, 2
PALETTES = {
    "light": [(54, 98, 43), (114, 157, 57), (145, 174, 72)],
    "dark": [(114, 157, 57), (156, 188, 83), (198, 227, 119)],
}


def chunk(kind, data):
    return (struct.pack(">I", len(data)) + kind + data
            + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff))


def generate(theme, palette):
    rng = random.Random(42)
    tiles = {}
    for row in range(ROWS):
        for col in range(COLUMNS):
            # Equal strength across each row, strongest along the bottom edge.
            strength = (row / (ROWS - 1)) ** 2
            if rng.random() > min(1, strength * 1.7):
                continue
            color = rng.choice(palette)
            alpha = round((42 if theme == "light" else 52)
                          * math.pow(strength, 0.8) * rng.uniform(0.7, 1))
            tiles[row, col] = (*color, alpha)

    width, height = COLUMNS * CELL * SCALE, ROWS * CELL * SCALE
    pixels = bytearray()
    for y in range(height):
        pixels.append(0)
        for x in range(width):
            # A one-unit gap keeps individual squares visible.
            if x % (CELL * SCALE) >= (CELL - 1) * SCALE or y % (CELL * SCALE) >= (CELL - 1) * SCALE:
                pixels.extend((0, 0, 0, 0))
            else:
                pixels.extend(tiles.get((y // (CELL * SCALE), x // (CELL * SCALE)), (0, 0, 0, 0)))
    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
           + chunk(b"IDAT", zlib.compress(pixels, 9)) + chunk(b"IEND", b""))
    (ROOT / "assets" / f"pixel-fade-{theme}.png").write_bytes(png)


for theme, palette in PALETTES.items():
    generate(theme, palette)
