"""Build audio_mix.wav: the user's voiceover (levelled) + synthesized sound design (no stock audio).

usage: python sound.py   -> audio_mix.wav (48 kHz stereo), loudness-normalised to -14 LUFS afterwards with ffmpeg
"""
import json, os, subprocess, wave
import numpy as np
from scipy.signal import butter, sosfilt
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR, DUR = 48000, 27.9
N = int(SR * DUR); t = np.arange(N) / SR
rng = np.random.default_rng(3)
VW = json.load(open("vo_words.json")); ws = lambda i: VW[i]["start"]

# voice: high-pass, gentle compression (ffmpeg), as float
v = subprocess.run(["ffmpeg", "-v", "error", "-i", "voiceover.mp3", "-af",
                    "highpass=f=70,acompressor=threshold=-22dB:ratio=2.5:attack=10:release=150:makeup=2",
                    "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
voice = np.zeros(N, np.float32); vv = np.frombuffer(v, np.float32)[:N]; voice[:len(vv)] = vv

def lp(x, f, o=4): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def bp(x, f1, f2, o=2): return sosfilt(butter(o, [f1, f2], "band", fs=SR, output="sos"), x)
def env(a, d, n): e = np.ones(n); k = int(a * SR); e[:k] = np.linspace(0, 1, k); e[k:] *= np.exp(-np.arange(n - k) / (d * SR)); return e
def place(buf, x, at, g=1.0):
    i = int(at * SR); j = min(N, i + len(x)); buf[i:j] += g * x[:j - i]

def boom(strength=1.0):               # sub drop + soft transient
    n = int(1.8 * SR); tt = np.arange(n) / SR
    f = 38 + 62 * np.exp(-tt / 0.12); ph = 2 * np.pi * np.cumsum(f) / SR
    sub = np.sin(ph) * env(0.004, 0.55, n)
    click = lp(rng.normal(0, 1, n), 1800) * env(0.001, 0.03, n) * 0.5
    return (sub + click) * strength
def whoosh(length=0.45):               # noise swell into the cut
    n = int(length * SR); x = rng.normal(0, 1, n)
    x = bp(x, 400, 5000) * np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * 0.25
def tick(hi=True):
    n = int(0.03 * SR); x = bp(rng.normal(0, 1, n), 2500 if hi else 1800, 6000 if hi else 4500) * env(0.0005, 0.006, n)
    return x * 0.5
def thump():
    n = int(0.35 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * (48 + 20 * np.exp(-tt / 0.03)) * tt) * env(0.003, 0.09, n)

sfx = np.zeros(N)
# low drone bed: in under the images, gone for the black question, back for the ending
drone = (np.sin(2 * np.pi * 55 * t) * 0.5 + np.sin(2 * np.pi * 82.41 * t) * 0.3 + np.sin(2 * np.pi * 110.3 * t) * 0.15)
drone *= 0.75 + 0.25 * np.sin(2 * np.pi * 0.23 * t)
drone += lp(rng.normal(0, 1, N), 300) * 0.4
gate = np.clip((t - 1.9) / 0.4, 0, 1) * (t < 20.70) + np.clip((t - 22.05) / 0.6, 0, 1) * (t >= 22.05)
gate *= np.clip((DUR - t) / 0.8, 0, 1)
sfx += drone * gate * 0.05

for at, s in [(ws(4), .8), (ws(8), 1.0), (ws(16), 1.0), (ws(30), 1.0), (ws(33), .8), (ws(43), 1.0), (ws(49), 1.1), (24.70, .6)]:
    place(sfx, boom(s), at - 0.01, 0.55)
for cut in [2.30, 4.42, 6.62, 11.55, 14.70, 16.48, 18.18, 22.05, 24.70]:
    place(sfx, whoosh(), cut - 0.40, 0.8)
k = 0; tt0 = 6.62                       # the overthinker's clock... stops on "stops."
while tt0 < ws(23) + 0.05:
    place(sfx, tick(k % 2 == 0), tt0, 0.55); tt0 += 0.5; k += 1
for at in [ws(45) - 0.05, ws(48) - 0.05]:  # heartbeat under "So which one are you?"
    place(sfx, thump(), at, 0.9); place(sfx, thump(), at + 0.22, 0.6)

mix = voice[:, None] + np.stack([sfx * 0.9, sfx], 1).astype(np.float32) * 0.2  # sfx slightly wider (R louder on whoosh only by a hair)
if os.environ.get("STEMS"):
    for nm, x in [("voice", np.stack([voice, voice], 1)), ("sfx", np.stack([sfx * 0.9, sfx], 1) * 0.2)]:
        with wave.open(os.path.join(os.environ["STEMS"], nm + ".wav"), "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
mix = mix / max(1e-6, np.abs(mix).max()) * 0.9
with wave.open("audio_raw.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", "audio_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True).stderr
j = json.loads(m[m.rindex("{"):])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "audio_raw.wav", "-af",
                f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true",
                "-ar", str(SR), "audio_mix.wav"], check=True)
os.remove("audio_raw.wav"); print("ok")
