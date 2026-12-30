"""Effects shared by the scenes (from Part 5): looks, fog, stars, shock waves, glowing lines, turning Earth, the book, transitions."""
from engine import *
from engine import _h, _r, _t
RED, AMBER, SKY = (.14, .12, .96), (.30, .68, 1.0), (1.0, .82, .55)
I3 = np.eye(3); _cc = {}
VE = np.load(os.path.join(HERE, "cut/voice_env.npy"))
CV = (643, 1040)
def loud(t): return np.interp(np.asarray(t) * 120, np.arange(len(VE)), VE, 0, 0)
def lut(stops, amt=1.0, gamma=1.0):
    x = np.linspace(0, 1, 256) ** gamma; p = np.linspace(0, 1, len(stops)); return np.stack([np.interp(x, p, [s[c] for s in stops]) for c in range(3)], 1).astype(np.float32), amt
HOT = lut([(.012, .010, .018), (.03, .035, .32), (.05, .20, .80), (.30, .66, 1.0), (.84, .97, 1.0)], .84)
EMBER = lut([(.012, .010, .018), (.03, .03, .24), (.05, .10, .58), (.10, .30, .90), (.38, .70, 1.0)], .92)
COLD = lut([(.035, .012, .008), (.26, .11, .03), (.66, .36, .12), (.96, .74, .46), (1, .98, .93)], .72)
def tone(a, L, ex=1.0, vig=True):
    t, k = L; l = np.clip(a @ LUM * ex, 0, 1); q = t[(l * 255).astype(np.uint8)]; a = np.clip(a * ex, 0, 1) * (1 - k) + q * k; return a * VIG if vig else a
def toned(name, mask, L, ex=1.0, levels=None):
    """cut-out with the look baked in; optional list of jaw openings"""
    k = (name, mask, id(L[0]), ex)
    if k not in _cc:
        im = cv2.imread(os.path.join(HERE, "images", name + ".jpg")).astype(np.float32) / 255; al = cv2.imread(os.path.join(HERE, "cut", mask + ".png"), 0); im = (np.clip(tone(im, L, ex, False), 0, 1) * 255).astype(np.uint8)
        ys, xs = np.where(al > 8); y0, y1, x0, x1 = max(ys.min() - 4, 0), ys.max() + 5, max(xs.min() - 4, 0), xs.max() + 5; im, al = im[y0:y1, x0:x1], al[y0:y1, x0:x1]
        if levels is None: _cc[k] = Tex(im, al, 1.0, (x0, y0))
        else:
            (mx, top, bot, wx, amp), n = levels, 6; o = []; X, Y = np.meshgrid(np.arange(im.shape[1], dtype=np.float32), np.arange(im.shape[0], dtype=np.float32)); wx = np.exp(-np.abs((X + x0 - mx) / wx) ** 3)
            for i in range(n):              # the lower jaw slides, everything under it follows softly
                d = lerp(-.55, 1, i / (n - 1)) * amp; g = np.clip((Y + y0 - top) / (bot - top), 0, 1); g = g * g * (3 - 2 * g); f = np.clip(1 - (Y + y0 - bot - 40) / 420, 0, 1); f = f * f * (3 - 2 * f); my = (Y - d * g * f * wx).astype(np.float32)
                o.append(Tex(cv2.remap(im, X, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), cv2.remap(al, X, my, cv2.INTER_LINEAR), 1.0, (x0, y0)))
            _cc[k] = o
    return _cc[k]
def shade(a, top=.0, bot=.0):
    """darken the top/bottom so type stays readable"""
    y = YY[:, :1]; a *= (1 - top * np.clip(1 - y / 420, 0, 1) ** 1.3 - bot * np.clip((y - 640) / 400, 0, 1) ** 1.2)[..., None]; return a
def fogtex():
    if "fog" not in _cc:
        r = np.random.default_rng(5); n = np.zeros((512, 512), np.float32)
        for k, w in ((64, 1), (28, .55), (12, .28), (5, .12)): q = np.tile(r.normal(0, 1, (512, 512)).astype(np.float32), (3, 3)); q = cv2.GaussianBlur(q, (0, 0), k)[512:1024, 512:1024]; n += q / q.std() * w
        _cc["fog"] = np.clip(.5 + n / n.std() * .24, 0, 1)
    return _cc["fog"]
