"""Sound effects only (no music), synthesised here (no samples), timed to the picture. -> audio_mix.wav"""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000; DUR = 64.0; N = int(DUR * SR)
W = json.load(open(f"{HERE}/vo_words.json")); s = lambda i: W[i]["start"]; rng = np.random.default_rng(5)
tt = lambda d: np.arange(int(d * SR)) / SR
def flt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, "highpass", fs=SR, output="sos"), x)
    if hi: x = sosfilt(butter(o, hi, "lowpass", fs=SR, output="sos"), x)
    return x
def env(t, a, d): return np.minimum(t / a, 1) * np.exp(-np.maximum(t - a, 0) / d)
def nz(d): return rng.normal(0, 1, int(d * SR))
def sweep(x, f0, f1, q=1.2, blk=512):
    """noise through a moving band"""
    o = np.zeros_like(x); z = np.zeros(2)
    n = len(x); f = f0 * (f1 / f0) ** (np.arange(0, n, blk) / n); lo = bp = 0.0
    X = x.tolist(); O = [0.0] * n
    for k, fc in enumerate(f):
        g = 2 * np.sin(np.pi * min(fc, 9000) / SR)
        for i in range(k * blk, min((k + 1) * blk, n)): lo += g * bp; hp = X[i] - lo - bp / q; bp += g * hp; O[i] = bp
    return np.array(O)
fx = np.zeros((N, 2)); send = np.zeros((N, 2))
def put(bus, x, t, g=1.0, pan=0.0, rev=0.0):
    i = int(t * SR); 
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(N - i, 0)]
    if not len(x): return
    st = np.c_[x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)] * g * 1.414
    bus[i:i + len(x)] += st
    if rev: send[i:i + len(x)] += st * rev

# ---- instruments
def kick(d=.5): t = tt(d); return np.sin(2 * np.pi * (46 * t + 11 * (1 - np.exp(-t * 28)))) * env(t, .002, .16) + flt(nz(d), 1500, 6000) * np.exp(-t * 220) * .25
def boom(d=2.4): t = tt(d); return np.tanh(1.6 * np.sin(2 * np.pi * (34 * t + 9 * (1 - np.exp(-t * 14)))) * env(t, .003, .55)) + flt(nz(d), None, 420) * env(t, .002, .10) * 1.6
def hit(d=.9): t = tt(d); return np.sin(2 * np.pi * (52 * t + 8 * (1 - np.exp(-t * 30)))) * env(t, .002, .17) + flt(nz(d), 200, 2600) * env(t, .001, .035) * .55
def tick(): t = tt(.06); return flt(nz(.06), 6500) * np.exp(-t * 110)
def clap(): t = tt(.35); e = sum(np.exp(-np.maximum(t - k, 0) * 60) * (t >= k) for k in (0, .011, .023)); return flt(nz(.35), 700, 5200) * e * .4
# ---- effects
def whoosh(t, d=.55, g=.30, f=(300, 3800), pan=(-.7, .7)):
    x = sweep(nz(d), f[0], f[1], 1.6); u = np.linspace(0, 1, len(x)); x *= np.sin(np.pi * u ** 1.4) ** 2; x /= abs(x).max() + 1e-9; a = pan[0] + (pan[1] - pan[0]) * u; i = int((t - d * .6) * SR)
    q = np.c_[x * np.cos((a + 1) * np.pi / 4), x * np.sin((a + 1) * np.pi / 4)] * g * 1.4; i = max(i, 0); q = q[:N - i]; fx[i:i + len(q)] += q; send[i:i + len(q)] += q * .25
def riser(a, b, g=.2): d = b - a; x = sweep(nz(d), 250, 7000, 2.5); u = np.linspace(0, 1, len(x)); x = x / abs(x).max() * u ** 2.5; t = tt(d)[:len(x)]; put(fx, x + .35 * u ** 2 * np.sin(2 * np.pi * (110 * t + 110 * t * t / d)), a, g, 0, .3)
def splash(t, g=.35, d=1.3): e = tt(d); put(fx, flt(nz(d), 350, 5200) * env(e, .015, .30) * .5 + flt(nz(d), 60, 260) * env(e, .02, .22) * 1.3, t, g, .1, .3)
def creak(t, d=.5, g=.2, f=90):
    e = tt(d); ph = np.cumsum(f * (1 + .5 * np.sin(e * 9) + .6 * e / d)) / SR; x = (np.diff(np.floor(ph), prepend=0) > 0).astype(float); x = fftconvolve(x, flt(np.r_[1, np.zeros(1500)], 500, 2400) * 6, "full")[:len(e)]; put(fx, x * np.sin(np.pi * e / d), t, g * 3, -.2, .3)
