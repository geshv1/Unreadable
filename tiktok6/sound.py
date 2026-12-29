"""Sound effects only (no music), synthesised here (no samples), timed to the picture. -> audio_mix.wav"""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000; DUR = 55.4; N = int(DUR * SR)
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
# 1 the bulls
for k in range(4): H_(.02 + .11 * k, .30)
air(0, 2.5, 90, 700, .10); HIT = s(2) - .02; B_(HIT + AF, .85); H_(HIT + AF, .6); growl(HIT + .22, .7, 58, .34, .5, -.4, .3); growl(1.95 + .12, .5, 64, .22, .5, .4, .3); H_(s(7) + AF, .55)
# 2 facts / noise
whoosh(2.5, .4, .30)
for k in range(16): paper(2.46 + .035 * k, .16, -.7 + .09 * k)
H_(s(10) + AF, .5); whoosh(s(11) + .12, .4, .18, (200, 1500)); screech(s(13) + .10, .62, .34, .2); growl(s(13) + .08, .75, 95, .42, 1.2, .2); B_(s(13) + AF, .55)
for k in range(14): paper(s(13) + .08 + .05 * k, .15, .5 - .09 * k)
# 3 louder
whoosh(5.02, .4, .26, (300, 3800), (.7, -.7)); buzzl(5.0, 7.5, .045); growl(s(16) + .10, .72, 62, .55, .9, -.35); H_(s(16) + AF, .4); growl(s(19) + .08, .8, 92, .62, 1.3, .15); screech(s(19) + .12, .7, .40, .25); B_(s(19) + AF, .7)
# 4 circles
whoosh(7.6, .8, .30, (300, 2600), (-.9, .9)); air(7.5, 10.7, 200, 1300, .085, -.2)
for k in range(24): put(fx, flt(np.r_[1, np.zeros(1400)], 1800, 7000) * 9, 7.7 + .115 * k, .10 if k % 2 else .15, .3 * (-1) ** k, .3)
H_(s(22) + AF, .45); whoosh(s(25) + .2, .7, .16, (500, 3000), (.8, -.8)); whoosh(s(26) + .3, .7, .16, (500, 3000), (-.8, .8)); H_(s(27) + AF, .5)
# 5 lights
whoosh(10.75, .5, .26, (500, 5000), (0, 0)); air(10.7, 12.3, 110, 130, .5); tone_(s(33), .8, 220, 330, .05); T5 = s(37) + .02
for k in range(29): put(fx, flt(np.r_[1, np.zeros(2400)], 500, 5200) * 9 * (.6 + .5 * rng.random()), s(34) - .05 + (T5 - .1 - s(34)) * k / 30, .22, rng.uniform(-.8, .8), .4)
glass(T5 + .04, 30, .05); B_(T5 + AF, .75); tone_(T5 + .15, .9, 190, 55, .20, .02)
# 6 the eye
for k in range(2): put(fx, hit(.4), 13.75 + .0 + k * .85, .16, 0, .4); put(fx, hit(.4), 13.97 + k * .85, .11, 0, .4)
q = tt(.25); put(fx, flt(nz(.25), 300, 1800) * np.sin(np.pi * q / .25) ** 2, 13.62, .14, 0, .3); tone_(s(43) + .14, .5, 700, 90, .11, .03); riser(15.2, 15.95, .20)
# 7 the pigeon
for k in range(7): put(fx, flt(np.r_[1, np.zeros(1500)], 900, 4200) * 9, 15.85 + .13 * k, .16, .7 - .1 * k, .2)
e = tt(.3)
for a in (15.98, 16.12): put(fx, np.sin(2 * np.pi * (330 * e + 9 * np.sin(2 * np.pi * 22 * e))) * np.sin(np.pi * e / .3) * .6, a, .07, .5, .3)
knock(s(47) + .04, .8); B_(s(47) + AF, .55)
for k in range(6): knock(s(47) + .16 + .07 * k + .03 * rng.random(), .20 - .02 * k)
for k in range(6): q = tt(.09); put(fx, flt(nz(.09), 300, 2200) * np.sin(np.pi * q / .09), s(47) + .15 + .085 * k, .20, .4, .2)
FR = s(48) - .38; tone_(FR - .02, 1.4, 420, 60, .20, .02); whoosh(FR + .02, .5, .16, (5000, 400), (0, 0))              # the world stops
# 8 quiet
whoosh(s(52) - .02, .8, .24, (300, 6000), (0, 0)); H_(s(52) + AF, .3); buzzl(18.8, 19.9, .035); air(19.0, 23.9, 60, 220, .10); tone_(s(55), 1.5, 196, 196, .045, .3); 
for a in (s(55) + .55, s(55) + .95): put(fx, hit(.5), a, .10, 0, .7)
whoosh(s(56) - .05, .6, .16, (400, 2600)); tone_(s(60), .9, 262, 392, .055, .15); 
for k in range(40): f = rng.uniform(2200, 6500); q = tt(.25); put(fx, np.sin(2 * np.pi * f * q) * np.exp(-q * 22), 22.45 + .55 * rng.random() ** .8, .022, rng.uniform(-.9, .9), .7)
H_(s(61) + AF, .3); tone_(s(61) + .05, 1.0, 392, 392, .05, .05)
# 9 hole / right / honest
riser(23.35, 23.85, .16); B_(23.95, .45); air(23.9, 26.2, 70, 300, .13); H_(s(66) + AF, .5); tone_(s(66) + .05, 1.2, 98, 65, .16, .05); whoosh(26.25, .35, .22); q = tt(.5); put(fx, flt(np.r_[1, np.zeros(2400)], 500, 5200) * 10, s(71) - .04, .35, .3, .3); air(26.45, 28.1, 98, 122, .6, .3)
for k in range(5): put(fx, flt(np.r_[1, np.zeros(1400)], 1800, 7000) * 9, s(74) + .02 + .16 * k, .16, .3, .3)
tone_(s(76) + .02, .6, 160, 60, .13, .02); whoosh(28.15, .4, .18, (3000, 500), (.6, -.6)); riser(28.3, s(79), .13); H_(s(79) + AF, .4); tone_(s(79), 3.4, 131, 196, .055, .8); tone_(s(79), 3.4, 196, 262, .04, 1.0); air(s(79), 32.4, 2500, 7000, .012); H_(s(86) + AF, .3); H_(s(88) + AF, .35)
# 10 docking
whoosh(32.4, .5, .26, (300, 3000)); H_(s(89) + AF, .4); air(32.4, 37.6, 50, 170, .16)
for a in (32.9, 33.35, 33.9, 34.3): q = tt(.16); put(fx, flt(nz(.16), 900, 5000) * np.sin(np.pi * q / .16), a, .09, .6 * (-1) ** int(a * 10), .3)
TD = s(94) + .04; q = tt(.6); put(fx, (np.sin(2 * np.pi * 88 * q) * np.exp(-q * 9) + .5 * np.sin(2 * np.pi * 233 * q) * np.exp(-q * 14) + flt(nz(.6), 300, 1800) * np.exp(-q * 40) * .5), TD, .5, 0, .6); knock(TD + .11, .22); tone_(TD + .05, 2.2, 262, 262, .05, .1); tone_(TD + .05, 2.2, 392, 392, .035, .2); H_(s(97) + AF, .35)
# 11 dominate / true
B_(s(104) - .02, .9); B_(s(106) + AF, .9); H_(s(106) + AF, .5); q = tt(1.5); put(fx, flt(nz(1.5), 35, 500) * np.exp(-q * 1.8), s(104), .55, 0, .3); riser(38.45, 38.95, .22); whoosh(39.05, .6, .20, (5000, 300), (0, 0)); tone_(39.0, 1.6, 196, 196, .05, .2); tone_(39.0, 1.6, 294, 294, .04, .3); H_(s(110) + AF, .35)
# 12 let him
whoosh(40.45, .4, .26); q = tt(.4); put(fx, np.sin(2 * np.pi * (150 * q + 260 * q * q)) * np.exp(-q * 6), 40.55, .18); e = tt(.5)
for a, f, d in ((s(114) - .05, 520, .26), (s(114) + .24, 300, .34)): q = tt(d); ph = np.cumsum(f * (1 + .05 * np.sin(2 * np.pi * 27 * q))) / SR; put(fx, flt(2 * (ph % 1) - 1, 350, 3000) * np.sin(np.pi * q / d) ** .7, a, .10, .4, .3)        # hee-haw
for k in range(4): coin(s(117) + .05 + .05 * k, .13, .1 * k)
H_(s(117) + AF, .55); put(fx, clap(), s(117) + .10, .26, -.5, .3); put(fx, clap(), s(117) + .16, .26, .5, .3)
for k in range(46): put(fx, clap(), s(117) + .25 + .8 * rng.random(), .05, rng.uniform(-.9, .9), .3)
whoosh(s(118) + .2, .7, .22, (3500, 300), (0, 0)); H_(s(118) + AF, .35)
# 13 war / letting go
for k in range(3): H_(43.42 + .1 * k, .26)
for a in (s(122), s(124)): B_(a + AF, .75); H_(a + AF, .5)
growl(s(122) + .12, .4, 60, .26, .5, -.4, .3); air(43.4, 45.0, 90, 700, .11); whoosh(45.15, .6, .32, (400, 4500), (-.5, .5)); air(45.2, 47.0, 50, 170, .16); tone_(s(128), 1.7, 196, 196, .05, .4); tone_(s(130), 1.0, 294, 294, .045, .1); H_(s(130) + AF, .4)
# 14 the book, 15 the quiz
whoosh(47.0, .5, .24, (300, 2600)); whoosh(47.45, .6, .22, (400, 3500)); B_(s(135) + AF, .4)
for a in (136, 137, 138): H_(s(a) + .03, .24)
B_(s(139) + AF, .6); air(47.0, 50.0, 50, 170, .13); whoosh(50.05, .45, .26)
for k in range(4): put(fx, flt(np.r_[1, np.zeros(2400)], 500, 5200) * 10, 50.05 + .28 + .10 * k, .22, -.6 + .4 * k, .3)
H_(s(142) + AF, .5); H_(s(146) + .03, .3)
for k in range(4): whoosh(s(149) + .02 + .10 * k, .2, .10, (900, 3500), (-.6 + .4 * k,) * 2)
B_(s(149) + AF, .4); q = tt(1.2); put(fx, np.sin(2 * np.pi * (150 * q - 50 * q * q)) * np.exp(-q * 3.5), s(152) - .06, .28)
for k in range(3): put(fx, hit(.4), 52.75 + k * .85, .20, 0, .4); put(fx, hit(.4), 52.97 + k * .85, .13, 0, .4)
H_(s(155) + .40, .3); tone_(s(155) + .40, 1.6, 196, 196, .05, .1)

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