def fog(a, t, op, col, vx=60, vy=-12, z=1.0, y0=None, k=0):
    q = 0
    for i, (s, v) in enumerate(((1.0, 1.0), (.55, 1.7))): q = q + cv2.warpAffine(fogtex(), np.float32([[s * z / 2, 0, (17 * k + vx * v * t) / 4], [0, s * z / 2, vy * v * t / 4 + 90 * i]]), (360, 270), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_WRAP)
    q = np.clip(q * .5 - .30, 0, 1) * 1.6; q = cv2.resize(q, (W, H), interpolation=cv2.INTER_CUBIC)
    if y0 is not None: q = q * np.clip((YY - y0) / 260, 0, 1)
    q = np.clip(q * op, 0, .95)[..., None]; a *= 1 - q; a += q * np.array(col, np.float32); return a
def stars(a, t, v=.10, n=260, k=70, op=1.0, c=(720, 540), col=(1, .93, .84)):
    """a star field that flies toward the camera"""
    r = _h(n, k); z = (r[:, 2] - v * t) % 1.0 + .03; x = c[0] + (r[:, 0] - .5) * 760 / z; y = c[1] + (r[:, 1] - .5) * 620 / z; f = np.clip((1.03 - z) * 3, 0, 1) * (.35 + .65 * r[:, 3]) * (.8 + .2 * np.sin(t * 5 + 40 * r[:, 4])); dots(a, x, y, np.clip(.42 / z, .8, 3.6) * (.5 + .8 * r[:, 5]), np.outer(f, col), 3, op)
