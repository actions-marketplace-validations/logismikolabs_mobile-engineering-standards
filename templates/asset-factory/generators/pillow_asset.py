"""Deterministic raster asset generation with Pillow.

Example for projects that prefer Python for textures, charts-as-images,
or gradient art. Run: python pillow_asset.py --out banner.png --width 512 --height 256
Requires Pillow (pip install Pillow); it is a factory tool only and never
ships inside the mobile app.
"""
import argparse
import random
import sys


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate a deterministic gradient PNG with Pillow.")
    parser.add_argument("--out", required=True, help="Output PNG path")
    parser.add_argument("--width", type=int, default=512)
    parser.add_argument("--height", type=int, default=256)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--top", default="0f172a", help="Top gradient color as rrggbb")
    parser.add_argument("--bottom", default="0d9488", help="Bottom gradient color as rrggbb")
    args = parser.parse_args()

    try:
        from PIL import Image, ImageDraw
    except ImportError:
        print("Pillow is not installed. Run: pip install Pillow", file=sys.stderr)
        return 2

    def rgb(hex_color: str) -> tuple[int, int, int]:
        return tuple(int(hex_color[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]

    top, bottom = rgb(args.top), rgb(args.bottom)
    img = Image.new("RGB", (args.width, args.height), top)
    draw = ImageDraw.Draw(img)
    for y in range(args.height):
        t = y / max(1, args.height - 1)
        color = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        draw.line([(0, y), (args.width, y)], fill=color)

    rng = random.Random(args.seed)
    for _ in range(24):
        x, y = rng.randrange(args.width), rng.randrange(args.height)
        r = rng.randrange(4, 40)
        draw.ellipse([x - r, y - r, x + r, y + r], outline=(45, 212, 191))

    img.save(args.out, optimize=True)
    print(f"wrote {args.out} ({args.width}x{args.height})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
