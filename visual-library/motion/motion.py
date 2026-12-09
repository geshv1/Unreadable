"""GESHV1 motion presets: reusable, procedural, no stock footage.

Every function returns float32 numpy arrays in 0..1 and is deterministic (seeded),
so a preset renders identically in every video. Frame size is passed in, so they work in 4:3 and 9:16.

  fog(t, w, h)             -> alpha (h, w)       drifting fog / uncertainty
  embers(t, w, h)          -> rgb   (h, w, 3)    add on top: sparks rising from fire
  rain(t, w, h)            -> alpha (h, w)       slanted rain streaks (storm, adversity)
  dust(t, w, h)            -> alpha (h, w)       slow dust motes in a light beam
  spotlight(t, w, h, ...)  -> gain  (h, w)       moving soft light for "emerging from darkness" reveals
  Cracks(w, h, seed)       .mask(p) -> (dark, light)  marble cracks that grow with progress p 0..1
  clock(size, hands_t)     -> rgba  (s, s, 4)    antique clock: black enamel, ivory numerals, brass, crimson seconds
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

IVORY, CRIMSON, BRASS = (243, 238, 227), (222, 58, 50), (176, 141, 87)

def _noise(seed, gw, gh):
    return np.random.default_rng(seed).random((gh, gw)).astype(np.float32)

def _up(a, w, h):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255

_FOG = {}
def fog(t, w, h, density=0.55, speed=0.035, seed=1):
    """Layered value noise scrolled at two speeds (parallax). Use as an alpha for a pale grey-blue layer."""
    key = (w, h, seed)
    if key not in _FOG:
        lw, lh = w // 8, h // 8
        octs = []
        for k, (g, amp) in enumerate([(6, 0.55), (12, 0.3), (24, 0.15)]):
            n = _up(_noise(seed + k, g * 2, max(2, int(g * 2 * lh / lw))), lw * 2, lh)
            octs.append((n, amp))
        _FOG[key] = (octs, lw, lh)
    octs, lw, lh = _FOG[key]
    acc = np.zeros((lh, lw), np.float32)
    for k, (n, amp) in enumerate(octs):
        off = int((t * speed * (1 + 0.6 * k)) * lw) % lw
        acc += np.roll(n, -off, 1)[:, :lw] * amp
    acc = np.clip((acc - 0.35) * 2.2, 0, 1) ** 1.3
    ramp = np.linspace(0.6, 1.0, lh, dtype=np.float32)[:, None]            # thicker near the ground
    return _up(acc * ramp, w, h) * density

def embers(t, w, h, n=70, seed=2, color=(255, 150, 70), area=(0.2, 0.8)):
    """Additive sparks: rise, sway, flicker, fade. Returns an rgb layer to add."""
    rng = np.random.default_rng(seed)
    x0 = rng.uniform(area[0], area[1], n) * w; life = rng.uniform(1.6, 3.2, n); ph = rng.uniform(0, life)
    sz = rng.uniform(1.2, 3.2, n); sway = rng.uniform(8, 30, n); fq = rng.uniform(0.6, 1.6, n)
    m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m)
    for i in range(n):
        u = ((t + ph[i]) % life[i]) / life[i]
        y = h * (0.95 - 0.85 * u); x = x0[i] + sway[i] * math.sin(2 * math.pi * fq[i] * (t + ph[i]))
        a = math.sin(math.pi * u) * (0.6 + 0.4 * math.sin(t * 23 + i))
        r = sz[i]; d.ellipse((x - r, y - r, x + r, y + r), fill=int(255 * max(0, a)))
    g = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
    glow = np.asarray(m.filter(ImageFilter.GaussianBlur(6)), np.float32) / 255 * 1.6
    return (g + glow)[..., None] * (np.array(color, np.float32) / 255)

def rain(t, w, h, n=420, angle=0.22, speed=2600, seed=3, length=(40, 90)):
    rng = np.random.default_rng(seed)
    x = rng.uniform(-0.2, 1.1, n) * w; y0 = rng.uniform(0, h * 2, n); L = rng.uniform(*length, n); a = rng.uniform(0.25, 0.7, n)
    m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m)
    for i in range(n):
        yy = (y0[i] + t * speed) % (h * 2) - h * 0.5; xx = x[i] + (yy) * angle
        d.line((xx, yy, xx - L[i] * angle, yy - L[i]), fill=int(255 * a[i]), width=1)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255

def dust(t, w, h, n=90, seed=4):
    rng = np.random.default_rng(seed)
    px, py = rng.uniform(0, w, n), rng.uniform(0, h, n); vx, vy = rng.uniform(-6, 6, n), rng.uniform(-10, -2, n)
    m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m)
    for i in range(n):
        x = (px[i] + vx[i] * t) % w; y = (py[i] + vy[i] * t) % h; r = 1 + (i % 3) * 0.6
        d.ellipse((x - r, y - r, x + r, y + r), fill=int(120 + 100 * math.sin(t * 1.7 + i)))
    return np.asarray(m.filter(ImageFilter.GaussianBlur(1.0)), np.float32) / 255

def spotlight(t, w, h, path=((0.75, 0.25), (0.45, 0.35)), dur=1.6, radius=0.55, floor=0.0):
    """Soft light that travels along `path` over `dur` s; multiply a dark image by it to reveal it from shadow."""
    u = min(max(t / dur, 0), 1); u = u * u * (3 - 2 * u)
    cx = (path[0][0] + (path[1][0] - path[0][0]) * u) * w; cy = (path[0][1] + (path[1][1] - path[0][1]) * u) * h
    yy, xx = np.mgrid[0:h // 4, 0:w // 4].astype(np.float32) * 4
    g = np.exp(-(((xx - cx) ** 2 + (yy - cy) ** 2) / (radius * w) ** 2) * 2.2)
    g = _up(g, w, h)
    return floor + (1 - floor) * g * min(1, t / (dur * 0.6) + 0.15)

class Cracks:
    """Branching crack paths, grown over progress p (0..1). Draw dark line + a thin light edge (chipped marble)."""
    def __init__(self, w, h, seed=5, origin=(0.5, 0.35), n=5, step=11):
        rng = np.random.default_rng(seed); self.w, self.h = w, h; self.paths = []
        for k in range(n):
            x, y = origin[0] * w + rng.normal(0, 12), origin[1] * h + rng.normal(0, 12)
            ang = (k / n) * 2 * math.pi + rng.normal(0, 0.3); pts = [(x, y)]
            for s in range(int(rng.uniform(30, 70))):
                ang += rng.normal(0, 0.22); x += math.cos(ang) * step; y += math.sin(ang) * step + 2.5; pts.append((x, y))
                if rng.random() < 0.06:                                        # side branch
                    b = [(x, y)]; ba = ang + rng.choice([-1, 1]) * rng.uniform(0.6, 1.2); bx, by = x, y
                    for _ in range(int(rng.uniform(5, 15))):
                        ba += rng.normal(0, 0.5); bx += math.cos(ba) * step * 0.8; by += math.sin(ba) * step * 0.8; b.append((bx, by))
                    self.paths.append((len(pts) / 60, b))
            self.paths.append((0.0, pts))
    def mask(self, p):
        dk = Image.new("L", (self.w, self.h), 0); lt = Image.new("L", (self.w, self.h), 0)
        dd, dl = ImageDraw.Draw(dk), ImageDraw.Draw(lt)
        for start, pts in self.paths:
            q = (p - start) / max(1e-3, 1 - start)
            if q <= 0: continue
            n = max(2, int(len(pts) * min(1, q)))
            seg = pts[:n]
            for i in range(len(seg) - 1):
                wdt = max(1, int(3.2 * (1 - i / len(pts))))
                dd.line((seg[i], seg[i + 1]), fill=255, width=wdt)
                dl.line(((seg[i][0] + 1.5, seg[i][1] + 1.5), (seg[i + 1][0] + 1.5, seg[i + 1][1] + 1.5)), fill=150, width=1)
        return (np.asarray(dk.filter(ImageFilter.GaussianBlur(0.7)), np.float32) / 255,
                np.asarray(lt.filter(ImageFilter.GaussianBlur(0.5)), np.float32) / 255)

_CLOCK = {}
def _clock_face(s, font_path):
    if s in _CLOCK: return _CLOCK[s]
    S = s * 2; im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = S / 2
    d.ellipse((4, 4, S - 4, S - 4), fill=BRASS + (255,))                                       # brass bezel
    for k, col in [(0.965, (120, 92, 52)), (0.94, (196, 160, 104)), (0.915, (92, 70, 40))]:
        r = c * k; d.ellipse((c - r, c - r, c + r, c + r), fill=col + (255,))
    r = c * 0.895; d.ellipse((c - r, c - r, c + r, c + r), fill=(14, 13, 12, 255))             # black enamel dial
    r2 = c * 0.80; d.ellipse((c - r2, c - r2, c + r2, c + r2), outline=IVORY + (90,), width=max(1, S // 400))
    for m in range(60):                                                                       # minute track
        a = math.radians(m * 6 - 90); r0 = c * (0.835 if m % 5 else 0.80); r1 = c * 0.865
        d.line((c + r0 * math.cos(a), c + r0 * math.sin(a), c + r1 * math.cos(a), c + r1 * math.sin(a)),
               fill=IVORY + (220,), width=max(1, S // (180 if m % 5 else 110)))
    f = ImageFont.truetype(font_path, int(S * 0.085)); f.set_variation_by_axes([144, 600, 0, 1])
    for h_, txt in enumerate(["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"]):
        a = math.radians(h_ * 30 - 90); rr = c * 0.66
        d.text((c + rr * math.cos(a), c + rr * math.sin(a)), txt, font=f, fill=IVORY + (235,), anchor="mm")
    face = np.asarray(im.resize((s, s), Image.LANCZOS), np.float32) / 255
    gy, gx = np.mgrid[0:s, 0:s].astype(np.float32) / s                                        # key light from top-left
    face[..., :3] *= (0.62 + 0.55 * np.clip(1.2 - (gx * 0.6 + gy * 0.9), 0, 1))[..., None]
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32) / s                                        # glass: soft top-left glare
    glare = np.exp(-(((xx - 0.33) / 0.22) ** 2 + ((yy - 0.27) / 0.12) ** 2)) * 0.10
    face[..., :3] = np.clip(face[..., :3] + glare[..., None] * face[..., 3:4], 0, 1)
    _CLOCK[s] = face; return face

def clock(size, hands_t, font_path, seconds_jump=0.0):
    """hands_t: clock time in seconds (e.g. 10*3600+9*60+s). seconds_jump: 0..1 tick overshoot for the second hand."""
    face = _clock_face(size, font_path).copy(); S = size * 2
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = S / 2
    sec = hands_t % 60; mn = (hands_t / 60) % 60; hr = (hands_t / 3600) % 12
    def hand(angle_deg, length, width, col, tail=0.12):
        a = math.radians(angle_deg - 90); ca, sa = math.cos(a), math.sin(a); px, py = -sa, ca
        tip = (c + ca * length * c, c + sa * length * c); back = (c - ca * tail * c, c - sa * tail * c)
        w = width * c
        poly = [(back[0] + px * w * 0.6, back[1] + py * w * 0.6), (c + ca * length * c * 0.72 + px * w, c + sa * length * c * 0.72 + py * w),
                tip, (c + ca * length * c * 0.72 - px * w, c + sa * length * c * 0.72 - py * w), (back[0] - px * w * 0.6, back[1] - py * w * 0.6)]
        sh = [(x + 6, y + 8) for x, y in poly]
        d.polygon(sh, fill=(0, 0, 0, 120)); d.polygon(poly, fill=col)
    hand(hr * 30, 0.46, 0.035, BRASS + (255,), 0.10)
    hand(mn * 6, 0.68, 0.026, BRASS + (255,), 0.12)
    sa = (math.floor(sec) + seconds_jump) * 6
    hand(sa, 0.80, 0.008, CRIMSON + (255,), 0.22)
    r = c * 0.035; d.ellipse((c - r, c - r, c + r, c + r), fill=BRASS + (255,))
    h = np.asarray(im.filter(ImageFilter.GaussianBlur(0.6)).resize((size, size), Image.LANCZOS), np.float32) / 255
    k = h[..., 3:4]; face[..., :3] = face[..., :3] * (1 - k) + h[..., :3] * k; face[..., 3:4] = np.maximum(face[..., 3:4], k)
    return face
