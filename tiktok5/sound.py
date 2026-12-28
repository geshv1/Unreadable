"""Original score + sound effects, synthesised here (no samples), timed to the picture. -> audio_mix.wav"""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000; DUR = 47.1; N = int(DUR * SR)
W = json.load(open(f"{HERE}/vo_words.json")); s = lambda i: W[i]["start"]; rng = np.random.default_rng(4)
SNAP = s(89) + .34; BOOK = s(105) - .12; QUIZ = s(114) - .10; DARK = s(126) - .02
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
music, fx = np.zeros((N, 2)), np.zeros((N, 2)); send = np.zeros((N, 2))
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
def pluck(f, d=1.0, br=.5):
    p = int(SR / f); b = flt(rng.uniform(-1, 1, p), None, 3500 * br + 400); n = int(d * SR); o = np.zeros(n + p); o[:p] = b
    for i in range(p, n + p, p): k = min(p, n + p - i); q = o[i - p:i]; o[i:i + k] = (.5 * (q + np.roll(q, 1)) * .992)[:k]
    return o[:n] * np.minimum(1, (d - tt(d)) / .05)
def pad(fs, d, hi=900, a=.5):
    t = tt(d); o = np.zeros((len(t), 2))
    for f in fs:
        for k, c in ((-.13, 0), (.11, 1), (.02, 0), (-.04, 1)):
            ph = rng.random(); o[:, c] += 2 * ((t * f * 2 ** (k / 12) + ph) % 1) - 1
    e = np.minimum(t / a, 1) * np.minimum((d - t) / .5, 1).clip(0); return np.c_[flt(o[:, 0], 60, hi), flt(o[:, 1], 60, hi)] * e[:, None] / len(fs)
