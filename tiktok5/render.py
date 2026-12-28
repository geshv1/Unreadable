"""TikTok Part 4 "You're not doing him a favor". One red rope runs through every scene.

  python render.py preview 0.5,3.2      -> checks/p_<t>.jpg
  python render.py part 0 4             -> renders chunk 0 of 4 (run the chunks in parallel)
  python render.py join                 -> final_4x3.mp4 (needs audio_mix.wav from sound.py)
"""
import subprocess, sys
from engine import *
from engine import _h, _r, _t

DUR = 47.1
# scene boundaries, tied to the words
B = dict(pull=s_(9) - .10, carry=s_(18) - .08, pay=s_(27) - .06, coin=13.30, icarus=15.62, down=s_(56) - .14, grid=s_(64) - .10,
         lantern=s_(71) - .16, hands=s_(84) - .14, ice=s_(90) - .05, fake=s_(91) + .62, nap=s_(93) + .52, chas=s_(101) - .10,
         book=s_(105) - .12, quiz=s_(114) - .10, dark=s_(126) - .02)
SNAP = s_(89) + .34
IMPACTS += [(s_(0), 22), (s_(1), 7), (s_(12), 12), (s_(17), 14), (s_(19), 12), (s_(23), 9), (s_(26), 14), (s_(28), 10), (s_(31), 8), (s_(37), 18), (s_(49), 20),
            (s_(55), 16), (s_(64), 14), (s_(66), 12), (26.16, 9), (26.36, 9), (26.56, 11), (s_(83), 12), (SNAP, 30), (s_(91), 18), (s_(93), 16), (s_(96), 14),
            (s_(101), 16), (s_(104), 24), (s_(105), 8), (s_(113), 18), (s_(117), 10)]


def ghost(a, M, w, x, y, size, t, t0, col, edge, fx, out, stagger=.02, letter=None, op=.42):
    """the part of a word that is hidden by a figure stays readable: a sheer copy and a bright edge in front"""
    big(a, M, w, x, y, size, t, t0, col, fx, out, stagger, op=op, letter=letter, shadow=0); big(a, M, w, x, y, size, t, t0, edge, fx, out, stagger, outline=5, letter=letter, shadow=0)


# ---------------------------------------------------------------- 1 hook: the life line
ROPE1 = np.array([(-60, 52), (300, 112), (600, 163), (868, 212), (1200, 190), (1600, 165), (1990, 146)], float)
def on_rope(x): return np.interp(x, ROPE1[:, 0], ROPE1[:, 1])
def s1(t):
    px = keys(t, [(0, 760), (.9, 900), (2.4, 985), (3.5, 1060)], io)          # the pair slides along the rope
    cx, cy, z = keys(t, [(0, (760, 520, 1.20)), (.7, (770, 560, 1.03)), (1.5, (750, 590, .94)), (3.4, (785, 565, 1.05))], io5)
    M = cam(t, cx, cy, z, 1.6 * math.sin(t * 1.3)); Mb = cam(t, cx, cy, z, 1.6 * math.sin(t * 1.3), .8, (900, 600))
    a = plate(tex("lifeline_bg"), Mb @ about((960, 610), S(1.06)), wob=(15, 330, 900, t), gain=1.05)
    fl = sum(k * math.exp(-(t - x) * 9) for x, k in ((s_(4), .9), (s_(4) + .13, .7), (s_(8), .45)) if t >= x); a = grade(a); a = a * (1 + .75 * fl) + np.array([.10, .08, .06], np.float32) * fl; rain(a, t, 260, .26); out = 3.2
    big(a, M, "STOP", 470, 395, 400, t, s_(0), IVORY, "slam", None, .035)
    big(a, M, "HELPING", 440, 668, 158, t, s_(1), CRIMSON, "rise", None, .02); big(a, M, "PEOPLE", 425, 838, 158, t, s_(2), IVORY, "rise", None, .02)
    k = ROPE1.copy(); k[:, 1] += 5 * np.sin(k[:, 0] * .01 + t * 14) * math.exp(-t * 1.2); f = np.linspace(-60, 1990, 60); y = np.interp(f, k[:, 0], k[:, 1]) + 26 * np.exp(-((f - px) / 260) ** 2)
    rope(a, np.array([ap(M, p) for p in zip(f, y)]), 15 * z, t * -3)
    sw = 11 * math.sin(t * 3.3 + .4) - (px - 800) * .004; py = on_rope(px) + 22
    G = M @ T(px - 878, py - 192) @ about((878, 192), R(sw))
    draw(a, tex("lifeline_pair", .5, "lifeline_pair", (650, 100)), G, 1, 1.12)
    for k_ in range(3): spray(a, t, .25 + k_ * 1.05, (250 + 420 * k_, 1060), 70, 850, 1500, (-120, -50), 1.2, 20 + k_, 5)
    line(a, t, [3, 4, 5, 6, 7, 8], 985, 86, 720, out, {4: (CRIMSON, 1.12)}, "pop", {4: "DON'T"})
    return a


# ---------------------------------------------------------------- 2 undertow: pulled out, walks back in
def crest(t):   # screen-independent mask of the sea so words can stand behind the wave
    k = "crest"
    if k not in _cc:
        im = cv2.imread(os.path.join(HERE, "images/undertow_bg.jpg")); m = np.zeros(im.shape[:2], np.uint8)
        cv2.fillPoly(m, [np.array([(0, 345), (180, 335), (330, 335), (480, 300), (600, 262), (700, 278), (820, 300), (960, 292), (1100, 312), (1250, 330), (1400, 345), (1600, 350), (1920, 335), (1920, 1195), (0, 1195)])], 255)
        n = cv2.GaussianBlur(_r.normal(0, 1, m.shape).astype(np.float32), (0, 0), 7); n = n / n.std(); g = cv2.GaussianBlur(m, (0, 0), 14).astype(np.float32) / 255 + n * .10
        _cc[k] = Tex(im, (np.clip((g - .42) / .16, 0, 1) * 255).astype(np.uint8))
    return _cc[k]
_cc = {}
def Mm_(M, t, pull, ret): return M @ T(40 * pull + 26 * math.sin(t * 9) * (pull - ret) * .25, 5 * math.sin(t * 2.7 + 1)) @ about((1560, 900), R(5 * pull - 4 * ret + 1.2 * math.sin(t * 2.2)))
def s2(t):
    o = s_(12); b = s_(14); pull = eo((t - s_(10)) / .75, 3); ret = io5((t - s_(13)) / 1.35)
    cx, cy, z = keys(t, [(3.0, (820, 520, 1.0)), (s_(10), (840, 520, 1.03)), (o + .15, (960, 440, 1.13)), (s_(13), (950, 440, 1.11)), (6.0, (860, 480, 1.02))], io)
    M = cam(t, cx, cy, z, keys(t, [(3, -1.5), (o, 2.2), (5.9, -2.6)])); c0 = (900, 600); Mb = cam(t, cx, cy, z, keys(t, [(3, -1.5), (o, 2.2), (5.9, -2.6)]), .8, c0)
    a = grade(plate(tex("undertow_bg"), Mb @ about(c0, S(1.10)), gain=1.0), .9)
    big(a, Mb, "OUT", 960, 165, 300, t, o, IVORY, "rise", s_(16) + .1, .05)
    big(a, Mb, "BACK IN", 860, 165, 255, t, s_(16), CRIMSON, "drop", None, .035)
    rise = 26 * math.sin(t * 2.0); sea = grade(plate(crest(t), Mb @ about(c0, S(1.10)) @ T(0, rise), wob=(9, 300, 700, t)), .9) if False else None
    draw(a, crest(t), Mb @ about(c0, S(1.10)) @ T(10 * math.sin(t * 1.4), rise), 1, .93)
    gx, gy = 150 * pull - 330 * ret, -70 * pull + 120 * ret + 9 * math.sin(t * 3.1); gr = -6 * pull + 11 * ret + 1.6 * math.sin(t * 2.5)
    Gm = M @ T(gx, gy) @ about((900, 720), R(gr) @ S(1 + .05 * pull - .10 * ret)); wx, wy = ap(Gm, (1085, 690)); hx, hy = ap(Mm_(M, t, pull, ret), (1312, 850))
    Mm = Mm_(M, t, pull, ret); ex, ey = ap(Mm, (1800, 720)); slack = 110 * ret + 40 * (1 - pull) * (1 - ret)
    draw(a, tex("undertow", 1, "undertow_grp"), Gm, 1, 1.06); draw(a, tex("undertow", 1, "undertow_manR"), Mm, 1, 1.04)
    rope(a, [ap(Gm, (1000 + 92 * math.cos(q), 700 + 26 * math.sin(q))) for q in np.linspace(-.2, 3.3, 18)], 14 * z, 0); rope(a, rope_pts((hx, hy), (ex, ey), 60 + slack * .5, 5 * pull, t), 15 * z, t * 1.5 * (1 - ret)); rope(a, rope_pts((wx, wy), (hx, hy), slack, 9 * math.exp(-3 * max(t - o, 0)) * (t > o), t, mode=3), 15 * z, t * 1.5 * (1 - ret)); rope(a, rope_pts((ex, ey), (W + 80, ey - 210), slack * .4, 6 * pull, t), 15 * z, t * 2)
    # water in front of their waists
    yw = ap(M, (900, 905 - 30 * pull + 90 * ret))[1]; fg = grade(plate(tex("undertow_bg"), M @ T(24 * math.sin(t * 1.7), 40), wob=(13, 200, 700, t)), .9)
    e = yw + 20 * np.sin(XX[0] * .011 + t * 3) + 11 * np.sin(XX[0] * .029 - t * 4.1); mk = np.clip((YY - e[None]) / 70, 0, 1)[..., None]; a = a * (1 - mk) + fg * mk
    spray(a, t, s_(10) + .05, (wx, wy + 120), 110, 1050, 1900, (-150, -30), 1.0, 31, 6); spray(a, t, o, (ex, ey + 150), 90, 900, 1900, (-140, -40), .9, 32, 6); spray(a, t, s_(16), (wx - 60, wy + 90), 130, 1000, 2000, (-160, -20), 1.0, 33, 7)
    rain(a, t, 90, .14)
    line(a, t, [9, 10, 11], 985, 84, out=s_(13) - .02, fx="right"); line(a, t, [13, 14, 15], 985, 84, out=6.1, fx="left")
    return a


