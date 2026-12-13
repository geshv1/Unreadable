"""Silent live-wallpaper loops. usage: python3 live.py OUT_DIR
L01 Breathing light: overhead light swells and settles, dust drifts inside the beam.
L02 The minute: 60 ticks; a red head moves round once per loop, a soft trail behind it.
Every loop is periodic in time, so the last frame flows into the first."""
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw

FPS = 30

def encode(frames_fn, n, w, h, out, crf=20):
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow",
        "-crf", str(crf), "-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart", out],
        stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(np.clip(frames_fn(i), 0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); p.wait()

def grain(h, w, seed):
    return np.random.default_rng(seed).normal(0, 2.6, (h, w))[:, :, None]

def breathing(w, h, loop_s):
    n = loop_s * FPS
    y, x = np.mgrid[0:h, 0:w].astype(float)
    # beam: narrow at the top, widening downward
    spread = 0.10 + 0.55 * (y / h)
    beam = np.exp(-((x / w - 0.5) / spread) ** 2 * 1.8) * np.exp(-(y / h) * 1.6)
    halo = np.exp(-(((x / w - 0.5) / 0.6) ** 2 + ((y / h + 0.05) / 0.45) ** 2) * 2)
    g = grain(h, w, 7)
    rng = np.random.default_rng(11)
    P = 140
    px, py = rng.uniform(0.15, 0.85, P) * w, rng.uniform(0.05, 0.85, P) * h
    ax, ay = rng.uniform(8, 30, P), rng.uniform(10, 40, P)
    ph1, ph2 = rng.uniform(0, 2 * np.pi, (2, P))
    k1, k2 = rng.integers(1, 3, P), rng.integers(1, 3, P)   # whole cycles per loop -> seamless
    size = rng.uniform(1.2, 3.2, P); bright = rng.uniform(0.35, 1.0, P)
    def frame(i):
        t = i / n
        swell = 0.80 + 0.20 * (0.5 - 0.5 * np.cos(2 * np.pi * t * 2))  # two slow breaths per 15 s loop
        L = 9 + 30 * beam * swell + 7 * halo
        img = np.repeat(L[:, :, None], 3, 2)
        dust = np.zeros((h, w))
        cx = px + ax * np.sin(2 * np.pi * k1 * t + ph1)
        cy = py + ay * np.sin(2 * np.pi * k2 * t + ph2)
        for j in range(P):
            r = int(size[j] * 3) + 2
            x0, y0 = int(cx[j]), int(cy[j])
            if x0 - r < 0 or y0 - r < 0 or x0 + r >= w or y0 + r >= h: continue
            yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
            spot = np.exp(-((xx + x0 - cx[j]) ** 2 + (yy + y0 - cy[j]) ** 2) / (2 * size[j] ** 2))
            dust[y0 - r:y0 + r + 1, x0 - r:x0 + r + 1] += spot * bright[j]
        dust *= beam * 2.2 * swell        # dust only shows inside the light
        img += dust[:, :, None] * 120
        return img + g
    return frame, n

def minute(w, h, loop_s, cy_frac=0.60):
    n = loop_s * FPS
    base = 9 + np.zeros((h, w, 3)); base += grain(h, w, 9)
    y, x = np.mgrid[0:h, 0:w].astype(float)
    base += (6 * np.exp(-(((x / w - 0.5) / 0.7) ** 2 + ((y / h - cy_frac) / 0.25) ** 2) * 2))[:, :, None]
    S = 2; R = int(w * 0.36); box = R * 2 + 120
    cx, cy = w // 2, int(h * cy_frac)
    x0, y0 = cx - box // 2, cy - box // 2
    def frame(i):
        head = (i / n) * 60.0
        im = Image.new("RGB", (box * S, box * S), (0, 0, 0))
        d = ImageDraw.Draw(im)
        c = box * S / 2
        for k in range(60):
            behind = (head - k) % 60
            v = np.exp(-behind / 9.0)           # trail fades over ~9 ticks
            a = 2 * np.pi * k / 60 - np.pi / 2
            ln = (64 if k % 5 == 0 else 38) * S
            r1 = R * S; r0 = r1 - ln
            col = tuple(int(37 + (208 - 37) * v) for _ in range(3))
            if behind < 1.0:                     # the moving head: one red tick
                col = (167, 25, 32)
            wdt = (5 if k % 5 == 0 else 3) * S
            d.line([(c + r0 * np.cos(a), c + r0 * np.sin(a)), (c + r1 * np.cos(a), c + r1 * np.sin(a))], fill=col, width=wdt)
        tick = np.asarray(im.resize((box, box), Image.LANCZOS), float)
        img = base.copy()
        reg = img[y0:y0 + box, x0:x0 + box]
        img[y0:y0 + box, x0:x0 + box] = np.maximum(reg, tick)
        return img
    return frame, n

if __name__ == "__main__":
    out = sys.argv[1]
    for name, fn in [("L01-breathing-light", breathing), ("L02-the-minute", minute)]:
        f, n = fn(1080, 2400, 15); encode(f, n, 1080, 2400, f"{out}/{name}-android.mp4")
        f, n = fn(1080, 2340, 15); encode(f, 3 * FPS, 1080, 2340, f"{out}/{name}-iphone.mp4")  # first 3 s of the same motion
        print("done", name)