def twang(t, f=74, g=.35): e = tt(1.1); put(fx, np.sin(2 * np.pi * f * e + 3 * np.exp(-e * 9) * np.sin(2 * np.pi * f * 2.02 * e)) * env(e, .002, .28), t, g, 0, .4)
def coin(t, g=.10, pan=0):
    f = rng.uniform(2600, 4400); e = tt(.7); put(fx, sum(a * np.sin(2 * np.pi * f * k * e + rng.random() * 6) * np.exp(-e * d) for k, a, d in ((1, 1, 9), (1.51, .7, 13), (2.32, .5, 18), (2.9, .35, 25))), t, g, pan, .3)
def knock(t, g=.6): e = tt(.3); put(fx, (np.sin(2 * np.pi * 128 * e) * np.exp(-e * 30) + .6 * np.sin(2 * np.pi * 310 * e) * np.exp(-e * 55) + flt(nz(.3), 300, 2200) * np.exp(-e * 130) * .6), t, g, -.25, .6)
B_ = lambda t, g=.6: put(fx, boom(), t, g, 0, .25); H_ = lambda t, g=.5: put(fx, hit(), t, g, 0, .2)

def growl(t, d=.7, f=70, g=.5, bright=1.0, pan=0.0, up=.5):
    """an animal roar: rough pulses through a throat"""
    e = tt(d); ph = np.cumsum(f * (1 + up * np.sin(np.pi * np.minimum(e / d * 1.2, 1)) + .05 * rng.normal(0, 1, len(e)).cumsum() / 60)) / SR; x = (2 * (ph % 1) - 1) + .7 * nz(d) * (.5 + .5 * np.sin(2 * np.pi * ph * .5)); q = sum(flt(x, a, b) * w for a, b, w in ((120, 420, 1.0), (500, 1100, .9 * bright), (1700, 3200, .5 * bright))); q = np.tanh(q * 2.2) * np.minimum(e / .05, 1) * np.minimum((d - e) / (.45 * d), 1); put(fx, q, t, g * .5, pan, .25)
def screech(t, d=.6, g=.3, pan=.3):
    e = tt(d); f = 820 * (1 + .5 * np.sin(np.pi * e / d) + .07 * np.sin(2 * np.pi * 34 * e)); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.tanh(2.5 * (np.sin(ph) + .6 * np.sin(2.01 * ph) + .4 * np.sin(3.02 * ph) + .5 * flt(nz(d), 1200, 5000))); put(fx, flt(x, 500, 6500) * np.sin(np.pi * np.minimum(e / d, 1)) ** .6, t, g * .4, pan, .3)
def paper(t, g=.15, pan=0): e = tt(.22); put(fx, flt(nz(.22), 1800, 9000) * (np.sin(np.pi * e / .22) ** 2) * (.4 + .6 * rng.random(len(e)) ** 3), t, g, pan, .1)
def glass(t, n=26, g=.05, sp=.35):
    for k in range(n): f = rng.uniform(2400, 8200); q = tt(.4); put(fx, (np.sin(2 * np.pi * f * q) + .6 * np.sin(2 * np.pi * f * 1.47 * q)) * np.exp(-q * rng.uniform(10, 28)), t + sp * rng.random() ** 2, g, rng.uniform(-.8, .8), .35)
