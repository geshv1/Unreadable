"""Voice: take A with short dramatic pauses added in the silent gaps. No word is changed.
Writes voiceover.wav and vo_words.json (word timings after the pauses)."""
import json, os, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
RAW = """Stop .24 .48|helping .64 1.04|people 1.2 1.36|who 1.48 1.6|don't 1.64 1.84|want 1.92 2|to 2.04 2.08|be 2.16 2.24|helped. 2.32 3.093|
You 3.147 3.2|pull 3.28 3.36|him 3.44 3.52|out... 3.64 4.08|he 4.16 4.24|walks 4.32 4.64|right 4.72 4.88|back 4.96 5.12|in. 5.2 5.84|
You 5.92 6|carry 6.08 6.4|him... 6.52 6.88|and 6.92 6.96|his 7.04 7.12|legs 7.2 7.52|never 7.6 7.84|get 7.92 8.08|strong. 8.32 9.04|
You 9.12 9.2|pay 9.28 9.36|for 9.44 9.52|his 9.6 9.68|mistakes... 9.76 10.64|and 10.68 10.72|he 10.8 10.96|never 11.04 11.28|learns 11.36 11.6|the 11.68 11.76|price. 11.96 12.72|
You 12.857 12.88|think 12.96 13.12|you're 13.16 13.28|doing 13.4 13.52|him 13.56 13.6|a 13.68 13.76|favor. 13.84 14.64|
But 14.72 14.8|every 14.92 15.04|time 15.16 15.28|you 15.36 15.44|catch 15.56 15.68|him... 15.8 16.24|you 16.32 16.4|teach 16.44 16.64|him 16.68 16.72|to 16.84 16.96|fall. 17.12 17.76|
And 17.88 18|slowly... 18.16 18.8|he 18.88 18.96|takes 19.08 19.2|you 19.28 19.36|down 19.48 19.6|with 19.68 19.84|him. 19.92 20.48|
Judge 20.56 20.8|the 20.88 20.96|pattern, 21.04 21.68|not 21.76 21.92|the 22 22.08|good 22.2 22.32|days. 22.52 22.96|
You 23.28 23.36|can 23.44 23.52|hold 23.6 23.76|the 23.84 23.92|light. 24.08 24.64|But 24.68 24.72|that 24.8 24.96|door... 25.04 25.68|only 25.76 26|opens 26.16 26.32|from 26.4 26.48|the 26.52 26.56|inside. 26.64 27.52|
So 27.6 27.68|let 27.76 27.92|go 28 28.16|of 28.2 28.24|the 28.32 28.4|rope. 28.48 28.96|
Not 29.28 29.44|cold. 29.52 30.32|Not 30.4 30.48|fake. 30.64 31.36|Just 31.48 31.6|in 31.64 31.68|control. 31.76 32.72|
Save 32.8 32.96|your 33.04 33.12|energy 33.2 33.52|for 33.6 33.68|fights 33.76 34|you 34.08 34.16|can 34.24 34.32|win. 34.4 35.2|
It's 35.24 35.36|all 35.44 35.52|in 35.6 35.64|the 35.68 35.76|book, 35.84 36.32|How 36.4 36.48|to 36.56 36.64|Become 36.84 37.04|Unreadable. 37.12 38.16|
And 38.2 38.24|the 38.28 38.32|free 38.4 38.56|quiz 38.64 38.88|in 38.92 38.96|my 39.08 39.2|bio 39.4 39.6|shows 39.68 39.92|you 40 40.08|who 40.16 40.24|you 40.32 40.48|are 40.6 40.72|when 40.8 40.96|no 41.04 41.12|one's 41.2 41.36|watching. 41.52 42.08"""
words = [(a, float(b), float(c)) for a, b, c in (x.split() for x in RAW.replace("\n", "").split("|"))]
PAUSE = {8: .16, 17: .12, 26: .16, 37: .22, 44: .12, 55: .22, 63: .26, 70: .20, 83: .36, 89: .80, 96: .26, 104: .32, 113: .34}
v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{HERE}/voiceover_elevenlabs.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).copy()
rms = np.sqrt(np.convolve(v ** 2, np.ones(960) / 960, "same"))
out, last, shift, res = [], 0, 0.0, []
for i, (w, a, b) in enumerate(words):
    res.append(dict(w=w, start=round(a + shift, 3), end=round(b + shift, 3)))
    if i in PAUSE:
        lo, hi = int((b - .22) * SR), int((words[i + 1][1] + .06) * SR); c = lo + int(rms[lo:hi].argmin())
        seg = v[last:c].copy(); n = 480; seg[-n:] *= np.linspace(1, 0, n)
        if last: seg[:n] *= np.linspace(0, 1, n)
        out += [seg, np.zeros(int(PAUSE[i] * SR), np.float32)]; last = c; shift += PAUSE[i]
        print(w, "cut", round(c / SR, 3), "rms", round(float(rms[c]), 5))
seg = v[last:].copy(); seg[:480] *= np.linspace(0, 1, 480); out.append(seg); v = np.concatenate(out)
json.dump(res, open(f"{HERE}/vo_words.json", "w"), indent=0)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", f"{HERE}/voiceover.wav"], input=v.tobytes(), check=True)
print("len", len(v) / SR, len(res)); print([(i, r["w"], r["start"]) for i, r in enumerate(res)])