# ---------------------------------------------------------------- 3 carrying him
def s3(t):
    st = [s_(18) + .02, s_(19), s_(20), s_(21) + .1]                               # heavy steps on the beat
    n = sum(io((t - x) / .30) for x in st); bob = sum(math.sin(math.pi * cl((t - x) / .30)) for x in st)
    cx, cy, z = keys(t, [(6.0, (900, 470, 1.18)), (7.05, (930, 480, 1.34)), (s_(23) + .16, (925, 905, 2.05)), (8.5, (940, 890, 2.2)), (9.1, (930, 760, 1.55)), (9.6, (930, 900, 1.6))], io5)
    M = cam(t, cx, cy, z, keys(t, [(6, -1.5), (7.1, 1.5), (7.7, -2.5), (9.2, 1.0)])); Mb = cam(t, cx, cy, z, 0, .86, (930, 700))
    a = grade(plate(tex("aeneas_bg"), Mb @ about((930, 700), S(1.08)), gain=1.12), .95)
    w = (s_(26) - t); big(a, Mb, "CARRY", 905, 175 + 26 * n + 10 * bob, 300, t, s_(19), CRIMSON, "drop", s_(23) + .25, .03)
    tr = .7 * math.sin(t * 47) * seg(t, 7.4, 7.7) * (1 - seg(t, 8.9, 9.2))        # legs tremble
    G = M @ T(-60 + 20 * n + tr * 2, -14 * bob + 3 * n) @ about((900, 1130), R(-2.5 + 2.2 * math.sin(n * math.pi) + tr) @ S(1, 1 - .018 * n * (1 - .5 * bob)))
    draw(a, tex("aeneas", 1, "aeneas_ae"), G, 1, 1.14)
    embers(a, t, 55); glow(a, *ap(Mb, (1560, 190)), 330, (.10, .30, .62), .30 + .08 * math.sin(t * 13) * math.sin(t * 7))
    line(a, t, [18], 960, 96, 460, s_(21) - .02); line(a, t, [20], 960, 96, 980, s_(21) - .02)
    line(a, t, [21, 22, 23], 170, 88, 720, 9.35, {23: (IVORY, 1.35)}, "up", {23: "LEGS"})
    line(a, t, [24, 25], 905, 80, 430, 9.35, fx="left")
    def crumble(i, t):
        q = t - (s_(26) + .30 + .045 * i); return np.eye(3) if q < 0 else T((i - 2.5) * 60 * q, 2600 * q * q) @ R((40 + 50 * (i % 3)) * (-1) ** i * q * 3)
    big(a, np.eye(3), "STRONG", 1010, 900, 235, t, s_(26) - .04, IVORY, "slam", None, .02, letter=crumble)
    return a


# ---------------------------------------------------------------- 4 paying for his mistakes
_coins = np.random.default_rng(21).random((26, 8))
def coin3d(a, x, y, r, spin, tilt, op=1.0, blur=0, dark=0.0):
    """a coin turning in space, with a visible edge"""
    c = math.cos(spin); q = max(abs(c), .05); tx = tex("coin.png"); g = (.62 + .55 * abs(c)) * (1 - dark) * (1 if c > 0 else .72); k = r / 421
    for j in range(5): draw(a, tx, T(x + math.cos(tilt) * (j - 2.5) * r * .025 * math.sin(spin), y + math.sin(tilt) * (j - 2.5) * r * .025 * math.sin(spin)) @ R(math.degrees(tilt)) @ S(k * q, k) @ R(-math.degrees(tilt)) @ T(-450, -450), op, .42 * g, blur=blur)
    draw(a, tx, T(x, y) @ R(math.degrees(tilt)) @ S(k * q * (1 if c > 0 else -1), k) @ R(-math.degrees(tilt)) @ T(-450, -450), op, g * 1.12, blur=blur)
def s4(t):
    p0 = s_(28); cx, cy, z = keys(t, [(9.3, (470, 1480, 1.75)), (p0, (460, 1500, 1.85)), (10.6, (820, 1120, 1.02)), (11.4, (760, 1000, 1.10)), (12.3, (560, 820, 1.55)), (13.4, (560, 800, 1.9))], io5)
    M = cam(t, cx, cy, z, keys(t, [(9.3, -4), (10.6, 1.5), (13.3, -2)])); d = dtex("massys", 1920); sw = 26 * math.sin(t * 1.7)
    a = grade(plate(tex("massys"), M, d, (sw, 14 * math.cos(t * 1.4)), .06, gain=1.0), .92); ox, oy = ap(M, (410, 1560))
    tw = math.sin(t * 9); glow(a, ox, oy, 240 * z, (.10, .42, .70), .22 + .06 * tw)
    line(a, t, [27, 28, 29, 30], 150, 84, 720, s_(32) - .02, {28: (GOLD, 1.35)}, "pop", {28: "PAY"})
    big(a, np.eye(3), "MISTAKES", 720, 330, 230, t, s_(31), CRIMSON, "slam", s_(32) + .02, .018)
    C = []
    for i, r in enumerate(_coins):       # coins burst from the pile on "pay"
        q = t - p0 - .5 * r[6] * (i % 3 > 0); 
        if 0 < q < 2.2:
            sc = 26 + 150 * q ** 1.6 * (.25 + r[2] * 1.2); C.append((sc, ox + (r[0] - .5) * 1900 * q, oy - (900 + 700 * r[1]) * q + 1150 * q * q, r, q))
    for sc, x, y, r, q in sorted(C, key=lambda c: c[0]): coin3d(a, x, y, sc, 5 + r[3] * 9 * q * 2 + r[4] * 6, r[5] * 3.1, cl(q / .05), int(max(sc - 150, 0) / 14))
    line(a, t, [32, 33, 34, 35], 935, 84, 720, s_(37) + .25, {34: (IVORY, 1.25)}, "up", {34: "NEVER"})
    q = seg(t, s_(34) - .1, 13.28)       # the hero coin: comes at the lens and swallows the frame
    if q > 0:
        r = keys(t, [(s_(34) - .1, 20), (s_(37) - .05, 320), (s_(37) + .42, 372), (13.28, 1130)], io); sp = keys(t, [(s_(34) - .1, 15.7), (s_(37), 0), (13.3, 0)], eo)
        y = keys(t, [(s_(34) - .1, 330), (s_(37), 440), (13.3, 540)], io); coin3d(a, lerp(1130, 720, io(q * 2)), y, r, sp, .5)
        big(a, T(720, y) @ S(r / 385), "THE PRICE", 0, 20, 172, t, s_(37) - .06, (.05, .05, .09), "slam", 13.2, .012, shadow=.0) if t > s_(37) - .06 else None
    return a


# ---------------------------------------------------------------- 5 "you think you're doing him a favor": into his eye
EL, ER = (1172, 933), (1582, 937)
def cam5(t): 
    if t < 14.35: cx, cy, z = keys(t, [(13.28, (*EL, 5.2)), (13.55, (*EL, 4.6)), (14.35, (1375, 1010, .92))], io5)
    elif t < 14.92: cx, cy, z = keys(t, [(14.35, (1375, 1010, .92)), (14.92, (1390, 990, 1.0))])
    else: u = (t - 14.92) / .74; z = 26 ** (cl(u) ** 1.7); k = (1 - io(u * 1.5)) / z; cx, cy = ER[0] + (1390 - ER[0]) * k, ER[1] + (990 - ER[1]) * k
    return cam(t, cx, cy, z, keys(t, [(13.3, 14), (14.35, -1.5), (15, 1), (15.6, 9)]), hand=min(1, 2 / z))
