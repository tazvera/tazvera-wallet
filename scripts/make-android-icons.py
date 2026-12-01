#!/usr/bin/env python3
"""Builds the Android launcher icons from icon-512.png (the Tazvera shield mark on black).

  android/app/src/main/res/mipmap-*/ic_launcher.png          legacy square icon, dark background
  android/app/src/main/res/mipmap-*/ic_launcher_round.png    legacy round icon, dark background
  android/app/src/main/res/drawable-nodpi/ic_launcher_foreground.png
      adaptive foreground: the mark alone on transparent, inside the 66% safe zone

Run from the repo root: python3 scripts/make-android-icons.py
"""
import os
from PIL import Image, ImageDraw

SRC = "icon-512.png"
RES = "android/app/src/main/res"
BG = (11, 16, 13, 255)  # #0B100D, the app's dark background
LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
FOREGROUND_PX = 432     # 108dp at xxxhdpi
SAFE = 0.50             # the mark stays well inside the 72 of 108 dp shown, with dark margin around it

mark = Image.open(SRC).convert("RGBA")
# black background -> transparent; the green mark keeps its colour, with luminance as alpha
r, g, b, _ = mark.split()
alpha = Image.eval(Image.merge("RGB", (r, g, b)).convert("L"), lambda v: min(255, v * 3))
mark = Image.merge("RGBA", (r, g, b, alpha))
bbox = mark.getbbox()
mark = mark.crop(bbox)


def glyph_on(canvas_px, fraction):
    side = int(canvas_px * fraction)
    scale = side / max(mark.size)
    g = mark.resize((round(mark.width * scale), round(mark.height * scale)), Image.LANCZOS)
    layer = Image.new("RGBA", (canvas_px, canvas_px), (0, 0, 0, 0))
    layer.paste(g, ((canvas_px - g.width) // 2, (canvas_px - g.height) // 2), g)
    return layer


def legacy(px, round_shape):
    base = Image.new("RGBA", (px, px), BG)
    base.alpha_composite(glyph_on(px, 0.54))
    if round_shape:
        mask = Image.new("L", (px, px), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, px - 1, px - 1), fill=255)
        out = Image.new("RGBA", (px, px), (0, 0, 0, 0))
        out.paste(base, (0, 0), mask)
        return out
    return base


for density, px in LEGACY.items():
    d = os.path.join(RES, "mipmap-" + density)
    os.makedirs(d, exist_ok=True)
    legacy(px, False).save(os.path.join(d, "ic_launcher.png"))
    legacy(px, True).save(os.path.join(d, "ic_launcher_round.png"))

nodpi = os.path.join(RES, "drawable-nodpi")
os.makedirs(nodpi, exist_ok=True)
glyph_on(FOREGROUND_PX, SAFE).save(os.path.join(nodpi, "ic_launcher_foreground.png"))
print("icons written under", RES)