def shock(a, x, y, q, amp=46, v=1900):
    """a shock wave that really bends the picture"""
    if not 0 < q < .7: return a
    d = np.hypot(XX - x, YY - y) + 1; r = v * q ** .8; g = amp * math.exp(-q * 4.5) * np.exp(-((d - r) / (46 + 90 * q)) ** 2); a = cv2.remap(a, (XX - (XX - x) / d * g).astype(np.float32), (YY - (YY - y) / d * g).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
    return a + (np.exp(-((d - r) / (12 + 40 * q)) ** 2) * .55 * math.exp(-q * 5))[..., None]
def bright(a, P, col, w=5, gl=1.0, op=1.0):
    """glowing line through points P"""
    P = np.asarray(P, float); b = np.zeros((H // 4, W // 4), np.uint8); cv2.polylines(b, [np.round(P * 4).astype(np.int32)], False, 255, max(int(w * .55), 1), cv2.LINE_AA, 4); g = cv2.GaussianBlur(b, (0, 0), 1.6 + w * .22).astype(np.float32) / 255 + .8 * cv2.GaussianBlur(b, (0, 0), 7).astype(np.float32) / 255
    a += cv2.resize(g, (W, H))[..., None] * np.array(col, np.float32) * gl * op; m = np.zeros((H, W), np.uint8); cv2.polylines(m, [np.round(P * 16).astype(np.int32)], False, 255, max(int(w), 1), cv2.LINE_AA, 4); m = m.astype(np.float32)[..., None] / 255 * op; a *= 1 - m; a += m * (np.array(col, np.float32) * (.45 if sum(col) > 1.7 else .82) + (.55 if sum(col) > 1.7 else .18))
def ghost(a, M, w, x, y, size, t, t0, col, edge, fx, out, stagger=.02, letter=None, op=.42):
    big(a, M, w, x, y, size, t, t0, col, fx, out, stagger, op=op, letter=letter, shadow=0); big(a, M, w, x, y, size, t, t0, edge, fx, out, stagger, outline=5, letter=letter, shadow=0)
def buzz(k): return lambda i, t: T(k * loud(t) * math.sin(t * 61 + i * 2.3), k * loud(t) * math.cos(t * 53 + i * 1.7)) @ R(k * .12 * loud(t) * math.sin(t * 47 + i))
def bob(i, q): return T(0, 8 * math.sin(q * 3 - i * .7)) @ R(1.0 * math.sin(q * 2.4 - i))
def FL(w): return T(w, 0) @ S(-1, 1)      # mirror a picture
def twist(a, k, z=1.0, c=(720, 540)):
    dx, dy = (XX - c[0]) / z, (YY - c[1]) / z; r = np.hypot(dx, dy); th = k * np.exp(-r / 420); co, si = np.cos(th), np.sin(th); return cv2.remap(a, (c[0] + co * dx - si * dy).astype(np.float32), (c[1] + si * dx + co * dy).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
def glyph(text, size, n, k):
    if ("gl", text) not in _cc:
        f = font("A", size); l = f.getlength(text); im = Image.new("L", (int(l) + 40, int(size * 1.6)), 0); ImageDraw.Draw(im).text((20, 10), text, font=f, fill=255); m = np.asarray(im); e = cv2.morphologyEx(m, cv2.MORPH_GRADIENT, np.ones((3, 3))); ys, xs = np.where(e > 100); r = np.random.default_rng(k); i = r.choice(len(xs), n * 6 // 10); yy_, xx_ = np.where(m > 100); j = r.choice(len(xx_), n - len(i)); b = f.getbbox(text); _cc["gl", text] = np.r_[np.c_[xs[i], ys[i]], np.c_[xx_[j], yy_[j]]].astype(float) - [20 + l / 2, 10 + (b[1] + b[3]) / 2]
    return _cc["gl", text]
def rays(a, x, y, t, op, col=(.55, .85, 1), r0=200, L=900):
    if "ray" not in _cc: q = np.random.default_rng(4).random(720).astype(np.float32); q = cv2.GaussianBlur(np.tile(q, 3)[None], (0, 0), 2.2)[0][720:1440]; _cc["ray"] = np.clip((q - q.mean()) / q.std() * .35 + .4, 0, 1.4)
    gx, gy = XX[::4, ::4] - x, YY[::4, ::4] - y; d = np.hypot(gx, gy); th = (np.degrees(np.arctan2(gy, gx)) * 2 + t * 16) % 720; th2 = (np.degrees(np.arctan2(gy, gx)) * 2 - t * 11 + 300) % 720; R_ = _cc["ray"]; q = R_[th.astype(int) % 720] * R_[th2.astype(int) % 720] * np.exp(-np.clip(d - r0, 0, 1e4) / (L * .42)); a += cv2.resize(q.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)[..., None] * np.array(col, np.float32) * op
def globe(a, x, y, r, t, spin=0.0, op=1.0):
    """the photograph of Earth wrapped on a turning ball, lit from the right"""
    x0, x1, y0, y1 = int(max(x - r - 3, 0)), int(min(x + r + 3, W)), int(max(y - r - 3, 0)), int(min(y + r + 3, H))
    if x1 - x0 < 4 or y1 - y0 < 4: return
    u, v = (XX[y0:y1, x0:x1] - x) / r, (YY[y0:y1, x0:x1] - y) / r; d2 = u * u + v * v; n = np.sqrt(np.clip(1 - d2, 0, 1)); c, s = math.cos(spin), math.sin(spin); X = u * c - n * s; Z = u * s + n * c; k = np.maximum(np.hypot(X, v) / .985, 1); im = tex("earth6").l[0 if r > 330 else 1]; f = im.shape[1] / 2048; q = cv2.remap(im, ((1024 + 747 * X / k) * f).astype(np.float32), ((1024 + 747 * v / k) * f).astype(np.float32), cv2.INTER_LINEAR).astype(np.float32) / 255
    li = np.clip((u * .62 + v * .34 + n * .70) * 1.25 + .06, .015, 1.15); m = np.clip((1 - np.sqrt(d2)) * r / 1.5, 0, 1)[..., None] * op; rim = np.exp(-((1 - np.sqrt(np.minimum(d2, 1))) / .05)) * np.clip(li, 0, 1); D = a[y0:y1, x0:x1]; D *= 1 - m; D += (q * li[..., None] * 1.12 + rim[..., None] * np.array([.75, .42, .16], np.float32)) * m
def quad(cx, cy, w, h, ry, rx=0, rz=0, f=2200):
    a, b, c = (math.radians(v) for v in (ry, rx, rz)); X = np.array([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], float); Ry = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); Rx = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]); Rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    p = X @ (Rz @ Rx @ Ry).T; k = f / (f + p[:, 2]); q = np.c_[cx + p[:, 0] * k, cy + p[:, 1] * k].astype(np.float32); return cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), q).astype(np.float64)
def ap3(M, p): q = M @ np.array([p[0], p[1], 1.0]); return q[0] / q[2], q[1] / q[2]
def solid(n, col=(255, 255, 255)):
    if n not in _cc: _cc[n] = Tex(cv2.imread(os.path.join(HERE, "images/cover.jpg")) if n == "cov" else np.full((CV[1], CV[0], 3), col, np.uint8), np.full((CV[1], CV[0]), 255, np.uint8))
    return _cc[n]
