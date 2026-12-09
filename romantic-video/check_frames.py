"""Readability check: for each sampled time, find the caption pixels in the source
(bright pixels on black) and measure the painting behind them in final.mp4.

usage: python3 check_frames.py t1 t2 ...   -> writes checks/frame_<t>.png and prints a report
Pass rule: caption glyphs stay >= 235 luma (white on top) and the background ring
around the glyphs gives a WCAG contrast ratio >= 4.5 against white.
"""
import subprocess, sys, os
import numpy as np
from PIL import Image, ImageFilter

W, H = 1398, 1080
FINAL = os.environ.get("FINAL", "final.mp4")
os.makedirs("checks", exist_ok=True)

def frame(path, t, gray=True):
    fmt, ch = ("gray", 1) if gray else ("rgb24", 3)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t}", "-i", path, "-frames:v", "1",
                          "-f", "rawvideo", "-pix_fmt", fmt, "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(H, W, ch).squeeze()

def lum(v):  # sRGB 8-bit -> relative luminance
    c = v / 255.0
    return np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

ok_all = True
for t in map(float, sys.argv[1:]):
    src, fin = frame("source.mov", t), frame(FINAL, t)
    glyph = src > 200
    if not glyph.any():
        print(f"t={t:5.2f}: no caption on screen"); continue
    m = Image.fromarray((glyph * 255).astype(np.uint8))
    near = np.array(m.filter(ImageFilter.MaxFilter(15))) > 0
    ring = near & ~np.array(m.filter(ImageFilter.MaxFilter(5))).astype(bool)
    ys, xs = np.nonzero(glyph)
    edge_ok = xs.min() > 0 and ys.min() > 0 and xs.max() < W - 1 and ys.max() < H - 1
    g = np.percentile(fin[glyph & (src > 245)], 5)
    bg95 = np.percentile(fin[ring], 95)
    ratio = 1.05 / (lum(bg95) + 0.05)
    ok = g >= 235 and ratio >= 4.5 and edge_ok
    ok_all &= ok
    print(f"t={t:5.2f}: glyph luma p5={g:.0f}  bg behind text p95={bg95:.0f}  contrast {ratio:4.1f}:1  "
          f"bbox x{xs.min()}-{xs.max()} y{ys.min()}-{ys.max()}  {'PASS' if ok else 'FAIL'}")
    Image.fromarray(frame(FINAL, t, gray=False)).save(f"checks/frame_{t:05.2f}.png")
print("ALL PASS" if ok_all else "SOME FAIL")
