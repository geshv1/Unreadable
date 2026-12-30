"""TikTok Part 6 "Stop chasing it" (the law of attraction). Real photographs.
One golden butterfly is "it". While everything hunts it the world is cold; at GRAVITY the sun takes over and the world turns gold;
at the end the tiger from the first shot lies still and the butterfly lands on its nose.

  python render.py preview 0.5,3.2      -> checks/p_<t>.jpg
  python render.py part 0 8             -> renders chunk 0 of 8 (run the chunks in parallel)
  python render.py join 8               -> final_4x3.mp4 (needs audio_mix.wav from sound.py)
"""
import subprocess, sys
from fxlib import *
from fxlib import _cc, _h

DUR = round(s_(183) + 1.6, 1)
B = dict(road=s_(3) - .10, dog=s_(6) - .12, love=s_(11) - .14, money=s_(19) - .14, sleep=s_(28) - .14, wide=s_(38) - .06, hand=s_(40) - .14, lion=s_(50) - .14,
         gor=s_(61) - .16, jelly=s_(70) - .06, law=s_(77) - .16, sun=s_(84) - .12, whale=s_(100) - .14, dand=s_(112) - .14, think=s_(119) - .14, act=s_(128) - .10,
         body=s_(134) - .14, mind=s_(137) - .10, life=s_(140) - .10, still=s_(148) - .20, book=s_(158) - .16, quiz=s_(168) - .16, dark=s_(180) - .08)
IMPACTS += [(0, 26), (s_(1), 18), (s_(2), 20), (s_(5), 14), (s_(8), 18), (s_(14), 10), (s_(18), 16), (s_(21), 20), (s_(25), 9), (s_(26), 9), (s_(27), 12), (s_(38), 24), (s_(41), 12), (s_(46), 10), (s_(60), 30),
            (s_(67), 12), (s_(68), 12), (s_(81), 14), (s_(84), 38), (s_(87), 14), (s_(94), 26), (s_(96), 14), (s_(109), 38), (s_(118), 10), (s_(121), 12), (s_(129), 36), (s_(136), 24), (s_(139), 20), (s_(142), 18), (s_(152), 10),
            (s_(167), 18), (s_(170), 12)]
HONEY = (.36, .74, 1.0)
WARM = lut([(.010, .014, .030), (.02, .07, .22), (.05, .26, .62), (.26, .64, .97), (.80, .96, 1.0)], .60)
NIGHT = lut([(.045, .020, .010), (.24, .11, .035), (.60, .36, .14), (.93, .76, .50), (1, .98, .94)], .80)
FLASH = [0, s_(8), s_(21), s_(38), s_(60), s_(84), s_(94), s_(109), s_(129), s_(136), s_(139), s_(142), s_(167)]


# ---------------------------------------------------------------- the butterfly
def wings():
    if "bf" not in _cc:
        im = cv2.imread(os.path.join(HERE, "images/bfly.png"), -1); c = im[..., :3].astype(np.float32) / 255; l = c.max(2, keepdims=True); c = np.clip(c * np.array([.9, 1.35, 1.5]) + (l > .5) * .06 + np.array([.0, .010, .028]), 0, 1); c = (c * 255).astype(np.uint8); a = im[..., 3]
        _cc["bf"] = [Tex(c[:, :506], a[:, :506], 1.0, (-500, -420)), Tex(c[:, 494:], a[:, 494:], 1.0, (-6, -420))]
        g = np.dstack([np.full(a.shape + (3,), 255, np.uint8), cv2.GaussianBlur(cv2.dilate(a, np.ones((9, 9))), (0, 0), 16)]); _cc["bfg"] = [Tex(g[:, :506], None, 1.0, (-500, -420)), Tex(g[:, 494:], None, 1.0, (-6, -420))]
    return _cc["bf"], _cc["bfg"]
def fly(a, x, y, size, t, ang=0.0, rate=5.2, fold=None, gl=1.0, op=1.0, tilt=.78):
    """size = wing span in px. fold: None = flapping, else wing angle in degrees"""
    p = math.radians((26 + 46 * math.sin(2 * math.pi * rate * t)) if fold is None else fold); c, s = math.cos(p), math.sin(p); k = size / 1000; w, g = wings(); glow(a, x, y, size * .62, HONEY, .30 * gl * op); glow(a, x, y, size * 1.5, (.12, .36, .75), .22 * gl * op)
    for i, sg in ((0, -1), (1, 1)):
        M = T(x, y) @ R(ang) @ S(k, k * tilt) @ np.array([[c, 0, 0], [-sg * s * .55, 1, 0], [0, 0, 1.0]]); draw(a, g[i], M, .50 * gl * op, tint=(.10, .42, .85), add=True); draw(a, w[i], M, op, 1.12 + .28 * s * sg * .5)
def trail(a, path, t, n=70, life=1.1, size=3.4, op=1.0, k=21, t0=-9, col=HONEY):
    """golden dust left in the air behind it"""
    r = _h(n, k); dt = life / n; X, Y, Z, C = [], [], [], []; base = math.floor(t / dt)
    for i in range(n):
        j = base - i; tb = j * dt; q = t - tb
        if tb < t0 or q < 0: continue
        h = r[j % n]; p = path(tb); X.append(p[0] + (h[0] - .5) * 46 + (h[1] - .5) * 90 * q); Y.append(p[1] + (h[2] - .5) * 46 + 60 * q * q + 20 * q); f = (1 - q / life); Z.append(size * (.3 + 1.2 * h[3]) * (.4 + .6 * f)); C.append(np.array(col) * f * (.4 + .6 * abs(math.sin(t * 9 + 40 * h[4]))))
    if X: dots(a, X, Y, Z, C, 3, op)
def flit(t, k=0, amp=1.0): return amp * (26 * math.sin(t * 5.1 + k) + 14 * math.sin(t * 11.3 + 2 * k)), amp * (22 * math.cos(t * 6.3 + k) + 13 * math.sin(t * 13.7 + k))
def lead(a, P, t, size, rate=5.2, t0=-9, n=70, **kw):
    """butterfly on path P with its trail, leaning into the flight"""
    x, y = P(t); x1, y1 = P(t - .05); v = (x - x1) / .05; trail(a, P, t, n, t0=t0); fly(a, x, y, size, t, cl(v * .035, -38, 38), rate, **kw)
def cool(a, L=None, ex=1.0): return tone(a, L or COLD, ex)
def mask(name, m=None): return tex(name, 1, m or name + "_a")


# ---------------------------------------------------------------- 1 STOP
def hookpath(t):
    t = t * 1.7 / s_(3); fx, fy = flit(t, 0, .8); return tuple(np.add(keys(t, [(-.2, (980, 900)), (.10, (960, 800)), (.42, (610, 640)), (.75, (700, 800)), (1.02, (640, 900)), (1.36, (560, 850)), (1.62, (1650, 300))], io), (fx, fy)))
def s1(t):
    hit = .12; z = keys(t, [(0, .74), (.16, .66), (1.75, .60)], eo); M = cam(t, 1100, 930, z, -1.2 + 1.2 * t); a = plate(tex("tigpaw_bg"), M, wob=(2.2, 1250, 1800, t), gain=1.05); a = cool(a, None, 1.05); lunge = -70 * (1 - eo(t / .14)) + 16 * math.sin(t * 5); q = t - hit
    big(a, I3, "STOP", 370, 232, 398, t, -.5, IVORY, "slam", None, .03, letter=buzz(14))
    Mt = M @ T(14 * math.sin(t * 3.2), lunge) @ about((1650, 100), R(-7 * (1 - eo(t / .16)) + 1.8 * math.sin(t * 4.4))) @ about((1600, 0), S(1.03 + .02 * math.sin(t * 3)))
    draw(a, toned("tigpaw", "tigpaw_a", TIG, 1.06), Mt, 1, 1.0); p = ap(M, (2060, 1700)); fog(a, t, .35, (.55, .42, .28), 90, -10, 1.2, 760, 2)
    for h in (hit, .95): spray(a, t, h, p, 150, 1300, 1700, (-168, -12), 1.1, 5, 7, (1, .93, .82)); a = shock(a, *p, t - h, 40)
    shade(a, .10, .35); big(a, I3, "CHASING", 370, 520, 205, t, s_(1) - .03, RED, "slam", None, .018, letter=buzz(9)); big(a, I3, "IT", 210, 815, 300, t, s_(2) - .03, (.40, .80, 1.0), "slam", None, .05, letter=bob)
    lead(a, hookpath, t, 250, 6.1); return a
NIGHT_S = lut([(.040, .018, .010), (.20, .12, .06), (.55, .42, .28), (.90, .82, .70), (1, .98, .95)], .34)

TIG = lut([(.040, .018, .010), (.20, .12, .06), (.55, .42, .28), (.90, .82, .70), (1, .98, .95)], .12)


# ---------------------------------------------------------------- 2 it only runs
VAN = (1790, 850)
def s2(t):
    f0 = B["road"]; q = t - f0; z = .74 + .16 * q + .55 * ei(q / .95, 2.4); M = cam(t, 1520 + 110 * q, 850, z, 3 * math.sin(t * 3)); a = plate(tex("road"), M, gain=1.15); x, y = ap(M, VAN); a = zblur(a, .10 + .16 * q, (x, y)); a = a * np.array([1.25, .92, .80], np.float32) + np.array([.055, .026, .012], np.float32)
    r = _h(90, 33)
    for i in range(90):                                                        # speed
        u = ((r[i, 0] + t * (1.3 + r[i, 1])) % 1) ** 2; th = 6.283 * r[i, 2]; d0, d1 = 60 + 1500 * u, 60 + 1500 * (u + .02 + .10 * u); c = .9 * cl(u * 4) * (.3 + .7 * r[i, 3]); p = lambda d: (int((x + math.cos(th) * d) * 8), int((y + math.sin(th) * d * .8) * 8)); cv2.line(a, p(d0), p(d1), (c, c * .80, c * .62), 1 + int(3 * u), cv2.LINE_AA, 3)
    P = lambda s: (lerp(330, x, eo((s - f0) / .85, 1.8)) + flit(s, 2, .7)[0] * (1.1 - cl((s - f0) / .9)), lerp(760, y - 10, eo((s - f0) / .85, 1.6)) + flit(s, 2, .7)[1] * (1.1 - cl((s - f0) / .9)))
    line(a, t, [3, 4], 150, 104, 420); sk = lambda i, q_: np.array([[1, -.22 - .05 * math.sin(q_ * 30 + i), 0], [0, 1, 0], [0, 0, 1.0]]) @ T(7 * math.sin(q_ * 50 + i), 0)
    for k in range(3, 0, -1): big(a, T(-46 * k * eo((t - s_(5)) / .2), 0), "RUNS", 520, 345, 330, t, s_(5) - .03, IVORY, "slam", None, .02, op=.13, letter=sk, shadow=0)
    big(a, I3, "RUNS", 520, 345, 330, t, s_(5) - .03, IVORY, "slam", None, .02, letter=sk); lead(a, P, t, 270 * (1 - .74 * eo(q / .9, 1.5)), 6.3, f0); return a