def s5(t):
    M = cam5(t); z = M[0, 0]; f = 1 - seg(t, 14.9, 15.2)
    a = grade(plate(tex("courbet"), M, dtex("courbet", 2880), (24 * math.sin(t * 1.9) * f, 12 * math.cos(t * 1.6) * f), .05 * f, gain=1.02), .92)
    if t < 13.75:                        # the coin shrinks into his iris
        u = seg(t, 13.28, 13.72); x, y = ap(M, EL); r = lerp(1130, 34 * math.hypot(M[0, 0], M[1, 0]), eo(u, 4)); coin3d(a, x, y, r, 6.28 * eo(u), .5, 1 - ei(u, 5))
    line(a, t, [38, 39, 40, 41, 42, 43], 850, 80, 720, 15.32, fx="pop"); big(a, np.eye(3), "FAVOR", 720, 965, 165, t, s_(44), GOLD, "rise", 15.32, .03)
    q = eo((t - 14.86) / .22, 2)         # the rope strikes the word out
    if q > 0 and t < 15.36: rope(a, rope_pts((430, 1010), (430 + 580 * q, 1010 - 66 * q), 0, 8 * math.exp(-6 * (t - 14.9)), t), 18, t, cl((15.36 - t) / .1))
    return a
def eye_open(t, a, inner):
    """his pupil opens and the next scene is inside it"""
    x, y = ap(cam5(t), ER); u = seg(t, 15.16, 15.62); r = 17 * math.hypot(*cam5(t)[:2, 0]) * lerp(.9, 2.6, ei(u, 2)); m = circ(x, y, r, 2 + r * .10); v = ei(seg(t, 15.2, 15.5), 1.5); return a * (1 - m) + inner * v * m


# ---------------------------------------------------------------- 6 catching / falling
def s6(t):
    c, f = s_(49), s_(52)                 # caught on "catch", let fall from "teach"
    y = keys(t, [(15.1, -760), (c, 120)], lambda u: ei(u, 1.6)) if t < c else 120 + 95 * spring(t, c, 2.1, 3.2) if t < f else 120 + 95 * spring(f, c, 2.1, 3.2) + 1500 * (t - f) ** 2 + 30 * (t - f)
    fall = max(t - f, 0); fy = min(1500 * fall ** 2, 2600); cz = keys(t, [(15.1, .80), (c, .98), (f, .90), (18.8, .80)])
    cy = 900 + (y - 120) * .75 if t >= f else 900 + (y - 120) * .25; M = cam(t, 1010, cy, cz, keys(t, [(15.2, 6), (c, -2), (f, 2), (18.7, -9)])); pY = min(cy, 1540); Mb = cam(t, 960, lerp(900, 1500, io5(fall / .95)), max(cz, .80), keys(t, [(15.2, 3), (18.7, -4)]))
    a = grade(plate(tex("icarus_bg"), Mb, wob=(12, 1250, 1650, t), gain=1.0), .95); a = mblur(a, 60 * io(fall / .5) * (fall > 0), 1)
    big(a, Mb, "CATCH", 960, 790, 430, t, c - .03, IVORY, "slam", f + .1, .02)
    dx = keys(t, [(15.1, -500), (c, 40), (f, 60), (18.4, -260)], io); dy = keys(t, [(15.1, -300), (c, 60), (18.4, -240)], io)
    draw(a, tex("icarus", 1, "icarus_dae"), M @ T(dx, dy + 14 * math.sin(t * 5)) @ about((650, 640), R(7 * math.sin(t * 4.2) + keys(t, [(15, -16), (c, 4), (18, -8)]))), 1, 1.08)
    if fall > 0:                           # letters fall with him
        for i, ch in enumerate("FALL"):
            q = t - (f + .06 + .10 * i); 
            if q > 0: yy_ = lerp(-260, 175 + 235 * i, back(q / .34, 1.1)) + 1900 * max(t - 18.32, 0) ** 2; sp, ad, _ = word(ch, "A", 300, CRIMSON); draw(a, sp, T(1235, yy_) @ R(5 * math.sin(t * 6 + i)) @ S(.86) @ T(-ad / 2, 0))
    rot = keys(t, [(15.1, -40), (c, 0)], io) if t < c else 11 * spring(t, c, 1.7, 2.6) if t < f else 11 * spring(f, c, 1.7, 2.6) + 95 * fall ** 1.5
    I = lambda yy, rr: M @ T(-60, yy) @ about((1290, 760), R(rr)); it = tex("icarus", 1, "icarus_ica")
    if fall > .12:
        for j in range(5, 0, -1): g = fall - .07 * j; draw(a, it, I(120 + 1500 * max(g, 0) ** 2, 95 * max(g, 0) ** 1.5), .34 - .05 * j, 1.0, blur=2)
    G = I(y, rot); wx, wy = ap(G, (1330, 640)); top = (wx * .5 + 420, -80)
    if t < f: rope(a, rope_pts(top, (wx, wy), 0 if t > c else 160 * (1 - ei(seg(t, 15.4, c), 2)), 16 * math.exp(-3.5 * (t - c)) if t > c else 0, t, mode=2, w=34), 17, t)
    draw(a, it, G, 1, 1.10)
    if t < f: lp = [ap(G, (1330 + 118 * math.cos(q), 640 + 40 * math.sin(q))) for q in np.linspace(-.3, 3.5, 20)]; rope(a, lp, 17, t)
    else: q = t - f; rope(a, rope_pts(top, (wx + 40 * math.sin(q * 16), top[1] + max(620 - 1500 * q, 60)), 40, 60 * math.exp(-2 * q), t, w=22), 17, t * 4)
    if t < c + .3: rain(a, t, 40, .10, -.1, -1500, 3)
    if t < f + .1: ghost(a, Mb, "CATCH", 960, 790, 430, t, c - .03, IVORY, WHITE, "slam", f + .1, .02, op=.5)
    line(a, t, [45, 46, 47, 48], 105, 88, 720, s_(49) + .3, fx="fade"); line(a, t, [50], 940, 96, 720, s_(51) - .02); line(a, t, [51, 52, 53, 54], 175, 84, 560, 18.5, {52: (IVORY, 1.2)}, "up", {52: "TEACH"})
    return a


