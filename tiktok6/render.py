"""TikTok Part 5 "You can't win an argument with an idiot". Real photographs this time: bulls, apes, a hurricane,
an eclipse, spacecraft. A sound line runs through it: jagged noise with the idiot, one calm wave with the genius.

  python render.py preview 0.5,3.2      -> checks/p_<t>.jpg
  python render.py part 0 4             -> renders chunk 0 of 4 (run the chunks in parallel)
  python render.py join 4               -> final_4x3.mp4 (needs audio_mix.wav from sound.py)
"""
import subprocess, sys
from engine import *
from engine import _h, _r, _t

DUR = 55.4
HIT = s_(2) - .02                       # the bulls meet
FREEZE = s_(48) - .38                   # the world stops for the genius
B = dict(noise=2.42, louder=s_(14) - .10, circles=s_(20) - .16, bulbs=s_(28) - .12, eye=s_(38) - .22, chess=s_(44) + .14, stars=s_(52) - .22, ask=s_(56) - .10,
         hole=s_(62) - .16, right=s_(70) - .10, honest=s_(77) - .02, dock=s_(89) - .16, boom=s_(104) - .05, earth=s_(107) - .10, donkey=s_(111) - .10,
         war=s_(120) - .12, space=s_(125) + .10, book=s_(131) - .16, quiz=s_(140) - .12, dark=s_(152) - .06)
IMPACTS += [(HIT, 40), (s_(7), 22), (s_(10), 14), (s_(13), 26), (s_(16), 15), (s_(19), 26), (s_(22), 12), (s_(27), 14), (s_(37), 24), (s_(43), 9), (s_(47), 30), (s_(69), 7),
            (s_(71), 12), (s_(79), 14), (s_(83), 9), (s_(94), 5), (s_(106), 34), (s_(117), 20), (s_(122), 34), (s_(124), 26), (s_(135), 10), (s_(139), 18), (s_(143), 12)]
RED, AMBER, SKY = (.14, .12, .96), (.30, .68, 1.0), (1.0, .82, .55)
I3 = np.eye(3); _cc = {}

VE = np.load(os.path.join(HERE, "cut/voice_env.npy"))
def loud(t): return np.interp(np.asarray(t) * 120, np.arange(len(VE)), VE, 0, 0)


# ---------------------------------------------------------------- looks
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
def voiceline(t, jag, amp, n=150, x0=-20, x1=W + 20, y=0.0, sp=2600):
    """the sound line: driven by the real loudness of the voice. jag 1 = noise, 0 = one calm wave"""
    x = np.linspace(x0, x1, n); e = loud(t - np.abs(x - 720) / sp) * .9 + .06; k = int(t * 20); r = np.random.default_rng(900 + k).uniform(-1, 1, n) * (np.arange(n) % 2 * 2 - 1); r2 = np.sin(x * .016 - t * 8) * .75 + .25 * np.sin(x * .034 - t * 11); return np.c_[x, y + amp * e * (np.abs(r) * (np.arange(n) % 2 * 2 - 1) * jag + r2 * (1 - jag))]
def ghost(a, M, w, x, y, size, t, t0, col, edge, fx, out, stagger=.02, letter=None, op=.42):
    big(a, M, w, x, y, size, t, t0, col, fx, out, stagger, op=op, letter=letter, shadow=0); big(a, M, w, x, y, size, t, t0, edge, fx, out, stagger, outline=5, letter=letter, shadow=0)
def buzz(k): return lambda i, t: T(k * loud(t) * math.sin(t * 61 + i * 2.3), k * loud(t) * math.cos(t * 53 + i * 1.7)) @ R(k * .12 * loud(t) * math.sin(t * 47 + i))
def bob(i, q): return T(0, 8 * math.sin(q * 3 - i * .7)) @ R(1.0 * math.sin(q * 2.4 - i))
def FL(w): return T(w, 0) @ S(-1, 1)      # mirror a picture


# ---------------------------------------------------------------- 1 two bulls
def bulls(t, d, z, cx=1110, cy=600, lo=(0, 0, 0), ro=(0, 0, 0), words=None):
    """d = distance between them; lo/ro = extra (x, y, angle) for the left / right bull"""
    zb = 1.10 + (z - .62) * .7; a = plate(tex("bulls_bg"), cam(t, 1110 + (cx - 1110) * .5, 640, zb)); a = tone(np.clip(a * 1.5 - .22, 0, 1), HOT); fog(a, t, .60, (.26, .56, 1.0), 90, -10, 1.0, 330); shade(a, .62, .35); M = cam(t, cx, cy, z)
    if words: words(a, M, 0)
    for (o, m, s, g) in ((ro, "bulls_R", 1, 1.0), (lo, "bulls_L", -1, 1.1)):
        x, y, r = o; gal = 9 * abs(math.sin(t * 15 + s)) * min(d / 60, 1); draw(a, toned("bulls", m, EMBER, 1.12), M @ T(s * d / 2 + x, y - gal) @ about((1110 + s * 520, 850), R(r + s * 1.3 * math.sin(t * 13) * min(d / 90 + .35, 1))), 1, g)
    if words: words(a, M, 1)
    fog(a, t, .62, (.22, .48, .95), 160, -20, 1.5, 640, 3); return a
def s1(t):
    q = t - HIT; d = 620 * (1 - ei(t / HIT, 1.4)) if q < 0 else 46 * math.exp(-6 * q) * abs(math.sin(q * 16)); push = 26 * math.sin(q * 5.2) * cl(q / .3) if q > 0 else 0; z = keys(t, [(0, .60), (HIT, .80), (HIT + .10, 1.0), (HIT + .85, .74), (2.8, .69)], io)
    def w(a, M, front):
        col, f = (IVORY, big) if not front else (None, None)
        if not front: big(a, I3, "YOU CAN'T", 720, 108, 180, t, -.4, IVORY, "slam", None, .02, letter=buzz(9)); big(a, I3, "WIN", 720, 355, 335, t, s_(2) - .04, RED, "slam", None, .02, letter=buzz(12))
        else: ghost(a, I3, "WIN", 720, 355, 335, t, s_(2) - .04, RED, (.55, .75, 1), "slam", None, .02, buzz(12), .30)
    a = bulls(t, d, z, 1110 + .4 * push, 600, (push, 0, -3.5 * math.exp(-4 * max(q, 0)) * (q > 0)), (push, 0, 3.5 * math.exp(-4 * max(q, 0)) * (q > 0)), w)
    if q > 0: spray(a, t, HIT, (720, 590), 150, 1500, 1500, (-175, -5), 1.0, 5, 6, (.35, .65, 1)); a = shock(a, 720, 580, q, 60); embers(a, t, 60, 9, 260, 120)
    shade(a, 0, .5); line(a, t, [3, 4, 5, 6], 806, 88, 720); big(a, I3, "IDIOT", 720, 975, 215, t, s_(7) - .03, IVORY, "slam", None, .03, letter=buzz(14)); return a


# ---------------------------------------------------------------- 2 facts against noise
def paper(i):
    k = f"pap{i}"
    if k not in _cc:
        w, h = 520, 680; r = np.random.default_rng(40 + i); p = np.full((h, w, 3), (214, 230, 238), np.uint8); p = np.clip(p + r.normal(0, 3, (h, w, 1)), 0, 255).astype(np.uint8); ink = (52, 44, 40); y = 150
        tx, ad, _ = word(("FACT", "PROOF", "DATA", "LOGIC", "FACT")[i], "A", 92, (.12, .11, .72) if i % 2 == 0 else (.16, .14, .13), 0, 0); f = p.astype(np.float32) / 255; draw(f, tx, T(42, 78)); p = (f * 255).clip(0, 255).astype(np.uint8)
        if i % 2: 
            pts = np.c_[np.linspace(50, w - 50, 9), 420 - 230 * np.linspace(0, 1, 9) ** 1.3 + r.uniform(-24, 24, 9)].astype(np.int32); cv2.polylines(p, [pts], False, (40, 36, 190), 9, cv2.LINE_AA); cv2.line(p, (46, 170), (46, 440), ink, 4); cv2.line(p, (46, 440), (w - 40, 440), ink, 4); y = 480
        else:
            for b in range(5): bh = int(60 + 34 * b + r.uniform(0, 40)); cv2.rectangle(p, (60 + 84 * b, 430 - bh), (118 + 84 * b, 430), (60, 52, 48) if b < 4 else (40, 36, 190), -1)
            y = 480
        while y < h - 40: cv2.line(p, (46, y), (int(w - 46 - (r.random() > .7) * 180 * r.random()), y), (120, 112, 104), 7, cv2.LINE_AA); y += 27
        _cc[k] = Tex(p, np.full((h, w), 255, np.uint8))
    return _cc[k]
JAW_C = (1640, 1010, 1400, 400, 95); JAW_L = (1500, 470, 1330, 420, 110)
def ape(a, M, t, k=None, g=1.0):
    e = float(loud(t)); L = toned("chimp", "chimp_a", HOT, 1.12, JAW_C); draw(a, L[int(cl((e if k is None else k) * 1.25) * 5 + .5)], M @ FL(2800), 1, g)
def rings(a, t, x, y, op, col, n=6, sp=.9, jag=1.0, d0=200, ang=(120, 245)):
    """torn sound waves pouring out of a mouth"""
    for i in range(n):
        q = (t * sp + i / n) % 1; r = d0 + 1300 * q ** 1.2; th = np.radians(np.linspace(*ang, 46)); k = np.random.default_rng(int(t * 15) * 7 + i).uniform(-1, 1, 46) * (10 + 46 * q) * jag; bright(a, np.c_[x + np.cos(th) * (r + k), y + np.sin(th) * (r + k)], col, 3 + 5 * (1 - q), .8, op * math.sin(math.pi * q) ** .7)
