"""Free, local voiceover for script_v2 with Kokoro-82M (Apache-2.0; commercial use allowed).
Not a clone of any real person's voice: a built-in Kokoro voice (or a blend of two),
deepened slightly with a pitch shift and given a low, warm EQ in ffmpeg.

usage: python make_voice.py VOICE OUT.wav [--speed 0.88] [--pitch 0.89] [--pauses 1.0]
VOICE: a Kokoro voice id (am_michael) or a blend "am_fenrir+am_onyx"
"""
import subprocess, sys, numpy as np, soundfile as sf, torch
from kokoro import KPipeline

voice, out = sys.argv[1], sys.argv[2]
speed = float(sys.argv[sys.argv.index("--speed") + 1]) if "--speed" in sys.argv else 0.88
pitch = float(sys.argv[sys.argv.index("--pitch") + 1]) if "--pitch" in sys.argv else 0.89
pscale = float(sys.argv[sys.argv.index("--pauses") + 1]) if "--pauses" in sys.argv else 1.0
SR = 24000

# (line, pause after it in seconds). The pauses do the "let it breathe" work, not the TTS.
LINES = [
    ("He's not lazy.", 0.30), ("He's careful.", 0.75),
    ("He checks the plan one more time...", 0.35), ("then once more.", 0.80),
    ("And while he's still deciding,", 0.15), ("someone else has already moved.", 0.85),
    ("That's what it costs him.", 0.45), ("Not effort.", 0.30), ("Timing.", 0.90),
    ("The chance never leaves loudly.", 0.40), ("It just stops waiting.", 1.00),
    ("I know him well.", 0.45), ("Every time I got serious about something,", 0.15), ("I missed my moment exactly like that.", 0.95),
    ("How to stop is in the book: How to Become Unreadable.", 0.60),
    ("Not sure if you're him?", 0.30), ("The free two-minute quiz is in my bio.", 0.40),
]

p = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
if "+" in voice:
    vs = [p.load_voice(v) for v in voice.split("+")]
    vt = torch.mean(torch.stack(vs), dim=0)
else:
    vt = voice

parts, marks, t = [], [], 0.0
for text, pause in LINES:
    a = np.concatenate([r.audio.numpy() for r in p(text, voice=vt, speed=speed)])
    nz = np.where(np.abs(a) > 0.01)[0]                      # trim the model's own leading/trailing silence
    a = a[max(0, nz[0] - 240): nz[-1] + 480]
    marks.append((text, round(t, 3))); parts.append(a); t += len(a) / SR
    pause *= pscale
    parts.append(np.zeros(int(pause * SR), np.float32)); t += pause
raw = np.concatenate([np.zeros(int(0.15 * SR), np.float32)] + parts + [np.zeros(int(0.3 * SR), np.float32)])
sf.write(out + ".raw.wav", raw, SR)

# deeper and warmer: formant-preserving pitch shift, low shelf, gentle presence, a little saturation for grain, then loudness
af = (f"rubberband=pitch={pitch}:formant=preserved,"
      "highpass=f=60,equalizer=f=140:t=q:w=1.0:g=3,equalizer=f=3200:t=q:w=1.2:g=1.5,lowpass=f=11000,"
      "asoftclip=type=tanh:param=0.9,"
      "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,"
      "loudnorm=I=-16:TP=-1.5:LRA=7")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out + ".raw.wav", "-af", af, "-ar", "44100", "-ac", "1", out], check=True)
print("ok", out, f"{t + 0.45:.2f}s")