def s3(t):
    """head-on chase"""
    f0 = B["dog"]; q = t - f0; st = math.sin(t * 15.5); e = float(loud(t)); z = keys(t, [(f0, .50), (s_(8), .60), (B["love"], .74)], io); M = cam(t, 1420, 900, z * .92, 1.6 * math.sin(t * 7.7)); a = plate(tex("dogrun_bg"), M, gain=1.0); a = zblur(a, .16 + .05 * abs(st), (720, 470)); a = cool(a, NIGHT, .92)
    y = 30 * abs(st)
    draw(a, toned("dogrun", "dogrun_a", TIG, 1.0), M @ T(24 * math.sin(t * 7.7), 90 - y * 1.7) @ about((1400, 1700), S(1.05 + .06 * q + .02 * st, 1.05 + .06 * q - .02 * st) @ R(3.4 * math.sin(t * 7.7))), 1, 1.05)
    for k in range(9): h = f0 - .3 + k * .33; spray(a, t, h, (520 + 330 * (k % 2), 1000), 90, 1500, 1900, (-165, -15), .8, 40 + k, 7, (1, .92, .80), .8)
    shade(a, .35, .6); line(a, t, [6], 118, 100, 420, s_(7) + .02); line(a, t, [7], 118, 104, 330); big(a, I3, "RUNNING", 720, 785, 310, t, s_(8) - .03, RED, "slam", None, .018, letter=buzz(16)); line(a, t, [9, 10], 1008, 92, 720, None, {10: (HONEY, 1.35)}, "pop", {10: "IT"})
    P = lambda s: (720 + 300 * math.sin(s * 3.1 + .5) + flit(s, 4, .7)[0], 560 + 110 * math.cos(s * 4.3) + flit(s, 4, .7)[1] - 150 * ei((s - B["love"] + .5) / .6)); lead(a, P, t, 215 + 30 * math.sin(t * 3), 6.3, f0); return a


# ---------------------------------------------------------------- 3 love / nobody
def heart(n):
    u = np.linspace(0, 2 * np.pi, n, endpoint=False); return np.c_[16 * np.sin(u) ** 3, -(13 * np.cos(u) - 5 * np.cos(2 * u) - 2 * np.cos(3 * u) - np.cos(4 * u)) - 2.5] / 17
MAN = (1548, 1590)
def s4(t):
    f0 = B["love"]; q = t - f0; X = s_(18) - .04; M = cam(t, 1400, 900 - 14 * q, .625 + .022 * q, -1.5 + .8 * q); a = plate(tex("milky"), M, gain=1.25); a = np.clip(a * np.array([1.0, 1.02, .86], np.float32), 0, 1); stars(a, t, .035, 200, 34, .7, (720, 500)); mx, my = ap(M, MAN); hx, hy, hr = 1050, 395, 205
    an = keys(t, [(f0, -150), (s_(14) - .1, -118), (s_(15), -118), (X - .1, math.degrees(math.atan2(hy - my, hx - mx))), (X + .6, -80), (B["money"] + .3, -140)], io5) + 1.2 * math.sin(t * 2.7); d = np.hypot(XX[::2, ::2] - mx, YY[::2, ::2] - my); th = np.degrees(np.arctan2(YY[::2, ::2] - my, XX[::2, ::2] - mx)); bm = np.exp(-(((th - an + 180) % 360 - 180) / (3.2 + .4 * math.sin(t * 9))) ** 2) * np.exp(-d / 1100) * np.clip(d / 30, 0, 1); a += cv2.resize(bm.astype(np.float32), (W, H))[..., None] * np.array([1, .88, .74], np.float32) * .62; glow(a, mx, my - 8, 26, (1, .95, .85), 1.0)
    G = heart(30); up = eo((t - s_(14) + .1) / .5); b = max(t - X, 0); pul = 1 + .07 * math.exp(-((t * 1.5) % 1) * 6); r = _h(30, 35)
    if up > 0:                                                                  # a heart of stars, gone the moment the light reaches it
        v = np.c_[np.cos(6.28 * r[:, 0]), np.sin(6.28 * r[:, 0])] * (300 + 1300 * r[:, 1:2]); Pn = np.array([hx, hy]) + G * hr * pul * lerp(1.7, 1, up) + v * b ** .8 * (b > 0); fd = up * math.exp(-1.6 * b)
        if b < .3: bright(a, np.r_[Pn, Pn[:1]], (.55, .45, 1.0), 3, .9, fd * (1 - b / .3) * .85)
        dots(a, Pn[:, 0], Pn[:, 1], 5.5 + 4 * r[:, 3] + 2 * np.sin(t * 7 + 20 * r[:, 4]), np.outer(np.full(30, fd), (.80, .72, 1)), 4, 1.3)
    shade(a, .25, .25); o = s_(15) - .02; line(a, t, [11, 12, 13], 190, 92, 400, o); big(a, I3, "LOVE", 385, 440, 370, t, s_(14) - .03, (.50, .40, 1.0), "slam", X, .03, letter=lambda i, u: S(1 + .05 * math.exp(-((u * 1.5) % 1) * 6)))
    line(a, t, [15, 16, 17], 700, 92, 400, X + .02); u = max(t - X - .15, 0); big(a, I3, "NOBODY", 720, 430, 400, t, s_(18) - .03, IVORY, "slam", None, .03, letter=lambda i, u_: T(0, 5 * math.sin(u_ * 3 + i)) @ R(1.2 * math.sin(u_ * 2.5 + i * 1.7)), track=.02 + .05 * u, op=1 - .25 * cl(u))
    P = lambda s: (1250 + 170 * math.sin(s * 1.7) + flit(s, 6, .5)[0], 760 + 60 * math.cos(s * 2.9) + flit(s, 6, .5)[1] - 90 * (s - f0)); lead(a, P, t, 105, 5.6, f0, 40); return a


# ---------------------------------------------------------------- 4 money
def coin(a, x, y, r, t, spin, name="coin2", g=1.0, rot=0.0):
    c = math.cos(spin); w = max(abs(c), .03); tx = tex(name + ".png"); e = r * .13 * math.sin(spin) * (1 if c > 0 else -1); k = 2 * r / tx.w
    for i in range(6, 0, -1): draw(a, tx, T(x + e * i / 6, y) @ R(rot) @ S(w * k, k) @ T(-tx.w / 2, -tx.h / 2), 1, .38 * g)
    draw(a, tx, T(x, y) @ R(rot) @ S(w * k, k) @ T(-tx.w / 2, -tx.h / 2), 1, g * (.85 + .55 * abs(math.sin(spin * 1 + .6)) ** 3 + .2)); f = max(math.sin(spin + .9), 0) ** 24
    if f > .1: glow(a, x - r * .3, y - r * .4, r * .7, (.7, .92, 1), .6 * f)
UW = (175, 215, 290); STEP = [(270, 860), (700, 640), (1130, 420)]
def s5(t):
    f0 = B["money"]; q = t - f0; pan = keys(t, [(s_(23), 0), (s_(27) + .3, 1)], io); M = cam(t, 1300 + 60 * q, 1000 - 60 * q, 1.02 + .05 * q, 6 - 3 * q); a = plate(tex("coins"), M, gain=.95); a = cv2.GaussianBlur(a, (0, 0), 5); a = tone(np.clip(a * 1.1 - .08, 0, 1), NIGHT, .95); embers(a, t, 40, 41, 120, 40, HONEY, .6)
    r = _h(26, 42)
    for i in range(26):                                                         # money rain far behind
        z = .3 + .7 * r[i, 0]; coin(a, (r[i, 1] * 1700 - 100 + 40 * math.sin(t + i)) % 1640 - 100, (r[i, 2] * 1500 + 520 * z * t) % 1400 - 160, 34 * z, t, t * (4 + 5 * r[i, 3]) + i, "coin1" if i % 2 else "coin2", .20 + .32 * z)
    shade(a, .2, .3); o = s_(23) - .02; line(a, t, [19, 20], 160, 100, 390, o); big(a, I3, "MONEY", 445, 385, 330, t, s_(21) - .03, HONEY, "slam", o + .1, .02, letter=bob); line(a, t, [22], 640, 100, 380, o); line(a, t, [23, 24], 170, 104, 360)
    for i, w in enumerate(("ONE", "STEP", "AHEAD")):                            # every word arrives where the coin has just left
        x, y = STEP[i]; big(a, I3, w, x, y, 250, t, s_(25 + i) - .04, IVORY if i < 2 else RED, "slam", None, .015, letter=buzz(7))
        if t > s_(25 + i) - .04: u = eo((t - s_(25 + i) + .04) / .2); cv2.rectangle(a, (int(x - UW[i] * u), y + 118), (int(x + UW[i] * u), y + 126), (.36, .74, 1.0), -1)
    KX = [(f0, (1520, 200)), (s_(21) - .02, (1110, 520)), (s_(22) + .02, (1130, 500)), (s_(23) + .06, (560, 560)), (s_(25) - .22, (300, 720)), (s_(26) - .16, (700, 500)), (s_(27) - .16, (1130, 280)), (B["sleep"] + .10, (1640, 60))]; xs = keys(t, KX, lambda u: u); j = 0
    for (p, _), (n_, _) in zip(KX, KX[1:]):
        if p <= t < n_: u = (t - p) / (n_ - p); j = -math.sin(math.pi * u) * (170 if p > f0 else 40)
    rr = keys(t, [(f0, 60), (s_(21), 215), (s_(23), 190), (s_(25) - .2, 120)], io); coin(a, xs[0], xs[1] + j + 6 * math.sin(t * 9), rr, t, 6.2 * t + 1.1, "coin2", 1.25, 9 * math.sin(t * 5)); spray(a, t, s_(21), (1110, 640), 60, 900, 1500, (-170, -10), .8, 44, 5, HONEY); return a