def s2(t):
    f0 = B["noise"]; T0 = s_(13) - .03; q = t - T0; M0 = cam(t, 1400, 800, 1.0 + .05 * (t - f0)); a = plate(tex("chimp_bg"), M0, wob=(3, 0, 1, t)); a = tone(a * .55, EMBER); fog(a, t, .4, (.05, .10, .40), 120, 0, 1.2, None, 5); shade(a, .5, .4)
    up = back((t - s_(11) + .02) / .34, 1.3) if t > s_(11) - .02 else 0; sc = .74 + .05 * up + .16 * eo(q / .16) * math.exp(-1.2 * max(q, 0)) * (q > 0) + .035 * loud(t); 
    if up > 0: ape(a, T(880 + 6 * math.sin(t * 40) * loud(t), 600 + 1200 * (1 - up) + 8 * math.sin(t * 3)) @ R(-4 * max(math.sin(q * 5), 0) * (q > 0)) @ S(sc) @ T(-1167, -1133), t, None if q > -.02 else .1)
    if q > 0: rings(a, t, 860, 600, .85 * cl(q / .1), (.10, .22, .95))
    r = _h(16, 31); it = []                                                  # sheets of facts fly in, stop in formation, then the scream hits them
    for i in range(16):
        c, w_ = i % 5, i // 5; tx, ty = 150 + 285 * c + 60 * (w_ % 2), 250 + 330 * w_ + 40 * math.sin(c); u = eo((t - f0 - .02 * i) / .42, 3); z = .44 + .30 * r[i, 2]; x = lerp(-700 - 300 * r[i, 0], tx, u) + 9 * math.sin(t * 3 + i); y = lerp(1500 * (r[i, 1] - .2), ty, u) + 9 * math.cos(t * 2.6 + i); an = lerp(-90, -9 + 18 * r[i, 3], u) + 3 * math.sin(t * 4 + i); ry = 0.0
        if t > s_(11): x -= 330 * io((t - s_(11)) / .3) * (tx / 1440)
        if q > 0: v = 1300 + 1700 * r[i, 4]; x -= v * q; y += (r[i, 5] - .5) * 1500 * q + 60 * math.sin(q * 20 + i); an += (r[i, 3] - .5) * 1500 * q; z *= 1 + 2.6 * q * (r[i, 0] > .55); ry = q * (9 + 8 * r[i, 1])
        it.append((z, x, y, an, ry, i))
    for z, x, y, an, ry, i in sorted(it): draw(a, paper(i % 5), T(x, y) @ R(an) @ S(z * math.cos(ry), z) @ T(-260, -340), 1, (.70 + .16 * math.cos(ry * 1.3 + an * .02)) * (1 - .45 * io((t - s_(11)) / .25)))
    o = s_(11) - .02; shade(a, 0, .55 if t < o else .4); line(a, t, [8, 9], 596, 100, 720, o); big(a, I3, "FACTS", 720, 835, 340, t, s_(10) - .03, IVORY, "slam", o + .05, .02)
    line(a, t, [11, 12], 150, 88, 330, None, {}, "right"); big(a, I3, "NOISE", 420, 900, 300, t, T0, RED, "slam", None, .015, letter=buzz(40)); 
    if q > 0: a = shock(a, 860, 600, q, 70)
    return a


# ---------------------------------------------------------------- 3 louder, louder
def edge3(t):
    b = keys(t, [(B["louder"], 760), (s_(16), 740), (s_(16) + .14, 1010), (s_(17), 960), (s_(19), 930), (s_(19) + .16, 420), (B["circles"] + .3, 360)], io); y = np.linspace(-20, H + 20, 64); k = int(t * 20); r = np.random.default_rng(k).uniform(.2, 1, 64) * (np.arange(64) % 2 * 2 - 1); e = float(loud(t)); return np.c_[b + (y - 540) * -.16 + r * (14 + 95 * e), y]
def s3(t):
    e = float(loud(t)); f0 = B["louder"]; q1, q2 = t - s_(16), t - s_(19); z1 = .60 + .03 * (t - f0) + .12 * eo(q1 / .15) * (q1 > 0) * math.exp(-1.5 * max(q1, 0)) + .03 * e; z2 = .60 + .02 * (t - f0) + .42 * back(q2 / .22, 1.2) * (q2 > 0) + .05 * e
    L = toned("lion", "lion_a", HOT, .96, JAW_L); lev = lambda v: L[int(cl(v * 1.25) * 5 + .5)]; ML = cam(t, 2010 - 40 * (q1 > 0) * eo(q1 / .3), 935 if z1 < .62 else 860, z1, 1.2 * math.sin(t * 2.1)); a = tone(plate(tex("lion"), ML, gain=.40), EMBER); you = t < s_(17)
    draw(a, lev(e if you else .15 + .2 * e), ML); b = tone(plate(tex("chimp_bg"), cam(t, 1300, 800, .95 + .4 * z2), gain=.5), HOT)
    x2 = lerp(1120, 800, eo(q2 / .2) if q2 > 0 else 0); ape(b, T(x2 + 7 * e * math.sin(t * 60), 640) @ R(3 * math.sin(t * 2.6)) @ S(z2 * 1.05) @ T(-1190, -1080), t, None if not you else .15)
    if you: rings(a, t, 470, 560, .6 * cl(q1 / .1), AMBER, 5, 1.0, 1, 160, (-60, 60)) if q1 > 0 else None
    elif q2 > 0: rings(b, t, x2 - 20, 690, .8, (.12, .25, 1), 6, 1.1, 1.2, 160, (110, 250))
    P = edge3(t); m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(np.r_[P, [[W + 60, H + 20], [W + 60, -20]]] * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); m = m.astype(np.float32)[..., None] / 255; a = a * (1 - m) + b * m; bright(a, P, (.35, .62, 1.0), 7, 1.3); embers(a, t, 50, 19, 260, 90); shade(a, .35, .5)
    line(a, t, [14, 15], 752, 92, 385, s_(17) - .02); big(a, I3, "LOUDER", 385, 915, 235, t, s_(16) - .03, IVORY, "slam", s_(17) + .02, .015, letter=buzz(16)); line(a, t, [17, 18], 100, 96, 1060, None, {}, "left"); big(a, I3, "LOUDER", 720, 925, 340, t, s_(19) - .03, RED, "slam", None, .012, letter=buzz(30))
    if q2 > 0: a = shock(a, x2, 690, q2, 60)
    return a