def tone_(t, d, f0, f1, g, a=.3, pan=0, rev=.6): e = tt(d); ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(e))) / SR; put(fx, (np.sin(ph) + .25 * np.sin(2 * ph)) * np.minimum(e / a, 1) * np.minimum((d - e) / (d * .5), 1), t, g, pan, rev)
def air(a, b, lo, hi, g, pan=0, fade=.4): d = b - a; e = tt(d); put(fx, flt(nz(d), lo, hi) * np.minimum(e / fade, 1) * np.minimum((d - e) / fade, 1), a, g, pan, .1)
def buzzl(a, b, g=.1):
    """the electric crackle of the jagged sound line"""
    d = b - a; e = tt(d); x = np.sign(np.sin(2 * np.pi * 100 * e)) * (.5 + .5 * np.sin(2 * np.pi * 7 * e)) + nz(d) * (rng.random(len(e)) > .985) * 5; put(fx, flt(x, 300, 4500) * np.minimum(e / .1, 1) * np.minimum((d - e) / .1, 1), a, g, 0, .1)
AF = .05    # loud hits land just behind the word so it stays clear
def flap(a, b, g=.05, pan=0, r=10.4):
    """the butterfly: tiny soft wing beats"""
    q = tt(.05)
    for k in range(int((b - a) * r)): put(fx, flt(nz(.05), 500, 3200) * np.sin(np.pi * q / .05) ** 2, a + k / r, g * (.7 + .3 * (k % 2)), pan + .3 * np.sin(k * .4), .15)
def shim(t, n=22, g=.022, sp=.6, lo=2600, hi=6500):
    for k in range(n): f = rng.uniform(lo, hi); q = tt(.35); put(fx, np.sin(2 * np.pi * f * q) * np.exp(-q * 14), t + sp * rng.random() ** 1.3, g, rng.uniform(-.8, .8), .6)
def crackle(a, b, n, g=.10):
    for k in range(n): put(fx, flt(np.r_[1, np.zeros(1400)], 1800, 7500) * 9 * rng.uniform(.4, 1), a + (b - a) * rng.random(), g, rng.uniform(-.8, .8), .2)