# ---------------------------------------------------------------- 5 sleep
def owl(t, name, M, ex, eye=None):
    a = plate(tex(name), M); a = cv2.GaussianBlur(a, (0, 0), 9); return tone(a, NIGHT, ex)
def s6(t):
    f0 = B["sleep"]; q = t - f0; M = cam(t, 1310 - 30 * q, 1010 - 30 * q, .60 + .035 * q, 1.2 * math.sin(t * .9)); a = owl(t, "owlshut", M, .42); a *= .8; stars(a, t, .02, 160, 45, .8, (600, 300)); x, y = 330 - 10 * q, 345 + 14 * q; glow(a, x, y, 330, (1, .80, .55), .42); mo = tex("moon.png"); draw(a, mo, T(x, y) @ R(6 * q) @ S(.43) @ T(-500, -500), 1, 1.05)
    br = .012 * math.sin(t * 3.0); draw(a, toned("owlshut", "owlshut_a", NIGHT, 1.10), M @ about((1500, 1850), S(1 - br * .5, 1 + br)), 1, 1.0)
    for k in range(3):                                                           # z z z
        u = (t * .5 + k / 3) % 1; tx, ad, _ = word("Z", "A", 150, (1.0, .86, .66)); draw(a, tx, T(1130 + 130 * u + 26 * math.sin(t * 2 + k), 470 - 360 * u) @ R(14 * math.sin(t * 2 + k)) @ S(.25 + .75 * u) @ T(-ad / 2, 0), .8 * math.sin(math.pi * u) * cl((s_(33) - t) / .2))
    dust(a, t, 60, 46, .4, (1, .85, .6)); shade(a, 0, .75); big(a, I3, "SLEEP", 720, 735, 400, t, s_(33) - .05, (1.0, .86, .66), "rise", None, .06, letter=lambda i, u: T(0, 14 * math.sin(u * 2 - i * .8)) @ R(3 * math.sin(u * 1.7 - i))); line(a, t, [28, 29, 30, 31, 32], 965, 92, 720, s_(34) - .02, {31: (SKY, 1.15)}, "fade", {31: "HARD"}); line(a, t, [34, 35, 36, 37], 965, 96, 720, None, {}, "fade")
    P = lambda s: (1190 + 120 * math.sin(s * 1.3) + flit(s, 8, .4)[0], 250 + 80 * math.cos(s * 1.9) + flit(s, 8, .4)[1]); lead(a, P, t, 95, 5.4, f0, 40)
    lid = 540 * eo((t - B["wide"] + .16) / .15); a *= (np.clip((np.abs(YY[:, :1] - 540) * -1 + 560 - lid) / 20, 0, 1))[..., None] if t > B["wide"] - .16 else 1; return a
def s6b(t):
    f0 = B["wide"]; q = t - f0; z = .86 + .10 * math.exp(-q * 9) + .10 * q; M = cam(t, 1555 + 14 * q, 1010, z, 2 * math.sin(t * 1.4)); a = owl(t, "owlopen", M, .34); a *= .75; draw(a, toned("owlopen", "owlopen_a", NIGHT, 1.10), M); im = plate(tex("owlopen"), M); k = 0
    for ex, ey in ((1657, 855), (2115, 838)):                                      # the eyes keep their real colour and burn
        x, y = ap(M, (ex, ey)); r = 118 * z; m = np.clip((r - np.hypot(XX - x, YY - y)) / 16, 0, 1)[..., None]; a = a * (1 - m) + np.clip(im * np.array([.7, 1.05, 1.55], np.float32), 0, 1) * m; glow(a, x, y, r * 1.7, (.05, .30, .95), .42 + .16 * math.sin(t * 19))
    shade(a, 0, .15); big(a, I3, "WIDE", 345, 300, 345, t, s_(38) - .03, IVORY, "slam", None, .02, letter=buzz(12)); big(a, I3, "AWAKE", 365, 625, 285, t, s_(39) - .03, (.25, .52, 1.0), "slam", None, .02, letter=buzz(16)); lid = 540 * (1 - eo(q / .10)); a *= np.clip((560 - lid - np.abs(YY[:, :1] - 540)) / 20, 0, 1)[..., None]; return a


# ---------------------------------------------------------------- 6 the tighter you hold it
PALM = (1450, 1090)
def s7(t):
    f0 = B["hand"]; q = t - f0; SL = s_(48) - .02; g = .30 * eo((t - s_(41)) / .22) + .35 * eo((t - s_(43)) / .25) - .55 * eo((t - SL) / .3); g = max(g, 0) + .02 * math.sin(t * 24) * (g > .1); z = keys(t, [(f0, .60), (SL, .72), (B["lion"] + .2, .66)], io); M = cam(t, 1390, 930, z, 1.5 * math.sin(t * 1.5)); a = plate(tex("hand"), M, gain=1.0); x, y = ap(M, PALM)
    dx, dy = XX - x, YY - (y - 90); w = np.exp(-(dx * dx / 380 ** 2 + dy * dy / 330 ** 2)); a = cv2.remap(a, (XX + dx * w * g * .62).astype(np.float32), (YY + dy * w * g * .50).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101); a = tone(np.clip(a * 1.75 - .10, 0, 1), NIGHT, 1.0)
    fog(a, t, .30, (.50, .34, .20), 40, -14, 1.3, None, 4); E = max(t - SL, 0)
    P = lambda s: (x + 10 * math.sin(s * 9), y - 70 + 8 * math.sin(s * 13)) if s < SL else (x + 520 * eo((s - SL) / .75, 2) * math.sin(min((s - SL) * 3.4, 1.6)) + 60 * math.sin(s * 9) + 600 * ei((s - SL - .3) / .6), y - 70 - 620 * eo((s - SL) / .8, 1.7) + 40 * math.sin(s * 7))
    for k in range(12):                                                         # water keeps getting out between the fingers
        h = f0 - .5 + k * .33; f = .5 + 1.3 * g; spray(a, t, h, (x, y - 40), int(50 + 90 * f), 560 + 700 * f, 1500, (-150, -30), 1.1, 60 + k, 6, (1, .93, .80), .55 + .4 * f)
    spray(a, t, SL, (x, y - 40), 260, 1700, 1500, (-172, -8), 1.2, 75, 8, (1, .95, .85)); lead(a, P, t, 230 * (1 - .35 * g) if t < SL else 230, 8.5 if t < SL else 6, f0 + .1, 60, fold=52 + 20 * math.sin(t * 40) if t < SL and g > .2 else None)
    if t > SL: a = shock(a, x, y - 60, E, 44)
    shade(a, .62, .62); o = s_(45) - .02; c = lambda k: (lambda i, u: S(1 - .10 * eo((t - s_(43)) / .25), 1 + .06 * eo((t - s_(43)) / .25)) @ T(4 * math.sin(u * 60 + i), 0)); line(a, t, [40], 150, 96, 205, o); big(a, I3, "TIGHTER", 790, 150, 260, t, s_(41) - .03, IVORY, "slam", o, .02, letter=c(0), track=.06 - .11 * eo((t - s_(43)) / .3)); line(a, t, [42, 43, 44], 985, 104, 720, o, {43: (RED, 1.25)}, "pop", {43: "HOLD"})
    line(a, t, [45], 150, 96, 240, s_(47) + .1); big(a, I3, "FASTER", 790, 150, 260, t, s_(46) - .03, IVORY, "slam", SL + .1, .02, letter=lambda i, u: np.array([[1, -.2, 0], [0, 1, 0], [0, 0, 1.0]]) @ T(6 * math.sin(u * 44 + i), 0)); line(a, t, [47], 975, 100, 165, None)
    big(a, I3, "SLIPS AWAY", 830, 950, 235, t, s_(48) - .03, HONEY, "slam", None, .02, letter=lambda i, u: T(22 * max(u - s_(49) - .1, 0) * i, 240 * max(u - s_(49) - .12 - .035 * i, 0) ** 1.5 * 2) @ R(26 * max(u - s_(49) - .12 - .035 * i, 0) * (-1) ** i)); return a