# ---------------------------------------------------------------- 4 going in circles
def twist(a, k, z=1.0, c=(720, 540)):
    dx, dy = (XX - c[0]) / z, (YY - c[1]) / z; r = np.hypot(dx, dy); th = k * np.exp(-r / 420); co, si = np.cos(th), np.sin(th); return cv2.remap(a, (c[0] + co * dx - si * dy).astype(np.float32), (c[1] + si * dx + co * dy).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
def s4(t):
    f0 = B["circles"]; z = keys(t, [(f0, .92), (9.0, .66), (B["bulbs"] + .3, .80)], io); spin = -95 * (t - f0) - 26 * (t - f0) ** 2; a = plate(tex("hurricane"), cam(t, 1325, 1285, z * 1.12, spin)); a = tone(a, HOT, .95); C = (720, 540)
    d = np.hypot(XX - 720, YY - 540); a *= (.16 + .84 * np.clip((d - 230) / 260, 0, 1))[..., None]; r0 = 300
    for i in range(60):                                                      # the storm is a clock
        th = math.radians(i * 6 - 90); l, w_ = (44, 8) if i % 5 == 0 else (20, 3); p = lambda r: (int((720 + math.cos(th) * r) * 16), int((540 + math.sin(th) * r) * 16)); m = eo((t - f0 - .1 - i * .006) / .3)
        if m > 0: cv2.line(a, p(r0 + 34), p(r0 + 34 + l * m), (.80, .93, 1.0), w_, cv2.LINE_AA, 4)
    if t > f0 + .1:
        for v, l, w_, c in ((720 * (t - f0) * .16, 185, 16, IVORY), (720 * (t - f0) * 1.35, 300, 8, RED)):
            for g in range(5, -1, -1): th = math.radians(v - 90 - g * (6 if w_ == 8 else 1.2)); draw_hand(a, th, l * eo((t - f0 - .1) / .3), w_, c, 1 if g == 0 else .13)
        cv2.circle(a, C, 20, IVORY, -1, cv2.LINE_AA)
    for k in (0, 1):                                                          # and two bulls chase each other round it for ever
        th = math.radians(150 * (t - f0) + 180 * k - 40); u = back((t - f0 - .25 - .12 * k) / .4, 1.4) if t > f0 + .25 + .12 * k else 0
        if u > 0: x, y = 720 + 452 * math.cos(th), 540 + 452 * math.sin(th); draw(a, toned("bulls", "bulls_L", EMBER, 2.0), T(x, y) @ R(math.degrees(th) + 90 + 5 * math.sin(t * 16)) @ S(.31 * u) @ T(-580, -640), 1, 1.5)
    embers(a, t, 40, 23, 120, 200)
    line(a, t, [20, 21, 22], 540, 0, 720) if False else None; o = s_(23) - .04
    if t < o: big(a, I3, "AN HOUR", 720, 440, 235, t, s_(20) - .02, IVORY, "slam", o, .02); big(a, I3, "LATER", 720, 660, 235, t, s_(22) - .02, RED, "slam", o, .02)
    line(a, t, [23, 24], 540, 104, 720, s_(27) - .04, {}, "pop")
    if t > s_(25) - .05:                                                      # the words themselves go in circles
        txt = "GOING IN CIRCLES  •  GOING IN CIRCLES  •  "; f = 86; tot = sum(font("A", 86).getlength(c) for c in txt); q = 0.0; base = -90 * (t - s_(25)) - 150
        for i, c in enumerate(txt):
            adv = font("A", 86).getlength(c); th = base + (q + adv / 2) / tot * 360; q += adv; al = cl((t - s_(25) - i * .012 + .05) / .1)
            if c != " " and al > 0: sp, ad, _ = word(c, "A", 86, AMBER if i % 21 > 8 else IVORY); rr = lerp(620, 225, eo((t - s_(25) - i * .012) / .4)); draw(a, sp, T(720 + rr * math.cos(math.radians(th)), 540 + rr * math.sin(math.radians(th))) @ R(th + 90) @ T(-ad / 2, 0), al)
        big(a, I3, "CIRCLES", 720, 540, 205, t, s_(27) - .03, IVORY, "slam", None, .02, letter=lambda i, q: R(14 * math.sin(q * 9 + i)))
    return a
def draw_hand(a, th, l, w_, c, op):
    b = np.zeros((H // 2, W // 2), np.uint8); p = lambda r, o=0: (int((720 + math.cos(th) * r) * 8), int((540 + math.sin(th) * r) * 8)); cv2.line(b, p(-40), p(l), 255, max(w_ // 2, 1), cv2.LINE_AA, 4); m = cv2.resize(b, (W, H)).astype(np.float32)[..., None] / 255 * op; a *= 1 - m; a += m * np.array(c, np.float32)


# ---------------------------------------------------------------- 5 the lights go out
BUL = [(870, 1110, 100), (1050, 1470, 90), (1150, 1780, 80), (1205, 2030, 75), (1262, 2230, 75), (1275, 2410, 70), (1375, 2570, 70), (2090, 1110, 105), (2105, 1470, 95), (2108, 1770, 85), (2100, 2020, 75), (2105, 2230, 75), (2085, 2410, 70), (2085, 2565, 68), (3310, 1110, 100), (3190, 1470, 90), (3070, 1780, 80), (2960, 2020, 75), (2980, 2215, 75), (2930, 2410, 70), (2825, 2580, 70),
       (100, 1790, 85), (265, 2035, 80), (398, 2250, 75), (525, 2420, 72), (625, 2570, 70), (4135, 1790, 85), (3930, 2035, 80), (3800, 2240, 75), (3670, 2420, 72), (3585, 2590, 70)]
def s5(t):
    f0 = B["bulbs"]; M = cam(t, 1395, keys(t, [(f0, 1080), (13.6, 960)]), keys(t, [(f0, 1.15), (11.6, .74), (12.9, .80), (13.6, 1.0)]), 1.5 * math.sin(t * 1.3)); a = plate(tex("bulbs"), M, wob=(2.2, 0, 1, t * 1.4)); a = grade(a, 1.1, 1.05); k = math.hypot(M[0, 0], M[1, 0]) * 2 / 3
    up = math.exp(-((t - s_(33) - .12) / .22) ** 2); a *= 1 + .8 * up; m = np.ones((H // 4, W // 4), np.float32); order = np.argsort(np.random.default_rng(3).random(len(BUL))); hl = []
    for j, i in enumerate(order):
        x, y, r = BUL[i]; last = i == 7; to = s_(37) + .02 if last else lerp(s_(34) - .05, s_(37) - .10, j / len(BUL)); x, y = ap(M, (x * 2 / 3, y * 2 / 3)); q = t - to; o = 1.0 if q < 0 else math.exp(-q * 14) * (1 if q > .06 else 1.6); fl = .82 + .18 * math.sin(t * 9 + i * 3) if q < 0 else 1
        if last and t > s_(34): fl = .6 + .5 * (math.sin(t * 47) > -.3)
        R_ = r * k * 2.3; g = np.exp(-(((XX[::4, ::4] - x) ** 2 + ((YY[::4, ::4] - y) * .86) ** 2) / (R_ * R_)) ** 1.5); m *= 1 - g * (1 - min(o * fl, 1) * .97 - .03 * (q < 0)); hl.append((x, y, R_, max(o * fl, 0) * (1 + 1.4 * up)))
    a *= cv2.resize(m, (W, H))[..., None]; dead = seg(t, s_(37) + .02, s_(37) + .30); a *= 1 - .82 * dead
    for x, y, r, o in hl:
        if o > .05 and -200 < x < W + 200: glow(a, x, y, r * 1.5, (.16, .42, .80), .34 * o)
    q = t - s_(37) - .02; x, y, *_ = hl[list(order).index(7)]
    if q > 0: spray(a, t, s_(37) + .02, (x, y), 120, 900, 1700, (-200, 20), .9, 55, 5, (.55, .85, 1)); a = shock(a, x, y, q, 34)
    dust(a, t, 50, 57, .4, (.4, .7, 1)); shade(a, .75, .3); o = s_(34) - .04
    line(a, t, [28, 29, 30, 31, 32], 92, 86, 720, o); big(a, I3, "SMARTER", 720, 292, 275, t, s_(33) - .03, (.45, .84, 1), "rise", o + .02, .02); line(a, t, [34, 35, 36], 150, 88, 720)
    big(a, I3, "DUMBER", 720, 560, 380, t, s_(37) - .03, RED, "drop", None, .035, letter=lambda i, q: about((0, 150), R((-1) ** i * (7 + 3 * i) * eo((q - s_(37) - .1 - .035 * i) / .22) + 2.2 * math.sin(q * 6 + i)))); return a


# ---------------------------------------------------------------- 6 the eye that doesn't want the truth
EYE, IR = (1557, 818), 262
def eye(t, z, dil, M=None, gain=1.0, dx=0.0, blue=False, rot=0.0):
    M = cam(t, EYE[0], EYE[1], z, rot) if M is None else M; a = plate(tex("eye"), M, dtex("eye", 2800), (16 * math.sin(t * 1.7), 9 * math.cos(t * 1.3)), .02, gain=gain); x, y = ap(M, EYE); x += 6 * math.sin(t * 1.7); k = math.hypot(M[0, 0], M[1, 0]); r = np.hypot(XX - x, YY - y) / k; p0, p1 = 74.0, 74.0 * dil
    rr = np.where(r < p1, r * p0 / p1, np.where(r < IR, p0 + (r - p1) * (IR - p0) / (IR - p1), r)); f = np.where(r > 1, rr / np.maximum(r, 1), 1); sh = dx * k * np.exp(-(r / 330) ** 6); a = cv2.remap(a, (x + (XX - x) * f - sh).astype(np.float32), (y + (YY - y) * f).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
    return (a[..., ::-1].copy() if blue else a), (x, y, k)
def s6(t):
    f0 = B["eye"]; D = s_(44) - .05; z = keys(t, [(f0, .92), (D, 1.42)], lambda u: u) if t < D else 1.42 * math.exp(5.2 * ei((t - D) / .62, 1.5)); dil = keys(t, [(f0 + .3, 1.5), (s_(41), .78), (s_(43), .72), (s_(43) + .25, 1.6), (D, 1.9), (D + .5, 2.4)]); a, (x, y, k) = eye(t, z, dil, None, 1.15, 5 * math.sin(t * 21) * math.sin(t * 5) - 14 * (s_(40) < t < s_(42)), False, 4 * math.sin(t * .8) + 12 * ei(seg(t, D, D + .6)))
    a = grade(a, 1.12, 1.08); red = np.exp(-((np.hypot(XX - x, YY - y) / (IR * k)) ** 6))[..., None]; a = a * (1 - red * .35) + a * np.array([.25, .62, 1.35], np.float32) * red * .35; tt = t - s_(43)
    if tt > -.03:                                                              # the word falls into the pupil and is gone
        u = ei(seg(tt, .16, .52), 1.6); big(a, T(x, y) @ R(-16 * u) @ S(1 - .97 * u) @ T(-x, -y), "TRUTH", 720 + (x - 720) * u, 545, 330, t, s_(43) - .03, SKY, "slam", s_(43) + .56, .015)
    op = eo((t - f0) / .28) * (1 - .92 * math.exp(-((t - f0 - .62) / .06) ** 2)); hh = 900 * op if t < f0 + 1 else 9e3
    if hh < 5e3: a *= np.clip(1.15 - (np.abs(YY - 540) / np.maximum(hh * np.sqrt(np.clip(1 - ((XX - 720) / 1100) ** 2, 0, 1)), 1)) ** 4, 0, 1)[..., None]
    if t < D: shade(a, 0, .55); line(a, t, [38, 39, 40, 41, 42], 930, 88, 720, D, {40: (RED, 1.15)}, "pop", {40: "DOESN'T"})
    return a


# ---------------------------------------------------------------- 7 the pigeon wins
def s7(t):
    f0 = B["chess"]; K = s_(47) - .02; r = t; 
    if t > FREEZE: t = FREEZE + .035 * (t - FREEZE)                            # time stops, the camera doesn't
    fz = cl((r - FREEZE) / .4); z = keys(r, [(f0, 1.9), (f0 + .42, .80), (K, .84), (K + .08, .92), (FREEZE, .78), (B["stars"] + .4, 1.02)], io); cx = keys(r, [(f0, 1450), (K, 1430), (FREEZE, 1400), (B["stars"] + .4, 1540)], io); cy = keys(r, [(f0, 700), (f0 + .42, 800), (FREEZE, 790), (B["stars"] + .4, 700)], io); rot = keys(r, [(K, 0), (K + .1, -2.5), (FREEZE, 1.5), (B["stars"] + .4, -5)], io)
    C = lambda par: cam(r, cx, cy, z, rot, par, (1400, 800)); a = plate(tex("chess_bg"), C(1), gain=1.0); q = t - K; H_ = lambda i: -90 * abs(math.sin(q * 9 + i)) * math.exp(-3.4 * q) if q > 0 else 0; wb = lambda i: 9 * math.exp(-2.6 * q) * math.sin(q * 17 + i) if q > 0 else 0
    hot = 1 - fz; w_ = lambda f: big(a, I3, "WIN", 440, 230, 420, r, s_(47) - .03, (1, 1, 1), "slam", s_(48) + .25, .02, letter=buzz(12)); w_(0)
    if q > 0: r_ = _h(70, 61); spray(a, t, K, ap(C(1.05), (1447, 700)), 120, 1300, 1500, (-190, 10), 1.6, 62, 6, (.45, .75, 1))
    Mk = C(1.03); an = 0 if q < 0 else -95 * eo(q / .75, 2); kx, ky = (0, 0) if q < 0 else (-560 * q, -640 * q + 1150 * q * q)          # the king flies
    draw(a, tex("chess", 1, "chess_king"), Mk @ T(kx, ky) @ about((1447, 800), R(an)), 1, 1.25)
    for i, (n, bx, by, p) in enumerate((("p3", 987, 1255, 1.05), ("p6", 1887, 1270, 1.05), ("p1", 353, 1440, 1.09), ("p5", 2513, 1440, 1.09), ("p2", 755, 1560, 1.14), ("p4", 2110, 1560, 1.14))): draw(a, tex("chess", 1, "chess_" + n), C(p) @ T(0, H_(i)) @ about((bx, by), R(wb(i))), 1, 1.0)
    px = keys(t, [(f0 + .1, 1150), (K, 250), (K + .5, -30)], lambda u: u); st = math.sin(t * 24); jump = -70 * math.sin(math.pi * seg(t, K - .1, K + .22)); br = -260 * ei(seg(t, K + .35, K + .75)) * 0
    M = C(1.08) @ T(1500 + px, 640 + jump - 9 * abs(st) + br) @ about((600, 700), R(3 * st - 10 * math.exp(-((t - K) / .09) ** 2))) @ T(-1040, -760); draw(a, tex("pigeon", 1, "pigeon_a"), M, 1, 1.28)
    r_ = _h(60, 63); qf = max(q, 0)
    if q > 0:                                                                   # feathers and gold confetti
        for i in range(60): v = 500 + 1300 * r_[i, 1]; th = math.radians(-170 + 160 * r_[i, 0]); x = 760 + math.cos(th) * v * qf * .9 + (cx - 1430) * -.5 * r_[i, 2]; y = 560 + math.sin(th) * v * qf + 900 * qf * qf; s = 7 + 13 * r_[i, 3]; an = r_[i, 4] * 7 + qf * 14 * (r_[i, 5] - .3); p = np.array([[-s, -s * .5 * math.cos(an * 2)], [s, -s * .5 * math.cos(an * 2)], [s, s * .5 * math.cos(an * 2)], [-s, s * .5 * math.cos(an * 2)]]) @ np.array([[math.cos(an), math.sin(an)], [-math.sin(an), math.cos(an)]]) + [x, y]; cv2.fillPoly(a, [np.round(p * 16).astype(np.int32)], tuple(float(c) for c in (np.array(GOLD if i % 3 else IVORY) * (.6 + .4 * abs(math.cos(an))))), cv2.LINE_AA, 4)
    bg = a; w = tone(a, HOT, 1.05) if hot > 0 else 0; c = tone(a, COLD, 1.05) if fz > 0 else 0; a = w * hot + c * fz
    if q > 0: a = shock(a, *ap(C(1), (1447, 700)), q, 60 * hot) if hot > .5 else a
    shade(a, .1, .45); line(a, r, [44, 45, 46], 960, 100, 720, FREEZE - .1)
    if fz > 0:
        d = np.hypot(XX - 720, YY - 540); g = np.exp(-((d - 1500 * eo((r - FREEZE) / .5)) / 60) ** 2) * (1 - fz); a += g[..., None] * np.array([1, .8, .5]) * .7
        dust(a, r, 90, 64, .55, (1, .85, .6), 3, 3); line(a, r, [48, 49, 50, 51], 930, 96, 720, B["stars"] + .30, {}, "fade")
    return a


# ---------------------------------------------------------------- 8 quiet, then one question
def sky9(t, z, c, name="neb9", rot=0.0, ex=1.0): return plate(tex(name), cam(t, *c, z, rot, hand=.6), dtex(name, 2800), (26 * math.sin(t * .7), 16 * math.cos(t * .6)), .06, gain=ex)
def s8(t):
    f0 = B["stars"]; a = sky9(t, .80 + .075 * (t - f0), (1330 + 22 * (t - f0), 1180), rot=-3 + 2.0 * (t - f0), ex=.80); a = np.clip(a, 0, 1); a = a * VIG * np.array([1.08, 1, .86], np.float32); stars(a, t, .13)
    fl = 1 - io(seg(t, s_(54), s_(55) + .20)); y = 700; o = s_(53) + .10
    big(a, I3, "GENIUS", 720, 430, 400, t, s_(52) - .03, (.80, .95, 1), "rise", o, .03, letter=bob); P = voiceline(t, fl, 260 * fl + 14 * (1 - fl), y=y); 
    if t < s_(55) + .3: P[:, 1] = y + (P[:, 1] - y) + 90 * fl * np.random.default_rng(int(t * 20)).uniform(-1, 1, len(P)) * (np.arange(len(P)) % 2)
    bright(a, P, tuple(lerp(p, q, 1 - fl) for p, q in zip((.15, .2, 1), (1, .72, .32))), 5, 1.2)
    line(a, t, [53, 54], 430, 96, 720, s_(56) - .02, {}, "fade"); q = t - s_(55)
    if q > 0:
        tr = .10 + .10 * eo(q / 1.0); big(a, I3, "QUIET", 720, 560, 150, t, s_(55) - .03, SKY, "in", s_(56) - .02, .05, track=tr)
        u = (q * .9) % 1.0; x = lerp(-60, W + 60, u); glow(a, x, y, 46, (1, .85, .6), .9); glow(a, x, y, 14, (1, 1, 1), 1)
    return a
def qmark(u, cx, cy, h):
    """point on a question mark, u 0..1; the dot is separate"""
    u = np.asarray(u); th = np.radians(-200 + 290 * np.clip(u / .72, 0, 1)); r = h * .24; x = cx + r * np.cos(th); y = cy - h * .24 + r * np.sin(th) + 0; v = np.clip((u - .72) / .28, 0, 1); e = 1 - (1 - v) ** 2; x0, y0 = cx + r * math.cos(math.radians(90)), cy - h * .24 + r; return np.where(u > .72, x0 + 0 * v, x), np.where(u > .72, y0 + h * .20 * v, y)
def glyph(text, size, n, k):
    if ("gl", text) not in _cc:
        f = font("A", size); l = f.getlength(text); im = Image.new("L", (int(l) + 40, int(size * 1.6)), 0); ImageDraw.Draw(im).text((20, 10), text, font=f, fill=255); m = np.asarray(im); e = cv2.morphologyEx(m, cv2.MORPH_GRADIENT, np.ones((3, 3))); ys, xs = np.where(e > 100); r = np.random.default_rng(k); i = r.choice(len(xs), n * 6 // 10); yy_, xx_ = np.where(m > 100); j = r.choice(len(xx_), n - len(i)); b = f.getbbox(text); _cc["gl", text] = np.r_[np.c_[xs[i], ys[i]], np.c_[xx_[j], yy_[j]]].astype(float) - [20 + l / 2, 10 + (b[1] + b[3]) / 2]
    return _cc["gl", text]
QX, QY, QH = 1135, 560, 700
def s8b(t):
    f0 = B["ask"]; a = sky9(t, .84 + .10 * (t - f0), (1500, 960 - 12 * (t - f0)), "neb8", 4 - 2.4 * (t - f0), .92); a = a * VIG * np.array([1.0, .92, .95], np.float32); stars(a, t, .13, 220, 71); W_ = s_(61) - .10
    m = io5(seg(t, s_(59) - .1, s_(60) + .22)); sh = io5(seg(t, W_ - .35, W_ + .1)); n = 150; P = voiceline(t, 0, 50, n, y=700); u = np.linspace(0, 1, n); cx = lerp(720, QX, sh); hh = lerp(560, QH, sh); X, Y = qmark(u, cx, lerp(500, QY, sh), hh); X = X + 5 * np.sin(t * 3 + u * 9); Y = Y + 5 * np.cos(t * 2.6 + u * 8)
    Pm = np.c_[lerp(P[:, 0], X, m), lerp(P[:, 1], Y, m)]; bright(a, Pm, (.45, .80, 1.0), 7 + 17 * m, 1.2); dx, dy = cx, lerp(500, QY, sh) + hh * .36; d = back((t - s_(60) - .20) / .3, 2) if t > s_(60) + .2 else 0
    if d > 0: glow(a, dx, dy, 60 * d, (.45, .8, 1), .8); cv2.circle(a, (int(dx * 16), int(dy * 16)), int((22 + 2 * math.sin(t * 6)) * d * 16), (.8, .95, 1), -1, cv2.LINE_AA, 4)
    if t > W_ - .5:                                                             # stars come together and ask it
        G = glyph("WHY", 430, 900, 5); r = _h(900, 73); q = np.array([io5(x) for x in (t - W_ + .45 - .22 * r[:, 0]) / .5]); an = 6.28 * r[:, 1]; X0 = 720 + np.cos(an) * 1100 * (.3 + r[:, 2]); Y0 = 540 + np.sin(an) * 900 * (.3 + r[:, 2]); sw = (1 - q) * 260; X = lerp(X0, 520 + G[:, 0], q) + sw * np.cos(an + 2.4 * q); Y = lerp(Y0, 560 + G[:, 1], q) + sw * np.sin(an + 2.4 * q); tw = .55 + .45 * np.sin(t * 7 + 30 * r[:, 3])
        big(a, I3, "WHY", 520, 560, 430, t, W_ + .02, (1, .93, .85), "in", None, .0, op=.80, shadow=.8) ; dots(a, X, Y, 1.4 + 2.6 * r[:, 4], np.outer(tw * (.5 + .5 * q), (1, .92, .75)), 3, 1.0)
    o = s_(61) - .16; line(a, t, [56, 57, 58, 59, 60], 945, 90, 720, o, {59: (SKY, 1.15), 60: (SKY, 1.15)}, "fade", {59: "ONE", 60: "QUESTION"}); return a


# ---------------------------------------------------------------- 9 the hole, being right, being honest
SUN, SR_ = (1353, 860), 333
def rays(a, x, y, t, op, col=(.55, .85, 1), r0=200, L=900):
    if "ray" not in _cc: q = np.random.default_rng(4).random(720).astype(np.float32); q = cv2.GaussianBlur(np.tile(q, 3)[None], (0, 0), 2.2)[0][720:1440]; _cc["ray"] = np.clip((q - q.mean()) / q.std() * .35 + .4, 0, 1.4)
    gx, gy = XX[::4, ::4] - x, YY[::4, ::4] - y; d = np.hypot(gx, gy); th = (np.degrees(np.arctan2(gy, gx)) * 2 + t * 16) % 720; th2 = (np.degrees(np.arctan2(gy, gx)) * 2 - t * 11 + 300) % 720; R_ = _cc["ray"]; q = R_[th.astype(int) % 720] * R_[th2.astype(int) % 720] * np.exp(-np.clip(d - r0, 0, 1e4) / (L * .42)); a += cv2.resize(q.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)[..., None] * np.array(col, np.float32) * op
def s9(t):
    f0 = B["hole"]; M = cam(t, SUN[0], keys(t, [(f0, 860), (26.4, 845)]), keys(t, [(f0, 2.6), (f0 + .75, .98), (26.5, 1.22)], eo), 9 * (t - f0) - 12); a = plate(tex("ecl"), M, gain=1.08); a = a * np.array([1.18, .96, .74], np.float32) + .10 * a ** 2; x, y = ap(M, SUN); k = math.hypot(M[0, 0], M[1, 0]) * SR_; rays(a, x, y, t, .50 + .25 * math.sin(t * 5), (1, .82, .6), k); a *= 1 - circ(x, y, k * .985, 8) * .96; a = a * VIG; shade(a, .85, .9)
    q = t - s_(66); line(a, t, [62, 63, 64, 65], 84, 96, 720, None, {}, "fade"); big(a, I3, "HOLE", x, y, 300 * k / 330, t, s_(66) - .03, IVORY, "slam", None, .03, letter=bob); line(a, t, [67, 68, 69], 1000, 96, 720, None, {69: (AMBER, 1.3)}, "pop", {69: "IDEA"})
    if q > 0: a = shock(a, x, y, q, 26)
    return a
def s9a(t):
    f0 = B["right"]; M = cam(t, 1585, 900, keys(t, [(f0, 1.5), (f0 + .5, 1.06), (28.3, 1.20)], eo), 4 * math.sin(t * 1.5 - 1)); a = plate(tex("bulb1"), M); a = grade(np.clip(a * 1.12 - .10, 0, 1), 1.1, 1.25); x, y = ap(M, (1805, 905)); on = eo((t - s_(71) + .03) / .08) if t > s_(71) - .03 else .25; life = 1 - io(seg(t, s_(74), s_(76) + .22)); fl = 1 if life > .98 else .75 + .25 * math.sin(t * 50); g = on * life * fl; a *= .22 + 1.35 * g; glow(a, x, y, 330, (.10, .36, .85), .75 * g); glow(a, x, y, 120, (.35, .75, 1), .9 * g)
    if t > s_(73):                                                              # the good minute runs out
        L = 360 * (1 - seg(t, s_(74) - .05, s_(76) + .30)); th = np.radians(np.linspace(-90, -90 + L, 80)); rr = 345; 
        if L > 3: bright(a, np.c_[x + rr * np.cos(th), y + rr * np.sin(th)], AMBER, 9, 1.0, cl((t - s_(73)) / .15))
    line(a, t, [70], 168, 96, 385); big(a, I3, "RIGHT", 385, 370, 310, t, s_(71) - .03, tuple(lerp(p, q, life) for p, q in zip((.35, .36, .40), (.42, .84, 1))), "slam", None, .02, letter=lambda i, q: about((0, 150), R((1 - life) * (-1) ** i * 9))); line(a, t, [72, 73], 570, 92, 385, None, {73: (AMBER, 1.2)}, "pop", {73: "GOOD"}); line(a, t, [74, 75, 76], 700, 92, 385, None, {76: (IVORY, 1.2)}, "pop", {76: "MINUTE"}); embers(a, t, 30, 75, 60, 20, op=.6 * g); return a
def s9b(t):
    f0 = B["honest"]; z = keys(t, [(f0, .95), (s_(79), .86), (B["dock"] + .3, .72)], io); M = cam(t, SUN[0], SUN[1] + 165 / z * .62, z, 5 * (t - f0) - 8); H0 = s_(79) - .02; u = keys(t, [(H0, 0), (H0 + .25, .16), (s_(83), .24), (s_(86), .62), (s_(88) + .3, 1.35)], io) if t > H0 else 0
    a = plate(tex("ecl"), M, gain=(.50 + .5 * cl((t - f0) / .5)) * (1 - .9 * io((u - .14) / .42))); w = cl(u * 1.6); a = a * np.array([lerp(1.1, .78, w), .98, lerp(.80, 1.1, w)], np.float32); x, y = ap(M, SUN); k = math.hypot(M[0, 0], M[1, 0]) * SR_; an = math.radians(118); of = k * (1.7 * u + 1.3 * u ** 3); mx, my = x - math.cos(an) * of, y - math.sin(an) * of
    sun = circ(x, y, k * 1.09, 26); moon = circ(mx, my, k * 1.0, 4); a = np.maximum(a, sun * np.array([.72, .96, 1.0], np.float32))
    if u > 0: bx, by = x + math.cos(an) * k, y + math.sin(an) * k; b = cl(u * 7) * (1 - .5 * cl(u)); glow(a, lerp(bx, x, cl(u)), lerp(by, y, cl(u)), 130 + 330 * u, (.42, .80, 1), .9 * b + .35 * u, 1.4); rays(a, lerp(bx, x, cl(u * 1.3)), lerp(by, y, cl(u * 1.3)), t, .55 * b + .7 * cl(u), (.45, .82, 1), 40, 900)
    a = a * (1 - moon) + moon * np.array([.03, .015, .01], np.float32)
    if u > 0: lf = cl(u * 7) * .7; a += np.exp(-np.abs(YY - by) / 5)[..., None] * np.exp(-np.abs(XX - bx) / 420)[..., None] * np.array([1, .9, .8], np.float32) * lf * (1 - cl(u))
    a = a * VIG; a *= (1 - .86 * np.clip((YY[:, :1] - 600) / 170, 0, 1))[..., None]; o1, o2 = s_(80) - .03, s_(84) - .03
    line(a, t, [77, 78], 772, 94, 720, o1); big(a, I3, "HONEST", 720, 945, 230, t, s_(79) - .03, (.55, .90, 1), "slam", o1, .02); line(a, t, [80, 81, 82], 772, 94, 720, o2); big(a, I3, "WRONG", 720, 945, 230, t, s_(83) - .03, IVORY, "slam", o2, .02, letter=bob)
    line(a, t, [84, 85], 772, 94, 720); big(a, I3, "BETTER", 372, 945, 230, t, s_(86) - .03, (.45, .86, 1), "rise", None, .02, letter=bob); line(a, t, [87], 955, 88, 752); big(a, I3, "GOOD", 1085, 945, 230, t, s_(88) - .03, (.45, .86, 1), "rise", None, .02, letter=bob); return a


# ---------------------------------------------------------------- 10 nobody won
def orbit(t, cx, cy, z, ex=1.0, rot=0.0): a = plate(tex("limb"), cam(t, cx, cy, z, rot, hand=.6), gain=ex); return a
TOUCH = s_(94) + .02
def s10(t):
    f0 = B["dock"]; q = t - TOUCH; rot = keys(t, [(f0, -5), (TOUCH, 0), (B["boom"], 7)]); a = orbit(t, 1250 + 26 * (t - f0), 640 - 8 * (t - f0), 1.06, .80, rot * .5); a = a * np.array([1.05, .97, .86], np.float32); a[:760] += 0; stars(a, t, .035, 200, 77, .9 , (720, 300)); lim = np.clip((YY - 640) / 60, 0, 1)
    d = 900 * (1 - eo((t - f0 + .15) / (TOUCH - f0 + .15), 2.1)) if q < 0 else 0; d = max(d, 0); ro = keys(t, [(f0, 24), (TOUCH, 0)], eo); sc = keys(t, [(f0, .50), (TOUCH, .46), (B["boom"], .54)]); cy = 470 + 8 * math.sin(t * 1.4); G = about((720, cy), R(rot)) @ about((720, cy), S(sc))
    if q < 0:                                                                    # they talk: one calm wave between them
        x1, x2 = 720 - d * sc, 720 + d * sc; P = voiceline(t, 0, 64, 70, x1, x2, cy); e = np.sin(np.linspace(0, np.pi, 70)); P[:, 1] = cy + (P[:, 1] - cy) * e; bright(a, P, (1, .75, .4), 5, 1.1, cl((t - f0) / .3) * cl(d / 60))
    for n, s, g in (("gem", -1, 1.22), ("mer", 1, 1.85)): draw(a, tex(n + ".png"), G @ T(720 + s * d, cy) @ about((s * 640, 0), R(s * ro + 2 * math.sin(t * 1.2 + s) * min(d / 200, 1))) @ R(-90 * s) @ T(-(561 if n == "gem" else 524), -16), 1, g)
    if q > 0: glow(a, 720, cy, 60 + 260 * eo(q / .5), (1, .85, .55), 1.0 * math.exp(-2.6 * q) + .10); a = shock(a, 720, cy, q, 16, 1300)
    if q > 0: r = 90 + 1500 * eo(q / 1.3, 2); th = np.linspace(0, 6.3, 90); bright(a, np.c_[720 + r * np.cos(th), cy + r * np.sin(th)], (1, .82, .5), 3, 1, math.exp(-3 * q))
    a = a * VIG; shade(a, .3, .5); o = s_(91) - .03; big(a, I3, "NOBODY WON", 720, 138, 235, t, s_(89) - .03, IVORY, "slam", o, .015); line(a, t, [91, 92, 93], 130, 92, 540, s_(98) - .04); big(a, I3, "BOTH", 1000, 130, 175, t, s_(94) - .03, AMBER, "slam", s_(98) - .04, .02)
    line(a, t, [95, 96], 766, 94, 720, s_(98) - .04); big(a, I3, "ANSWER", 720, 945, 250, t, s_(97) - .03, (.45, .84, 1), "rise", s_(98) - .02, .025, letter=bob); line(a, t, [98, 99], 120, 92, 420, None, {}, "fade", align="c"); big(a, I3, "POINT", 900, 122, 200, t, s_(100) - .03, SKY, "slam", None, .02); line(a, t, [101, 102, 103], 960, 92, 720, None, {103: (IVORY, 1.25)}, "fade", {103: "ARGUMENT"}); return a


# ---------------------------------------------------------------- 11 dominate / true
def s11(t):
    f0 = B["boom"]; q = t - f0; z = keys(t, [(f0, 1.7), (f0 + .5, .82), (B["earth"] + .3, .74)], eo); M = cam(t, 1320, keys(t, [(f0, 820), (f0 + .6, 900), (B["earth"], 915)]), z, 1.5 * math.sin(t * 2)); a = plate(tex("boom"), M, wob=(3, 0, 1, t)); a = tone(np.clip(a * .95 - .16, 0, 1), HOT, 1.0); g = 1.0 + .30 * eo(q / 1.3, 2)
    w = lambda: (line(a, t, [104, 105], 706, 98, 720), big(a, I3, "DOMINATE", 720, 905, 335, t, s_(106) - .03, IVORY, "slam", None, .015, letter=buzz(14)))
    draw(a, toned("boom", "boom_a", HOT, 1.05), M @ about((1310, 1590), S(g, g) @ R(1.2 * math.sin(t * 3))), 1, 1.05)
    fog(a, t, .7, (.05, .12, .50), 260, -40, 1.3, 560, 8); embers(a, t, 90, 78, 380, 160, op=1); shade(a, 0, .55); w(); a = shock(a, *ap(M, (1310, 850)), t - s_(106), 60); return a * (1 + .9 * math.exp(-q * 12))
def globe(a, x, y, r, t, spin=0.0, op=1.0):
    """the photograph of Earth wrapped on a turning ball, lit from the right"""
    x0, x1, y0, y1 = int(max(x - r - 3, 0)), int(min(x + r + 3, W)), int(max(y - r - 3, 0)), int(min(y + r + 3, H))
    if x1 - x0 < 4 or y1 - y0 < 4: return
    u, v = (XX[y0:y1, x0:x1] - x) / r, (YY[y0:y1, x0:x1] - y) / r; d2 = u * u + v * v; n = np.sqrt(np.clip(1 - d2, 0, 1)); c, s = math.cos(spin), math.sin(spin); X = u * c - n * s; Z = u * s + n * c; k = np.maximum(np.hypot(X, v) / .985, 1); im = tex("earth6").l[0 if r > 330 else 1]; f = im.shape[1] / 2048; q = cv2.remap(im, ((1024 + 747 * X / k) * f).astype(np.float32), ((1024 + 747 * v / k) * f).astype(np.float32), cv2.INTER_LINEAR).astype(np.float32) / 255
    li = np.clip((u * .62 + v * .34 + n * .70) * 1.25 + .06, .015, 1.15); m = np.clip((1 - np.sqrt(d2)) * r / 1.5, 0, 1)[..., None] * op; rim = np.exp(-((1 - np.sqrt(np.minimum(d2, 1))) / .05)) * np.clip(li, 0, 1); D = a[y0:y1, x0:x1]; D *= 1 - m; D += (q * li[..., None] * 1.12 + rim[..., None] * np.array([.75, .42, .16], np.float32)) * m
def s11b(t):
    f0 = B["earth"]; a = np.zeros((H, W, 3), np.float32); a += np.array([.045, .022, .012]); stars(a, t, .16, 280, 79, 1.0, (720, 385)); q = t - f0; r = 318 * back(q / .55, 1.1) + 12 * q; x, y = 720, 385 + 4 * math.sin(t); glow(a, x + 40, y + 20, r * 1.18, (.62, .30, .08), .85, 5); w = lambda k: None
    globe(a, x, y, r, t, .62 - .30 * q); a += np.exp(-np.abs(YY - y) / 6)[..., None] * np.array([1, .8, .6]) * .8 * math.exp(-q * 7); shade(a, 0, .55); line(a, t, [107, 108, 109], 776, 96, 720, None, {}, "fade"); big(a, I3, "TRUE", 720, 945, 270, t, s_(110) - .03, (1, .90, .68), "rise", None, .04, letter=bob); return a


# ---------------------------------------------------------------- 12 let him
def crown():
    if "crn" not in _cc:
        w, h = 900, 620; m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m); P = [(70, 560), (20, 190), (235, 370), (300, 90), (450, 350), (600, 90), (665, 370), (880, 190), (830, 560)]; d.polygon(P, fill=255)
        for x, y in ((20, 180), (300, 80), (600, 80), (880, 180)): d.ellipse((x - 42 if x > 42 else 0, y - 42, x + 42 if x < 858 else w - 1, y + 42), fill=255)
        d.ellipse((400, 20, 500, 120), fill=0); a = np.asarray(m.filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(1.5))); X, Y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h)); s = .55 + .30 * np.sin(X * 15 + 1) * np.sin(X * 4.2) + .25 * (1 - Y); n = cv2.GaussianBlur(a, (0, 0), 14).astype(float) / 255; s = s * (.45 + .75 * n) ; e = np.clip(cv2.Sobel(cv2.GaussianBlur(a, (0, 0), 5).astype(np.float32), cv2.CV_32F, 0, 1, ksize=5) / 4200, -.4, .7); s = s + e; c = np.stack([s * .22 + .35 * np.clip(s - .85, 0, 1), s * .68 + .25 * np.clip(s - .85, 0, 1), s * 1.12], 2); c = (np.clip(c, 0, 1) * 255).astype(np.uint8)
        cv2.rectangle(c, (60, 470), (840, 562), (30, 100, 175), -1); cv2.rectangle(c, (60, 470), (840, 484), (150, 225, 255), -1); cv2.rectangle(c, (60, 548), (840, 562), (15, 60, 110), -1)
        for i, x in enumerate((150, 300, 450, 600, 750)): cv2.ellipse(c, (x, 517), (34, 26), 0, 0, 360, (40, 20, 190) if i % 2 == 0 else (190, 90, 30), -1, cv2.LINE_AA); cv2.ellipse(c, (x - 9, 508), (11, 7), -20, 0, 360, (225, 215, 255), -1, cv2.LINE_AA)
        _cc["crn"] = Tex(c, a.copy())
    return _cc["crn"]
def s12(t):
    f0 = B["donkey"]; th = np.degrees(np.arctan2(YY - 620, XX - 720)) + t * 22; s = np.clip(np.sin(np.radians(th * 9)) * 9, -1, 1) * .5 + .5; d = np.hypot(XX - 720, YY - 620); a = (s[..., None] * np.array([.05, .06, .50]) + (1 - s[..., None]) * np.array([.05, .20, .80])).astype(np.float32) * np.clip(1.25 - d / 1050, .15, 1.1)[..., None]
    q = t - s_(117); up = back((t - f0 - .03) / .42, 1.5) if t > f0 + .03 else 0; hop = -34 * abs(math.sin((t - s_(117)) * 9.5)) if q > .1 else 0; sq = 1 - .10 * math.exp(-9 * max(q, 0)) * (q > 0) + .012 * math.sin(t * 7); L = s_(118) - .10; ds = lerp(.475, .335, io((t - s_(117) + .26) / .22)); dxk = lerp(lerp(1040, 985, cl((.475 - ds) / .14)), 720, io5((t - L) / .34)); M = T(dxk, 1125 + 1100 * (1 - up) + hop) @ R(4 * math.sin(t * 5.2)) @ S(ds / math.sqrt(sq), ds * sq) @ T(-820, -2560)
    if q > 0: rays(a, dxk, 460, t * 2, .7, (.35, .75, 1), 60, 800)
    big(a, I3, "WIN", 362, 520, 450, t, s_(117) - .03, IVORY, "slam", L + .14, .02, letter=bob); draw(a, tex("donkey", 1, "donkey_a"), M, 1, 1.12)
    if t > s_(117) - .22: u = seg(t, s_(117) - .22, s_(117)); drop = -900 * (1 - ei(u, 1.6)) - (70 * abs(math.sin(q * 12)) * math.exp(-6 * q) if q > 0 else 0); draw(a, crown(), M @ T(800, 330 + drop / ds) @ R(-7 + 6 * math.exp(-4 * max(q, 0)) * math.sin(q * 20)) @ S(1.62) @ T(-450, -560), 1, 1.05)
    if q > 0:
        r = _h(150, 81)
        for i in range(150): v = 700 + 1500 * r[i, 1]; sd = -1 if i % 2 else 1; ang = math.radians(-60 - 45 * r[i, 0]); x = 720 - sd * 760 + sd * math.cos(ang) * v * (1 - math.exp(-1.6 * q)) * 1.1; y = 1080 + math.sin(ang) * v * (1 - math.exp(-1.6 * q)) * 1.2 + 420 * q * q; an = r[i, 4] * 7 + q * 16 * (r[i, 5] - .3); s_i = 8 + 12 * r[i, 3]; w_ = s_i * .55 * math.cos(q * 11 + i); p = np.array([[-s_i, -w_], [s_i, -w_], [s_i, w_], [-s_i, w_]]) @ np.array([[math.cos(an), math.sin(an)], [-math.sin(an), math.cos(an)]]) + [x, y]; cv2.fillPoly(a, [np.round(p * 16).astype(np.int32)], tuple(float(c) for c in ((.30, .75, 1), (.93, .96, 1), (.20, .16, .90), (.95, .65, .25))[i % 4]), cv2.LINE_AA, 4)
    a = np.clip(a, 0, 1) * VIG; o = s_(117) - .05
    if t < o: line(a, t, [111, 112, 113], 430, 98, 365, o); line(a, t, [114, 115, 116], 555, 98, 365, o, {114: (AMBER, 1.2)}, "pop", {114: "ONLY"})
    if t > L:                                                                    # the camera leaves him to it
        u = io5((t - L) / .66); R_ = lerp(900, 500, u / .4) if u < .4 else 500 * (125 / 500) ** ((u - .4) / .6); k = min(1, R_ / 505); bx, by = 720 + 6 * math.sin(t * 2), lerp(540, 830, u); b = np.zeros((H, W, 3), np.float32) + np.array([.05, .025, .012], np.float32); stars(b, t, -.12 , 300, 82); g = cv2.warpAffine(a, (T(bx, by) @ R(6 * u * math.sin(t * 3)) @ S(k) @ T(-720, -545))[:2], (W, H), flags=cv2.INTER_AREA); m = circ(bx, by, R_, 3); glow(b, bx, by, R_ * 1.35, (.20, .45, .95), .55 * u, 4); a = b * (1 - m) + g * m
        big(a, I3, "LET HIM", 720, 330, 380, t, s_(118) - .03, IVORY, "rise", None, .03, letter=bob)
    return a


# ---------------------------------------------------------------- 13 the one who lets go
def s13(t):
    f0 = B["war"]; h1, h2 = s_(122) - .02, s_(124) - .02; E = s_(125) - .16; d = keys(t, [(f0, 640), (h1, 0)], lambda u: ei(u, 1.4)) if t < h1 else (330 * math.sin(math.pi * seg(t, h1, h2)) if t < h2 else 40 * math.exp(-6 * (t - h2)) * abs(math.sin((t - h2) * 15))); ro = (0, 0, 0); lo = (0, 0, 0)
    if t > E: g = t - E; ro = (260 * eo(g / .4), -900 * ei(g / .42, 1.8), 14 * g / .4); lo = (3600 * g * g + 500 * g, 40 * g, 4)          # one of them simply isn't there any more
    def w(a, M, front):
        if not front: line(a, t, [120, 121], 205, 96, 175); big(a, I3, "WAR OF", 790, 190, 250, t, s_(122) - .03, IVORY, "slam", None, .02, letter=buzz(10)); big(a, I3, "EGOS", 720, 445, 310, t, s_(124) - .03, RED, "slam", None, .02, letter=buzz(16))
        else: ghost(a, I3, "EGOS", 720, 445, 310, t, s_(124) - .03, RED, (.55, .75, 1), "slam", None, .02, buzz(16), .38)
    a = bulls(t, d, keys(t, [(f0, .66), (h1, .82), (h1 + .1, .98), (h2, .78), (h2 + .1, .98), (B["space"] + .4, .74)]), 1110, 590, lo, ro, w)
    for h in (h1, h2): spray(a, t, h, (720, 610), 130, 1500, 1500, (-175, -5), .9, 5, 6, (.35, .65, 1)); a = shock(a, 720, 600, t - h, 60)
    embers(a, t, 70, 83, 280, 120); return a
def s13b(t):
    f0 = B["space"]; z = keys(t, [(f0, 2.5), (s_(129), 1.75), (s_(130), 1.15), (B["book"] - .10, .56)], io); cy = 1100 - keys(t, [(f0, 90), (s_(129), 70), (B["book"] - .1, -10)]) / z; M = cam(t, 1390 + 12 * math.sin(t * .9), cy, z, keys(t, [(f0, -14), (B["book"] + .4, 2)]), hand=.6); a = plate(tex("astro"), M, gain=1.08); a = a * np.array([1.06, 1, .92], np.float32); stars(a, t, .05, 170, 84, .8); a = a * VIG; shade(a, .25, .55)
    x, y = ap(M, (1390, 1100)); glow(a, x, y, 210 * z, (.55, .32, .12), .35); line(a, t, [125, 126, 127], 84, 92, 720, None, {126: (AMBER, 1.2)}, "fade", {126: "ONE"}); big(a, I3, "LETS GO", 720, 258, 250, t, s_(128) - .03, IVORY, "in", None, .035, letter=lambda i, q: T(0, -7 * i * math.sin(q * 1.6 + i) * .6) @ R(4 * math.sin(q * 1.8 + i * 1.3))); big(a, I3, "WINS", 720, 935, 300, t, s_(130) - .03, (.42, .84, 1), "rise", None, .035, letter=bob); return a


# ---------------------------------------------------------------- 14 the book
CV = (643, 1040); LINES = [(654, 660), (678, 684), (702, 708)]     # the three lines printed on the cover
def quad(cx, cy, w, h, ry, rx=0, rz=0, f=2200):
    a, b, c = (math.radians(v) for v in (ry, rx, rz)); X = np.array([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], float); Ry = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); Rx = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]); Rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    p = X @ (Rz @ Rx @ Ry).T; k = f / (f + p[:, 2]); q = np.c_[cx + p[:, 0] * k, cy + p[:, 1] * k].astype(np.float32); return cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), q).astype(np.float64)