# ---------------------------------------------------------------- 7 he takes you down with him
def s7(t, seed=0):
    u = seg(t, 18.7, 21.75); L = keys(t, [(18.7, 1010), (19.5, 830), (20.4, 470), (21.0, 150), (21.5, -120)], io); sink = 230 * io(u) + 8 * math.sin(t * 2.2); z = lerp(.94, 1.18, io(u))
    M = cam(t, 960, 760 - sink, z, keys(t, [(18.7, -2), (20, 3), (21.7, 8)])); Mb = cam(t, 960, 760 - sink * .8, z, keys(t, [(18.7, -2), (20, 3), (21.7, 8)]), .85, (960, 700))
    a = grade(plate(tex("dante_bg"), Mb @ about((960, 700), S(1.06)), wob=(10, 900, 1300, t), gain=1.3), .84)
    DL = lambda i, q: R((6 if i % 2 else -5) * io(seg(q, s_(61) + .2, 21.6)) * 2.4); DY = 330 + 480 * ei(seg(t, s_(61) + .1, 21.7), 1.6)
    big(a, Mb, "DOWN", 1000, 330 + 480 * ei(seg(t, s_(61) + .1, 21.7), 1.6), 400, t, s_(61) - .05, CRIMSON, "drop", None, .05, letter=DL)
    draw(a, tex("dante", 1, "dante_dv"), M @ about((880, 1000), R(3.5 * math.sin(t * 1.9)) @ T(0, 6 * math.sin(t * 2.6))), 1, 1.32)
    hx, hy = ap(M @ about((880, 1000), R(3.5 * math.sin(t * 1.9)) @ T(0, 6 * math.sin(t * 2.6))), (1010, 725)); rope(a, rope_pts((hx, hy), (hx - 190 + 40 * math.sin(t * 2), H + 120), 0, 12, t, mode=2, w=9), 16, -t * 3)
    # the water line climbs over the picture and the words
    e = L + 24 * np.sin(XX[0] * .006 + t * 2.7) + 12 * np.sin(XX[0] * .017 - t * 3.9) + 5 * np.sin(XX[0] * .05 + t * 6); m = np.clip((YY - e[None]) / 3, 0, 1)[..., None]
    if L < H + 60:
        d = np.clip((YY - e[None]) / 900, 0, 1); q = cv2.remap(a, XX + 15 * np.sin(YY * .022 + t * 4.2) + 6 * np.sin(YY * .06 - t * 5), YY + 7 * np.sin(XX * .017 + t * 3.4), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
        q = q * (np.array([.92, .86, .56], np.float32) * (1 - .55 * d)[..., None]) + np.array([.085, .07, .02], np.float32); r = np.clip(np.sin((XX + YY * .55) * .013 + 1.3 * np.sin(t * 1.3)) * np.sin(XX * .0051 - t * .9), 0, 1) ** 2 * np.clip(1 - (YY - e[None]) / 640, 0, 1); q += r[..., None] * np.array([.16, .15, .08], np.float32)
        a = a * (1 - m) + q * m; f = np.exp(-((YY - e[None]) / 5) ** 2)[..., None]; a += f * np.array([.60, .62, .55], np.float32) * .8
        r = _h(60, 44); by = (r[:, 1] * 1200 - (150 + 260 * r[:, 2]) * t) % 1200; bx = r[:, 0] * W + 16 * np.sin(t * 4 + 9 * r[:, 3]); ok = by > np.interp(bx, XX[0], e) + 12; dots(a, bx[ok], by[ok], 2 + 7 * r[ok, 4] ** 2, np.tile((.55, .55, .45), (ok.sum(), 1)), 1, .55)
    ghost(a, Mb, "DOWN", 1000, DY, 400, t, s_(61) - .05, CRIMSON, (.40, .40, 1.0), "drop", None, .05, letter=DL, op=.55)
    WL = lambda i, q: T(0, 7 * math.sin(q * 3.4 + i * 1.3)) @ R(2.5 * math.sin(q * 2.6 + i))
    line(a, t, [56, 57], 950, 96, 720, s_(58) + .1, fx="fade", letter=WL); line(a, t, [58, 59, 60], 950, 94, 420, 21.75, fx="up", letter=WL); line(a, t, [62, 63], 950, 94, 1060, 21.75, fx="up", letter=WL)
    spray(a, t, 18.72, (850, 960), 170, 1300, 2300, (-165, -15), 1.1, 45, 7); return a


# ---------------------------------------------------------------- 8 the pattern
TW, TH = 288, 216; _clips = {}
def clips():
    if not _clips:
        z = np.load(os.path.join(HERE, "checks/tiles.npz")); _clips.update({k: z[k] for k in z.files})
    return _clips
def s8(t):
    c = clips(); z = keys(t, [(21.70, 1.0), (22.10, .345), (22.34, .335), (22.75, .150), (22.98, .146), (23.55, .30), (24.05, .34), (24.60, .40)], io5); gx, gy = keys(t, [(22.9, (0, 0)), (23.5, (1, 0)), (24.6, (1, 0))], io5)
    a = np.zeros((H, W, 3), np.float32); tw, th = W * z, H * z; rot = keys(t, [(21.7, 0), (22.3, -3), (22.9, 3), (24.5, -1.5)]); dim = keys(t, [(22.95, 1), (23.35, .26), (24.0, .26), (24.25, .8), (24.52, 0)])
    n = int(math.ceil(.75 / z)) + 1; F = int(t * 24); sx, sy, sr = shake(t); Rm = T(W / 2 + sx, H / 2 + sy) @ R(rot + sr)
    names = ["fall", "in", "down", "carry", "fall2"]; order = []
    for j in range(-n, n + 1):
        for i in range(-n, n + 1):
            x, y = (i - gx) * tw * 1.03, (j - gy) * th * 1.03; good = (i, j) == (1, 0); flip = 0
            if abs(x) > W * .5 + tw * 1.2 + 100 or abs(y) > H * .5 + th * 1.2 + 100: continue
            order.append((good, i, j, x, y))
    for good, i, j, x, y in sorted(order, key=lambda q: q[0]):
        k = names[(i * 2 + j * 3) % 5] if (i, j) != (0, 0) else "down"; cl_ = c[k]; im = cl_[(F + (i * 7 + j * 5) * 2) % len(cl_)]; g = dim; sxx = 1.0; pop_ = 1.0
        if good and t > 22.3:
            fl = seg(t, 23.98, 24.28); sxx = max(abs(math.cos(math.pi * io(fl))), .02); g = lerp(dim, 1.12, cl((t - 23.0) / .25)) * keys(t, [(24.3, 1), (24.55, 0)]); pop_ = 1 + .10 * io((t - 23.1) / .3)
            if fl < .5: im = c["sun"][F % len(c["sun"])]
        tx = Tex(im); draw_opaque(a, tx, Rm @ T(x, y) @ S(tw / TW * sxx * pop_, th / TH * pop_) @ T(-TW / 2, -TH / 2), g)
    if t < 21.95: u = 1 - seg(t, 21.72, 21.95); a = a * (1 - u) + cv2.resize(s7(t), (W, H)) * u if z > .97 else a
    glow(a, W / 2, H / 2, 520, (.12, .36, .62), .16 * cl((t - 23.1) / .3) * (1 - seg(t, 23.9, 24.2)))
    line(a, t, [64, 65], 285, 96, 720, 22.98, {64: (IVORY, 1.3)}, "pop", {64: "JUDGE"}); big(a, np.eye(3), "PATTERN", 720, 545, 330, t, s_(66), CRIMSON, "slam", 22.98, .028)
    line(a, t, [67, 68], 190, 92, 720, 24.4, {67: (CRIMSON, 1.35)}, "pop", {67: "NOT"}); line(a, t, [69, 70], 905, 100, 720, 24.4, {69: (GOLD, 1.25), 70: (GOLD, 1.25)}, "pop", {69: "GOOD", 70: "DAYS"})
    return a
def draw_opaque(a, tx, M, g):
    im, m = tx.l[0], M; c = m @ np.array([[0, TW, TW, 0], [0, 0, TH, TH], [1, 1, 1, 1.0]]); x0, y0, x1, y1 = int(max(c[0].min(), 0)), int(max(c[1].min(), 0)), int(min(c[0].max() + 1, W)), int(min(c[1].max() + 1, H))
    if x1 - x0 < 2 or y1 - y0 < 2: return
    m = (T(-x0, -y0) @ m)[:2]; sz = (x1 - x0, y1 - y0); q = cv2.warpAffine(im, m, sz, flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) / 255 * g; k = cv2.warpAffine(np.full((TH, TW), 255, np.uint8), m, sz, flags=cv2.INTER_LINEAR).astype(np.float32)[..., None] / 255
    d = a[y0:y1, x0:x1]; d *= 1 - k; d += q * k


# ---------------------------------------------------------------- 9 the lantern and the door
def s9(t):
    cx, cy, z = keys(t, [(24.5, (1780, 3010, 1.5)), (25.25, (1560, 2700, .92)), (26.0, (1330, 2300, .70)), (26.6, (760, 1420, 1.12)), (27.5, (690, 1700, 1.15)), (28.2, (560, 1880, 1.42)), (29.35, (450, 1950, 2.1))], io5)
    M = cam(t, cx, cy, z, keys(t, [(24.5, -5), (25.8, 1.5), (26.7, -2.5), (29.3, 2)])); a = plate(tex("light_bg"), M, gain=1.0)
    sw = 7 * math.sin(t * 3.0) * keys(t, [(24.5, 1.2), (27, .6)]); G = M @ about((1780, 2680), R(sw)); draw(a, tex("light", 1, "light_lan"), G, 1, 1.1)
    lx, ly = ap(G, (1780, 3080)); fl = 1 + .10 * math.sin(t * 17) * math.sin(t * 7.3) + .05 * math.sin(t * 31); on = eo((t - 24.55) / .5, 2); hi = 1 + .7 * math.exp(-3 * max(t - s_(75), 0)) * (t > s_(75))
    d = np.hypot(XX - lx, YY - ly); R_ = 1150 * z ** .4 * fl; li = (.10 + 2.5 * np.exp(-(d / (R_ * .42)) ** 1.3) + .9 * np.exp(-(d / R_) ** 2)) * on * hi; dr = keys(t, [(26.0, 0), (26.6, .95), (29, 1.2)])
    li = np.maximum(li, dr * 2.5 * np.exp(-((XX - 640) ** 2 + (YY - 500) ** 2) / 700 ** 2)); a = grade(np.minimum(a * li[..., None], 1.15), 1.0)
    glow(a, lx, ly, 190 * z * fl, (.16, .50, .95), .75 * on * hi, 1.4)
    if t > 27.1:                            # light leaks through the planks from the inside
        o = keys(t, [(27.2, 0), (27.7, .35), (28.1, .55), (28.55, 1.5), (29.3, 3.2)]); 
        for k_, (xw, w_) in enumerate([(165, 7), (300, 10), (435, 13), (565, 9), (695, 7)]):
            X = ap(M, (xw, 2000))[0]; ww = w_ * z * (1 + 5 * ei(seg(t, 28.1, 29.35), 2)) * (1 + .15 * math.sin(t * 20 + k_)); g = np.exp(-np.abs((XX[::4, ::4] - X - 8 * np.sin(YY[::4, ::4] * .012 + k_)) / ww) ** 1.1) + .30 * np.exp(-np.abs((XX[::4, ::4] - X) / (ww * 9)) ** 1.2); a += cv2.resize(g, (W, H))[..., None] * np.array([.46, .78, 1.0], np.float32) * o * (.5 + .5 * math.sin(k_ * 2 + 1.6) ** 2)
        rr = _h(26, 60); th = np.arctan2(YY[::6, ::6] - 540, XX[::6, ::6] - W / 2); ray = sum(np.exp(-((np.angle(np.exp(1j * (th - 6.28 * q[0] - .2 * t * (q[1] - .5))))) / (.03 + .05 * q[2])) ** 2) for q in rr[:14]); a += cv2.resize(ray.astype(np.float32), (W, H))[..., None] * np.array([.20, .5, .8], np.float32) * .35 * ei(seg(t, 28.0, 29.2), 2)
    dust(a, t, 80, 61, .5, (.35, .70, 1)); 
    line(a, t, [71, 72, 73, 74], 170, 86, 520, 26.08, fx="fade"); big(a, np.eye(3), "LIGHT", 470, 330, 250, t, s_(75) - .03, GOLD, "in", 26.08, .03)
    line(a, t, [76, 77], 165, 86, 1010, 27.18, fx="right"); big(a, np.eye(3), "DOOR", 1010, 325, 270, t, s_(78), IVORY, "slam", 27.18, .03)
    line(a, t, [79, 80, 81, 82], 840, 88, 720, 29.3, {79: (IVORY, 1.25)}, "pop", {79: "ONLY"}); big(a, np.eye(3), "INSIDE", 720, 968, 200, t, s_(83), CRIMSON, "in", 29.3, .04)
    w = ei(seg(t, 28.75, 29.28), 2.2); return a * (1 - w) + np.array([.80, .93, 1.0], np.float32) * w


# ---------------------------------------------------------------- 10 let go of the rope
def s10(t):
    q = max(t - SNAP, 0); br = t >= SNAP; z = keys(t, [(29.2, 1.30), (SNAP, 1.62), (SNAP + .05, 1.62), (SNAP + .25, 1.42), (32.0, 1.12)], io); str_ = keys(t, [(29.28, 0), (SNAP, 1)], lambda u: ei(u, 1.5)); op = 95 * eo(q / .5, 3) + 150 * io(q / 1.7)
    tr = math.sin(t * 61) * 2.4 * str_ * (not br); M = cam(t, 556, 455, z, keys(t, [(29.2, -2), (SNAP, 1.2), (32, -1.5)])); Mb = cam(t, 556, 455, z, keys(t, [(29.2, -2), (SNAP, 1.2), (32, -1.5)]), .8, (556, 455))
    a = grade(plate(tex("adam_bg"), Mb @ about((556, 455), S(1.08)), gain=.86), .85)
    out = SNAP + .34; go = 330 * ei(q / .45, 1.4)
    big(a, Mb @ T(-go, 0) @ R(-14 * ei(q / .45)), "LET", 330, 262, 215, t, s_(85) - .02, IVORY, "slam", SNAP + .55, .02); big(a, Mb @ T(go, 0) @ R(14 * ei(q / .45)), "GO", 775, 262, 215, t, s_(86) - .02, CRIMSON, "slam", SNAP + .55, .02)
    A = M @ T(-20 * str_ - op + tr, 2 * tr + 40 * io(q / 1.6)) @ about((60, 560), R(1.5 * str_ + 9 * io(q / 1.6))); G = M @ T(20 * str_ + op - tr, -tr - 20 * io(q / 1.6)) @ about((1300, 330), R(1.5 * str_ + 5 * io(q / 1.6)))
    aw, gw = ap(A, (352, 432)), ap(G, (752, 468)); rw = 17 * z ** .5
    draw(a, tex("adam", 1, "adam_aL"), A, 1, 1.0); draw(a, tex("adam", 1, "adam_gR"), G, 1, 1.0)
    for P_, (x, y), s in ((A, (352, 432), 1), (G, (752, 468), -1)):    # loops round the wrists
        for k_ in range(3): rope(a, [ap(P_, (x + (k_ - 1) * 13 + 9 * math.sin(v) * s, y + 41 * math.cos(v) * (1 if s > 0 else 1.05))) for v in np.linspace(.0, math.pi, 12)], rw * .92, 0)
    if not br:
        p = rope_pts(aw, gw, 16 * (1 - str_), (3 + 7 * str_) * abs(math.sin(t * 7)), t, mode=2, w=55); m_ = len(p) // 2; rope(a, p, rw * (1 - .22 * str_), t * .4)
        for k_ in range(int(7 * str_ * 1.3)):                             # strands pop one by one
            c = p[m_]; an = -1.2 + k_ * .5 + .2 * math.sin(t * 30 + k_); L = 26 + 12 * (k_ % 3); cv_ = [(c[0] + (k_ - 3) * 4 + math.cos(an) * L * v * (1 if k_ % 2 else -1), c[1] + math.sin(an) * L * v - 12 * v * v) for v in np.linspace(0, 1, 6)]; rope(a, cv_, 4, 0)
    else:
        for (x, y), s in ((aw, -1), (gw, 1)):                              # both halves whip back
            L = 330 * math.exp(-1.2 * q) + 150; v = np.linspace(0, 1, 40); an = lerp(0 if s < 0 else math.pi, math.pi / 2 + s * .2, eo(q / .55, 2)); amp = 130 * math.exp(-2.6 * q); 
            px, py = x + np.cos(an) * L * v + amp * np.sin(v * 9 - q * 26) * v * np.sin(an + 1.57) * .6, y + np.sin(an) * L * v + amp * np.sin(v * 9 - q * 26) * v * .9; rope(a, np.c_[px, py], rw * .8, 0)
        spray(a, t, SNAP, ((aw[0] + gw[0]) / 2, (aw[1] + gw[1]) / 2), 110, 1000, 900, (-180, 180), 1.2, 70, 3.2, (.30, .34, .85), .9); a += np.array([.85, .92, 1], np.float32) * math.exp(-q * 16) * .85
    dust(a, t, 70, 71, .22, (.9, .95, 1), 60 + 220 * (q > 0) * math.exp(-q)); line(a, t, [84], 905, 96, 720, s_(87) - .03, fx="pop"); line(a, t, [87, 88], 905, 88, 720 - 60, out, fx="pop"); big(a, np.eye(3), "ROPE", 985, 903, 170, t, s_(89) - .02, CRIMSON, "slam", out, .02)
    return a


# ---------------------------------------------------------------- 11 not cold / not fake / in control
_pts = np.random.default_rng(5).random((46, 2)); _tri = {}
def shards():
    if not _tri:
        p = np.r_[_pts * [W + 200, H + 200] - 100, [(-120, -120), (W + 120, -120), (W + 120, H + 120), (-120, H + 120), (W / 2, -120), (W / 2, H + 120), (-120, H / 2), (W + 120, H / 2)]].astype(np.float32); s = cv2.Subdiv2D((-200, -200, W + 400, H + 400)); [s.insert((float(x), float(y))) for x, y in p]; _tri["t"] = [q.reshape(3, 2) for q in s.getTriangleList() if (np.abs(q.reshape(3, 2) - [W / 2, H / 2]) < [W / 2 + 130, H / 2 + 130]).all()]
    return _tri["t"]
def shatter(A, Bk, q, org=(720, 560)):
    """frame A breaks into flying pieces over Bk"""
    out = Bk.copy(); im = (np.clip(A, 0, 1) * 255).astype(np.uint8); L = []
    for k_, p in enumerate(shards()):
        c = p.mean(0); d = c - org; r = np.hypot(*d) + 1; g = max(q - r * .00016, 0); h_ = (math.sin(k_ * 12.9) * 43758.5) % 1; L.append((h_, p, c, d / r, g, r))
    for h_, p, c, d, g, r in sorted(L, key=lambda x: x[0]):
        s = 1 + g * (1.0 + 3.2 * h_); off = d * (260 + 900 * h_) * g * 1.6 + [0, 900 * g * g]; M = T(*(c + off)) @ R((h_ - .5) * 260 * g) @ S(s) @ T(*-c); v = np.array([ap(M, x) for x in p]); x0, y0 = np.maximum(np.floor(v.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(v.max(0)).astype(int) + 1, [W, H])
        if x1 - x0 < 2 or y1 - y0 < 2: continue
        w = cv2.warpAffine(im, (T(-x0, -y0) @ M)[:2], (int(x1 - x0), int(y1 - y0)), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101); m = np.zeros((y1 - y0, x1 - x0), np.uint8); pv = [np.round((v - [x0, y0]) * 16).astype(np.int32)]; cv2.fillPoly(m, pv, 255, cv2.LINE_AA, 4); eg = np.zeros_like(m); cv2.polylines(eg, pv, True, 255, 3, cv2.LINE_AA, 4)
        D = out[y0:y1, x0:x1]; al = m.astype(np.float32)[..., None] / 255 * cl(1.5 - g * 2.0); D *= 1 - al; D += (w.astype(np.float32) / 255 * (1 + .35 * (h_ - .5)) + eg[..., None].astype(np.float32) / 255 * .30 * (g > 0)) * al
    return out
def s11(t):
    z = keys(t, [(31.0, .74), (32.2, .92), (33.0, 1.12)], eo); M = cam(t, 1200, lerp(1010, 880, seg(t, 31.0, 33)), z, keys(t, [(31.0, 5), (33, -2)])); a = grade(plate(tex("ice"), M, dtex("ice", 2400), (0, 30 * (t - 32.3)), .16 * (t - 31.8), gain=.88), .9, warm=.2); a *= np.array([1.08, 1, .92], np.float32)
    dust(a, t, 170, 80, .8, (1, .98, .95), 420, 4.5); big(a, np.eye(3), "NOT", 330, 330, 250, t, s_(90), IVORY, "slam", None, .02); big(a, np.eye(3), "COLD", 905, 330, 330, t, s_(91), (.98, .90, .70), "slam", None, .03); return a
def s11b(t):
    M = cam(t, 1390, 1010, keys(t, [(32.6, 1.25), (33.3, 1.02), (34.0, 1.10)], eo), keys(t, [(32.6, -5), (33.8, 2)])); a = grade(plate(tex("courbet"), M, dtex("courbet", 2880), (26 * math.sin(t * 3.0), 10), .05), .92)
    big(a, np.eye(3), "NOT", 370, 925, 215, t, s_(92), IVORY, "slam", None, .02); big(a, np.eye(3), "FAKE", 935, 925, 285, t, s_(93), CRIMSON, "slam", None, .03); return a
def tear(A, Bk, q):
    """the face splits down the middle like a mask"""
    y = np.arange(H); n = 26 * np.sin(y * .021) + 15 * np.sin(y * .057 + 2) + 8 * np.sin(y * .13) + 5 * np.sin(y * .31); ex = 712 + n; m = np.clip(ex[:, None] - XX, 0, 1); out = Bk.copy(); im = (np.clip(A, 0, 1) * 255).astype(np.uint8); g = ei(q / .62, 1.7)
    for s, mk in ((-1, m), (1, 1 - m)):
        al = (mk * 255).astype(np.uint8); M = T(s * (900 * g + 14 * cl(q / .06)), 260 * g * g) @ about((720 + s * 700, 1300), R(s * 24 * g)); sh = Tex(np.zeros_like(im), cv2.blur(al, (61, 61))); draw(out, sh, M @ T(-s * 26, 10), .55 * (1 - g)); p = np.exp(-np.abs(XX - ex[:, None]) / 7)[..., None] * np.array([.80, .88, .93]) * 255 * cl(q / .05); draw(out, Tex(np.clip(im * 1.0 + p * .8, 0, 255).astype(np.uint8), al), M)
    return out
def s12(t):
    c = s_(96); a0 = 33.6; cx, cy, z = keys(t, [(a0, (1000, 1050, .80)), (c, (960, 1020, .76)), (35.3, (980, 960, .82)), (36.35, (1180, 640, 1.38)), (36.7, (1230, 560, 1.5))], io); rr = keys(t, [(a0, 5), (34.7, -1.5), (36.6, 2)])
    M = cam(t, cx, cy, z, rr); Mb = cam(t, cx, cy, z, rr, .7, (960, 1000)); a = grade(plate(tex("napoleon_bg"), Mb @ about((960, 1000), S(1.12)) @ T(70 * math.sin(t * .8), 0), wob=None, gain=1.0), .95)
    big(a, Mb, "CONTROL", 950, 640, 480, t, c - .02, CRIMSON, "rise", 35.62, .035)
    rear = keys(t, [(a0, 9), (c + .05, -7), (c + .5, -3)], io) + 2.0 * math.sin(t * 2.4); G = M @ T(0, 8 * math.sin(t * 2.4)) @ about((1250, 2120), R(rear)); draw(a, tex("napoleon", 1, "napoleon_nap"), G, 1, 1.05)
    ghost(a, Mb, "CONTROL", 950, 640, 480, t, c - .02, CRIMSON, (.36, .36, 1.0), "rise", 35.62, .035)
    dust(a, t, 60, 91, .35, (.8, .9, 1), -40, 3); g = seg(t, 35.7, 36.6)
    if g > 0:                              # energy gathers around him
        r = _h(90, 92); q = (r[:, 0] + t * (.7 + .5 * r[:, 1])) % 1; an = 6.283 * r[:, 2] + .8 * (1 - q); d = 900 * (1 - q) ** 1.4 + 60; dots(a, 720 + np.cos(an) * d, 480 + np.sin(an) * d * .8, 1.5 + 4 * q * r[:, 3] + 1, np.outer(q * g, (.25, .62, 1.0)), 5, 1.1)
    line(a, t, [94, 95], 945, 92, 470, 35.6, fx="pop"); line(a, t, [97, 98], 850, 92, 720, 36.62, {97: (IVORY, 1.3)}, "pop", {97: "SAVE"}); line(a, t, [99, 100], 970, 92, 720, 36.62, {99: (GOLD, 1.4)}, "pop", {99: "ENERGY"}); return a
def s13(t):
    q = seg(t, 36.5, 38.4); jump = math.sin(math.pi * cl((t - 36.55) / 1.1)); cx, cy, z = keys(t, [(36.4, (820, 1350, .92)), (37.3, (1010, 1180, .72)), (38.5, (1010, 1120, .80))], io5); rr = keys(t, [(36.5, -8), (37.2, 3), (38.4, -1)]); M = cam(t, cx, cy, z, rr); Mb = cam(t, cx, cy, z, rr, .72, (960, 1200))
    a = grade(plate(tex("chasseur_bg"), Mb @ about((960, 1250), S(1.14)) @ T(-150 * q, 0), gain=1.12), 1.0); glow(a, 1150, 760, 520, (.05, .26, .62), .35 + .12 * math.sin(t * 15) * math.sin(t * 9))
    WD = (("FIGHTS", 960, 830, 560, s_(101) - .02, IVORY, s_(104) - .02), ("WIN", 960, 930, 860, s_(104) - .02, CRIMSON, None)); [big(a, Mb, w, x, y, z_, t, t0, c_, "slam", o_, .02) for w, x, y, z_, t0, c_, o_ in WD]
    draw(a, tex("chasseur", 1, "chasseur_cha"), M @ T(-330 + 360 * eo(q * 1.5), -120 * jump + 10 * math.sin(t * 8)) @ about((800, 1600), R(8 - 13 * io(q * 1.6) + 1.5 * math.sin(t * 7))), 1, 1.14)
    [ghost(a, Mb, w, x, y, z_, t, t0, c_, IVORY if o_ else (.40, .40, 1.0), "slam", o_, .02) for w, x, y, z_, t0, c_, o_ in WD]
    embers(a, t, 130, 95, 330, 420, size=4.4); line(a, t, [102, 103], 965, 104, 720, 38.3, fx="pop"); return a


# ---------------------------------------------------------------- 12 the book, 13 the quiz
CV = (643, 1040); LINES = [(654, 660), (678, 684), (702, 708)]     # the three ring ropes printed on the cover
def quad(cx, cy, w, h, ry, rx=0, rz=0, f=2200):
    """3x3 homography of a w x h card (origin at its top-left) turned in space"""
    a, b, g = map(math.radians, (ry, rx, rz)); Ry = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); Rx = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]); Rz = np.array([[math.cos(g), -math.sin(g), 0], [math.sin(g), math.cos(g), 0], [0, 0, 1]])
    r = Rz @ Rx @ Ry; return T(cx, cy) @ np.array([[f, 0, 0], [0, f, 0], [0, 0, 1.0]]) @ np.c_[r[:, 0], r[:, 1], [0, 0, f]] @ T(-w / 2, -h / 2)