# ---------------------------------------------------------------- 7 empty
MOU = (1810, 1190)
def s8(t):
    f0 = B["lion"]; q = t - f0; D = s_(59) - .12; e = float(loud(t)); z = keys(t, [(f0, .50), (s_(53), .56), (s_(55), .66), (D, .82)], io) if t < D else .82 * math.exp(4.6 * ei((t - D) / .42, 1.4)); u = cl((t - D) / .30); cx = lerp(1330, MOU[0], io((t - s_(54)) / 1.4)); cy = lerp(1010, MOU[1], io((t - s_(54)) / 1.4)); M = cam(t, cx, cy, z, 2.2 * math.sin(t * 1.3) + 14 * ei(u)); a = plate(tex("lioness"), M); a = tone(a, NIGHT, 1.0) * .82
    draw(a, toned("lioness", "lioness_a", NIGHT_S, 1.45), M @ about((1500, 1950), S(1 + .012 * math.sin(t * 9), 1 + .02 * e))); a *= 1 - u ** .7
    if t < D + .1:
        x, y = ap(M, MOU); fog(a, t, .30, (.5, .36, .22), 70, -20, 1.2, 560, 6); shade(a, .15, .45); line(a, t, [50, 51, 52], 130, 90, 440, s_(55) - .02); big(a, I3, "CHASE", 430, 720, 360, t, s_(53) - .03, RED, "slam", s_(55), .02, letter=buzz(14)) if t < D else None; line(a, t, [54], 985, 100, 430, s_(55) - .02); line(a, t, [55, 56, 57], 880, 100, 430, D); line(a, t, [58, 59], 985, 100, 430, D)
        P = lambda s: (lerp(1500, 600, io((s - f0) / 1.8)) + flit(s, 3)[0] - 900 * ei((s - s_(55)) / .8), 250 + 90 * math.sin(s * 3) + flit(s, 3)[1]); lead(a, P, t, 150, 5.8, f0, 50)
    if t > D + .12:                                                               # inside: nothing, only an echo
        v = t - s_(60); c = (720, 540); r = _h(220, 47)
        for k in range(9): s = (1 - ((k / 9 + (t - D) * .42) % 1)); s = s ** 2.2 * 2.6; rr = np.linspace(0, 6.3, 70); nn = 1 + .06 * np.sin(rr * 7 + k * 2); bright(a, np.c_[c[0] + 560 * s * nn * np.cos(rr), c[1] + 420 * s * nn * np.sin(rr)], (.62, .40, .20), 2 + 4 * s, .7, .5 * cl(s * 2) * u)
        for k in range(5, 0, -1): big(a, about(c, S(1 - .15 * k * eo(v / .7)) @ R(1.6 * k * math.sin(t * 1.5))), "EMPTY", 720, 545, 470, t, s_(60) - .03 + .03 * k, SKY, "in", None, .0, 5, op=.42 / k ** .4, shadow=0)
        big(a, I3, "EMPTY", 720, 545, 470, t, s_(60) - .03, IVORY, "slam", None, .02, letter=bob); dust(a, t, 60, 48, .4, (1, .8, .5), -60)
    return a


# ---------------------------------------------------------------- 8 the calm one
def s9(t):
    f0 = B["gor"]; q = t - f0; z = .60 + .020 * q + .05 * eo((t - s_(68)) / .3); M = cam(t, 1140, 930, z, .9 * math.sin(t * .8)); a = plate(tex("gor7"), M); a = cv2.GaussianBlur(a, (0, 0), 6); a = tone(a, NIGHT, .55); hx, hy = ap(M, (1720, 760)); g = eo((t - s_(67)) / .5); glow(a, hx, hy, 620, HONEY, .10 + .42 * g)
    o = s_(67) - .04
    ph = lambda s: 3.1 * (s - f0) + 2.4; P = lambda s: (hx + 470 * math.cos(ph(s)) + flit(s, 5, .5)[0], hy + 60 + 170 * math.sin(ph(s)) + flit(s, 5, .5)[1]); fr = math.sin(ph(t)) > 0            # it circles him now
    if not fr: lead(a, P, t, 150, 5.2, f0, 60)
    big(a, I3, "LESS", 335, 330, 330, t, s_(67) - .03, IVORY, "slam", None, .03, letter=bob); br = .008 * math.sin(t * 2.4); draw(a, toned("gor7", "gor7_a", NIGHT_S, 1.42), M @ about((1700, 1850), S(1 + br * .5, 1 + br)))
    if fr: lead(a, P, t, 200, 5.2, f0, 60)
    shade(a, .1, .55); line(a, t, [61, 62], 210, 92, 345, o); line(a, t, [63, 64, 65], 335, 92, 345, o); line(a, t, [66], 460, 96, 345, o, {66: (SKY, 1.0)}, "pop", {66: "CONVERSATION"}); big(a, I3, "HOLDS IT", 520, 905, 300, t, s_(68) - .03, HONEY, "slam", None, .02, letter=bob); return a
def beat(t): u = ((t - s_(76)) / .46) % 1; return math.exp(-u * 4.5) * cl(u * 14)
def s10(t):
    f0 = B["jelly"]; q = t - f0; X, Y = np.float32(0), 0; a = np.zeros((H, W, 3), np.float32); g = np.clip(1 - np.hypot(XX - 760, YY - 380) / 1150, 0, 1)[..., None]; a += g * np.array([.30, .13, .05], np.float32) + np.array([.05, .02, .012], np.float32); dust(a, t, 110, 51, .6, (1, .8, .5), -40); j = tex("jelly")
    def one(x, y, s, ph, op, rot, fl=1):                                         # everybody else falls into its rhythm
        b = beat(t - ph); m = T(x, y - 26 * s * 2 * b) @ R(rot) @ S(fl * s * (1 + .10 * b), s * (1 - .09 * b)) @ T(-1080, -560); im = plate(j, m); a[...] = a + np.maximum(im - .085, 0) * np.array([1.0, 1.05, 1.15], np.float32) * op
    r = _h(6, 52)
    for i, (x, y, s) in enumerate(((180, 420, .20), (1290, 250, .17), (330, 850, .15), (1330, 700, .24), (1020, 930, .13))): one(x + 20 * math.sin(t * .9 + i), y - 40 * q + 60, s, .05 + .05 * i, .34 * cl((q - .1 * i) / .3), 10 * math.sin(t + i), -1 if i % 2 else 1)
    one(720 + 14 * math.sin(t), 440 - 22 * q, .56 + .02 * q, 0, 1.05, -8 + 5 * math.sin(t * 1.2)); a = a * VIG; b = ((t - s_(76)) / .46) % 1
    if t > s_(76) - .03: rr = np.linspace(0, 6.3, 90); rad = 180 + 900 * b; bright(a, np.c_[720 + rad * np.cos(rr), 430 + rad * np.sin(rr)], HONEY, 5, .8, (1 - b) ** 1.5 * .7)
    shade(a, .35, .75); o = s_(74) - .03; line(a, t, [70, 71], 805, 96, 330, o); big(a, I3, "CALM", 720, 930, 270, t, s_(72) - .03, SKY, "rise", o, .04, letter=bob); line(a, t, [73], 805, 96, 1100, o); line(a, t, [74, 75], 790, 100, 720); big(a, I3, "PACE", 720, 940, 290, t, s_(76) - .03, HONEY, "slam", None, .03, letter=lambda i, u: S(1 + .10 * beat(u - .03 * i))); return a


# ---------------------------------------------------------------- 9 the real law
def s11(t):
    f0 = B["law"]; q = t - f0; C = s_(84) - .42; k = ei((t - C) / .40, 1.8); z = (.60 + .05 * q) * (1 - .96 * k); M = T(720 + 5 * math.sin(t), 520) @ np.array([[1, 0, 0], [0, .72, 0], [0, 0, 1.0]]) @ R(-34 * q - 400 * k) @ S(z * 1.25) @ T(-1300, -1300); a = np.zeros((H, W, 3), np.float32) + np.array([.030, .014, .008], np.float32); stars(a, t, .06, 260, 53, 1.0 - k, (720, 520)); im = cv2.warpAffine(tex("gal").lvl(M)[0], tex("gal").lvl(M)[1][:2], (W, H), flags=cv2.INTER_LINEAR).astype(np.float32) / 255; a += im * np.array([.95, 1.05, 1.1], np.float32) * (1 - k * .5); glow(a, 720, 520, 170 * (1 - .6 * k), (.45, .80, 1), .5 + 1.0 * k)
    r = _h(240, 54); u = (r[:, 0] + t * (.35 + .4 * r[:, 1]) + k * .6) % 1; rad = 1000 * (1 - u) ** 1.3; th = 6.28 * r[:, 2] + 5.5 * u ** 2; dots(a, 720 + rad * np.cos(th), 520 + .72 * rad * np.sin(th), 1.2 + 3 * r[:, 3], np.outer(np.sin(np.pi * u), HONEY), 3, .9); a = a * VIG; shade(a, .2, .2); N = about((720, 520), R(70 * k) @ S(1 - .97 * k)); w = 1 - k ** 3
    line(a, t, [77, 78, 79], 150, 100, 420, C + .05); big(a, N, "REAL", 960, 150, 230, t, s_(80) - .03, RED, "slam", None, .02, letter=bob, op=w); big(a, N, "LAW OF", 720, 440, 370, t, s_(81) - .03, IVORY, "slam", None, .02, letter=lambda i, u_: T(0, 7 * math.sin(u_ * 3 - i)), op=w); big(a, N, "ATTRACTION", 720, 800, 325, t, s_(83) - .03, HONEY, "slam", None, .025, letter=lambda i, u_: T(0, 7 * math.sin(u_ * 3 - i)), op=w); return a


# ---------------------------------------------------------------- 10 the sun
def sunball(a, x, y, r, t, hot=0.0):
    s = tex("sun.png"); rays(a, x, y, t * 1.5, .75 + .8 * hot, (.20, .62, 1.0), r * .95, 420 + 2.0 * r); glow(a, x, y, r * 1.45, (.06, .32, .95), .75 + .5 * hot, 2.6); glow(a, x, y, r * 2.6, (.02, .11, .42), .55 + .5 * hot, 1.6); k = 2 * r * 1.02 / 1800
    draw(a, s, T(x, y) @ R(t * 5) @ S(k) @ T(-900, -900), 1, 1.12 + .25 * hot + .05 * math.sin(t * 7)); draw(a, s, T(x, y) @ R(-t * 9 + 120) @ S(k * .995) @ T(-900, -900), .20 + .25 * hot, 1.3, add=True)
    for i in range(7):                                                              # flares
        h = _h(7, 55)[i]; u = (t * (.35 + .25 * h[1]) + h[2]) % 1; th = h[0] * 6.28 + .25 * math.sin(t + i); q = np.linspace(-1, 1, 26); ln = r * (.10 + .42 * h[3] * (1 + 1.5 * hot)) * math.sin(math.pi * u); an = th + q * (.07 + .10 * h[4]); rad = r * .985 + ln * (1 - q ** 2); bright(a, np.c_[x + rad * np.cos(an), y + rad * np.sin(an)], (.16, .52, 1.0), max(r * .022, 2), .9, math.sin(math.pi * u) * .85)
PL = [("mars.png", 300, 34, 1.35, 0.4), ("earth", 420, 48, 1.0, 2.6), ("jup.png", 560, 92, .66, 4.4), ("sat.png", 700, 150, .50, 1.1)]
def body(a, n, x, y, r, t, L=1.0):
    if n == "earth": globe(a, x, y, r, t, t * .9); return
    tx = tex(n); f = {"mars.png": 1.02, "jup.png": 1.13, "moon.png": 1.02}.get(n, 1.0); draw(a, tx, T(x, y) @ R(8 * math.sin(t * .5 + r)) @ S(2 * r * f / tx.w) @ T(-tx.w / 2, -tx.h / 2), 1, 1.45 * L)
