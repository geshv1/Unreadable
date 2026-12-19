"""Sound for Part 3: drone bed, soft hit on every cut, swishes on the fast triple,
swell into "You win the man", low tone under the book title, voice on top, -14 LUFS.
Run with a Python that has numpy + scipy:  python -I sound.py
"""
import json, os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
W = json.load(open(os.path.join(HERE, "vo_words.json")))
DUR = round(W[-1]["end"] + 2.6, 2)
N = int(DUR * SR)
CUTS = [0, 5, 10, 12, 22, 25, 31, 34, 37, 42, 51, 55, 59, 68]   # same as render.SHOTS
CT = [0.0] + [W[i]["start"] - 0.08 for i in CUTS[1:]]
rng = np.random.default_rng(3)
t = np.arange(N) / SR


def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def at(buf, x, sec, g=1.0):
    i = int(sec * SR); j = min(N, i + len(x))
    if i < N: buf[i:j] += x[: j - i] * g


def env(n, a, d):
    k = np.arange(n) / SR; return np.minimum(k / a, 1) * np.exp(-k / d)


# drone: two detuned low saws + fifth, slow filter breathing
def saw(f): return 2 * ((t * f) % 1) - 1
dr = saw(55.0) + saw(55.35) + 0.5 * saw(82.4) + 0.3 * saw(110.2)
dr = lp(dr, 260, 4) * (0.75 + 0.25 * np.sin(2 * np.pi * t / 7.0))
dr += 0.4 * lp(rng.normal(0, 1, N), 400, 2)            # air
dr *= np.minimum(t / 1.2, 1) * np.clip((DUR - t) / 1.5, 0, 1)
dr *= 0.010

fx = np.zeros(N)
def hit(strength=1.0):
    n = int(0.9 * SR); k = np.arange(n) / SR
    f = 62 * np.exp(-k * 3) + 38
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.28)
    click = bp(rng.normal(0, 1, n), 1500, 6000) * env(n, 0.001, 0.012) * 0.25
    return (body + click) * strength

def swish(dur=0.28):
    n = int(dur * SR); k = np.arange(n) / n
    x = bp(rng.normal(0, 1, n), 600, 5000) * np.sin(np.pi * k) ** 2
    return x * 0.5

for k, c in enumerate(CT):
    s = 1.0 if k in (0, 9, 11, 12) else 0.6
    at(fx, hit(s), c, 0.22)
for c in (CT[6], CT[7]):  # what he fears / where he's weak
    at(fx, swish(), c - 0.14, 0.10)

# riser into "You win the man"
n = int(1.4 * SR); k = np.arange(n) / n
rise = bp(rng.normal(0, 1, n), 300, 4000) * k ** 2.5
at(fx, rise, CT[11] - 1.4, 0.07)

# low bell under the title "UNREADABLE"
n = int(3.5 * SR); k = np.arange(n) / SR
bell = sum(a * np.sin(2 * np.pi * f * k) for f, a in ((73.4, 1), (146.8, .35), (220.0, .2), (293.7, .1))) * env(n, 0.01, 1.2)
at(fx, bell, W[67]["start"] - 0.06, 0.09)

# voice
v = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(HERE, "voiceover.wav"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                   capture_output=True).stdout
v = np.frombuffer(v, np.float32).astype(np.float64)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
# light ducking of the bed under the voice
e = lp(np.abs(voice), 6, 1); duck = 1 - 0.35 * np.clip(e / (e.max() * 0.25 + 1e-9), 0, 1)
mix = voice + (dr + fx) * duck
mix = np.stack([mix, mix], 1).astype(np.float32)

tmp = os.path.join(HERE, "audio_mix_raw.wav"); out = os.path.join(HERE, "audio_mix.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", tmp], input=mix.tobytes(), check=True)
m = subprocess.run(["ffmpeg", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True).stderr
j = json.loads(m[m.rfind("{"): m.rfind("}") + 1])
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
      f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", af, "-ar", "48000", out], check=True)
os.remove(tmp); print("ok", out, DUR)