def shards(n=(9, 7)):
    if "sh" not in _cc:
        r = np.random.default_rng(12); gx, gy = n; P = np.array([[(i * W / gx + (r.uniform(-.38, .38) * W / gx if 0 < i < gx else 0), j * H / gy + (r.uniform(-.38, .38) * H / gy if 0 < j < gy else 0)) for i in range(gx + 1)] for j in range(gy + 1)]); L = []
        for j in range(gy):
            for i in range(gx): a, b, c, d = P[j, i], P[j, i + 1], P[j + 1, i + 1], P[j + 1, i]; L += [np.array([a, b, c]), np.array([a, c, d])] if r.random() > .5 else [np.array([a, b, d]), np.array([b, c, d])]
        _cc["sh"] = L
    return _cc["sh"]
def shatter(A, Bk, q, org=(720, 560), v0=1.0):
    """frame A breaks into flying pieces over Bk"""
    out = Bk.copy(); im = (np.clip(A, 0, 1) * 255).astype(np.uint8); L = []
    for k_, p in enumerate(shards()):
        c = p.mean(0); d = c - org; r = np.hypot(*d) + 1; g = max(q - r * .00016, 0); h_ = (math.sin(k_ * 12.9) * 43758.5) % 1; L.append((h_, p, c, d / r, g))
    for h_, p, c, d, g in sorted(L, key=lambda x: x[0]):
        s = 1 + g * (1.0 + 3.2 * h_); off = d * (260 + 900 * h_) * g * 1.6 * v0 + [0, 900 * g * g]; M = T(*(c + off)) @ R((h_ - .5) * 260 * g) @ S(s) @ T(*-c); v = np.array([ap(M, x) for x in p]); x0, y0 = np.maximum(np.floor(v.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(v.max(0)).astype(int) + 1, [W, H])
        if x1 - x0 < 2 or y1 - y0 < 2: continue
        w = cv2.warpAffine(im, (T(-x0, -y0) @ M)[:2], (int(x1 - x0), int(y1 - y0)), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101); m = np.zeros((y1 - y0, x1 - x0), np.uint8); pv = [np.round((v - [x0, y0]) * 16).astype(np.int32)]; cv2.fillPoly(m, pv, 255, cv2.LINE_AA, 4); eg = np.zeros_like(m); cv2.polylines(eg, pv, True, 255, 3, cv2.LINE_AA, 4)
        D = out[y0:y1, x0:x1]; al = m.astype(np.float32)[..., None] / 255 * cl(1.5 - g * 2.0); D *= 1 - al; D += (w.astype(np.float32) / 255 * (1 + .35 * (h_ - .5)) + eg[..., None].astype(np.float32) / 255 * .30 * (g > 0)) * al
    return out
def zoomed(a, z, c=(720, 540), rot=0.0, bm=cv2.BORDER_REFLECT_101): return cv2.warpAffine(a, (T(*c) @ R(rot) @ S(z) @ T(-c[0], -c[1]))[:2], (W, H), flags=cv2.INTER_LINEAR, borderMode=bm)
def zblur(a, k, c=(720, 540)):
    for i in (1, 2, 4): a = .5 * a + .5 * zoomed(a, 1 + k * i / 4, c)
    return a
def swirl(A, Bk, u): f = io(u); a = twist(A, 7 * ei(u * 1.15, 2), 1 / (1 + 1.6 * f)); b = twist(Bk, -7 * (1 - f) ** 2, 1 + .5 * (1 - f)); m = np.clip((io(u) * 1500 - np.hypot(XX - 720, YY - 540)) / 260, 0, 1)[..., None]; return a * (1 - m) + b * m
def portal(A, Bk, u, c=(720, 540), col=(.3, .6, 1), zin=2.6, r1=1100):
    """fly through a point of A into Bk"""
    f = ei(u, 2); r = r1 * f; a = zblur(zoomed(A, 1 + zin * f, c), .25 * math.sin(math.pi * u), c); b = zoomed(Bk, lerp(.55, 1, eo(u, 2)), c) if u < 1 else Bk; m = circ(*c, r, 3 + 60 * f); d = np.hypot(XX - c[0], YY - c[1]); return a * (1 - m) + b * m + (np.exp(-np.abs(d - r) / (8 + 40 * f)) * (1 - u) ** .5 * cl(u * 6))[..., None] * np.array(col, np.float32)