def s12(t):
    G0, P0, N0, E0 = s_(84), s_(85) - .10, s_(94) - .02, s_(95) - .05; f0 = B["sun"]; q = t - f0; hot = eo((t - N0) / .16) * math.exp(-1.3 * max(t - N0, 0)) if t > N0 else 0; a = np.zeros((H, W, 3), np.float32) + np.array([.016, .020, .036], np.float32); stars(a, t, .05, 280, 56, 1.0, (720, 540), (.85, .92, 1))
    r = keys(t, [(f0, 1500), (G0 + .30, 760), (P0 - .15, 720), (P0 + .75, 122), (N0, 128), (N0 + .14, 236), (E0 + .5, 176), (B["whale"] + .3, 215)], io) if t < N0 else keys(t, [(N0, 128), (N0 + .14, 250), (E0 + .5, 176), (B["whale"] + .3, 215)], eo); cy = keys(t, [(f0, 1900), (G0 + .30, 1240), (P0 - .15, 1215), (P0 + .75, 545), (90, 545)], io); cx = 720 + 5 * math.sin(t * 1.1); TI = .40; o3 = lerp(.0, 1, io((t - P0) / .8)); it = []
    if o3 > 0:
        for n, R0, sz, v, ph in PL:                                                   # nobody is being chased, and yet
            th = ph + v * (t - P0) * 1.25; u = o3; rx = R0 * lerp(3.2, 1, u); x, y = cx + rx * math.cos(th), cy + rx * TI * math.sin(th); d = 1 + .28 * math.sin(th); it.append((math.sin(th), n, x, y, sz * d, 1.0)); q_ = np.radians(np.linspace(0, 360, 100)); bright(a, np.c_[cx + rx * np.cos(q_), cy + rx * TI * np.sin(q_)], (.36, .52, .75), 1, .35, .34 * u)
    if t > E0:                                                                      # everything they were hunting comes by itself
        L = [("moon.png", 78), ("coin", 60), ("fly", 150), ("heart", 62), ("coin", 48), ("fly", 120), ("moon.png", 44), ("heart", 44), ("fly", 100), ("coin", 40), ("fly", 90), ("heart", 38)]
        for i, (n, sz) in enumerate(L): g = eo((t - E0 - .07 * i) / 1.15, 2); R0 = lerp(1500, 235 + 34 * i, g); th = i * 2.39 + (2.4 - .06 * i) * (t - E0) + 2.2 * (1 - g); it.append((math.sin(th), n, cx + R0 * math.cos(th), cy + R0 * .52 * math.sin(th), sz * (1 + .3 * math.sin(th)), cl(g * 3)))
    def obj(s, n, x, y, z, op):
        if op < .05: return
        if n == "coin": coin(a, x, y, z, t, 5 * t + x * .004, "coin2", 1.2)
        elif n == "fly": trail(a, lambda s_t: (x - (t - s_t) * -260 * (y - cy) / 260, y - (t - s_t) * 160 * (x - cx) / 500), t, 16, .5, 3); fly(a, x, y, z, t + x * .001, 14 * math.sin(t * 3 + z), 5.2, gl=.7)
        elif n == "heart": H_ = heart(60) * z * (1 + .07 * math.sin(t * 8 + z)); p = np.round((H_ + [x, y]) * 16).astype(np.int32); glow(a, x, y, z * 1.5, (.15, .10, .8), .55); cv2.fillPoly(a, [p], (.22, .16, .95), cv2.LINE_AA, 4); cv2.ellipse(a, (int(x - z * .42), int(y - z * .42)), (int(z * .17), int(z * .10)), -35, 0, 360, (.75, .72, 1.0), -1, cv2.LINE_AA)
        else: body(a, n, x, y, z, t)
    it.sort(key=lambda k: k[0])
    for k in it:
        if k[0] < 0: obj(*k)
    if r > 5: sunball(a, cx, cy, r, t, hot)
    for k in it:
        if k[0] >= 0: obj(*k)
    a = a * VIG; shade(a, .35, .45)
    if t < P0 + .4:                                                                    # GRAVITY: the word is too heavy for its own letters
        fall = lambda i, u: T(0, 900 * max(u - P0 + .12 - .03 * i, 0) ** 2 * 3) @ about((0, 150), R(3 * math.sin(u * 5 + i * 2) + (-1) ** i * 60 * max(u - P0 + .12 - .03 * i, 0))) @ S(1, 1 + .03 * math.sin(u * 6 + i)); big(a, I3, "GRAVITY", 720, 330, 440, t, G0 - .03, IVORY, "drop", None, .022, letter=fall)
        spray(a, t, G0 + .06, (720, 520), 160, 1500, 900, (-180, 0), 1.0, 57, 6, HONEY); a = shock(a, 720, 420, t - G0 - .06, 70)
    o = s_(89) - .02; o2 = s_(92) - .06; line(a, t, [85, 86], 118, 88, 225, o2, {86: (HONEY, 1.3)}, "pop", {86: "SUN"}); big(a, I3, "NEVER CHASED", 905, 118, 165, t, s_(87) - .03, IVORY, "slam", o2, .015); line(a, t, [89, 90, 91], 985, 100, 720, o2, {91: (SKY, 1.3)}, "pop", {91: "PLANET"})
    o3_ = s_(95) - .04; line(a, t, [92, 93], 118, 104, 720, o3_); big(a, I3, "BURNED", 720, 925, 330, t, s_(94) - .03, (.30, .66, 1.0), "slam", o3_, .02, letter=buzz(16)); a = shock(a, cx, cy, t - N0, 60); line(a, t, [95], 100, 96, 255); big(a, I3, "EVERYTHING", 850, 122, 225, t, s_(96) - .03, IVORY, "slam", None, .018); big(a, I3, "CAME TO IT", 720, 945, 265, t, s_(97) - .03, HONEY, "rise", None, .025, letter=bob); embers(a, t, 60, 58, 160, 40, HONEY, .8); return a


# ---------------------------------------------------------------- 11 it comes to you
WL = 1318
def s13(t):
    f0 = B["whale"]; q = t - f0; J = s_(109) - .10; b = t - J; z = keys(t, [(f0, .66), (J, .78), (J + .35, .64), (B["dand"] + .2, .72)], io); M = cam(t, 1500, keys(t, [(f0, 940), (J, 1010), (J + .4, 930)]), z, 1.3 * math.sin(t * 1.2)); a = plate(tex("whale_bg"), M, wob=(3.4, 520, 1500, t * 1.5)); a = tone(np.clip(a * 1.08 - .05, 0, 1), WARM_S, 1.0) * np.array([.74, 1.04, 1.14], np.float32); sx, sy = ap(M, (1500, 505)); glow(a, sx, sy, 330, (.20, .60, 1.0), .62); glow(a, sx, sy, 110, (.65, .92, 1), .75)
    r = _h(150, 61); yy = 505 + 900 * r[:, 0] ** 1.5; w = (30 + 260 * (yy - 505) / 900); P = np.array([ap(M, (1500 + (x - .5) * 2.4 * w_, y_)) for x, w_, y_ in zip(r[:, 1], w, yy)]); dots(a, P[:, 0], P[:, 1], 1.5 + 3.5 * r[:, 2], np.outer(np.maximum(np.sin(t * (4 + 6 * r[:, 3]) + 30 * r[:, 4]), 0) ** 2, (.45, .82, 1)), 2, 1.0)       # light on the water
    x, y = ap(M, (1650, WL))
    if b < 0: u = seg(t, s_(106), J); g = np.exp(-(((XX - x) / (420)) ** 2 + ((YY - y) / 120) ** 2)) * 26 * io(u); a = cv2.remap(a, XX, (YY + g * np.sin(XX * .02 + t * 9) + g * .8).astype(np.float32), cv2.INTER_LINEAR); embers(a, t, 1, 62)
    else:
        u = b / 1.35; yo = lerp(760, -60, eo(b / .42, 2.2)) + 260 * ei((b - .55) / .9, 2); s = 1.16 + .16 * b; w = a.copy(); draw(w, toned("whale", "whale_a", WARM_S, 1.12), M @ T(-40 * b, yo) @ about((1700, WL), R(lerp(26, -4, eo(b / .6))) @ S(s)), 1, np.array([.76, 1.03, 1.12], np.float32)); wl = ap(M, (1500, WL + 60))[1]; m = np.clip((wl - YY + 14 * np.sin(XX * .03 + t * 8)) / 26, 0, 1)[..., None]; a = w * m + a * (1 - m)
        for k, (dx, n, v) in enumerate(((0, 260, 2000), (-190, 170, 1500), (190, 200, 1700))): spray(a, t, J + .02 + .05 * k, (x + dx, wl), n, v, 2100, (-168, -12), 1.5, 63 + k, 9, (.86, .95, 1.0), 1.0)
        fog(a, t, .55 * math.exp(-1.1 * b), (.62, .82, .95), 40, -200, .8, wl - 260, 7); a = shock(a, x, wl, b, 60)
    shade(a, .45, .60); o = s_(106) - .03; line(a, t, [100], 150, 100, 260, o); big(a, I3, "LESS", 610, 140, 240, t, s_(101) - .03, IVORY, "slam", o, .02, letter=bob); line(a, t, [102, 103], 335, 92, 420, o, {}, "fade"); line(a, t, [104, 105], 335, 92, 850, o, {}, "fade")
    line(a, t, [106], 150, 100, 270, J); big(a, I3, "MORE", 680, 150, 260, t, s_(107) - .03, HONEY, "slam", J + .05, .02, letter=bob); line(a, t, [108], 150, 100, 1060, J); big(a, I3, "COMES TO YOU", 720, 935, 255, t, s_(109) - .03, IVORY, "slam", None, .018, letter=bob)
    P = lambda s: (lerp(1500, 760, io((s - f0) / 2.0)) + flit(s, 7)[0], 470 + 60 * math.sin(s * 2) + flit(s, 7)[1] - 420 * ei((s - J) / .5)); lead(a, P, t, 170, 5.2, f0, 60); return a