def ap3(M, p): q = M @ np.array([p[0], p[1], 1.0]); return q[0] / q[2], q[1] / q[2]
def solid(n, col=(255, 255, 255)):
    if n not in _cc: _cc[n] = Tex(cv2.imread(os.path.join(HERE, "images/cover.jpg")) if n == "cov" else np.full((CV[1], CV[0], 3), col, np.uint8), np.full((CV[1], CV[0]), 255, np.uint8))
    return _cc[n]
def s14(t):
    f0 = B["book"]; a = orbit(t, 1500 + 40 * (t - f0), 560 - 14 * (t - f0), .98, .62, -4 + 1.6 * (t - f0)); stars(a, t, .07, 240, 85, .9, (395, 480)); a = a * VIG; u = io5((t - f0 + .1) / .85); X = keys(t, [(f0, 720), (f0 + .55, 720), (s_(136) - .02, 395)], io5) + 6 * math.sin(t * 1.9); Y = 520 + 14 * math.sin(t * 2.2); sc = lerp(.10, .77, u) + .03 * (t - f0); yaw = 540 * (1 - u) - (13 + 9 * math.sin(t * 2.1)) * io((t - f0 - .7) / .4) * -1; Q = about((X, Y), S(sc)) @ quad(X, Y, CV[0], CV[1], yaw, 3 * math.sin(t * 1.3), -3 + 2 * math.sin(t * 1.1)); fr = math.cos(math.radians(yaw)) > 0
    glow(a, X, Y, 520 * sc, (.60, .30, .10), .5, 3)
    if t > s_(136) - .05:                                                        # the sound line has become the three lines on the cover
        g = eo((t - s_(136) + .1) / .5)
        for i, (l, r) in enumerate(LINES): p = ap3(Q, (CV[0] - 4, r)); y1 = 770 + 42 * i; P = voiceline(t - .05 * i, 0, 62, 90, p[0], p[0] + (W + 60 - p[0]) * g); v = np.linspace(0, 1, 90) ** .6; P[:, 1] = P[:, 1] * v + p[1] + (y1 - p[1]) * v; bright(a, P, (.20, .16, .95), 5, 1.0)
    for j in range(12, 0, -1): draw(a, solid("pag", (150, 170, 180)), T((j if fr else -j) * 1.6, 0) @ Q, 1, .5 + .04 * j)
    draw(a, solid("cov") if fr else solid("bak", (20, 18, 18)), Q, 1, 1.1); gl = ((t - f0) * 900) % 2600 - 500; g = np.exp(-((XX[::4, ::4] + YY[::4, ::4] * .5 - gl) / 70) ** 2); m = np.zeros((H, W, 3), np.float32); draw(m, solid("sol"), Q); a += m * cv2.resize(g, (W, H))[..., None] * .16
    line(a, t, [131, 132, 133, 134, 135], 1000, 74, 720, s_(136) - .02, {135: (AMBER, 1.3)}, "pop", {135: "BOOK"})
    if t > s_(136) - .1:
        BB = lambda i, q: T(0, 10 * math.sin(q * 5 - i * .75)) @ R(1.4 * math.sin(q * 4 - i)); A_ = lambda w_: word(w_, "A", 300)[1] / 300; x0, wd = 722, 662; z1 = wd / (A_("HOW") + A_("TO") + A_("BECOME") + .5); x = x0
        for i, k_ in zip((136, 137, 138), ("HOW", "TO", "BECOME")): big(a, I3, k_, x + A_(k_) * z1 / 2, 385, z1, t, s_(i) - .02, IVORY, "rise", None, .02, letter=BB); x += (A_(k_) + .25) * z1
        z2 = wd / A_("UNREADABLE"); x = x0
        for k_, dl, c_, ol in (("UN", 0, IVORY, 0), ("READ", .10, (.30, .27, .96), 8), ("ABLE", .24, IVORY, 0)): big(a, I3, k_, x + A_(k_) * z2 / 2, 590, z2, t, s_(139) - .02 + dl, c_, "slam", outline=ol, letter=BB); x += A_(k_) * z2
    return a


