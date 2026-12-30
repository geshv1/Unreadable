"""Voice: the recorded take with its long silences tightened (no word is changed or cut).
Writes voiceover.wav and vo_words.json (word timings after the edit)."""
import json, os, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
W = json.load(open(f"{HERE}/vo_take.json"))
KEEP = {2: .42, 10: .55, 14: .16, 18: .42, 27: .42, 39: .52, 49: .46, 60: .62, 76: .56, 83: .55, 84: .62, 94: .42, 99: .60, 111: .62, 118: .44, 133: .46, 147: .66, 152: .5, 157: .62, 168: .80, 154: .50}; LATE = {154, 168}   # LATE: this word is really spoken after the silence      # wanted pauses (s) after these words; others are capped
CAP = .34
v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{HERE}/voiceover_elevenlabs.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).copy()
rms = np.sqrt(np.convolve(v ** 2, np.ones(720) / 720, "same")); th = .006
out, last, shift, res = [], 0, 0.0, []
for i, w in enumerate(W):
    res.append(dict(w=w["w"].strip(), start=round(w["start"] + shift, 3), end=round(w["end"] + shift, 3)))
    if i + 1 == len(W): break
    lo, hi = int((w["start"] + .08) * SR), int((W[i + 1]["start"] + .12) * SR); q = rms[lo:hi] < th; best = (0, 0); k = 0
    while k < len(q):                       # longest true silence between the two words
        if q[k]:
            j = k
            while j < len(q) and q[j]: j += 1
            if j - k > best[1] - best[0]: best = (k, j)
            k = j
        else: k += 1
    a, b = lo + best[0], lo + best[1]; g = (b - a) / SR; want = KEEP.get(i, min(g, CAP + .25 * max(g - CAP, 0)))
    late = i in LATE and g > .2
    if g > .2 and abs(want - g) > .02:
        c = (a + b) // 2; n = 360; d = int((want - g) * SR); res[-1]["end"] = round(min(res[-1]["end"], a / SR + shift), 3)
        if d < 0: c0, c1 = c + d // 2, c - d // 2
        else: c0 = c1 = c
        s = v[last:c0].copy(); s[-n:] *= np.linspace(1, 0, n)
        if last: s[:n] *= np.linspace(0, 1, n)
        out.append(s); last = c1; shift += (c0 - c1) / SR
        if d > 0: out.append(np.zeros(d, np.float32)); shift += d / SR
        print(f'{w["w"]:>12} gap {g:.2f} -> {want:.2f}')
    if late: res[-1]["start"] = round(b / SR + shift, 3); res[-1]["end"] = max(res[-1]["end"], res[-1]["start"] + .1)
s = v[last:].copy(); s[:360] *= np.linspace(0, 1, 360); out.append(s); v = np.concatenate(out)
json.dump(res, open(f"{HERE}/vo_words.json", "w"), indent=0)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", f"{HERE}/voiceover.wav"], input=v.tobytes(), check=True)
e = np.sqrt(np.convolve(v ** 2, np.ones(960) / 960, "same"))[::400]; np.save(f"{HERE}/cut/voice_env.npy", (e / e.max()).astype(np.float32))    # 120 Hz loudness, drives the sound line in the picture
print("len", len(v) / SR, len(res))