WARM_S = lut([(.030, .020, .020), (.12, .10, .20), (.24, .32, .62), (.46, .74, .98), (.86, .97, 1.0)], .66)


# ---------------------------------------------------------------- 12 just wishing
def s14(t):
    f0 = B["dand"]; q = t - f0; W0 = s_(118) + .16; b = max(t - W0, 0); M = cam(t, 1200 - 40 * q, 950, .66 + .06 * q, 5 * math.sin(t * 1.6) + 8 * eo(b / .3)); a = plate(tex("dand"), M, gain=1.0); a = tone(np.clip(a * 1.35 - .30, 0, 1), WARM_S, 1.0); x, y = ap(M, (1400, 900)); r = _h(120, 66)
    for i in range(70):                                                              # the wishes blow away
        t0 = f0 - .4 + 2.3 * r[i, 0]; v = t - t0
        if v < 0: continue
        px = x + (r[i, 1] - .5) * 420 + 700 * v ** 1.4 * (.4 + r[i, 2]) * (1 + 2.5 * b); py = y + (r[i, 3] - .5) * 420 - 160 * v * (.4 + r[i, 4]) + 40 * math.sin(3 * v + i); sz = 16 + 40 * r[i, 5]; an = .5 + .5 * math.sin(2 * v + i)
        if px > W + 80: continue
        for j in range(9): th = an - 1.57 + (j - 4) * .27; cv2.line(a, (int(px * 8), int(py * 8)), (int((px + sz * math.cos(th)) * 8), int((py + sz * math.sin(th)) * 8)), (.80, .93, .98), 1, cv2.LINE_AA, 3)
        cv2.line(a, (int(px * 8), int(py * 8)), (int((px - sz * .8 * math.cos(an - 1.57)) * 8), int((py - sz * .8 * math.sin(an - 1.57)) * 8)), (.45, .66, .78), 2, cv2.LINE_AA, 3)
    shade(a, .30, .55); line(a, t, [112, 113, 114], 118, 100, 420, None, {113: (RED, 1.2)}, "pop", {113: "DON'T"}); line(a, t, [115, 116, 117], 235, 100, 420); big(a, I3, "WISH", 690, 875, 380, t, s_(118) - .03, IVORY, "in", None, .03, letter=lambda i, u: T(1100 * max(u - W0 - .03 * (3 - i), 0) ** 1.6 * 2.2, -260 * max(u - W0 - .03 * (3 - i), 0)) @ R(50 * max(u - W0 - .03 * (3 - i), 0) + 2 * math.sin(u * 5 + i))); return a


# ---------------------------------------------------------------- 13 think / act
def s15(t):
    f0 = B["think"]; q = t - f0; M = cam(t, 1330, 930, .60 + .035 * q, 1.4 * math.sin(t * 1.5)); a = plate(tex("gor3"), M); a = tone(a, WARM_S, .72); hx, hy = ap(M, (1290, 620));
    for k in range(9):                                                                # going round and round in his head
        u = t * 1.5 + k * 6.283 / 9; tx, ad, _ = word("?", "A", 150, HONEY if k % 3 else IVORY); s = .62 + .3 * math.sin(u);
        if math.sin(u) < 0: draw(a, tx, T(hx + 560 * math.cos(u), hy - 210 + 120 * math.sin(u)) @ R(18 * math.sin(t * 3 + k)) @ S(s) @ T(-ad / 2, 0), .75 * cl(q / .3))
    draw(a, toned("gor3", "gor3_a", WARM_S, 1.22), M)
    for k in range(9):
        u = t * 1.5 + k * 6.283 / 9; tx, ad, _ = word("?", "A", 150, HONEY if k % 3 else IVORY)
        if math.sin(u) >= 0: draw(a, tx, T(hx + 560 * math.cos(u), hy - 210 + 120 * math.sin(u)) @ R(18 * math.sin(t * 3 + k)) @ S(.62 + .3 * math.sin(u)) @ T(-ad / 2, 0), cl(q / .3))
    shade(a, .30, .75); line(a, t, [119, 120], 100, 92, 230, None, {120: (RED, 1.25)}, "pop", {120: "DON'T"}); o = s_(127) - .04; big(a, I3, "THINK", 720, 770, 350, t, s_(121) - .03, IVORY, "slam", o, .025, letter=lambda i, u: T(0, 9 * math.sin(u * 4 - i)) @ R(3 * math.sin(u * 3 + i))); line(a, t, [122, 123, 124, 125, 126], 1000, 88, 720, o, {}, "pop"); big(a, I3, "IDENTITY", 720, 900, 320, t, s_(127) - .03, HONEY, "rise", None, .02, letter=bob); return a
RING = (1592, 1225)
def s16(t):
    f0 = B["act"]; q = t - f0; E = s_(133) + .02; z = keys(t, [(f0, 1.05), (f0 + .35, .66), (E, .80)], io) if t < E else .80 * math.exp(3.2 * ei((t - E) / .55, 1.6)); M = cam(t, lerp(1500, RING[0], cl(q / 1.6)), lerp(1040, RING[1], cl(q / 1.6) * .7 + .3 * cl((t - E) / .2)), z, 2 * math.sin(t * 2)); a = plate(tex("spin"), M, gain=1.0); a = np.clip(a * 1.16 - .03, 0, 1); x, y = ap(M, RING); fl = .85 + .25 * math.sin(t * 31) * math.sin(t * 17); a *= fl * .25 + .80; r0 = 128 * z; glow(a, x, y, 420 * z * 1.3, (.05, .30, .85), .45 * fl)
    n = 230; r = _h(n, 71); lf = .55 + .6 * r[:, 1]; v = (t + 3 * r[:, 0]) % lf; tb = t - v; th = tb * 19 + (r[:, 2] - .5) * .5; vx = -np.sin(th) * (900 + 900 * r[:, 3]) * 1.0; vy = np.cos(th) * (900 + 900 * r[:, 3]); X = x + r0 * np.cos(th) + vx * v * z; Y = y + r0 * np.sin(th) + vy * v * z + 950 * v * v * z; f = 1 - v / lf
    for i in range(n):                                                                # burning steel, thrown off the wheel
        d = .022; p0 = (int(X[i] * 8), int(Y[i] * 8)); p1 = (int((X[i] - vx[i] * d * z) * 8), int((Y[i] - (vy[i] + 1900 * v[i]) * d * z) * 8)); c = f[i]
        if abs(p0[0]) < 2e5 and abs(p0[1]) < 2e5: cv2.line(a, p0, p1, (.35 * c + .2 * c * c, .72 * c, 1.0 * c + .1), 1 + int(2.6 * f[i] * r[i, 4]), cv2.LINE_AA, 3)
    rr = np.linspace(0, 6.3, 60); bright(a, np.c_[x + r0 * np.cos(rr), y + r0 * np.sin(rr)], (.45, .80, 1.0), max(8 * z, 3), 1.1, .9); th0 = t * 19; glow(a, x + r0 * math.cos(th0), y + r0 * math.sin(th0), 60 * z, (.6, .9, 1), 1.0)
    shade(a, .35, .35); w = 1 - cl((t - E) / .25); line(a, t, [128], 150, 104, 300, E + .1); big(a, I3, "ACT", 745, 270, 520, t, s_(129) - .03, IVORY, "slam", E + .18, .03, letter=buzz(20)); line(a, t, [130, 131, 132, 133], 975, 108, 720, E + .15, {132: (HONEY, 1.2), 133: (HONEY, 1.2)}, "pop", {132: "INTO", 133: "IT"}); a = shock(a, 720, 300, t - s_(129), 60); return a


# ---------------------------------------------------------------- 14 build
def slab(a, t, idx, w, col, y=905, size=330):
    """BUILD is laid like bricks"""
    big(a, I3, w, 720, y, size, t, s_(idx) - .03, col, "drop", None, .035, letter=lambda i, u: R(.8 * math.sin(u * 3 + i)))
def s17(t):
    f0 = B["body"]; q = t - f0; h = eo((t - s_(136)) / .5); z = .66 + .05 * q; M = cam(t, 1000 + 30 * q, lerp(1080, 740, h), z, -2 + 1.6 * q + .8 * math.sin(t * 26) * (1 - h)); a = plate(tex("lift"), M); a = tone(a, WARM, 1.12); dust(a, t, 90, 81, .55, (.7, .9, 1), -30, 3); embers(a, t, 40, 82, 260, 60); shade(a, .15, .75); a = shock(a, 420, 700, t - s_(136), 50)
    spray(a, t, s_(136), (420, 860), 130, 1100, 1500, (-175, -5), 1.0, 83, 6, (.75, .92, 1)); line(a, t, [134, 135], 715, 104, 720, None, {134: (IVORY, 1.3)}, "pop", {134: "BUILD"}); slab(a, t, 136, "BODY", RED, 905, 330); return a
def s18(t):
    f0 = B["mind"]; q = t - f0; M = cam(t, 1300, 1450 - 620 * io(q / 1.5), .80 + .16 * q, 3 - 3 * q); a = plate(tex("lib"), M); a = tone(np.clip(a * 1.5 - .02, 0, 1), WARM, 1.15); r = _h(26, 84); glow(a, 720, 420, 620, (.10, .32, .70), .40)
    for i in range(26):                                                               # books come off the shelves and orbit the thought
        g = eo((t - f0 - .1 - .02 * i) / .7); th = i * 2.4 + 1.7 * t; R0 = lerp(1300, 300 + 260 * r[i, 0], g); x, y = 720 + R0 * math.cos(th), 400 + .42 * R0 * math.sin(th); s = .5 + .28 * math.sin(th); bk = solid(f"bk{i % 5}", [(30, 34, 118), (44, 70, 42), (78, 52, 34), (44, 84, 140), (40, 34, 74)][i % 5]); w = abs(math.cos(t * 3 + i)) * .8 + .2; draw(a, solid("pag", (170, 200, 215)), T(x + 7, y + 5) @ R(30 * math.sin(t * 2 + i)) @ S(.11 * w * s * 1.6, .11 * s * 1.6) @ T(-321, -520), g, .8 + .3 * s); draw(a, bk, T(x, y) @ R(30 * math.sin(t * 2 + i)) @ S(.11 * w * s * 1.6, .11 * s * 1.6) @ T(-321, -520), g, .7 + .6 * s)
    shade(a, .1, .75); line(a, t, [137, 138], 715, 104, 720, None, {137: (IVORY, 1.3)}, "pop", {137: "BUILD"}); slab(a, t, 139, "MIND", SKY, 905, 330); return a
