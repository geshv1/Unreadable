"""Place a landscape photo as a full-width band on a near-black phone canvas (no text).
usage: python3 -I band.py IN OUT W H [top_frac]"""
import sys, numpy as np
from PIL import Image
src, out, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
top = float(sys.argv[5]) if len(sys.argv) > 5 else .36
im = Image.open(src).convert("L"); bh = int(im.height * W / im.width)
band = np.asarray(im.resize((W, bh), Image.LANCZOS), float)
f = int(bh * .07); a = np.ones(bh); a[:f] = np.linspace(0, 1, f) ** 1.5; a[-f:] = np.linspace(1, 0, f) ** 1.5   # feathered edges
c = np.full((H, W), 9.0) + np.random.default_rng(5).normal(0, 2.4, (H, W))
y0 = int(H * top); c[y0:y0 + bh] = c[y0:y0 + bh] * (1 - a[:, None]) + band * a[:, None]
Image.fromarray(np.repeat(c.clip(0, 255).astype(np.uint8)[:, :, None], 3, 2)).save(out, quality=92)
print("ok", out)
