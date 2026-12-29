"""Motion engine: layered paintings with cut-out figures, depth parallax, living water,
a physical rope, particles and animated type. Everything is a function of time, so any
frame can be rendered on its own (and in parallel)."""
import json, math, os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1440, 1080, 30
cv2.setNumThreads(1)
WORDS = json.load(open(os.path.join(HERE, "vo_words.json")))
s_ = lambda i: WORDS[i]["start"]
e_ = lambda i: WORDS[i]["end"]
# colours are BGR 0..1
IVORY, CRIMSON, WHITE, GOLD, DIM = (.86, .93, .96), (.16, .15, .80), (1, 1, 1), (.42, .74, .95), (.62, .68, .72)


# ------------------------------------------------------------------ easing
def cl(u, a=0.0, b=1.0): return min(max(u, a), b)
def lerp(a, b, u): return a + (b - a) * u
def io(u): u = cl(u); return u * u * (3 - 2 * u)
def io5(u): u = cl(u); return u ** 3 * (u * (6 * u - 15) + 10)
def eo(u, p=3): return 1 - (1 - cl(u)) ** p
def ei(u, p=3): return cl(u) ** p
def back(u, s=1.9): u = cl(u) - 1; return 1 + (s + 1) * u ** 3 + s * u ** 2
def seg(t, a, b): return cl((t - a) / (b - a))
def keys(t, K, f=io):
    """piecewise eased interpolation: K = [(time, value or tuple), ...]"""
    if t <= K[0][0]: return K[0][1]
    for (a, x), (b, y) in zip(K, K[1:]):
        if t <= b:
            u = f((t - a) / (b - a))
            return tuple(lerp(p, q, u) for p, q in zip(x, y)) if isinstance(x, tuple) else lerp(x, y, u)
    return K[-1][1]
def spring(t, t0, f=3.0, d=4.0):
    a = t - t0; return 0.0 if a < 0 else math.exp(-d * a) * math.sin(2 * math.pi * f * a)
def noise1(t, k=0): return .5 * math.sin(t * 1.7 + k * 2.1) + .3 * math.sin(t * 3.1 + k * 5.3) + .2 * math.sin(t * 5.3 + k * 1.7)


# ------------------------------------------------------------------ transforms (2x3 stored as 3x3)
def T(x, y): return np.array([[1, 0, x], [0, 1, y], [0, 0, 1]], np.float64)
def S(a, b=None): return np.diag([a, a if b is None else b, 1.0])
def R(deg): c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def about(p, M): return T(*p) @ M @ T(-p[0], -p[1])
def ap(M, p): q = M @ np.array([p[0], p[1], 1.0]); return q[0], q[1]

IMPACTS = []   # (time, strength px) filled by the scenes; drives camera shake
def shake(t):
    x = y = r = 0.0
    for t0, k in IMPACTS:
        a = t - t0
        if 0 <= a < .7:
            g = k * math.exp(-a * 8.5); x += g * math.sin(a * 71 + t0); y += g * math.cos(a * 83 + 2 * t0); r += g * .03 * math.sin(a * 57)
    return x, y, r
def cam(t, cx, cy, z, rot=0.0, par=1.0, c0=None, hand=1.0):
    """World -> screen. par<1 = further away (moves less). Always a little hand-held life."""
    if c0 is not None: cx, cy = c0[0] + (cx - c0[0]) * par, c0[1] + (cy - c0[1]) * par
    sx, sy, sr = shake(t); hx, hy = 5 * hand * noise1(t * .8, 1), 5 * hand * noise1(t * .8, 2)
    return T(W / 2 + sx * par + hx, H / 2 + sy * par + hy) @ R(rot + sr + .22 * hand * noise1(t * .6, 3)) @ S(1 + (z - 1) if par == 1 else max(z * (1 + (par - 1) * .25), .01)) @ T(-cx, -cy)


