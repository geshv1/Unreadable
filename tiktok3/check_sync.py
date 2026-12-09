"""Sync check: voice offset in the final file, and every caption word shown when it is spoken."""
import os, sys, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, render as R
from scipy.signal import correlate, butter, sosfilt
def rd(f): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vn", "-ac", "1", "-ar", "8000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
a, b = rd("voiceover.mp3"), rd("final_tiktok_4x3.mp4"); n = min(len(a), len(b)); s = butter(4, [300, 3000], "band", fs=8000, output="sos")
a, b = sosfilt(s, a[:n]), sosfilt(s, b[:n]); c = correlate(b, a, mode="full", method="fft")
print(f"voice offset in final file: {(np.argmax(c) - (n - 1)) / 8000:+.4f} s")
used, bad = set(), 0
for i, g in enumerate(R.G):
    for l in g["lines"]:
        for wd in l:
            used.add(wd[1]); w = R.VW[wd[1]]; shown = w["start"] - 0.07
            if not (g["start"] - 1e-6 <= shown and w["end"] <= g["end"] + 0.07 + 1e-6): bad += 1; print("word outside its caption window:", wd[0])
    if i and R.G[i - 1]["end"] > g["start"] + 1e-6: bad += 1; print("overlap:", i)
missing = set(range(len(R.VW))) - used - {18, 59, 66}    # "-thinker", "-minute": shown inside the whole word
print("spoken words without caption:", [R.VW[i]["word"] for i in sorted(missing)] or "none")
print("each word appears 0.07 s before it is spoken (2 frames); all inside their caption:", "OK" if not bad else f"{bad} problems")