_full = np.full((H, W), 255, np.uint8)
def night(t, k=0):
    a = np.zeros((H, W, 3), np.float32) + np.array([.045, .042, .048], np.float32); b = cv2.GaussianBlur(cv2.resize(plate(tex("chasseur_bg"), cam(t, 960 + 90 * math.sin(t * .5), 900, .8), gain=1.0), (180, 135)), (0, 0), 7); a += cv2.resize(b, (W, H)) * .26; return a * VIG
_fly = np.random.default_rng(31).random((44, 6))
def pull_in(a, t, bx, by, f0):
    """every earlier scene, still playing, spirals into the book"""
    c = clips(); ks = ["fall", "in", "down", "carry", "fall2", "sun"]; L = []
    for i, r in enumerate(_fly):
        u = (t - (f0 - .30 + i * .078)) / (1.25 + .5 * r[0])
        if 0 < u < 1: L.append((u, i, r))
    for u, i, r in sorted(L):
        an = 6.283 * (i * .382 + .1 * r[1]) + 1.5 * ei(u, 1.4); d = 1080 * (1 - ei(u, 1.7)); k = c[ks[i % 6]]; sc = lerp(1.35, .22, ei(u, 1.3)); x, y = bx + math.cos(an) * d, by + math.sin(an) * d * .78
        im = k[(int(t * 24) + i * 3) % len(k)]; q = cv2.copyMakeBorder(im, 5, 5, 5, 5, cv2.BORDER_CONSTANT, value=(196, 212, 220)); w_ = math.cos((1 - u) * 2.2 * (1 if i % 2 else -1)); draw(a, Tex(q, np.full(q.shape[:2], 255, np.uint8)), T(x, y) @ R(math.degrees(an) * .3 + 40 * (r[2] - .5)) @ S(sc * max(abs(w_), .15), sc) @ T(-TW / 2 - 5, -TH / 2 - 5), cl(u / .12), .62 + .3 * u)