def s19(t):
    f0 = B["life"]; q = t - f0; M = cam(t, 1400, 930 - 20 * q, .66 + .03 * q, 1.5 * math.sin(t * .8)); a = plate(tex("aur"), M, wob=(9, 1500, 200, t * .8), gain=1.12); a = np.clip(a * np.array([.95, .92, 1.12], np.float32), 0, 1); stars(a, t, .02, 160, 85, .7, (720, 400)); a *= 1 + .16 * math.sin(t * 2.3); r = _h(12, 86); fogc = 0
    for i in range(9): u = (t * .22 + i / 9) % 1; x = 1500 - 1700 * u + 60 * math.sin(i * 7); y = 420 + 330 * r[i, 0] - 180 * u + 40 * math.sin(t * 3 + i); fly(a, x, y, 60 + 90 * r[i, 1], t + i * .13, -16, 5.2, gl=.7)
    shade(a, .45, .70); o = s_(143) + .02; line(a, t, [140, 141], 112, 104, 420, None, {140: (IVORY, 1.3)}, "pop", {140: "BUILD"}); big(a, I3, "LIFE", 850, 130, 290, t, s_(142) - .03, HONEY, "slam", None, .03, letter=bob); line(a, t, [143, 144, 145], 770, 100, 720, None, {144: (RED, 1.2)}, "pop", {144: "DON'T"}); big(a, I3, "SAVING FROM", 720, 955, 240, t, s_(146) - .03, IVORY, "rise", None, .025, letter=bob); return a


# ---------------------------------------------------------------- 15 there it is
NOSE = (1614, 1262)
def s20(t):
    f0 = B["still"]; q = t - f0; LD = s_(155) + .10; br = .007 * math.sin(t * 2.2); z = keys(t, [(f0, .545), (s_(152), .60), (LD, .78), (B["book"] + .3, .90)], io); M = cam(t, lerp(1500, 1600, cl(q / 2.6)), lerp(1000, 1130, cl(q / 2.6)), z, .8 * math.sin(t * .7), hand=.7); a = plate(tex("tiglie"), M); a = cv2.GaussianBlur(a, (0, 0), 2.5); g = io((t - s_(154)) / .8); a = tone(a, WARM_S, .62 + .22 * g); draw(a, toned("tiglie", "tiglie_a", WARM_S2, 1.10), M @ about((1600, 1750), S(1 + br * .4, 1 + br)), 1, .86 + .10 * g); nx, ny = ap(M @ about((1600, 1750), S(1 + br * .4, 1 + br)), NOSE); ny -= 20 * z
    glow(a, nx, ny, 480, (.10, .38, .80), .06 + .13 * g); dust(a, t, 60, 91, .5, HONEY, 10, 3)
    def P(s):
        u = cl((s - f0 - .5) / (LD - f0 - .5)); e = io(u); w = (1 - e) ** .8; return nx + w * (430 * math.cos(6.5 * u + .3) + 330) + flit(s, 9, .8 * w)[0], ny - w * (640 - 180 * math.sin(6.5 * u)) + flit(s, 9, .8 * w)[1]
    if t < LD: lead(a, P, t, 250, 5.0, f0, 80)
    else: d = t - LD; trail(a, P, t, 80, t0=f0); r = np.linspace(0, 6.3, 90); bright(a, np.c_[nx + 1300 * eo(d / 1.4, 2) * np.cos(r), ny + 1300 * eo(d / 1.4, 2) * np.sin(r)], HONEY, 4, .9, math.exp(-2.6 * d)); fly(a, nx, ny + 6 * math.exp(-6 * d) * math.sin(20 * d), 250, t, 3 * math.sin(t * 1.4), 1, 34 + 30 * math.sin(d * 3.4 - 1.2) * (1 - .4 * cl(d)), 1.1)
    shade(a, .50, .62); o = s_(154) - .02; line(a, t, [148], 105, 100, 255, o, {}, "fade"); big(a, I3, "ONE DAY", 720, 118, 210, t, s_(149) - .03, IVORY, "rise", o, .025, letter=bob);
    big(a, I3, "YOU STOP LOOKING", 720, 955, 210, t, s_(151) - .03, IVORY, "rise", o, .03, letter=bob); line(a, t, [154], 790, 100, 400, None, {}, "fade"); big(a, I3, "THERE IT IS", 720, 960, 255, t, s_(155) - .03, HONEY, "in", None, .045, letter=bob); return a
WARM_S2 = lut([(.020, .018, .025), (.10, .12, .22), (.30, .42, .66), (.62, .84, .98), (.92, .98, 1.0)], .30)


# ---------------------------------------------------------------- 16 the book
def s21(t):
    f0 = B["book"]; X0 = s_(164) - .02; a = np.zeros((H, W, 3), np.float32) + np.array([.016, .018, .032], np.float32); stars(a, t, .09, 240, 92, .9, (395, 480), (.85, .92, 1)); u = io5((t - f0 + .1) / .85); X = keys(t, [(f0, 720), (f0 + .7, 720), (X0, 385)], io5) + 6 * math.sin(t * 1.9); Y = 510 + 14 * math.sin(t * 2.2); sc = lerp(.10, .77, u) + .012 * (t - f0); rays(a, X, Y, t * 1.4, .55, (.18, .55, .95), 200, 900); glow(a, X, Y, 620 * sc, (.05, .26, .70), .75, 2.4)
    yaw = 540 * (1 - u) - (13 + 9 * math.sin(t * 2.1)) * io((t - f0 - .7) / .4) * -1; Q = about((X, Y), S(sc)) @ quad(X, Y, CV[0], CV[1], yaw, 3 * math.sin(t * 1.3), -3 + 2 * math.sin(t * 1.1)); fr = math.cos(math.radians(yaw)) > 0
    for j in range(12, 0, -1): draw(a, solid("pag", (150, 170, 180)), T((j if fr else -j) * 1.6, 0) @ Q, 1, .5 + .04 * j)
    draw(a, solid("cov") if fr else solid("bak", (20, 18, 18)), Q, 1, 1.12); gl = ((t - f0) * 900) % 2600 - 500; g = np.exp(-((XX[::4, ::4] + YY[::4, ::4] * .5 - gl) / 70) ** 2); m = np.zeros((H, W, 3), np.float32); draw(m, solid("sol"), Q); a += m * cv2.resize(g, (W, H))[..., None] * .16; a = a * VIG; shade(a, 0, .3)
    line(a, t, [158, 159, 160, 161, 162, 163], 1005, 76, 720, X0 - .02, {163: (HONEY, 1.3)}, "pop", {163: "BOOK"})
    LD = X0 + .5; c = ap3(Q, (CV[0] * .80, 6)); P = lambda s: (c[0] + (1 - io((s - f0) / (LD - f0))) * (520 * math.cos(s * 3.2)) + flit(s, 3, .7 * (1 - io((s - f0) / (LD - f0))))[0], c[1] - 30 - (1 - io((s - f0) / (LD - f0))) * 260 * abs(math.sin(s * 2.1)) + flit(s, 3, .7 * (1 - io((s - f0) / (LD - f0))))[1])
    if t < LD: lead(a, P, t, 190, 5.2, f0, 60)
    else: trail(a, P, t, 60, t0=f0); fly(a, c[0], c[1] - 30, 190, t, 8, 1, 36 + 28 * math.sin((t - LD) * 4), 1.0)
    if t > X0 - .1:
        BB = lambda i, q: T(0, 10 * math.sin(q * 5 - i * .75)) @ R(1.4 * math.sin(q * 4 - i)); A_ = lambda w_: word(w_, "A", 300)[1] / 300; x0, wd = 722, 662; z1 = wd / (A_("HOW") + A_("TO") + A_("BECOME") + .5); x = x0
        for i, k_ in zip((164, 165, 166), ("HOW", "TO", "BECOME")): big(a, I3, k_, x + A_(k_) * z1 / 2, 435, z1, t, s_(i) - .02, IVORY, "rise", None, .02, letter=BB); x += (A_(k_) + .25) * z1
        z2 = wd / A_("UNREADABLE"); x = x0
        for k_, dl, c_, ol in (("UN", 0, IVORY, 0), ("READ", .10, (.30, .27, .96), 8), ("ABLE", .24, IVORY, 0)): big(a, I3, k_, x + A_(k_) * z2 / 2, 640, z2, t, s_(167) - .02 + dl, c_, "slam", outline=ol, letter=BB); x += A_(k_) * z2
    return a
def ap3(M, p): q = M @ np.array([p[0], p[1], 1.0]); return q[0] / q[2], q[1] / q[2]


# ---------------------------------------------------------------- 17 the quiz
CARDS = [("NICE GUY", "dogrun", (1330, 700, 560), .85), ("OVERTHINKER", "gor3", (1400, 800, 760), 1.15), ("HOTHEAD", "lioness", (1650, 900, 700), 1.25), ("DREAMER", "owlshut", (1500, 800, 700), 1.15)]
def card(i):
    k = f"card{i}"
    if k not in _cc:
        n, im, (x, y, r), g_ = CARDS[i]; g = plate(tex(im), T(150, 165) @ S(150 / r * 1.2) @ T(-x, -y), size=(300, 400)); g = np.clip(g * g_, 0, 1); g = tone(g, [WARM_S, NIGHT, WARM, NIGHT][i], 1.0, False); g = g * np.clip((400 - np.mgrid[0:400, 0:300][0]) / 150, .06, 1)[..., None]
        b = np.full((420, 320, 3), (205, 222, 230), np.uint8); b[10:410, 10:310] = (np.clip(g, 0, 1) * 255).astype(np.uint8); f = b.astype(np.float32) / 255; sz = 58 if len(n) < 9 else 48; tx, ad, _ = word(n, "A", sz, IVORY); draw(f, tx, T(160 - ad / 2, 362)); _cc[k] = Tex((f * 255).clip(0, 255).astype(np.uint8), np.full((420, 320), 255, np.uint8))
        f = np.zeros((420, 320, 3), np.float32) + np.array([.045, .06, .09]); f[:8] = f[-8:] = np.array(HONEY) * .8; f[:, :8] = f[:, -8:] = np.array(HONEY) * .8; tx, ad, _ = word("?", "A", 240, HONEY); draw(f, tx, T(160 - ad / 2, 205)); _cc[k + "b"] = Tex((f * 255).clip(0, 255).astype(np.uint8), np.full((420, 320), 255, np.uint8))
    return _cc[k], _cc[k + "b"]
