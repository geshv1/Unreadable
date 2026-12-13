"""Procedural backgrounds for THE FIGHTER'S PACK (numpy + Pillow)."""
import sys, numpy as np
from PIL import Image, ImageFilter

BLACK = np.array([9, 9, 9], float)

def grain(h, w, amt=3.2, seed=1):
    r = np.random.default_rng(seed)
    g = r.normal(0, amt, (h, w))
    return np.repeat(g[:, :, None], 3, 2)

def overhead(h, w, cx=0.5, cy=-0.08, rx=0.75, ry=0.55, peak=20.0):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    d = ((x / w - cx) / rx) ** 2 + ((y / h - cy) / ry) ** 2
    return peak * np.exp(-d * 2.2)

def save(arr, path):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(path, optimize=True)

def plain(w, h, path, peak=18, seed=1):
    a = BLACK + overhead(h, w, peak=peak)[:, :, None] + grain(h, w, seed=seed)
    save(a, path)

def ropes(w, h, path, seed=3):
    """Three ring ropes, lit from above, shallow depth of field, one red tape wrap."""
    a = BLACK + overhead(h, w, cy=-0.05, peak=16)[:, :, None]
    x = np.arange(w, dtype=float)
    specs = [  # y-centre (fraction), radius px, sag px, blur, brightness
        (0.585, 20, 30, 5, 0.42),   # back rope, soft
        (0.70, 34, 44, 0, 1.00),    # focus rope, carries the tape
        (0.875, 62, 60, 16, 0.50),  # front rope, out of focus
    ]
    for i, (yc, r, sag, blur, br) in enumerate(specs):
        layer = np.zeros((h, w, 3))
        alpha = np.zeros((h, w))
        cyv = yc * h + sag * (1 - ((x - w / 2) / (w / 2)) ** 2)  # sagging rope
        ys = np.arange(h, dtype=float)[:, None]
        d = (ys - cyv[None, :]) / r                      # -1 top .. 1 bottom
        inside = np.abs(d) < 1
        z = np.sqrt(np.clip(1 - d ** 2, 0, 1))
        light = np.clip(-d * 0.75 + z * 0.35, 0, None) ** 1.6   # light from above
        twist = 0.5 + 0.5 * np.sin(2 * np.pi * (x[None, :] + d * r * 1.4) / (r * 1.55))
        shade = (14 + 118 * light * (0.80 + 0.20 * twist)) * br
        col = np.repeat(shade[:, :, None], 3, 2)
        if i == 1:  # red tape wrap on the focus rope, right of centre
            t0, t1 = w * 0.64, w * 0.64 + r * 2.6
            tape = (x > t0) & (x < t1)
            red = np.array([167, 25, 32]) / 167.0
            wraps = 0.95 + 0.05 * np.cos(2 * np.pi * (x - t0) / (r * 1.3))  # tape layers
            rim = np.clip(np.minimum(x - t0, t1 - x) / 6, 0, 1) * 0.25 + 0.75
            tshade = (22 + 128 * light) / 150 * 150 * (wraps * rim)[None, :]
            col = np.where(tape[None, :, None], tshade[:, :, None] * red[None, None, :], col)
        edge = np.clip((1 - np.abs(d)) * r / 1.5, 0, 1)
        alpha = np.where(inside, edge, 0)
        layer = col
        if blur:
            li = Image.fromarray(np.clip(layer, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
            ai = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
            layer = np.asarray(li, float); alpha = np.asarray(ai, float) / 255
        # soft contact shadow under rope
        sh = np.exp(-((ys - cyv[None, :] - r * 1.6) / (r * 1.2)) ** 2) * 0.35 * br
        a = a * (1 - sh[:, :, None])
        a = a * (1 - alpha[:, :, None]) + layer * alpha[:, :, None]
    a += grain(h, w, 3.0, seed)
    save(a, path)

if __name__ == "__main__" and len(sys.argv) == 2:
    out = sys.argv[1]
    plain(1320, 2868, f"{out}/bg-overhead-iphone.png")
    plain(1440, 3200, f"{out}/bg-overhead-android.png")
    plain(1320, 2868, f"{out}/bg-dim-iphone.png", peak=9, seed=4)
    plain(1080, 1350, f"{out}/bg-overhead-4x5.png", peak=16, seed=5)
    ropes(1320, 2868, f"{out}/bg-ropes-iphone.png")
    ropes(1440, 3200, f"{out}/bg-ropes-android.png")

def spotlight(w, h, path, seed=6):
    """A pool of light on ring canvas, seen from standing height."""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    d2 = ((x / w - 0.5) / 0.40) ** 2 + ((y / h - 0.68) / 0.075) ** 2
    pool = np.exp(-(d2 ** 2.2) * 1.3) + 0.25 * np.exp(-d2 * 0.6)   # defined edge + soft spill
    rng = np.random.default_rng(seed)
    weave = rng.normal(0, 1, (h // 3 + 1, w // 3 + 1))
    weave = np.asarray(Image.fromarray(((weave - weave.min()) / np.ptp(weave) * 255).astype(np.uint8))
                       .resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2)), float) / 255 - 0.5
    fibers = np.sin(x * 0.9 + np.sin(y * 0.05) * 2) * 0.5 * np.sin(y * 0.7)
    tex = (weave * 0.8 + fibers * 0.25)
    L = 9 + pool * (44 + 30 * tex) + np.exp(-((y / h + 0.1) / 0.5) ** 2) * 5
    save(np.repeat(L[:, :, None], 3, 2) + grain(h, w, 2.6, seed), path)

def beam(w, h, path, seed=8):
    """Narrow overhead beam for typography inside the light."""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    spread = 0.08 + 0.42 * (y / h)
    b = np.exp(-((x / w - 0.5) / spread) ** 2 * 2) * np.exp(-(y / h) * 1.2)
    save(np.repeat((9 + 34 * b)[:, :, None], 3, 2) + grain(h, w, 3.0, seed), path)

if __name__ == "__main__" and len(sys.argv) > 2 and sys.argv[2] == "more":
    spotlight(1320, 2868, f"{sys.argv[1]}/bg-spot-iphone.png")
    beam(1320, 2868, f"{sys.argv[1]}/bg-beam-iphone.png")