# ---------------------------------------------------------------- 15 the quiz
CARDS = [("NICE GUY", "donkey", (820, 1080, 860), 1.0), ("OVERTHINKER", "bulbs", (1395, 1130, 640), 1.5), ("HOTHEAD", "chimp", (1660, 1000, 640), 1.0), ("DREAMER", "astro", (1390, 1090, 270), 1.05)]
def card(i):
    k = f"card{i}"
    if k not in _cc:
        n, im, (x, y, r), g_ = CARDS[i]; g = plate(tex(im), T(150, 150) @ S(150 / r * 1.2) @ T(-x, -y), size=(300, 400)); g = np.clip(g * g_, 0, 1); g = tone(g, HOT, 1, False) if im == "chimp" else g; g = g * np.clip((400 - np.mgrid[0:400, 0:300][0]) / 150, .06, 1)[..., None]
        b = np.full((420, 320, 3), (205, 222, 230), np.uint8); b[10:410, 10:310] = (g * 255).astype(np.uint8); f = b.astype(np.float32) / 255; sz = 58 if len(n) < 9 else 48; tx, ad, _ = word(n, "A", sz, IVORY); draw(f, tx, T(160 - ad / 2, 362)); _cc[k] = Tex((f * 255).clip(0, 255).astype(np.uint8), np.full((420, 320), 255, np.uint8))
        f = np.zeros((420, 320, 3), np.float32) + np.array([.07, .05, .045]); f[:8] = f[-8:] = np.array(RED) * .8; f[:, :8] = f[:, -8:] = np.array(RED) * .8; tx, ad, _ = word("?", "A", 240, RED); draw(f, tx, T(160 - ad / 2, 205)); _cc[k + "b"] = Tex((f * 255).clip(0, 255).astype(np.uint8), np.full((420, 320), 255, np.uint8))
    return _cc[k], _cc[k + "b"]