def bell(f, d=2.2): t = tt(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.001 * t) * np.exp(-t * 2) + .22 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 5) + .1 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 9)) * env(t, .004, .7)
def tick(): t = tt(.06); return flt(nz(.06), 6500) * np.exp(-t * 110)
def clap(): t = tt(.35); e = sum(np.exp(-np.maximum(t - k, 0) * 60) * (t >= k) for k in (0, .011, .023)); return flt(nz(.35), 700, 5200) * e * .4
HZ = lambda n: 440 * 2 ** ((n - 69) / 12)
def score(t0, beats, beat, chords, lvl):
    """lvl: 1 = pulse, 2 = + drums, 3 = full"""
    for b in range(beats):
        t = t0 + b * beat; r, ch = chords[(b // 4) % len(chords)]
        for k, (o, g) in enumerate(((0, 1), (0, .55), (12, .7), (0, .6))): put(music, pluck(HZ(r + o), beat * .9, .34 + .2 * (lvl > 1)), t + k * beat / 4, .30 * g, -.1 + .05 * k)
        put(music, kick(), t, .50 if b % 2 == 0 or lvl > 2 else .26)
        if lvl > 1 and b % 2 == 1: put(music, clap(), t, .26, 0, .35)
        for k in range(4 if lvl > 1 else 2): put(music, tick(), t + k * beat / (4 if lvl > 1 else 2), (.16 if k % 2 else .09) * (.7 + .15 * lvl), .35 * (-1) ** k)
        if b % 4 == 0:
            d = min(4, beats - b) * beat + .35; p = pad([HZ(n) for n in ch], d, 700 + 500 * lvl); i = int(t * SR); p = p[:N - i]; music[i:i + len(p)] += p * (.20 + .05 * lvl); send[i:i + len(p)] += p * .10
        if lvl != 2 or b % 2 == 0: put(music, bell(HZ(ch[(b * 2) % 3] + 24), 1.6), t + beat * .5, .045 + .012 * lvl, .5 * np.sin(b * 1.9), .5)
Dm, Bb, Gm, A_ = (38, (50, 57, 65)), (34, (50, 58, 65)), (31, (50, 58, 67)), (33, (49, 57, 64)); F_, C_ = (29, (53, 57, 65)), (36, (52, 60, 67))
t0 = s(0); beat = (SNAP - t0) / 45
score(t0, 16, beat, [Dm, Bb, Gm, A_], 1); score(t0 + 16 * beat, 12, beat, [Dm, Bb, Gm], 2); score(t0 + 28 * beat, 8, beat, [Dm, Bb], 1); score(t0 + 36 * beat, 6, beat, [Gm, A_], 2)
C0 = s(96); b2 = (BOOK + .12 - C0) / 6; score(C0, 6, b2, [Dm, Bb], 3); b3 = (QUIZ + .1 - s(105)) / 5; score(s(105), 5, b3, [F_, C_], 3); b4 = (DARK - s(114)) / 4; score(s(114), 4, b4, [Dm], 2)
i = int(DARK * SR); p = pad([HZ(n) for n in (38, 50, 53, 57)], DUR - DARK, 700, .3); music[i:i + len(p)] += p * .30
for k in range(4): put(music, kick(), DARK + .1 + k * .78, .55); put(music, kick(), DARK + .32 + k * .78, .34)

MUSIC = False   # the user wants voice + sound effects only; True brings the score back
if not MUSIC: music[:] = 0; send[:] = 0; bell = lambda f, d=2.2: np.zeros(int(d * SR))   # no beat, chords or melodic bells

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
w_ = flt(nz(6.4), 300, 1600); w_ *= (.6 + .4 * np.sin(2 * np.pi * .33 * tt(6.4))) * np.minimum(1, (6.4 - tt(6.4)) / .5); put(fx, w_, 0, .045, -.3); put(fx, flt(nz(6), 2500, 8000) * np.minimum(1, (6 - tt(6)) / .6), 0, .014, .4)       # storm
B_(s(0), .8); H_(s(1), .4); H_(s(2), .3); creak(.5, .7, .16); creak(1.7, .8, .14, 70); H_(s(4), .35)
whoosh(3.24, .5, .32); splash(s(10) + .03, .28); creak(s(10), .4, .22, 130); twang(s(12), 82, .35); H_(s(12), .55); splash(s(12) + .03, .25); whoosh(s(14) + .3, .8, .14, (1500, 300), (.5, -.5)); splash(s(16), .38); B_(s(17), .5)
x = flt(nz(1.7), 90, 1900); e = tt(1.7); put(fx, x * np.sin(np.pi * np.minimum(e / 1.7, 1)) ** 1.5, 5.3, .30, 0, .2)                   # the wave
for k, a in enumerate((s(18) + .3, s(19) + .05, s(20) + .15, s(21) + .3)): H_(a, .42 - .03 * k)
H_(s(23), .4); B_(s(26), .55)
for k in range(9): put(fx, hit(.3), s(26) + .42 + k * .06, .16, rng.uniform(-.6, .6))
whoosh(9.45, .45, .28, (400, 3000)); 
for k in range(26): coin(s(28) + .02 + .5 * rng.random() ** 1.5 + .7 * (k > 18) * rng.random(), rng.uniform(.03, .09), rng.uniform(-.8, .8))
H_(s(28), .4); H_(s(31), .45); e = tt(1.0); put(fx, flt(np.sin(2 * np.pi * 3100 * e) * (np.sin(2 * np.pi * (6 + 18 * e) * e) ** 2) + .5 * np.sin(2 * np.pi * 4300 * e), 1500) * np.sin(np.pi * e) * .5, s(34) + .1, .05, .3, .5); B_(s(37), .75); coin(s(37), .16); whoosh(13.25, .6, .30, (300, 5000)); H_(s(44), .4); creak(14.86, .3, .3, 170); twang(14.95, 98, .22)
riser(14.9, 15.6, .20); whoosh(15.6, .5, .26, (500, 5000), (0, 0)); whoosh(16.1, .7, .16, (3000, 500)); B_(s(49), .7); twang(s(49), 65, .5); creak(s(49) + .1, .6, .24, 90); H_(s(52), .35)
e = tt(1.3); put(fx, (np.sin(2 * np.pi * (520 * e - 160 * e * e)) * .12 + sweep(nz(1.3), 3500, 350, 2) * .10) * np.sin(np.pi * e / 1.3) ** .7, 17.4, .55, .2, .5)
for k in range(4): H_(s(55) + .02 + .1 * k - .1, .34 - .03 * k)
splash(18.62, .42, 1.8); B_(18.62, .45); e = tt(3); 
for k in range(46): f = rng.uniform(260, 900); q = tt(.09); put(fx, np.sin(2 * np.pi * (f * q + f * 5 * q * q)) * np.sin(np.pi * q / .09), 19.3 + 2.3 * rng.random(), .05, rng.uniform(-.8, .8), .4)
B_(s(61), .6); whoosh(21.95, .7, .26, (300, 2600)); H_(s(64), .5); B_(s(66), .6); whoosh(22.72, .4, .16)
for k in range(12): put(fx, tick(), 21.8 + k * .09, .30, rng.uniform(-.7, .7))
H_(s(67), .5); put(fx, bell(HZ(81), 1.6), s(69), .14, 0, .6); put(fx, bell(HZ(85), 1.6), s(70), .14, .2, .6); whoosh(24.1, .3, .2); e = tt(1); put(fx, np.sin(2 * np.pi * (180 * e - 70 * e * e)) * np.exp(-e * 4), 24.2, .22)
q = tt(.5); put(fx, flt(nz(.5), 200, 1500) * env(q, .05, .13), 24.62, .28, .3, .3); creak(24.9, .4, .10, 200); creak(25.8, .4, .08, 190); put(fx, bell(HZ(74), 2), s(75), .10, 0, .6)
for a in (26.16, 26.36, 26.56): knock(a)
creak(27.3, 1.0, .20, 48); riser(27.3, 29.25, .26); B_(s(83), .5); whoosh(29.2, .7, .30, (400, 6000), (0, 0))
creak(29.5, .5, .22, 120); creak(29.95, .42, .30, 190); H_(s(85), .38); H_(s(86), .42)
e = tt(.6); put(fx, (flt(nz(.6), 900) * np.exp(-e * 75) * 1.3 + hit(.6) * .9 + np.sin(2 * np.pi * (240 * e - 120 * e * e)) * np.exp(-e * 11) * .5), SNAP, .95, 0, .8); whoosh(SNAP + .22, .5, .20, (4000, 400)); put(fx, bell(HZ(74), 3), SNAP + .35, .05, 0, .9)     # snap, then room
for k in range(34): f = rng.uniform(3000, 8500); q = tt(.12); put(fx, (np.sin(2 * np.pi * f * q) + .5 * flt(nz(.12), 3000)) * np.exp(-q * 60), 31.05 + .75 * rng.random() ** .7, .035, rng.uniform(-.9, .9), .5)   # ice creeping in
for x_, g_ in ((s(4), .55), (s(8), .25)): e = tt(1.6); put(fx, flt(nz(1.6), 40, 420) * np.exp(-e * 3.2) * (1 + .6 * np.sin(e * 31)) * .9, x_ + .03, g_, .2, .3)   # thunder
for k in range(24): whoosh(38.75 + k * .12, .22, .035, (700, 3200), (rng.uniform(-.9, .9), 0))
e = tt(1.6); put(fx, flt(nz(1.6), 400, 1400) * np.minimum(e / .4, 1) * np.minimum((1.6 - e) / .3, 1), 31.4, .05); H_(s(90), .5); B_(s(91), .6); T = s(91) + .62
for k in range(44): f = rng.uniform(2200, 7800); q = tt(.5); put(fx, (np.sin(2 * np.pi * f * q) + .6 * np.sin(2 * np.pi * f * 1.47 * q)) * np.exp(-q * rng.uniform(9, 26)), T + .45 * rng.random() ** 2, .045, rng.uniform(-.9, .9), .35)
e = tt(.6); put(fx, flt(nz(.6), 1800) * np.exp(-e * 13), T, .30, 0, .3); H_(T, .5); H_(s(93), .5); T2 = s(93) + .52; e = tt(.55); put(fx, flt(nz(.55), 1200, 7000) * (.4 + .6 * (np.sin(2 * np.pi * 47 * e + 6 * e) > 0)) * np.sin(np.pi * np.minimum(e / .55, 1)) ** .6, T2, .20, 0, .15); riser(33.75, C0, .16)
B_(C0, .9); riser(35.5, 36.55, .20); whoosh(36.6, .5, .34)
for k in range(8): [H_(36.72 + k * .24 + o, g) for o, g in ((0, .24), (.07, .17), (.13, .20))]
B_(s(101), .65); B_(s(104), .9); whoosh(BOOK + .35, .7, .28, (400, 3500)); B_(BOOK + .55, .5); H_(s(109), .4); creak(s(110), .4, .14, 150)
for k, a in enumerate((110, 111, 112)): H_(s(a), .3)
B_(s(113), .85); twang(s(113) + .05, 73, .25); twang(s(113) + .08, 98, .18); put(fx, bell(HZ(74), 3), s(113), .16, -.2, .7); put(fx, bell(HZ(81), 3), s(113) + .12, .12, .2, .7); whoosh(QUIZ + .06, .45, .26)
for k in range(4): put(fx, clap(), QUIZ + .32 + .11 * k, .18, -.6 + .4 * k, .2)
H_(s(116), .5); H_(s(120), .35)
for k in range(4): whoosh(s(123) + .06 + .11 * k, .2, .10, (900, 3500), (-.6 + .4 * k,) * 2)
B_(s(123), .5); e = tt(1.2); put(fx, np.sin(2 * np.pi * (150 * e - 50 * e * e)) * np.exp(-e * 3.5), DARK, .30); H_(s(129), .45); put(fx, bell(HZ(62), 2), 45.8, .12, 0, .7)

# ---- shape: silence round the snap, muffled under water, reverb, ducking
t = np.arange(N) / SR; gate = np.ones(N); gate *= np.interp(t, [0, SNAP - .02, SNAP + .02, 31.7, C0 - .03, C0, 99], [1, 1, 0, 0, 0, 1, 1])
lp = np.c_[flt(music[:, 0], None, 330), flt(music[:, 1], None, 330)] * 1.5; u = np.interp(t, [20.0, 20.9, 21.68, 21.76], [0, 1, 1, 0])[:, None]; music = (music * (1 - u) + lp * u) * gate[:, None]
ir = rng.normal(0, 1, (int(2.2 * SR), 2)) * np.exp(-tt(2.2) * 3.4)[:, None]; ir = np.c_[flt(ir[:, 0], 180, 5200), flt(ir[:, 1], 180, 5200)]; ir /= np.sqrt((ir ** 2).sum(0)); rv = np.c_[fftconvolve(send[:, 0], ir[:, 0])[:N], fftconvolve(send[:, 1], ir[:, 1])[:N]] * .5
sr, vo = wavfile.read(f"{HERE}/voiceover.wav"); vo = vo.astype(float) / (32768 if vo.dtype == np.int16 else 1); vo = vo.mean(1) if vo.ndim > 1 else vo
if sr != SR: vo = np.interp(np.arange(int(len(vo) * SR / sr)) / SR, np.arange(len(vo)) / sr, vo)
v = np.zeros(N); v[:min(N, len(vo))] = vo[:N]; v = flt(v, 75); v = v / (np.sqrt(np.mean(v[abs(v) > .02] ** 2)) + 1e-9) * .145; v = np.tanh(v * 1.5) / 1.5
e = np.sqrt(np.maximum(flt(v * v, None, 7, 1), 0)); duck = 1 - .52 * np.clip(e / .09, 0, 1); bed = np.tanh((music * .62 + fx * .62 + rv * .55) * 1.1) / 1.1 * (1 - .45 * (1 - duck) / .52)[:, None]
bed = np.c_[flt(bed[:, 0], 28), flt(bed[:, 1], 28)]; mix = bed * .62 + v[:, None] * 1.0; mix *= np.interp(t, [0, .01, DUR - .5, DUR], [0, 1, 1, 0])[:, None]; print("voice/bed rms while speaking", np.sqrt(np.mean(v[abs(v) > .02] ** 2)), np.sqrt(np.mean((bed * .62)[e > .03] ** 2)), "peak", abs(mix).max())
wavfile.write(f"{HERE}/checks/raw.wav", SR, (mix / max(1, abs(mix).max()) * .98).astype(np.float32))
F = "loudnorm=I=-14:TP=-1.3:LRA=9"; r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f"{HERE}/checks/raw.wav", "-af", F + ":print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; m = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{HERE}/checks/raw.wav", "-af", f"{F}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true", "-ar", "48000", f"{HERE}/audio_mix.wav"], check=True); print(m)
