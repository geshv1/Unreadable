"""Sound effects only (no music), synthesised here (no samples), timed to the picture. -> audio_mix.wav"""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000; W = json.load(open(f"{HERE}/vo_words.json")); s = lambda i: W[i]["start"]; DUR = round(s(183) + 1.6, 1); N = int(DUR * SR); rng = np.random.default_rng(5)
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
# Rule: a sound only where something really happens in the story. One sound at a time, silence in between, three big moments
# (STOP, GRAVITY, the whale). No sound for ordinary words, small movements or the butterfly.
def beat2(t, g=.3): put(fx, hit(.5), t, g, 0, .35); put(fx, hit(.5), t + .21, g * .6, 0, .35)
# one very faint air under everything so the gaps breathe instead of dropping dead: cooler before GRAVITY, warmer after
air(0, s(84) + .1, 90, 650, .040, 0, 1.0); air(s(84) - .3, DUR, 60, 380, .045, 0, 1.0)
# 1 STOP: one hit and the paw in the water
B_(.06, .75); splash(.13, .42, 1.1); H_(s(2) + AF, .28)
# 2 it runs
whoosh(s(3) - .08, .5, .20, (300, 3200), (-.8, .8)); H_(s(8) + AF, .36)
# 3 love: a heartbeat that is gone at "nobody"
beat2(s(14) + .02, .30); beat2(s(14) + .66, .22)
# 4 money: the coin, always one step ahead
coin(s(21) - .02, .13, .4)
for i, p in ((25, -.5), (26, 0), (27, .5)): coin(s(i) - .18, .085, p)
# 5 sleep is silent, until it isn't
B_(s(38) + .01, .50)
# 6 it slips away
splash(s(48), .30, 1.1); whoosh(s(48) + .2, .6, .12, (500, 3800), (0, .7))
# 7 the chase, and the empty echo
growl(s(53) + .12, .8, 70, .26, .6, .1)
for k in range(3): put(fx, hit(.7), s(60) + AF + .24 * k, .46 * .45 ** k, .4 * (-1) ** k * (k > 0), .9)
# 8 the calm one: nothing. The jellyfish sets the pace
for k in range(2): put(fx, hit(.6), s(76) + .46 * k, .24 - .07 * k, 0, .5)
# 9 the pull, 10 GRAVITY
riser(s(84) - 1.04, s(84) - .10, .19); B_(s(84) + .03, .95); q = tt(1.8); put(fx, flt(nz(1.8), 30, 380) * np.exp(-q * 1.8), s(84), .38, 0, .3); air(s(84) - .1, s(100) - .17, 40, 150, .13, 0, 1.2)
H_(s(94) + AF, .42); whoosh(s(96) + .5, 1.1, .15, (250, 2400), (-.8, .8))
# 11 a quiet sea, then the whale
q = tt(2.2); put(fx, flt(nz(2.2), 200, 1800) * np.sin(np.pi * q / 2.2) ** 2, s(100) - .17, .075, .1, .2); B_(s(109), .80); splash(s(109) - .04, .72, 1.8)
# 12 the wish blows away, 13 act
whoosh(s(118) + .42, .7, .17, (500, 4200), (-.3, .8)); B_(s(129) + AF, .60); air(s(129), s(134) - .1, 900, 5000, .028, 0, .3)
# 14 three bricks
for i, g in ((136, .34), (139, .38), (142, .42)): H_(s(i) + AF, g); knock(s(i) + .05, .13)
# 15 the butterfly lands: one soft note
tone_(s(155) + .06, 1.7, 294, 294, .045, .06); tone_(s(155) + .12, 1.6, 440, 440, .030, .06)
# 16 the book, 17 the quiz, the eye
whoosh(s(158) - .03, .6, .12, (300, 2200), (0, 0)); H_(s(167) + AF, .42); whoosh(s(168) - .13, .45, .13, (300, 2600)); H_(s(170) + AF, .28); beat2(s(180) + .06, .20); beat2(s(180) + .88, .17); H_(s(183) + .40, .24)

# ---- shape: reverb, ducking under the voice, loudness
t = np.arange(N) / SR
ir = rng.normal(0, 1, (int(2.2 * SR), 2)) * np.exp(-tt(2.2) * 3.4)[:, None]; ir = np.c_[flt(ir[:, 0], 180, 5200), flt(ir[:, 1], 180, 5200)]; ir /= np.sqrt((ir ** 2).sum(0)); rv = np.c_[fftconvolve(send[:, 0], ir[:, 0])[:N], fftconvolve(send[:, 1], ir[:, 1])[:N]] * .5
sr, vo = wavfile.read(f"{HERE}/voiceover.wav"); vo = vo.astype(float) / (32768 if vo.dtype == np.int16 else 1); vo = vo.mean(1) if vo.ndim > 1 else vo
if sr != SR: vo = np.interp(np.arange(int(len(vo) * SR / sr)) / SR, np.arange(len(vo)) / sr, vo)
v = np.zeros(N); v[:min(N, len(vo))] = vo[:N]; v = flt(v, 75); v = v / (np.sqrt(np.mean(v[abs(v) > .02] ** 2)) + 1e-9) * .145; v = np.tanh(v * 1.5) / 1.5
e = np.sqrt(np.maximum(flt(v * v, None, 7, 1), 0)); duck = 1 - .52 * np.clip(e / .09, 0, 1); bed = np.tanh((fx * .62 + rv * .55) * 1.1) / 1.1 * (1 - .45 * (1 - duck) / .52)[:, None]
bed = np.c_[flt(bed[:, 0], 28), flt(bed[:, 1], 28)]; mix = bed * .62 + v[:, None] * 1.0; mix *= np.interp(t, [0, .01, DUR - .5, DUR], [0, 1, 1, 0])[:, None]; print("voice/bed rms while speaking", np.sqrt(np.mean(v[abs(v) > .02] ** 2)), np.sqrt(np.mean((bed * .62)[e > .03] ** 2)), "peak", abs(mix).max())
wavfile.write(f"{HERE}/checks/bed.wav", SR, (bed * .62).astype(np.float32)); wavfile.write(f"{HERE}/checks/raw.wav", SR, (mix / max(1, abs(mix).max()) * .98).astype(np.float32))
F = "loudnorm=I=-14:TP=-1.3:LRA=9"; r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f"{HERE}/checks/raw.wav", "-af", F + ":print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; m = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{HERE}/checks/raw.wav", "-af", f"{F}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true", "-ar", "48000", f"{HERE}/audio_mix.wav"], check=True); print(m)