def s15(t):
    f0 = B["quiz"]; dk = seg(t, B["dark"], B["dark"] + .30); a = sky9(t, .84 + .05 * (t - f0), (1500, 1000), "neb8", -3 + 2 * (t - f0), .34); stars(a, t, .10, 200, 86, .9); a = a * VIG; e = float(loud(t))
    rp = lambda x: 205 + 60 * 4 * (x / W) * (1 - x / W) + (12 + 30 * e) * math.sin(x * .012 - t * 8) + 26 * spring(t, f0 + .35, 2.4, 3); xs = np.linspace(-40, W + 40, 120); bright(a, np.c_[xs, [rp(x) for x in xs]], (.20, .16, .95), 7, 1.1)
    for i in range(4):                      # the four results hang from the sound line
        d = f0 + .08 + .10 * i; x = 210 + 340 * i; y = rp(x) - 700 * (1 - back((t - d) / .5, 1.1)) if t > d else -900
        if t < d: continue
        sw = 13 * math.exp(-1.5 * (t - d)) * math.sin((t - d) * 7) + 5 * math.sin(t * 3.4 + i * 1.1); fl = seg(t, s_(149) - .14 + .10 * i, s_(149) + .18 + .10 * i); fr, bk = card(i); ry = 180 * io(fl); w_ = max(abs(math.cos(math.radians(ry))), .02); Mc = T(x, y) @ R(sw); draw(a, fr if ry < 90 else bk, Mc @ S(w_, 1) @ T(-160, 14), 1, 1.0 + .25 * math.sin(math.radians(ry))); bright(a, [ap(Mc, (0, 0)), ap(Mc, (0, 22))], (.2, .16, .95), 7, .6)
    shade(a, 0, .5); o = B["dark"] + .05; o1 = s_(147) - .02; line(a, t, [140, 141], 850, 82, 235, o1); big(a, I3, "FREE QUIZ", 815, 845, 200, t, s_(142) - .02, RED, "slam", o1, .015); line(a, t, [144, 145, 146], 1003, 78, 720, o1, {146: (AMBER, 1.35)}, "pop", {146: "BIO"}); line(a, t, [147, 148], 768, 82, 720, o); big(a, I3, "WHO YOU ARE", 720, 928, 205, t, s_(149) - .02, IVORY, "slam", o + .1, .02)
    if dk > 0:                               # the lights go out; the same eye as before, but now it is calm and blue
        L = s_(155) + .75; dx = keys(t, [(B["dark"] + .25, 0), (B["dark"] + .40, -46), (B["dark"] + .75, -46), (B["dark"] + .92, 44), (B["dark"] + 1.25, 44), (B["dark"] + 1.42, 0)], io5) + 2.5 * math.sin(t * 23) * math.sin(t * 5); M = cam(t, EYE[0], EYE[1] + 150, keys(t, [(B["dark"], .98), (DUR, 1.26)]), 3 * math.sin(t * .9), hand=.6); q, (x, y, k) = eye(t, 1, keys(t, [(B["dark"], 2.2), (B["dark"] + .8, .9), (L, 1.5)]), M, 1.10, dx, True); q = grade(q, 1.15, 1.05, 0)
        pu = circ(x + dx * k, y, 60 * k, 14 * k) * .9; sb = np.zeros((H, W, 3), np.float32); stars(sb, t, .25, 200, 87, 1, (x + dx * k, y)); q += sb * pu
        bl = max(math.exp(-((t - L) / .055) ** 2), 0); hgt = 430 * eo((t - B["dark"] - .06) / .45) * (1 - .97 * bl); m = np.exp(-(np.abs((YY - 380) / max(hgt, 1)) ** 4)) * np.exp(-(np.abs((XX - 720) / 760) ** 6)); a = a * (1 - dk) + q * m[..., None] * 1.1 * dk; dust(a, t, 40, 99, .22, (1, .85, .6)); shade(a, 0, .7)
        line(a, t, [152, 153, 154, 155], 800, 92, 720, None, {155: (SKY, 1.2)}, "fade", {155: "WATCHING"}); u = eo((t - s_(155) - .38) / .5)
        if u > 0: P = voiceline(t, 0, 40, 120, -20, -20 + (W + 40) * u, 900); P[:, 1] += 7 * np.sin(P[:, 0] * .012 - t * 6); bright(a, P, (.20, .16, .95), 6, 1.1); tx, ad, _ = word("GESHV1.COM", "A", 88, IVORY); draw(a, tx, T(720 - ad / 2, 985 + 30 * (1 - u)), u)
    return a