def s14(t):
    a = night(t); f0 = B["book"]; u = io5((t - f0) / .62); ry = 180 * (1 - u); w = lerp(W, CV[0], u); h = lerp(H, CV[1], u); X = keys(t, [(f0, 720), (39.0, 720), (39.6, 395)], io5) + 8 * math.sin(t * 2.3); fl = 16 * math.sin(t * 2.6); sc = keys(t, [(f0 + .6, .90), (39.6, .84), (41.7, .95)]) if u >= 1 else lerp(1, .90, u)
    yaw = ry + (-15 + 11 * math.sin(t * 2.4)) * io((t - f0 - .5) / .5) * -1; Q = quad(X, 540 + fl, w, h, yaw, 2.5 * math.sin(t * 1.1), -2 * io((t - 39) / .6)); Q = about((X, 540), S(sc)) @ Q
    embers(a, t, 50, 97, 130, 60, op=.6)
    pull_in(a, t, X, 540 + fl, f0)
    if t > s_(110) - .05:                  # ropes run out of the cover and hold the title
        g = eo((t - s_(110) + .1) / .5); 
        for i, (l, r) in enumerate(LINES): p = ap3(Q, (CV[0] - 4, r)); y1 = 772 + 46 * i; rope(a, rope_pts(p, (p[0] + (W + 90 - p[0]) * g, lerp(p[1], y1, g)), 10 * math.sin(t * 2 + i), 9 * math.exp(-3 * max(t - s_(113), 0)) * (t > s_(113)) + 2.5, t + i, mode=3, w=30), 11, t * 1.5)
    if ry > 90:
        fr = (np.clip(s13(t), 0, 1) * 255).astype(np.uint8); draw(a, Tex(fr, _full), Q @ T(w, 0) @ S(-w / W, h / H) if False else about((X, 540), S(sc)) @ quad(720, 540, W, H, 180 - ry) @ about((720, 540), S(w / W, h / H)), 1, 1)
    else:
        for j in range(12, 0, -1): draw(a, _page(), T(j * 1.6, 0) @ Q @ S(w / CV[0], h / CV[1]), 1, .5 + .04 * j)
        draw(a, _cover(), Q @ S(w / CV[0], h / CV[1]), 1, 1.06); gl = ((t - f0) * 700) % 2600 - 500; g = np.exp(-((XX[::4, ::4] + YY[::4, ::4] * .5 - gl) / 70) ** 2); m = np.zeros((H, W, 3), np.float32); draw(m, _solid(), Q @ S(w / CV[0], h / CV[1])); a += m * cv2.resize(g, (W, H))[..., None] * .13
    line(a, t, [105, 106, 107, 108, 109], 1010, 70, 720, s_(110) - .02, {109: (CRIMSON, 1.3)}, "pop", {109: "BOOK"})
    if t > s_(110) - .1:
        BB = lambda i, q: T(0, 11 * math.sin(q * 5 - i * .75)) @ R(1.6 * math.sin(q * 4 - i))
        A_ = lambda w_: word(w_, "A", 300)[1] / 300; x0, wd = 712, 668; z1 = wd / (A_("HOW") + A_("TO") + A_("BECOME") + .5); x = x0
        for i, k_ in zip((110, 111, 112), ("HOW", "TO", "BECOME")): big(a, np.eye(3), k_, x + A_(k_) * z1 / 2, 385, z1, t, s_(i) - .02, IVORY, "rise", None, .02, letter=BB); x += (A_(k_) + .25) * z1
        z2 = wd / A_("UNREADABLE"); x = x0
        for k_, dl, c_, ol in (("UN", 0, IVORY, 0), ("READ", .10, (.30, .27, .96), 8), ("ABLE", .24, IVORY, 0)): big(a, np.eye(3), k_, x + A_(k_) * z2 / 2, 590, z2, t, s_(113) - .02 + dl, c_, "slam", outline=ol, letter=BB); x += A_(k_) * z2
    return a
