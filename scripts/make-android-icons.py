#!/usr/bin/env python3
"""Builds the Android launcher icons from logo.svg (the Tazvera mark: white on forest #0E3B2E).

  android/app/src/main/res/mipmap-*/ic_launcher.png          legacy square icon (forest with the mark)
  android/app/src/main/res/mipmap-*/ic_launcher_round.png    legacy round icon (same, round mask)
  android/app/src/main/res/drawable-nodpi/ic_launcher_foreground.png
      adaptive foreground: the white mark alone on transparent, inside the safe zone
  android/app/src/main/res/values/colors.xml  ic_launcher_background = forest (set by hand, see below)

Needs rsvg-convert (librsvg) and Pillow. Run from the repo root: python3 scripts/make-android-icons.py
"""
import os
import subprocess
import tempfile
from PIL import Image, ImageDraw

SVG = "logo.svg"
RES = "android/app/src/main/res"
LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
FOREGROUND_PX = 432     # 108dp at xxxhdpi
SAFE = 0.44             # the mark sits inside the 66 dp safe zone, the forest background shows around it


def render(svg_text, px):
    """SVG text -> RGBA image px x px, through rsvg-convert."""
    with tempfile.TemporaryDirectory() as d:
        src = os.path.join(d, "in.svg")
        out = os.path.join(d, "out.png")
        with open(src, "w", encoding="utf-8") as f:
            f.write(svg_text)
        subprocess.run(["rsvg-convert", "-w", str(px), "-h", str(px), src, "-o", out], check=True)
        return Image.open(out).convert("RGBA").copy()


svg_full = open(SVG, encoding="utf-8").read()
# the mark alone: the same SVG without its forest background rectangle
svg_mark = "\n".join(l for l in svg_full.splitlines() if "<rect" not in l)
FOREST = (14, 59, 46, 255)  # #0E3B2E


def legacy(px, round_shape):
    """Forest tile with the mark at about half the width, like other apps' icons.
    Square: rounded corners. Round: circle. The background stays visible around the mark."""
    base = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    mask = Image.new("L", (px, px), 0)
    if round_shape:
        ImageDraw.Draw(mask).ellipse((0, 0, px - 1, px - 1), fill=255)
    else:
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, px - 1, px - 1), radius=round(px * 0.22), fill=255)
    tile = Image.new("RGBA", (px, px), FOREST)
    base.paste(tile, (0, 0), mask)
    base.alpha_composite(glyph_on(px, 0.52))
    return base


MARK = render(svg_mark, 1024)
MARK = MARK.crop(MARK.getbbox())


def glyph_on(canvas_px, fraction):
    mark = MARK
    side = int(canvas_px * fraction)
    scale = side / max(mark.size)
    g = mark.resize((round(mark.width * scale), round(mark.height * scale)), Image.LANCZOS)
    layer = Image.new("RGBA", (canvas_px, canvas_px), (0, 0, 0, 0))
    layer.paste(g, ((canvas_px - g.width) // 2, (canvas_px - g.height) // 2), g)
    return layer


for density, px in LEGACY.items():
    d = os.path.join(RES, "mipmap-" + density)
    os.makedirs(d, exist_ok=True)
    legacy(px, False).save(os.path.join(d, "ic_launcher.png"))
    legacy(px, True).save(os.path.join(d, "ic_launcher_round.png"))

nodpi = os.path.join(RES, "drawable-nodpi")
os.makedirs(nodpi, exist_ok=True)
glyph_on(FOREGROUND_PX, SAFE).save(os.path.join(nodpi, "ic_launcher_foreground.png"))
print("icons written under", RES)