# ---------------------------------------------------------------- putting it together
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
def flash(a, t, t0, col=(1, 1, 1), k=9, amp=1.0): q = t - t0; return a if q < 0 or q > .6 else a + (np.array(col, np.float32) - a * .4) * amp * math.exp(-k * q)

TR = [(B["noise"] - .10, .30, s1, s2, lambda A, C, u, t: whip(A, C, u, 1)),
      (B["louder"] - .06, .30, s2, s3, lambda A, C, u, t: whip(A, C, u, -1)),
      (B["circles"] - .04, .46, s3, s4, lambda A, C, u, t: swirl(A, C, u)),
      (B["bulbs"] - .10, .40, s4, s5, lambda A, C, u, t: portal(A, C, u, col=(.2, .5, 1))),
      (B["eye"] - .02, .001, s5, s6, None),
      (B["chess"] - .10, .30, s6, s7, lambda A, C, u, t: portal(A, C, u, zin=.4, col=(.1, .3, .8))),
      (B["stars"] - .16, .60, s7, s8, lambda A, C, u, t: portal(A, C, u, (720, 470), (1, .8, .45), .5)),
      (B["ask"] - .16, .46, s8, s8b, lambda A, C, u, t: whip(A, C, u, 1)),
      (B["hole"] - .22, .34, s8b, s9, lambda A, C, u, t: portal(A, C, u, (QX, 812), (1, .85, .6), 9)),
      (B["right"] - .10, .28, s9, s9a, lambda A, C, u, t: whip(A, C, u, 1)),
      (B["honest"] - .06, .30, s9a, s9b, lambda A, C, u, t: whip(A, C, u, -1)),
      (B["dock"] - .12, .36, s9b, s10, lambda A, C, u, t: whip(A, C, u, 0, 1)),
      (B["boom"] - .001, .001, s10, s11, None),
      (B["earth"] - .20, .34, s11, s11b, lambda A, C, u, t: implode(A, C, u)),
      (B["donkey"] - .10, .30, s11b, s12, lambda A, C, u, t: whip(A, C, u, 0, 1)),
      (B["war"] - .10, .34, s12, s13, lambda A, C, u, t: portal(A, C, u, (720, 830), (.2, .5, 1), 5)),
      (B["space"] - .06, .40, s13, s13b, lambda A, C, u, t: whip(A, C, u, 0, -1)),
      (B["book"] - .10, .34, s13b, s14, lambda A, C, u, t: whip(A, C, u, 0, 1)),
      (B["quiz"] - .10, .32, s14, s15, lambda A, C, u, t: whip(A, C, u, 1))]