def ap3(M, p): q = M @ np.array([p[0], p[1], 1.0]); return q[0] / q[2], q[1] / q[2]
def _cover():
    if "cov" not in _cc: _cc["cov"] = Tex(cv2.imread(os.path.join(HERE, "images/cover.jpg")), np.full((CV[1], CV[0]), 255, np.uint8))
    return _cc["cov"]
def _solid():
    if "sol" not in _cc: _cc["sol"] = Tex(np.full((CV[1], CV[0], 3), 255, np.uint8), np.full((CV[1], CV[0]), 255, np.uint8))
    return _cc["sol"]
def _page():
    if "pag" not in _cc: _cc["pag"] = Tex(np.full((CV[1], CV[0], 3), (150, 170, 180), np.uint8), np.full((CV[1], CV[0]), 255, np.uint8))
    return _cc["pag"]
CARDS = [("NICE GUY", "aeneas", (820, 430, 330)), ("OVERTHINKER", "courbet", (1385, 930, 860)), ("HOTHEAD", "chasseur", (830, 560, 470)), ("DREAMER", "icarus", (1010, 960, 560))]
def card(i):
    k = f"card{i}"
    if k not in _cc:
        n, im, (x, y, r) = CARDS[i]; g = plate(tex(im), T(150, 165) @ S(150 / r * 1.25) @ T(-x, -y), size=(300, 400)); g = np.clip(g * 1.12, 0, 1) * np.clip((400 - np.mgrid[0:400, 0:300][0]) / 170, .10, 1)[..., None]
        b = np.full((420, 320, 3), (205, 222, 230), np.uint8); b[10:410, 10:310] = (g * 255).astype(np.uint8); f = b.astype(np.float32) / 255; sz = 58 if len(n) < 9 else 48; tx, ad, _ = word(n, "A", sz, IVORY); draw(f, tx, T(160 - ad / 2, 362)); _cc[k] = Tex((f * 255).clip(0, 255).astype(np.uint8), np.full((420, 320), 255, np.uint8))
        f = np.zeros((420, 320, 3), np.float32) + np.array([.05, .05, .055]); f[:8] = f[-8:] = np.array(CRIMSON) * .8; f[:, :8] = f[:, -8:] = np.array(CRIMSON) * .8; tx, ad, _ = word("?", "A", 240, CRIMSON); draw(f, tx, T(160 - ad / 2, 205)); _cc[k + "b"] = Tex((f * 255).clip(0, 255).astype(np.uint8), np.full((420, 320), 255, np.uint8))
    return _cc[k], _cc[k + "b"]
def look(e, t, M):
    dx = keys(t, [(44.75, 0), (44.90, -21), (45.22, -21), (45.36, 22), (45.72, 22), (45.88, 0)], io5) + 1.5 * math.sin(t * 23) * math.sin(t * 5); z = math.hypot(M[0, 0], M[1, 0]); sx = XX.copy()
    for p in (EL, ER): x, y = ap(M, p); q = ((XX - x) / (74 * z)) ** 2 + ((YY - y) / (40 * z)) ** 2; sx -= (dx * z * np.exp(-q ** 1.6)).astype(np.float32)
    e = cv2.remap(e, sx, YY, cv2.INTER_LINEAR); lx = 720 + 620 * math.sin((t - 44.2) * 2.7); return e * (.72 + .62 * np.exp(-((XX - lx) / 420) ** 2))[..., None]
def s15(t):
    f0 = B["quiz"]; a = night(t); embers(a, t, 40, 98, 120, 50, op=.5); ln = eo((t - f0) / .5); dk = seg(t, B["dark"], B["dark"] + .35)
    rp = lambda x: 215 + 70 * 4 * (x / W) * (1 - x / W) + 17 * math.sin(t * 3.4 + x * .005) + 26 * spring(t, f0 + .35, 2.4, 3); xs = np.linspace(-60, W + 60, 50); rope(a, np.c_[xs, [rp(x) for x in xs]], 15, t * 1.2)
    for i in range(4):                      # the four results hang from the rope
        d = f0 + .10 + .11 * i; q = eo((t - d) / .55); x = 210 + 340 * i; y = rp(x) - 700 * (1 - back((t - d) / .5, 1.1)) if t > d else -900
        if t < d: continue
        sw = 13 * math.exp(-1.5 * (t - d)) * math.sin((t - d) * 7) + 5.5 * math.sin(t * 3.4 + i * 1.1); fl = seg(t, s_(123) - .12 + .11 * i, s_(123) + .22 + .11 * i); fr, bk = card(i); ry = 180 * io(fl); w_ = max(abs(math.cos(math.radians(ry))), .02)
        draw(a, fr if ry < 90 else bk, T(x, y) @ R(sw) @ S(w_, 1) @ T(-160, 8), 1, 1.0 + .25 * math.sin(math.radians(ry))); rope(a, [ap(T(x, y) @ R(sw), (0, -14)), ap(T(x, y) @ R(sw), (0, 26))], 13, 0)
    o = B["dark"] + .05; line(a, t, [114, 115], 850, 82, 235, s_(121) - .02); big(a, np.eye(3), "FREE QUIZ", 815, 845, 200, t, s_(116) - .02, CRIMSON, "slam", s_(121) - .02, .015) if t > s_(116) - .03 else None
    if t > s_(116) - .06: a_ = None
    line(a, t, [118, 119, 120], 985, 82, 720, s_(121) - .02, {120: (GOLD, 1.35)}, "pop", {120: "BIO"}); line(a, t, [121, 122], 768, 82, 720, o); big(a, np.eye(3), "WHO YOU ARE", 720, 928, 205, t, s_(123) - .02, IVORY, "slam", o + .1, .02)
    if dk > 0:                               # the lights go out: only his eyes stay
        M = cam(t, 1385, 940 + 6 * math.sin(t), keys(t, [(44.3, 1.12), (47.1, 1.52)]), hand=.6); e = grade(plate(tex("courbet"), M, dtex("courbet", 2880), (26 * math.sin(t * 2.2), 0), .04), .75); e = look(e, t, M)
        bl = max(math.exp(-((t - 46.15) / .055) ** 2), 0); hgt = 205 * eo((t - B["dark"] - .1) / .5) * (1 - .97 * bl); m = np.exp(-(np.abs((YY - 500) / max(hgt, 1)) ** 4)) * np.exp(-(np.abs((XX - 720) / 640) ** 6)); a = a * (1 - dk) + e * m[..., None] * 1.32 * dk; dust(a, t, 40, 99, .22)
        line(a, t, [126, 127, 128, 129], 800, 92, 720, None, {129: (CRIMSON, 1.2)}, "fade", {129: "WATCHING"})
        u = eo((t - 45.75) / .5); q = W * u
        if u > 0: rope(a, rope_pts((-60, 905), (-60 + 1560 * u, 905), 0, 5 * math.exp(-2 * (t - 45.8)) + 2, t, mode=3, w=30), 13, t * 2); tx, ad, _ = word("GESHV1.COM", "A", 88, IVORY); draw(a, tx, T(720 - ad / 2, 985 + 30 * (1 - u)), u)
    return a