# ------------------------------------------------------------------ textures
class Tex:
    """Image with a mip chain. Alpha images are premultiplied. (ox, oy) = world position of pixel 0,0; upp = world units per pixel."""
    def __init__(s, img, alpha=None, upp=1.0, o=(0, 0)):
        if alpha is None and img.shape[2] == 4: alpha = img[..., 3]; img = img[..., :3]
        s.a = alpha is not None; s.h, s.w = img.shape[:2]; s.upp, s.o = upp, o
        if s.a:
            f = alpha.astype(np.float32)[..., None] / 255; img = np.dstack([(img * f).round().astype(np.uint8), alpha])
        s.l = [img]
        while min(s.l[-1].shape[:2]) > 64 and len(s.l) < 6:
            p = s.l[-1]; s.l.append(cv2.resize(p, (max(p.shape[1] // 2, 1), max(p.shape[0] // 2, 1)), interpolation=cv2.INTER_AREA))
    def lvl(s, M):
        k = math.sqrt(abs(np.linalg.det(M[:2, :2]))) * s.upp; i = 0
        while k < .62 and i + 1 < len(s.l): k *= 2; i += 1
        im = s.l[i]; return im, M @ T(*s.o) @ S(s.upp * s.w / im.shape[1], s.upp * s.h / im.shape[0])


def draw(dst, tex, M, op=1.0, gain=1.0, tint=None, blur=0, add=False):
    """Composite an alpha texture (or perspective quad when M has a projective row)."""
    if op <= .003: return
    im, m = tex.lvl(M); h, w = im.shape[:2]; persp = abs(m[2, 0]) + abs(m[2, 1]) > 1e-12
    c = m @ np.array([[0, w, w, 0], [0, 0, h, h], [1, 1, 1, 1.0]])
    if persp and (c[2] <= 1e-6).any(): return
    c = c[:2] / c[2]; pad = 2 + 2 * int(blur)
    x0, y0 = int(max(math.floor(c[0].min()) - pad, 0)), int(max(math.floor(c[1].min()) - pad, 0)); x1, y1 = int(min(math.ceil(c[0].max()) + pad, dst.shape[1])), int(min(math.ceil(c[1].max()) + pad, dst.shape[0]))
    if x1 - x0 < 1 or y1 - y0 < 1: return
    m = T(-x0, -y0) @ m; sz = (x1 - x0, y1 - y0)
    q = cv2.warpPerspective(im, m, sz, flags=cv2.INTER_LINEAR) if persp else cv2.warpAffine(im, m[:2], sz, flags=cv2.INTER_LINEAR)
    if blur: q = cv2.blur(q, (int(blur) * 2 + 1,) * 2)
    q = q.astype(np.float32) / 255; al = q[..., 3:] * op; col = q[..., :3] * (op * gain)
    if tint is not None: col = al * np.array(tint, np.float32)
    d = dst[y0:y1, x0:x1]
    if add: d += col
    else: d *= 1 - al; d += col


XX, YY = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
def plate(tex, M, depth=None, par=(0, 0), zd=0.0, focus=None, wob=None, gain=1.0, size=None):
    """Full-frame painting. depth: far..near map moves near parts more (px at screen scale);
    zd: extra dolly on near parts; wob=(amp, mask Tex or None, t): living water."""
    im, m = tex.lvl(M); i = np.linalg.inv(m)
    xx, yy = (XX, YY) if size is None else np.meshgrid(np.arange(size[0], dtype=np.float32), np.arange(size[1], dtype=np.float32))
    if depth is None and wob is None:
        return cv2.warpAffine(im, m[:2], (xx.shape[1], xx.shape[0]), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101).astype(np.float32) * (gain / 255)
    sx, sy = xx, yy
    if depth is not None:
        q = cv2.warpAffine(depth.l[0], (T(0, 0) @ S(.25) @ M @ T(*depth.o) @ S(depth.upp * depth.w / depth.l[0].shape[1]))[:2], (xx.shape[1] // 4, xx.shape[0] // 4), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        d = cv2.resize(cv2.GaussianBlur(q, (0, 0), 2.2), (xx.shape[1], xx.shape[0])).astype(np.float32) / 255
        f = focus or (W / 2, H / 2)
        sx = xx - d * (par[0] + zd * (xx - f[0])); sy = yy - d * (par[1] + zd * (yy - f[1]))
    mx, my = (i[0, 0] * sx + i[0, 1] * sy + i[0, 2]).astype(np.float32), (i[1, 0] * sx + i[1, 1] * sy + i[1, 2]).astype(np.float32)
    if wob is not None:
        a, y0, y1, t = wob; k = tex.upp * tex.w / im.shape[1]; wx, wy = mx * k, my * k
        g = np.clip((wy - y0) / max(y1 - y0, 1), 0, 1); a = a / k
        mx = mx + a * g * (np.sin(wy * .021 + t * 2.3 + np.sin(wx * .006 + t) * 1.4) + .5 * np.sin(wy * .047 - t * 3.1 + wx * .011))
        my = my + a * g * (.9 * np.sin(wx * .012 - t * 2.1 + np.sin(wy * .009)) + .4 * np.sin(wx * .031 + t * 2.9))
    return cv2.remap(im, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101).astype(np.float32) * (gain / 255)


_c = {}
def tex(name, upp=1.0, mask=None, o=(0, 0)):
    k = (name, mask)
    if k not in _c:
        p = os.path.join(HERE, "images", name if "." in name else name + ".jpg"); im = cv2.imread(p, -1)
        a = None
        if mask:
            a = cv2.imread(os.path.join(HERE, "cut", mask + ".png"), 0); a = cv2.resize(a, (im.shape[1], im.shape[0])) if a.shape != im.shape[:2] else a
            if name not in ("lifeline_pair",):   # crop to the figure so drawing is fast
                ys, xs = np.where(a > 8); y0, y1, x0, x1 = max(ys.min() - 4, 0), ys.max() + 5, max(xs.min() - 4, 0), xs.max() + 5
                im, a = im[y0:y1, x0:x1], a[y0:y1, x0:x1]; o = (o[0] + x0 * upp, o[1] + y0 * upp)
        _c[k] = Tex(im, a, upp, o)
    return _c[k]
def dtex(name, world_w):
    k = "d_" + name
    if k not in _c: d = cv2.imread(os.path.join(HERE, "cut", name + "_depth.png"), 0); _c[k] = Tex(d[..., None].repeat(3, 2), None, world_w / d.shape[1]); _c[k].l = [d]
    return _c[k]


# ------------------------------------------------------------------ type
_f, _t = {}, {}
def font(kind, size):
    if (kind, size) not in _f:
        f = ImageFont.truetype(os.path.join(HERE, "fonts", "Anton.ttf" if kind == "A" else "PlayfairDisplay-var.ttf"), size)
        if kind == "P": f.set_variation_by_name("Bold")
        _f[kind, size] = f
    return _f[kind, size]
def word(text, kind="P", size=80, color=IVORY, outline=0, shadow=1.0):
    """Text sprite; world origin = left edge / baseline-independent box centre. Returns (Tex, advance, height)."""
    k = (text, kind, size, color, outline, shadow)
    if k not in _t:
        f = font(kind, size); b = f.getbbox(text); adv = f.getlength(text); p = int(size * .35) + 8; asc, desc = f.getmetrics()
        w, h = int(max(adv, b[2] - b[0])) + 2 * p, asc + desc + 2 * p
        im = Image.new("L", (w, h)); ImageDraw.Draw(im).text((p, p), text, font=f, fill=0 if outline else 255, stroke_width=outline, stroke_fill=255)
        if outline: g = Image.new("L", (w, h)); ImageDraw.Draw(g).text((p, p), text, font=f, fill=255); im = Image.fromarray(np.clip(np.asarray(im, np.int16) - np.asarray(g, np.int16), 0, 255).astype(np.uint8))
        a = np.asarray(im, np.float32) / 255
        sh = np.maximum(cv2.GaussianBlur(a, (0, 0), size * .05 + 1) * 1.0, cv2.GaussianBlur(a, (0, 0), size * .17 + 2) * 1.45).clip(0, 1) * (.86 if kind == 'P' or size < 150 else .72) * shadow
        al = a + sh * (1 - a); col = np.array(color, np.float32)[None, None] * (a / np.maximum(al, 1e-4))[..., None]
        cap = f.getbbox("H"); cy = p + (cap[1] + cap[3]) / 2
        _t[k] = (Tex((col * 255).clip(0, 255).astype(np.uint8), (al * 255).astype(np.uint8), 1.0, (-p, -cy)), adv, cap[3] - cap[1])
    return _t[k]


def big(dst, M, text, x, y, size, t, t0, color=IVORY, fx="slam", out=None, stagger=.03, outline=0, track=0.0, base=300, op=1.0, letter=None, shadow=1.0):
    """Large poster word in Anton placed in world space (under camera M), animated letter by letter. x,y = centre."""
    if t < t0 - .02: return
    k = size / base; L = [word(c, "A", base, color, outline, shadow) if c != " " else (None, base * .22, 0) for c in text]
    tot = sum(l[1] for l in L) + track * base * (len(L) - 1); px = -tot / 2
    for i, (c, (tx, adv, _)) in enumerate(zip(text, L)):
        a = t - t0 - i * stagger; cx = px + adv / 2; px += adv + track * base
        if tx is None or a < 0: continue
        o = op; loc = np.eye(3)
        if fx == "slam": u = eo(a / .20, 3); loc = S(lerp(1.9, 1, back(a / .24, 1.2))); o *= cl(a / .07)
        elif fx == "rise": u = back(a / .34, 1.5); loc = T(0, base * .9 * (1 - u)) @ R(9 * (1 - u)); o *= cl(a / .12)
        elif fx == "drop": u = eo(a / .3); loc = T(0, -base * 1.4 * (1 - back(a / .36, 1.1))); o *= cl(a / .08)
        elif fx == "in": u = eo(a / .4); loc = S(lerp(.4, 1, u)); o *= u
        if letter: loc = letter(i, t) @ loc
        if out is not None: o *= cl((out - t) / .14)
        draw(dst, tx, M @ T(x, y) @ S(k) @ T(cx, 0) @ loc @ T(-adv / 2, 0), o)


def line(dst, t, idx, y, size=70, x=W / 2, out=None, hi={}, fx="pop", text={}, M=None, letter=None, color=IVORY, align="c", drift=1.0):
    """Caption line, one word at a time on the voice. The word being spoken is brighter and larger;
    the line itself keeps breathing so type is never frozen."""
    t0 = s_(idx[0])
    if t < t0 - .06 or (out is not None and t >= out): return
    it = []
    for i in idx:
        h = hi.get(i); tx = text.get(i, WORDS[i]["w"].replace("...", ""))
        kind, sz, col = ("P", size, color) if h is None else ("A", int(size * h[1]), h[0]); it.append((i, tx, word(tx, kind, sz, col), sz))
    gap = size * .26; tot = sum(q[2][1] for q in it) + gap * (len(it) - 1); px = {"c": -tot / 2, "l": 0, "r": -tot}[align]
    o = 1.0 if out is None else cl((out - t) / .12); ex = 0 if out is None else ei(1 - (out - t) / .12) * 26
    age = t - t0; B = (np.eye(3) if M is None else M) @ T(x + 6 * noise1(t * .9, 7) * drift, y - ex) @ S(1 + .018 * age * drift) @ R(.5 * noise1(t * .7, 4) * drift)
    for i, tx, (sp, adv, _), sz in it:
        a = t - s_(i) + .05; cx = px + adv / 2; px += adv + gap
        if a < 0: continue
        act = cl(1 - (t - e_(i)) / .25); sc = 1 + .055 * act; loc = np.eye(3); al = cl(a / .08)
        if fx == "pop": loc = T(0, size * .45 * (1 - back(a / .26, 2.2))) @ S(lerp(1.45, 1, eo(a / .2)))
        elif fx == "left": loc = T(-size * 1.6 * (1 - eo(a / .24, 4)), 0)
        elif fx == "right": loc = T(size * 1.6 * (1 - eo(a / .24, 4)), 0)
        elif fx == "up": loc = T(0, size * 1.1 * (1 - eo(a / .3, 4))) @ R(5 * (1 - eo(a / .3)))
        elif fx == "fade": loc = S(lerp(.82, 1, eo(a / .4))); al = cl(a / .2)
        if letter: loc = letter(i, t) @ loc
        draw(dst, sp, B @ T(cx, 0) @ S(sc) @ loc @ T(-adv / 2, 0), al * o, gain=lerp(.94, 1.08, act) if i not in hi else 1.0)


# ------------------------------------------------------------------ rope
def rope_pts(p0, p1, sag=0, vib=0, t=0, n=48, mode=2, w=26):
    u = np.linspace(0, 1, n); p = np.outer(1 - u, p0) + np.outer(u, p1); d = np.subtract(p1, p0); L = np.hypot(*d) + 1e-6; nx = np.array([-d[1], d[0]]) / L
    p[:, 1] += sag * 4 * u * (1 - u); p += np.outer(vib * np.sin(np.pi * mode * u) * math.cos(w * t), nx); return p
def rope(dst, pts, w=16, twist=0.0, op=1.0, col=(.13, .12, .72)):
    """Twisted crimson rope along a polyline, with shadow and strand shading."""
    pts = np.asarray(pts, np.float64)
    if len(pts) < 2: return
    x0, y0 = np.floor(pts.min(0) - 3 * w - 8).astype(int); x1, y1 = np.ceil(pts.max(0) + 3 * w + 8).astype(int)
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
    if x1 <= x0 or y1 <= y0: return
    ss = 16; P = lambda q: (np.round((q - [x0, y0]) * ss)).astype(np.int32).reshape(-1, 1, 2); h_, w_ = y1 - y0, x1 - x0
    d = np.hypot(*np.diff(pts, axis=0).T); s = np.r_[0, np.cumsum(d)]; L = s[-1]; step = max(w * .62, 3.0)
    m = np.zeros((h_, w_), np.uint8); cv2.polylines(m, [P(pts)], False, 255, max(int(w), 1), cv2.LINE_AA, 4)
    base = np.array(col) * 255; c = np.zeros((h_, w_, 3), np.uint8); c[:] = (base * .55).astype(np.uint8)
    ph = (twist % 1) * step; q = np.arange(-step + ph, L + step, step); X = np.interp(q, s, pts[:, 0]); Y = np.interp(q, s, pts[:, 1])
    gx, gy = np.gradient(pts[:, 0], np.maximum(s, 1e-9) + np.arange(len(s)) * 1e-9), np.gradient(pts[:, 1], np.maximum(s, 1e-9) + np.arange(len(s)) * 1e-9)
    tx, ty = np.interp(q, s, gx), np.interp(q, s, gy); n = np.hypot(tx, ty) + 1e-9; tx, ty = tx / n, ty / n
    for (a, b, u, v) in zip(X, Y, tx, ty):
        o = w * .5; l = w * .42; p1 = np.array([a - u * l + v * o, b - v * l - u * o]); p2 = np.array([a + u * l - v * o, b + v * l + u * o])
        cv2.line(c, tuple(P(p1)[0, 0].tolist()), tuple(P(p2)[0, 0].tolist()), (base * 1.0).tolist(), max(int(w * .36), 1), cv2.LINE_AA, 4)
        p3, p4 = p1 * .72 + p2 * .28, p1 * .45 + p2 * .55
        cv2.line(c, tuple(P(p3)[0, 0].tolist()), tuple(P(p4)[0, 0].tolist()), np.clip(base * 1.25 + 38, 0, 255).tolist(), max(int(w * .13), 1), cv2.LINE_AA, 4)
    D = dst[y0:y1, x0:x1]; a = m.astype(np.float32)[..., None] / 255 * op; f = int(w * .7)
    sh = cv2.GaussianBlur(cv2.warpAffine(m, np.float32([[1, 0, w * .25], [0, 1, w * .6]]), (w_, h_)), (0, 0), max(w * .45, 1)).astype(np.float32)[..., None] / 255 * .5 * op
    D *= 1 - sh; D *= 1 - a; D += c.astype(np.float32) / 255 * a


# ------------------------------------------------------------------ particles (deterministic)
def _h(n, k): return np.random.default_rng(1000 + k).random((n, 6))
def rain(dst, t, n=170, op=.30, ang=.32, sp=2300, k=1):
    r = _h(n, k); b = np.zeros((H, W), np.uint8)
    for a in r:
        v = sp * (.6 + .8 * a[2]); y = (a[1] * 1600 + v * t) % 1600 - 260; x = (a[0] * 2100 - y * ang) % 1900 - 230; l = 40 + 70 * a[3]
        cv2.line(b, (int(x), int(y)), (int(x - l * ang), int(y + l)), int(110 + 145 * a[4]), 1 + (a[5] > .75), cv2.LINE_AA)
    dst += b.astype(np.float32)[..., None] / 255 * op
def dots(dst, X, Y, Rr, C, blur=0, op=1.0):
    """additive soft dots; C (n,3)"""
    b = np.zeros((H // 2, W // 2, 3), np.uint8)
    for x, y, r, c in zip(X, Y, Rr, C):
        if -40 < x < W + 40 and -40 < y < H + 40 and r > .2: cv2.circle(b, (int(x * 8), int(y * 8)), int(max(r, 1) * 8), (np.asarray(c) * 255).clip(0, 255).tolist(), -1, cv2.LINE_AA, 4)
    if blur: b = cv2.addWeighted(b, 1, cv2.GaussianBlur(b, (0, 0), blur), .9, 0)
    dst += cv2.resize(b, (W, H), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255 * op
def spray(dst, t, t0, p, n=90, v=900, g=1500, ang=(-160, -20), life=1.1, k=5, size=5, col=(.95, .95, .9), op=.9):
    a = t - t0
    if not 0 <= a < life: return
    r = _h(n, k); th = np.radians(ang[0] + (ang[1] - ang[0]) * r[:, 0]); s = v * (.25 + .95 * r[:, 1]); f = (1 - a / life)
    dots(dst, p[0] + np.cos(th) * s * a + (r[:, 3] - .5) * 160, p[1] + np.sin(th) * s * a + g * a * a / 2, size * .62 * (.3 + 1.3 * r[:, 2] ** 2) * (.5 + .5 * f), np.outer((.35 + .65 * r[:, 4]) * f, col), 2, op * cl(a / .10) * .85)
def embers(dst, t, n=70, k=9, up=170, side=60, col=(.18, .50, 1.0), op=.9, size=3.2):
    r = _h(n, k); y = H + 60 - ((r[:, 1] * 1300 + up * (.5 + r[:, 2]) * t) % 1250); x = (r[:, 0] * 1700 + side * t * (.4 + r[:, 3])) % 1700 - 130 + 24 * np.sin(t * (1 + 2 * r[:, 4]) + 9 * r[:, 5])
    fl = .45 + .55 * np.abs(np.sin(t * (3 + 5 * r[:, 3]) + 20 * r[:, 0])); dots(dst, x, y, size * (.35 + r[:, 2]), np.outer(fl * (.4 + .6 * r[:, 4]), col), 4, op)
def dust(dst, t, n=60, k=12, op=.35, col=(.8, .92, 1), fall=14, size=2.6):
    r = _h(n, k); x = (r[:, 0] * 1600 + 22 * t * (r[:, 1] - .3) * 2 + 20 * np.sin(t * .8 + 9 * r[:, 2])) % 1600 - 80; y = (r[:, 3] * 1200 + fall * t * (.3 + r[:, 4])) % 1200 - 60
    dots(dst, x, y, size * (.4 + r[:, 5]), np.outer(.3 + .7 * r[:, 1], col), 2, op)


# ------------------------------------------------------------------ frame tools
def mblur(a, k, axis=0):
    k = int(abs(k)) | 1; return a if k < 5 else cv2.blur(a, (k, 1) if axis == 0 else (1, k))
def whip(A, B, u, dx=1, dy=0):
    """camera whips from A to B; both smear with the speed"""
    f = io5(u); v = 30 * u * u * (1 - u) ** 2 / 1.875
    n = (W if dx else H); o = int(f * n); st = np.concatenate([A, B] if (dx + dy) > 0 else [B, A], axis=1 if dx else 0); o = o if dx + dy > 0 else n - o
    q = st[:, o:o + W] if dx else st[o:o + H]; return mblur(q, v * 260, 0 if dx else 1)
def circ(x, y, r, soft=3): return np.clip((r - np.hypot(XX - x, YY - y)) / soft, 0, 1)[..., None]
def glow(dst, x, y, r, col, op=1.0, p=2.0):
    q = np.exp(-(((XX[::4, ::4] - x) ** 2 + (YY[::4, ::4] - y) ** 2) / (r * r)) ** (p / 2)); dst += cv2.resize(q, (W, H))[..., None] * np.array(col, np.float32) * op


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = (1 - .40 * np.clip(((xx - W / 2) / (W * .64)) ** 2 + ((yy - H / 2) / (H * .68)) ** 2, 0, 1.4) ** 1.5)[..., None]
_r = np.random.default_rng(7); GRAIN = [cv2.GaussianBlur(cv2.resize(_r.normal(0, .31, (H // 2, W // 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), .6)[..., None] for _ in range(8)]
LUM = np.array([.0722, .7152, .2126], np.float32)
def grade(a, sat=.86, ex=1.0, warm=1.0):
    """one look over every painting, applied before the type so words stay clean"""
    l = (a @ LUM)[..., None]; a = np.clip((l + (a - l) * sat) * ex, 0, 1.4); a = np.minimum(a, 1); a = a * (.62 + .38 * a * (3 - 2 * a)) if False else a * .6 + a * a * (3 - 2 * a) * .4
    return a * np.array([1 - .06 * warm, 1.0, 1 + .03 * warm], np.float32) * VIG