# 1 STOP
B_(.06, .85); H_(.06, .5); splash(.13, .62); growl(.24, .55, 60, .34, .7, .4, .4); whoosh(.10, .25, .26, (800, 5000), (.8, .1)); H_(s(1) + AF, .45); splash(.97, .40, 1.0); H_(s(2) + AF, .5); shim(1.0, 14); flap(.3, 1.7, .05, .2); air(0, 2, 300, 2600, .05)
# 2 it runs / you run after it
whoosh(1.62, .5, .34, (400, 5200), (-.9, .9)); air(1.6, 2.5, 60, 240, .30); H_(s(5) + AF, .55); tone_(1.7, .8, 90, 170, .11, .1); whoosh(2.55, .4, .24, (300, 3500), (0, 0)); air(2.5, 5.0, 500, 3500, .05)
for k in range(12): H_(2.50 + .202 * k, .34 if k % 2 else .24); splash(2.52 + .202 * k, .15 if k % 2 else .10, .5)
B_(s(8) + AF, .5); growl(s(9) + .05, .4, 120, .20, 1.0, 0, .3)
# 3 love
whoosh(4.98, .5, .24, (3500, 300), (0, 0)); air(5.0, 7.8, 300, 1200, .022); shim(s(14) - .12, 34, .026, .5)
for k in range(2): put(fx, hit(.4), s(14) + .02 + .62 * k, .30, 0, .3); put(fx, hit(.4), s(14) + .22 + .62 * k, .20, 0, .3)
whoosh(s(16) - .1, .7, .12, (200, 1200), (-.6, .4)); glass(s(18) + .02, 26, .04, .5); B_(s(18) + AF, .5); tone_(s(18) + .1, .8, 330, 150, .08, .05)
# 4 money
whoosh(7.82, .5, .26)
for k in range(7): coin(s(21) - .02 + .035 * k, .12, .5 - .1 * k)
H_(s(21) + AF, .45); whoosh(s(23) + .02, .35, .14, (900, 4000), (.6, -.4))
for i, p in ((25, -.6), (26, 0), (27, .6)): coin(s(i) - .20, .15, p); H_(s(i) + .03, .42); knock(s(i) + .03, .15); whoosh(s(i) + .02, .25, .08, (1500, 5000), (p - .2, p + .3))
for k in range(18): coin(8.0 + 2.8 * rng.random(), .018, rng.uniform(-.9, .9))
# 5 sleep
whoosh(11.0, .5, .20, (2500, 250), (0, 0)); air(11.0, 14.1, 180, 900, .035)
for a in (11.45, 12.75): q = tt(.95); put(fx, flt(nz(.95), 140, 620) * np.sin(np.pi * q / .95) ** 2, a, .17, 0, .3)
for a in (11.7, 11.98, 13.35): q = tt(.32); put(fx, np.sin(2 * np.pi * (372 - 30 * q) * q) * np.sin(np.pi * q / .32), a, .055, .4, .8)
tone_(s(33), 1.2, 196, 165, .045, .2); WA = s(38) - .04; H_(WA - .1, .3); B_(WA + AF, .7); screech(WA + .02, .5, .30, .3); H_(s(39) + AF, .55); buzzl(14.2, 15.2, .04)
# 6 the hand
whoosh(15.35, .5, .24); air(15.3, 18.5, 400, 3800, .05); splash(15.45, .22, .9); flap(15.5, s(48), .06, 0, 17); creak(s(41), .5, .20, 80); creak(s(43), .55, .28, 110); riser(16.9, s(48), .15); H_(s(43) + AF, .45); H_(s(46) + AF, .35); splash(s(48), .55, 1.2); whoosh(s(48) + .15, .6, .26, (600, 5500), (0, .8)); shim(s(48) + .05, 24, .024)
# 7 the lioness, then nothing
whoosh(18.5, .45, .24, (300, 3800), (.7, -.7)); growl(18.62, .8, 66, .40, .9, .1); H_(s(53) + AF, .5); growl(s(53) + .15, .9, 84, .50, 1.1, .1); growl(20.3, 1.1, 58, .34, .7, .1, .2); q0 = s(59) - .12; whoosh(q0 + .3, .7, .34, (4000, 150), (0, 0)); air(q0 + .3, 22.4, 45, 140, .30)
for k in range(5): put(fx, hit(.7), s(60) + AF + .19 * k, .62 * .55 ** k, .5 * (-1) ** k * (k > 0), .9)
# 8 the calm one
whoosh(22.35, .6, .18, (300, 2200)); air(22.4, 25.5, 60, 260, .10); q = tt(1.3); put(fx, flt(nz(1.3), 90, 420) * np.sin(np.pi * q / 1.3) ** 2, 22.6, .26, 0, .2); flap(22.6, 25.3, .05, .1); H_(s(67) + AF, .4); tone_(s(67) + .1, 1.0, 196, 262, .05, .2); B_(s(68) + AF, .45); tone_(s(68) + .05, .9, 262, 262, .05, .05)
whoosh(25.45, .6, .20, (2500, 200), (0, 0)); air(25.4, 27.7, 60, 380, .20)
for k in range(9): a = s(76) - .46 * 4 + .46 * k; a < 27.7 and put(fx, hit(.6), a, .34 if a >= s(76) - .01 else .18, 0, .5)
for k in range(10): f = rng.uniform(300, 700); q = tt(.12); put(fx, np.sin(2 * np.pi * (f * q + 900 * q * q)) * np.sin(np.pi * q / .12), 25.5 + 2 * rng.random(), .035, rng.uniform(-.7, .7), .5)
# 9 the real law
whoosh(27.75, .8, .26, (250, 3000), (-.8, .8)); tone_(27.7, 2.3, 65, 98, .16, .3); shim(27.8, 30, .018, 1.6); H_(s(80) + AF, .4); H_(s(81) + AF, .5); B_(s(83) + AF, .4); riser(28.9, s(84) - .10, .34); whoosh(s(84) - .1, .5, .26, (400, 7000), (0, 0))
# 10 the sun
B_(s(84) + .03, 1.0); H_(s(84) + .03, .7); q = tt(1.8); put(fx, flt(nz(1.8), 30, 420) * np.exp(-q * 1.6), s(84), .55, 0, .3); air(30.2, 37.1, 40, 190, .26); air(30.2, 37.1, 900, 4200, .018); tone_(30.4, 1.4, 65, 65, .14, .1); whoosh(s(85) + .15, .8, .24, (4000, 200), (0, 0))
for a, p in ((31.9, -.8), (32.5, .8), (33.1, -.6), (33.7, .7)): whoosh(a, .7, .11, (250, 1500), (p, -p))
H_(s(87) + AF, .45); H_(s(91) + AF, .3); B_(s(94) + AF, .8); q = tt(1.1); put(fx, flt(nz(1.1), 120, 1800) * env(q, .03, .32), s(94), .55, 0, .3); crackle(s(94), s(94) + .9, 30); whoosh(35.55, 1.0, .26, (250, 3200), (-.9, .9)); whoosh(36.1, .9, .20, (300, 3800), (.9, -.9)); H_(s(96) + AF, .4)
for k in range(5): coin(35.5 + .22 * k, .07, .7 * (-1) ** k)
shim(35.4, 40, .020, 1.6); flap(35.6, 37.0, .05); tone_(s(97), 1.1, 196, 196, .045, .2); tone_(s(97), 1.1, 294, 294, .040, .3)
# 11 the sea
whoosh(37.05, .5, .20, (3000, 300), (0, 0))
for a in (37.0, 38.1): q = tt(1.7); put(fx, flt(nz(1.7), 200, 2400) * np.sin(np.pi * q / 1.7) ** 2, a, .11, .2, .2)
flap(37.2, 39.1, .05, .1); H_(s(101) + AF, .35); H_(s(107) + AF, .4); q = tt(.75); put(fx, flt(nz(.75), 35, 160) * (q / .75) ** 2, s(109) - .85, .9); B_(s(109) + .0, .95); splash(s(109) - .06, .95, 1.8); splash(s(109) + .22, .5, 1.6); tone_(s(109) + .15, 1.2, 145, 330, .10, .25, 0, .9); tone_(s(109) + .5, .8, 390, 250, .06, .15, .2, .9)
# 12 wish, 13 think and act
whoosh(40.5, .5, .20); air(40.4, 42.5, 700, 3500, .028); H_(s(113) + .03, .25); whoosh(s(118) + .42, .7, .30, (500, 5500), (-.3, .9)); shim(s(118) + .12, 18, .016)
whoosh(42.45, .35, .20)
for k in range(5): knock(42.62 + .34 * k, .12 + .02 * k)
H_(s(121) + AF, .4); growl(s(124), .6, 55, .22, .4, -.1, .2); H_(s(127) + AF, .35); whoosh(44.80, .3, .30, (500, 6000), (-.5, .5)); air(44.75, 46.8, 900, 6500, .075, 0, .15); crackle(44.8, 46.7, 90, .13); B_(s(129) + AF, .9); H_(s(129) + AF, .5)
for k in range(11): whoosh(44.95 + .165 * k, .16, .10, (600, 2600), (-.7, .7) if k % 2 else (.7, -.7))
riser(46.0, 46.75, .22); whoosh(46.72, .5, .32, (300, 6000), (0, 0))
# 14 build
growl(46.95, .42, 88, .16, .6, 0, .3)
for i, g in ((136, .75), (139, .7), (142, .7)): B_(s(i) + AF, g); knock(s(i) + .04, .30); q = tt(.5); put(fx, (np.sin(2 * np.pi * 392 * q) + .6 * np.sin(2 * np.pi * 883 * q)) * np.exp(-q * 16), s(i) + .03, .10 if i == 136 else 0, 0, .4)
whoosh(47.95, .3, .22, (3000, 400), (0, 0))
for k in range(16): paper(48.0 + .062 * k, .15, rng.uniform(-.8, .8))
whoosh(49.05, .35, .20); air(49.0, 51.7, 1200, 5000, .016); flap(49.1, 51.6, .06, 0, 14); tone_(s(142), 1.9, 196, 196, .045, .4); tone_(s(142), 1.9, 247, 247, .035, .5); H_(s(146) + AF, .35); whoosh(51.62, .4, .16, (3500, 200), (0, 0))
# 15 there it is
air(51.8, 55.4, 70, 300, .09); q = tt(1.5)
for a in (51.95, 53.55): put(fx, flt(nz(1.5), 80, 380) * np.sin(np.pi * q / 1.5) ** 2, a, .24, 0, .2)
flap(52.0, s(155) + .1, .06, .1, 10); H_(s(152) + .03, .2); tone_(s(155) + .02, 1.6, 294, 294, .05, .05); tone_(s(155) + .10, 1.6, 440, 440, .04, .05); tone_(s(155) + .02, 1.6, 147, 147, .06, .05); shim(s(155) + .08, 36, .024, .9); B_(s(155) + .1, .35); purr = tt(1.0); put(fx, flt(nz(1.0), 60, 300) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 24 * purr))) * np.sin(np.pi * purr), 54.45, .30)
# 16 the book, 17 the quiz
whoosh(55.35, .5, .22, (300, 2600), (0, 0)); whoosh(55.85, .6, .20, (400, 3500)); H_(s(163) + AF, .3); air(55.3, 59.0, 50, 170, .13); flap(55.5, 57.6, .05)
for a in (164, 165, 166): H_(s(a) + .03, .24)
B_(s(167) + AF, .6); whoosh(59.05, .45, .26)
for k in range(4): put(fx, flt(np.r_[1, np.zeros(2400)], 500, 5200) * 10, s(168) - .16 + .22 + .10 * k, .22, -.6 + .4 * k, .3)
H_(s(170) + AF, .5); H_(s(174) + .03, .3)
for k in range(4): whoosh(s(177) + .02 + .10 * k, .2, .10, (900, 3500), (-.6 + .4 * k,) * 2)
B_(s(177) + AF, .4); q = tt(1.2); put(fx, np.sin(2 * np.pi * (150 * q - 50 * q * q)) * np.exp(-q * 3.5), s(180) - .06, .28)
for k in range(3): put(fx, hit(.4), 61.8 + k * .72, .20, 0, .4); put(fx, hit(.4), 62.0 + k * .72, .13, 0, .4)
H_(s(183) + .40, .3); shim(s(183) + .4, 16, .018); tone_(s(183) + .40, 1.3, 196, 196, .05, .1)