def implode(A, Bk, u):
    """the red world is sucked into one point of light, and Earth comes out of it"""
    c = (720, 385); v = cl(u / .62); g = ei(v, 2.2); a = np.zeros_like(A) + np.array([.045, .022, .012], np.float32); r = 1000 * (1 - g) ** 1.4 * lerp(1, .5, g); m = circ(*c, r, 6 + 30 * v)
    if g < .985: a = a * (1 - m) + twist(zoomed(A, max(1 - .8 * g, .2), c, 0, cv2.BORDER_CONSTANT), 3 * g, 1, c) * m
    glow(a, *c, 30 + 130 * math.sin(math.pi * cl(u)), (1, .9, .75), 1.5 * math.sin(math.pi * cl(u)) ** 2); w = io(seg(u, .62, 1)); return a * (1 - w) + Bk * w
def scene(t):
    f = s1
    for t0, d, A, C, fx in TR:
        if t < t0: return A(t)
        if t < t0 + d and fx: u = (t - t0) / d; return fx(np.asarray(A(t), np.float32), np.asarray(C(t), np.float32), u, t)
        f = C
    return f(t)
def frame(t):
    a = np.asarray(scene(t), np.float32)
    for x in (HIT, s_(7), s_(13), s_(19), s_(47), s_(71), s_(79), s_(106), s_(117), s_(122), s_(124), s_(139)): 
        if 0 <= t - x < .3: a = a * (1 + .38 * math.exp(-(t - x) * 17))
    a = np.clip(a, 0, 1); a = a + GRAIN[int(t * FPS + .5) % 8] * (.046 - .028 * np.clip(a @ LUM, 0, 1)[..., None])
    if t > DUR - .22: a = a * cl((DUR - t) / .22)
    return (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)


def main():
    c = sys.argv[1]; chk = os.path.join(HERE, "checks"); os.makedirs(chk, exist_ok=True)
    if c == "preview":
        for ts in sys.argv[2].split(","): cv2.imwrite(f"{chk}/p_{float(ts):05.2f}.jpg", frame(float(ts)), [1, 90])
    elif c == "part":
        k, n = int(sys.argv[2]), int(sys.argv[3]); N = round(DUR * FPS); a, b = N * k // n, N * (k + 1) // n
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "8", "-threads", "1", "-pix_fmt", "yuv420p", f"{chk}/part{k:02d}.mkv"], stdin=subprocess.PIPE)
        for i in range(a, b): p.stdin.write(frame(i / FPS).tobytes())
        p.stdin.close(); p.wait(); print("part", k, "done", b - a)
    elif c == "join":
        ks = [int(k) for k in sys.argv[2].split(",")]; ks = range(ks[0]) if len(ks) == 1 else ks; open(f"{chk}/l.txt", "w").write("".join(f"file 'part{k:02d}.mkv'\n" for k in ks))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", f"{chk}/l.txt", "-i", f"{HERE}/audio_mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "20", "-maxrate", "11M", "-bufsize", "22M", "-pix_fmt", "yuv420p", "-af", "alimiter=limit=0.75:level=false", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", str(DUR), "-movflags", "+faststart", f"{HERE}/final_4x3.mp4"], check=True); print("joined")


if __name__ == "__main__": main()
