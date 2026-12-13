"""Finish an archive photo as a phone wallpaper: crop 9:19.5, B&W grade, deep blacks, grain.
usage: python3 -I grade.py IN OUT --fx 0.5 --fy 0.5 --zoom 1.0 [--w 1320 --h 2868] [--black 0.06 --gamma 1.1]"""
import argparse, numpy as np
from PIL import Image, ImageOps, ImageFilter
a = argparse.ArgumentParser()
a.add_argument("src"); a.add_argument("out")
a.add_argument("--fx", type=float, default=.5); a.add_argument("--fy", type=float, default=.5)
a.add_argument("--zoom", type=float, default=1.0)
a.add_argument("--w", type=int, default=1320); a.add_argument("--h", type=int, default=2868)
a.add_argument("--black", type=float, default=.06); a.add_argument("--white", type=float, default=.97)
a.add_argument("--gamma", type=float, default=1.12); a.add_argument("--grain", type=float, default=5.0)
a.add_argument("--vignette", type=float, default=.45); a.add_argument("--trim", type=float, default=.04); a.add_argument("--trimb", type=float, default=None, help="bottom trim, if different"); a.add_argument("--flip", action="store_true")
a.add_argument("--despeckle", type=float, default=0.0, help="dust/scratch removal strength, e.g. 0.12")
a.add_argument("--mask", action="append", default=[], help="x0,y0,x1,y1 fractions of the output to retouch (handwriting, scratches)")
o = a.parse_args()
im = Image.open(o.src); im = ImageOps.exif_transpose(im).convert("RGB")
if o.flip: im = ImageOps.mirror(im)
W0, H0 = im.size; t = o.trim; tb = t if o.trimb is None else o.trimb
im = im.crop((int(W0 * t), int(H0 * t), int(W0 * (1 - t)), int(H0 * (1 - tb))))  # drop glass-plate edges
W, H = im.size; tr = o.w / o.h
cw = min(W, H * tr) / o.zoom; ch = cw / tr
cx = np.clip(o.fx * W, cw / 2, W - cw / 2); cy = np.clip(o.fy * H, ch / 2, H - ch / 2)
im = im.crop((int(cx - cw / 2), int(cy - ch / 2), int(cx + cw / 2), int(cy + ch / 2))).resize((o.w, o.h), Image.LANCZOS)
g = np.asarray(im, float) / 255
L = g[..., 0] * .35 + g[..., 1] * .5 + g[..., 2] * .15        # slight red-filter B&W, like an orange/red lens filter
# auto-levels from percentiles (old prints are often flat and faded), then the house curve
if o.despeckle or o.mask:
    import cv2
    L8 = (L * 255).clip(0, 255).astype(np.uint8)
    m = np.zeros_like(L8)
    if o.despeckle:
        med = cv2.medianBlur(L8, 9).astype(float)
        diff = np.abs(L8.astype(float) - med) / 255
        cand = (diff > o.despeckle).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(cand, 8)
        keep = np.zeros(n, bool); keep[1:] = st[1:, cv2.CC_STAT_AREA] < 220   # dust and specks only, not real detail
        m[keep[lab]] = 255
        m = cv2.dilate(m, np.ones((5, 5), np.uint8))
    for r in o.mask:
        x0, y0, x1, y1 = [float(v) for v in r.split(',')]
        m[int(y0 * o.h):int(y1 * o.h), int(x0 * o.w):int(x1 * o.w)] = 255
    L = cv2.inpaint(L8, m, 7, cv2.INPAINT_TELEA).astype(float) / 255
    print("retouched px:", int((m > 0).sum()))
lo, hi = np.percentile(L, 1.5), np.percentile(L, 99.6)
L = np.clip((L - lo) / max(hi - lo, 1e-3), 0, 1)
L = np.clip((L - o.black) / (o.white - o.black), 0, 1) ** o.gamma
L = L * L * (3 - 2 * L) * .35 + L * .65                         # gentle S-curve
yy, xx = np.mgrid[0:o.h, 0:o.w] / np.array([o.h, o.w])[:, None, None]
v = 1 - o.vignette * np.clip(((xx - .5) / .75) ** 2 + ((yy - .5) / .62) ** 2, 0, 1)
L = L * v
# film grain: luminance-dependent, slightly clumped
n = np.random.default_rng(3).normal(0, 1, (o.h // 2 + 1, o.w // 2 + 1))
n = np.asarray(Image.fromarray(((n + 4) / 8 * 255).clip(0, 255).astype(np.uint8)).resize((o.w, o.h), Image.BICUBIC), float) / 255 - .5
L = L + n * (o.grain / 255) * 2.2 * (0.4 + 0.6 * (1 - np.abs(L - .45) * 1.6).clip(0, 1))
tone = np.stack([L * 245 + 9 * (1 - L)] * 3, -1)                 # floor at #090909, cap at #F5F5F5
Image.fromarray(tone.clip(0, 255).astype(np.uint8)).save(o.out, quality=93) if o.out.endswith(".jpg") else Image.fromarray(tone.clip(0, 255).astype(np.uint8)).save(o.out)
print("ok", o.out)