# ---- shape: reverb, ducking under the voice, loudness
t = np.arange(N) / SR
ir = rng.normal(0, 1, (int(2.2 * SR), 2)) * np.exp(-tt(2.2) * 3.4)[:, None]; ir = np.c_[flt(ir[:, 0], 180, 5200), flt(ir[:, 1], 180, 5200)]; ir /= np.sqrt((ir ** 2).sum(0)); rv = np.c_[fftconvolve(send[:, 0], ir[:, 0])[:N], fftconvolve(send[:, 1], ir[:, 1])[:N]] * .5
sr, vo = wavfile.read(f"{HERE}/voiceover.wav"); vo = vo.astype(float) / (32768 if vo.dtype == np.int16 else 1); vo = vo.mean(1) if vo.ndim > 1 else vo
if sr != SR: vo = np.interp(np.arange(int(len(vo) * SR / sr)) / SR, np.arange(len(vo)) / sr, vo)
v = np.zeros(N); v[:min(N, len(vo))] = vo[:N]; v = flt(v, 75); v = v / (np.sqrt(np.mean(v[abs(v) > .02] ** 2)) + 1e-9) * .145; v = np.tanh(v * 1.5) / 1.5
e = np.sqrt(np.maximum(flt(v * v, None, 7, 1), 0)); duck = 1 - .52 * np.clip(e / .09, 0, 1); bed = np.tanh((fx * .62 + rv * .55) * 1.1) / 1.1 * (1 - .45 * (1 - duck) / .52)[:, None]
bed = np.c_[flt(bed[:, 0], 28), flt(bed[:, 1], 28)]; mix = bed * .62 + v[:, None] * 1.0; mix *= np.interp(t, [0, .01, DUR - .5, DUR], [0, 1, 1, 0])[:, None]; print("voice/bed rms while speaking", np.sqrt(np.mean(v[abs(v) > .02] ** 2)), np.sqrt(np.mean((bed * .62)[e > .03] ** 2)), "peak", abs(mix).max())
wavfile.write(f"{HERE}/checks/raw.wav", SR, (mix / max(1, abs(mix).max()) * .98).astype(np.float32))
F = "loudnorm=I=-14:TP=-1.3:LRA=9"; r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f"{HERE}/checks/raw.wav", "-af", F + ":print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; m = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{HERE}/checks/raw.wav", "-af", f"{F}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true", "-ar", "48000", f"{HERE}/audio_mix.wav"], check=True); print(m)