OE, OI, OP = (1310, 893), 300, 105
def oeye(t, z, dil, dx=0.0):
    M = cam(t, OE[0], OE[1] + 150, z, 2 * math.sin(t * .9), hand=.6); a = plate(tex("owlred"), M, gain=1.05); x, y = ap(M, OE); k = z; r = np.hypot(XX - x, YY - y) / k; p1 = OP * dil; rr = np.where(r < p1, r * OP / p1, np.where(r < OI, OP + (r - p1) * (OI - OP) / (OI - p1), r)); f = np.where(r > 1, rr / np.maximum(r, 1), 1); sh = dx * k * np.exp(-(r / 330) ** 6); return cv2.remap(a, (x + (XX - x) * f - sh).astype(np.float32), (y + (YY - y) * f).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101), (x, y, k)
def s22(t):
    f0 = B["quiz"]; dk = seg(t, B["dark"], B["dark"] + .26); a = np.zeros((H, W, 3), np.float32) + np.array([.018, .024, .044], np.float32); glow(a, 720, 330, 900, (.03, .14, .36), .7); stars(a, t, .10, 220, 93, .9, (720, 400), (.85, .92, 1)); a = a * VIG; e = float(loud(t))
    rp = lambda x: 205 + 60 * 4 * (x / W) * (1 - x / W) + (12 + 30 * e) * math.sin(x * .012 - t * 8) + 26 * spring(t, f0 + .35, 2.4, 3); xs = np.linspace(-40, W + 40, 120); bright(a, np.c_[xs, [rp(x) for x in xs]], (.30, .68, 1.0), 5, 1.1); P = lambda s: ((s - f0) * 640 - 60, rp(cl((s - f0) * 640 - 60, 0, W)) - 60 + flit(s, 3, .6)[1])
    for i in range(4):
        d = f0 + .08 + .10 * i; x = 210 + 340 * i; y = rp(x) - 700 * (1 - back((t - d) / .5, 1.1)) if t > d else -900
        if t < d: continue
        sw = 13 * math.exp(-1.5 * (t - d)) * math.sin((t - d) * 7) + 5 * math.sin(t * 3.4 + i * 1.1); fl = seg(t, s_(177) - .14 + .10 * i, s_(177) + .18 + .10 * i); fr, bk = card(i); ry = 180 * io(fl); w_ = max(abs(math.cos(math.radians(ry))), .02); Mc = T(x, y) @ R(sw); draw(a, fr if ry < 90 else bk, Mc @ S(w_, 1) @ T(-160, 14), 1, 1.0 + .25 * math.sin(math.radians(ry))); bright(a, [ap(Mc, (0, 0)), ap(Mc, (0, 22))], (.30, .68, 1.0), 7, .6)
    lead(a, P, t, 150, 5.4, f0, 60); shade(a, 0, .5); o = B["dark"] + .05; o1 = s_(175) - .02; line(a, t, [168, 169], 850, 82, 235, o1); big(a, I3, "FREE QUIZ", 815, 845, 200, t, s_(170) - .02, HONEY, "slam", o1, .015); line(a, t, [172, 173, 174], 1003, 78, 720, s_(177) - .05, {174: (RED, 1.35)}, "pop", {174: "BIO"}); line(a, t, [175, 176], 768, 82, 720, o); big(a, I3, "WHO YOU ARE", 720, 928, 205, t, s_(177) - .02, IVORY, "slam", o + .1, .02)
    if dk > 0:                                                                        # and when nobody watches, something does
        D = B["dark"]; L = s_(183) + .72; dx = keys(t, [(D + .2, 0), (D + .32, -52), (D + .62, -52), (D + .78, 48), (D + 1.05, 48), (D + 1.2, 0)], io5) + 2.5 * math.sin(t * 23) * math.sin(t * 5); q, (x, y, k) = oeye(t, keys(t, [(D, .80), (DUR, .98)]), keys(t, [(D, 1.7), (D + .7, .8), (L, 1.25)]), dx); q = grade(np.clip(q * np.array([.9, .95, 1.10], np.float32), 0, 1), 1.1, 1.05); bl = max(math.exp(-((t - L) / .055) ** 2), 0); hgt = 430 * eo((t - D - .06) / .35) * (1 - .97 * bl); m = np.exp(-(np.abs((YY - 370) / max(hgt, 1)) ** 4)) * np.exp(-(np.abs((XX - 720) / 760) ** 6)); a = a * (1 - dk) + q * m[..., None] * 1.05 * dk; glow(a, x, y, 380 * k, (.04, .04, .6), .25 * dk); dust(a, t, 40, 99, .22, HONEY); shade(a, 0, .8)
        line(a, t, [180, 181, 182, 183], 815, 92, 720, None, {183: ((.30, .30, 1.0), 1.2)}, "pop", {183: "WATCHING"}); u = eo((t - s_(183) - .34) / .45)
        if u > 0:
            Pq = lambda s: (-80 + 1000 * eo((s - s_(183) - .30) / 1.1, 2), 905 - 60 * math.sin(3 * cl((s - s_(183) - .3) / 1.1)) + flit(s, 2, .4)[1]); tx, ad, _ = word("GESHV1.COM", "A", 104, IVORY); draw(a, tx, T(720 - ad / 2, 975 + 30 * (1 - u)), u); d = t - s_(183) - .3; lead(a, lambda s: (lerp(-80, 720 + ad / 2 + 80, eo((s - s_(183) - .3) / .95, 2)), 960 - 110 * math.sin(math.pi * cl((s - s_(183) - .3) / .95)) + 5 * math.sin(s * 6)), t, 130, 5.2, s_(183) + .3, 50)
    return a


# ---------------------------------------------------------------- putting it together
def iris(A, C, u, c=(720, 540)):
    """the picture closes to a point and opens as the next one"""
    if u < .45: r = 950 * (1 - ei(u / .45, 1.6)); return zoomed(A, 1 + .5 * ei(u / .45), c) * circ(*c, max(r, 1), 8)
    r = 1000 * eo((u - .45) / .55, 2); return zoomed(C, 1.25 - .25 * eo((u - .45) / .55), c) * circ(*c, max(r, 1), 8)
W_ = lambda dx, dy=0: (lambda A, C, u, t: whip(A, C, u, dx, dy))
TR = [(B["road"] - .10, .26, s1, s2, W_(1)), (B["dog"] - .12, .30, s2, s3, lambda A, C, u, t: portal(A, C, u, (900, 480), HONEY, 4)), (B["love"] - .10, .34, s3, s4, W_(0, -1)),
      (B["money"] - .10, .32, s4, s5, W_(1)), (B["sleep"] - .12, .34, s5, s6, W_(0, -1)), (B["wide"], .001, s6, s6b, None), (B["hand"] - .10, .32, s6b, s7, lambda A, C, u, t: portal(A, C, u, (735, 400), (.1, .4, 1), 7)),
      (B["lion"] - .12, .32, s7, s8, W_(-1)), (B["gor"] - .16, .40, s8, s9, lambda A, C, u, t: portal(A, C, u, (720, 540), HONEY, 3)), (B["jelly"] - .10, .34, s9, s10, W_(0, 1)), (B["law"] - .14, .46, s10, s11, lambda A, C, u, t: swirl(A, C, u)),
      (B["sun"], .001, s11, s12, None), (B["whale"] - .12, .42, s12, s13, lambda A, C, u, t: portal(A, C, u, (720, 545), HONEY, 6)), (B["dand"] - .10, .34, s13, s14, W_(1)), (B["think"] - .10, .32, s14, s15, W_(1)),
      (B["act"] - .02, .001, s15, s16, None), (B["body"] - .16, .34, s16, s17, lambda A, C, u, t: portal(A, C, u, (720, 540), HONEY, 3)), (B["mind"] - .08, .26, s17, s18, W_(0, 1)), (B["life"] - .08, .26, s18, s19, W_(0, 1)),
      (B["still"] - .16, .50, s19, s20, lambda A, C, u, t: iris(A, C, u)), (B["book"] - .12, .40, s20, s21, lambda A, C, u, t: portal(A, C, u, (720, 600), HONEY, 2)), (B["quiz"] - .10, .32, s21, s22, W_(1))]
def scene(t):
    f = s1
    for t0, d, A, C, fx in TR:
        if t < t0: return A(t)
        if t < t0 + d and fx: u = (t - t0) / d; return fx(np.asarray(A(t), np.float32), np.asarray(C(t), np.float32), u, t)
        f = C
    return f(t)
def frame(t):
    a = np.asarray(scene(t), np.float32)
    for x in FLASH:
        if 0 <= t - x < .3: a = a * (1 + .38 * math.exp(-(t - x) * 17))
    a = np.clip(a, 0, 1); a = a + GRAIN[int(t * FPS + .5) % 8] * (.046 - .028 * np.clip(a @ LUM, 0, 1)[..., None])
    if t > DUR - .20: a = a * cl((DUR - t) / .20)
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
        n = int(sys.argv[2]); open(f"{chk}/l.txt", "w").write("".join(f"file 'part{k:02d}.mkv'\n" for k in range(n)))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", f"{chk}/l.txt", "-i", f"{HERE}/audio_mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "20", "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p", "-af", "alimiter=limit=0.75:level=false", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", str(DUR), "-movflags", "+faststart", f"{HERE}/final_4x3.mp4"], check=True); print("joined")


if __name__ == "__main__": main()
