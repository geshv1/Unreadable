"""Readability check: render each caption group with and without text, measure WCAG contrast of glyphs vs their surroundings."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, render as R
from PIL import Image, ImageFilter
def lum(c):
    c = c / 255.0; c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]
bad = 0
for g in R.G:
    t = min(g["end"] - 0.15, R.VW[[w for l in g["lines"] for w in l][-1][1]]["end"] + 0.1)
    i = int(t * R.FPS); full = R.frame(t, i).astype(np.float32)
    keep = R.captions; R.captions = lambda a, t: a; bare = R.frame(t, i).astype(np.float32); R.captions = keep
    d = np.abs(full - bare).sum(2)
    near = lambda c: np.abs(full - np.array(c, np.float32)).max(2) < 40
    glyph = (d > 60) & (near(R.IVORY) | near(R.CRIMSON))
    glyph = np.asarray(Image.fromarray((glyph * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))) > 0
    if glyph.sum() < 50: print(f"{t:5.2f} no glyphs?"); continue
    m = Image.fromarray((glyph * 255).astype(np.uint8))
    ring = (np.asarray(m.filter(ImageFilter.MaxFilter(15))) > 0) & ~(np.asarray(m.filter(ImageFilter.MaxFilter(7))) > 0) & ~glyph & ~(near(R.IVORY) | near(R.CRIMSON))
    Lt = np.median(lum(full[glyph])); Lb = np.percentile(lum(full[ring]), 90)
    cr = (max(Lt, Lb) + .05) / (min(Lt, Lb) + .05)
    ok = cr >= 3.0; bad += not ok
    print(f"{t:5.2f}  {' '.join(w[0] for l in g['lines'] for w in l):40s} contrast {cr:5.1f}:1  {'PASS' if ok else 'FAIL'}{'' if cr >= 4.5 else '  (large-text only)'}")
print("all pass" if not bad else f"{bad} FAIL")