# ---------------------------------------------------------------- putting it together
def _foam():
    if 'foam' not in _cc: q = sum(cv2.GaussianBlur(np.random.default_rng(3 + i).normal(0, 1, (H, W)).astype(np.float32), (0, 0), k, sigmaY=k * .5) * k for i, k in enumerate((3, 7, 16))); _cc['foam'] = np.clip(.42 + .34 * q / q.std(), 0, 1)
    return _cc['foam']
def frost(a, t):
    """the next painting freezes in from the edges in jagged crystals"""
    if "fr" not in _cc:
        n = sum(cv2.resize(np.random.default_rng(60 + i).random((H // k + 2, W // k + 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR) * w for i, (k, w) in enumerate(((22, .10), (60, .26), (150, .30)))); p = np.random.default_rng(8).random((420, 2)) * [W, H]; lab = np.zeros((H, W), np.float32); d = np.full((H // 2, W // 2), 1e9, np.float32); v = np.zeros((H // 2, W // 2), np.float32)
        for i, (x, y) in enumerate(p): q = (XX[::2, ::2] - x) ** 2 + ((YY[::2, ::2] - y) * .8 + (XX[::2, ::2] - x) * .5) ** 2; m = q < d; d[m] = q[m]; v[m] = (i * .618) % 1
        e = np.minimum(np.minimum(XX, W - XX) / (W / 2), np.minimum(YY, H - YY) / (H / 2)); _cc["fr"] = e * .85 + n * .5 + cv2.resize(v, (W, H), interpolation=cv2.INTER_NEAREST) * .26
    f = _cc["fr"]; k = lerp(-.02, 1.65, ei(seg(t, 31.02, 31.85), 1.5)); m = np.clip((k - f) / .012, 0, 1)[..., None]; g = np.exp(-np.abs(k - f) / .035)[..., None]; h_ = np.clip(1 - (f - k) / .30, 0, 1)[..., None] * (f > k)[..., None]
    a = a * (1 - .30 * h_) + np.array([.95, .86, .74], np.float32) * h_ * .26; return a * (1 - m) + s11(t) * m + g * np.array([1, .95, .86], np.float32) * .55
def wave_wipe(A, Bk, t, u):
    """a wall of water runs up the screen; the next picture is behind it"""
    y1 = lerp(H + 120, -760, io(u)); X = XX[0]; e1 = y1 + 46 * np.sin(X * .0052 + t * 3) + 22 * np.sin(X * .016 - t * 5) + 8 * np.sin(X * .05 + t * 9); e2 = y1 + 640 + 50 * np.sin(X * .006 - t * 3.4) + 20 * np.sin(X * .019 + t * 5)
    w = plate(tex("undertow_bg"), T(720, y1 + 120) @ S(1.5) @ T(-960, -420), wob=(22, 0, 10, t * 1.6)); m1 = np.clip((YY - e1[None]) / 5, 0, 1)[..., None]; m2 = np.clip((YY - e2[None]) / 60, 0, 1)[..., None]
    a = A * (1 - m1) + (w * (.62 + .38 * np.exp(-(YY - e1[None]) / 160)[..., None]) * (1 - m2) + Bk * m2) * m1; f = (np.exp(-np.clip(YY - e1[None], 0, 1e4) / 55) * (YY > e1[None] - 1))[..., None]; a += f * _foam()[:, :, None] * .8
    r = _h(130, 51); x = r[:, 0] * W; dots(a, x, np.interp(x, X, e1) - 90 * r[:, 1] ** 2 - 4, 1 + 3.5 * r[:, 2] ** 2, np.tile((.75, .75, .7), (130, 1)), 2, .7); return a


def frame(t):
    if t < 3.02: a = s1(t)
    elif t < 3.42: a = whip(s1(t), s2(t), seg(t, 3.02, 3.42), 1)
    elif t < 5.78: a = s2(t)
    elif t < 6.46: a = wave_wipe(s2(min(t, 6.3)), s3(t), t, seg(t, 5.78, 6.46))
    elif t < 9.28: a = s3(t)
    elif t < 9.62: a = whip(s3(t), s4(t), seg(t, 9.28, 9.62), 0, 1)
    elif t < 13.28: a = s4(t)
    elif t < 15.16: a = s5(t)
    elif t < 15.62: a = eye_open(t, s5(t), s6(t))
    elif t < 18.52: a = s6(t)
    elif t < 18.86: a = whip(s6(t), s7(t), seg(t, 18.52, 18.86), 0, 1)
    elif t < 21.70: a = s7(t)
    elif t < 24.56: a = s8(t)
    elif t < 29.28: a = s9(t)
    elif t < 31.85: a = s10(t); w = 1 - seg(t, 29.28, 29.6); a = a * (1 - w) + np.array([.80, .93, 1.0], np.float32) * w; a = frost(a, t) if t > 31.02 else a
    elif t < B["fake"]: a = s11(t)
    elif t < B["fake"] + .72: a = shatter(s11(t), s11b(t), t - B["fake"])
    elif t < B["nap"]: a = s11b(t)
    elif t < B["nap"] + .62: a = tear(s11b(t), s12(t), t - B["nap"])
    elif t < 36.44: a = s12(t)
    elif t < 36.76: a = whip(s12(t), s13(t), seg(t, 36.44, 36.76), 1)
    elif t < B["book"]: a = s13(t)
    elif t < B["quiz"] - .08: a = s14(t)
    elif t < B["quiz"] + .24: a = whip(s14(t), s15(t), seg(t, B["quiz"] - .08, B["quiz"] + .24), 0, 1)
    else: a = s15(t)
    for x in (s_(0), s_(49), s_(91), s_(93), s_(96), s_(104), s_(113)):         # tiny light kick on the big words
        if 0 <= t - x < .25: a = a * (1 + .28 * math.exp(-(t - x) * 18))
    a = a + GRAIN[int(t * FPS + .5) % 8] * (.052 - .03 * np.clip(a @ LUM, 0, 1)[..., None])
    if t > DUR - .22: a = a * cl((DUR - t) / .22)
    return (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)


def tiles():
    """small looping clips for the wall of repeated pictures"""
    os.makedirs(os.path.join(HERE, "checks"), exist_ok=True); o = {}; sm = lambda a: cv2.resize((np.clip(a, 0, 1) * 255).astype(np.uint8), (TW, TH), interpolation=cv2.INTER_AREA); real = line.__globals__["draw"]; g = globals(); sv = g["line"], g["big"]; g["line"] = g["big"] = lambda *a, **k: None
    for k, f, a, b in (("fall", s6, 17.25, 18.05), ("in", s2, 4.4, 5.7), ("down", s7, 20.0, 21.6), ("carry", s3, 6.3, 7.2), ("fall2", s6, 15.75, 16.9)): o[k] = np.stack([sm(f(a + (b - a) * i / 15)) for i in range(16)])
    o["sun"] = np.stack([sm(grade(plate(tex("ninth"), cam(i / 24, 1130, 480, 1.05 + .012 * i), wob=(9, 700, 1100, i / 24 * 2), gain=.86), 1.15)) for i in range(16)]); g["line"], g["big"] = sv; np.savez_compressed(os.path.join(HERE, "checks/tiles.npz"), **o)


def main():
    c = sys.argv[1]; chk = os.path.join(HERE, "checks"); os.makedirs(chk, exist_ok=True)
    if c == "tiles": tiles()
    elif c == "preview":
        for ts in sys.argv[2].split(","): cv2.imwrite(f"{chk}/p_{float(ts):05.2f}.jpg", frame(float(ts)), [1, 90])
    elif c == "part":
        k, n = int(sys.argv[2]), int(sys.argv[3]); N = round(DUR * FPS); a, b = N * k // n, N * (k + 1) // n
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "8", "-threads", "1", "-pix_fmt", "yuv420p", f"{chk}/part{k:02d}.mkv"], stdin=subprocess.PIPE)
        for i in range(a, b): p.stdin.write(frame(i / FPS).tobytes())
        p.stdin.close(); p.wait(); print("part", k, "done", b - a)
    elif c == "join":
        ks = sys.argv[2].split(","); ks = range(int(ks[0])) if len(ks) == 1 else map(int, ks); open(f"{chk}/l.txt", "w").write("".join(f"file 'part{k:02d}.mkv'\n" for k in ks))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", f"{chk}/l.txt", "-i", f"{HERE}/audio_mix.wav", "-map", "0:v", "-map", "1:a", "-vf", "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709" if False else "null", "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "20", "-maxrate", "11M", "-bufsize", "22M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", str(DUR), "-movflags", "+faststart", f"{HERE}/final_4x3.mp4"], check=True); print("joined")


if __name__ == "__main__": main()
