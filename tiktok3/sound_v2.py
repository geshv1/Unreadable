"""Sound for v2: voice + restrained, synthesized sound design (no stock audio), -14 LUFS.
usage: python sound_v2.py   -> audio_mix_v2.wav
"""
import json, os, subprocess, wave, math
import numpy as np
from scipy.signal import butter, sosfilt
os.chdir(os.path.dirname(os.path.abspath(__file__)))
VW = json.load(open("vo2_words.json")); ws = lambda i: VW[i]["start"]; we = lambda i: VW[i]["end"]
SR = 48000; DUR = round(we(len(VW) - 1) + 2.8, 2); N = int(SR * DUR); t = np.arange(N) / SR
rng = np.random.default_rng(5)

v = subprocess.run(["ffmpeg", "-v", "error", "-i", "voiceover_v2.wav", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
voice = np.zeros(N, np.float32); vv = np.frombuffer(v, np.float32)[:N]; voice[:len(vv)] = vv

def lp(x, f, o=4): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, f1, f2, o=2): return sosfilt(butter(o, [f1, f2], "band", fs=SR, output="sos"), x)
def env(a, d, n): e = np.ones(n); k = int(a * SR); e[:k] = np.linspace(0, 1, k); e[k:] *= np.exp(-np.arange(n - k) / (d * SR)); return e
def place(buf, x, at, g=1.0):
    i = int(at * SR); j = min(N, i + len(x)); buf[i:j] += g * x[:j - i]
def ramp(t0, t1, a, b):                                                # piecewise-linear gain curve helper
    return np.interp(t, [t0, t1], [a, b])

sfx = np.zeros(N)
c4 = ws(20) - 0.06; c5 = ws(25) - 0.15; c6 = ws(33) - 0.25; c7 = ws(42) - 0.35; c8 = ws(60) - 0.30

# bed: a low, slow string-like drone (detuned saws, filtered), present from frame 0 — the hook has weight without a "hit"
ph = lambda f: 2 * np.pi * np.cumsum(np.full(N, f) * (1 + 0.002 * np.sin(2 * np.pi * 0.17 * t))) / SR
saw = lambda f: 2 * ((ph(f) / (2 * np.pi)) % 1) - 1
drone = lp(saw(55.0) + saw(55.3) * 0.8 + saw(82.4) * 0.35, 380)
level = np.ones(N) * 0.55
level = np.minimum(level, np.where(t < 0.02, t / 0.02, 1))
level *= np.interp(t, [0, c4, c4 + 0.3, c5, c6, c6 + 0.6, we(41) + 0.6, c7, c8, DUR - 1.2, DUR], [1.0, 1.0, 1.25, 1.1, 0.8, 0.7, 0.45, 0.6, 0.7, 0.55, 0])
sfx += drone * level * 0.10
air = bp(rng.normal(0, 1, N), 200, 1800) * 0.020                         # room tone
sfx += air * np.interp(t, [0, DUR - 1, DUR], [1, 1, 0])

# hook: one deep, soft swell under "He's not lazy." (felt more than heard)
n = int(2.4 * SR); tt = np.arange(n) / SR
place(sfx, np.sin(2 * np.pi * 41.2 * tt) * env(0.01, 1.1, n) * 0.9, 0.0)

# "someone else has already moved.": a chess piece set down on stone, exactly on the cut to the queen
def piece():
    n = int(0.5 * SR); tt = np.arange(n) / SR
    knock = bp(rng.normal(0, 1, n), 700, 3500) * env(0.0005, 0.012, n) * 0.9
    body = (np.sin(2 * np.pi * 410 * tt) * 0.5 + np.sin(2 * np.pi * 1130 * tt) * 0.25) * env(0.001, 0.05, n)
    low = np.sin(2 * np.pi * 95 * tt) * env(0.002, 0.08, n) * 0.6
    return knock + body + low
place(sfx, piece(), c4 + 0.01, 1.1)

# the clock: ticks (same times as the picture), then nothing on "Timing." — a low dull stop
def tick(hi=True):
    n = int(0.03 * SR); return bp(rng.normal(0, 1, n), 2500 if hi else 1800, 6000 if hi else 4500) * env(0.0005, 0.006, n) * 0.5
for k in range(5): place(sfx, tick(k % 2 == 0), ws(25) + 0.55 * k, 0.9)
n = int(0.9 * SR); tt = np.arange(n) / SR
place(sfx, np.sin(2 * np.pi * (52 + 18 * np.exp(-tt / 0.04)) * tt) * env(0.003, 0.25, n), ws(32) - 0.02, 0.8)

# the doorway: soft air through the open door, fading out with the light
wind = bp(rng.normal(0, 1, N), 250, 2200) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.31 * t) ** 2)
wg = np.interp(t, [c6, c6 + 0.8, ws(38), we(41) + 0.5, c7], [0, 1, 1, 0.05, 0])
sfx += wind * wg * 0.07

# the book: one soft, low bell-like tone as the light finds the cover
n = int(3.5 * SR); tt = np.arange(n) / SR
bell = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt / d) for f, a, d in [(110, 0.6, 1.6), (220.6, 0.3, 1.1), (331.5, 0.15, 0.7), (553, 0.06, 0.4)])
place(sfx, bell * np.minimum(1, tt / 0.01), c8 + 0.5, 0.55)

mix = voice[:, None] + np.stack([sfx * 0.95, sfx], 1).astype(np.float32) * 0.22
mix = mix / max(1e-6, np.abs(mix).max()) * 0.9
with wave.open("audio_raw_v2.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", "audio_raw_v2.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True).stderr
j = json.loads(m[m.rindex("{"):])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "audio_raw_v2.wav", "-af",
                f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true",
                "-ar", str(SR), "audio_mix_v2.wav"], check=True)
os.remove("audio_raw_v2.wav"); print("ok", DUR)
