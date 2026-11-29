"""Forced word alignment without a speech model: known script + waveform.

    python3 video/tools/align.py <audio> <script.txt> <out.words.json>

1. Speech chunks come from pauses (silencedetect-style RMS gate).
2. Script lines are matched to chunks by text length (monotonic DP over chunk groups).
3. Inside a chunk, word boundaries start at length-proportional guesses (syllable-weighted)
   and snap to the deepest loudness dip nearby, which is where words actually join.
Output matches ElevenLabs Scribe's words.json ({words:[{text,start,end}]}), so build scripts take either.
"""
import json, re, subprocess, sys
import numpy as np

SR, HOP = 16000, 160          # 10 ms frames


def env_db(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, dtype='<f4').astype(np.float64)
    n = len(a) // HOP
    rms = np.sqrt((a[:n * HOP].reshape(n, HOP) ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(rms)
    return np.convolve(db, np.ones(3) / 3, mode='same')


def chunks(db, thr=-40, min_sil=0.12, min_len=0.08):
    on = db > thr
    segs, i, n = [], 0, len(db)
    while i < n:
        if on[i]:
            j = i
            while j < n and on[j]: j += 1
            segs.append([i, j]); i = j
        else: i += 1
    merged = []
    for s in segs:
        if merged and (s[0] - merged[-1][1]) * HOP / SR < min_sil: merged[-1][1] = s[1]
        else: merged.append(s)
    return [(s * HOP / SR, e * HOP / SR) for s, e in merged if (e - s) * HOP / SR >= min_len]


def syl(w):
    w = re.sub(r'[^a-z]', '', w.lower())
    return max(1, len(re.findall(r'[aeiouy]+', w)) - (1 if w.endswith('e') and len(w) > 3 else 0))


# Word weights: syllable/letter-proportional, with line-final (x1.4) and comma (x1.2) lengthening.
# Tested against ElevenLabs Scribe timestamps on two Brian reads: mean word-start error ≈ 0.07 s, 90% under ≈ 0.15 s.
# (Snapping to loudness dips or spectral onsets, and a regression duration model, all measured worse.)
FIN, COMMA, WIN = 1.4, 1.2, 0


def weight(w):
    k = 0.55 + 0.75 * syl(w) + 0.03 * len(w)
    return k * (FIN if re.search(r'[.!?]$', w) else COMMA if w.endswith(',') else 1)


def align(audio, lines):
    db = env_db(audio)
    C = chunks(db)
    L = [l.split() for l in lines]
    # DP: assign each line a contiguous run of chunks; cost = mismatch of duration vs expected
    tot_w = sum(weight(w) for l in L for w in l); tot_d = sum(e - s for s, e in C)
    rate = tot_d / tot_w
    n, m = len(L), len(C)
    INF = 1e18
    best = [[INF] * (m + 1) for _ in range(n + 1)]; back = [[0] * (m + 1) for _ in range(n + 1)]
    best[0][0] = 0
    for i in range(1, n + 1):
        exp = sum(weight(w) for w in L[i - 1]) * rate
        for j in range(1, m + 1):
            for k in range(max(0, j - 4), j):
                if best[i - 1][k] >= INF: continue
                d = C[j - 1][1] - C[k][0]
                c = best[i - 1][k] + ((d - exp) / max(exp, 0.3)) ** 2 + 0.15 * (j - k - 1)
                if c < best[i][j]: best[i][j] = c; back[i][j] = k
    j = m; spans = []
    for i in range(n, 0, -1):
        k = back[i][j]; spans.append((k, j)); j = k
    spans.reverse()
    out = []
    for words, (k, j) in zip(L, spans):
        s, e = C[k][0], C[j - 1][1]
        # pauses inside the line (between its chunks) are natural word boundaries
        inner = [(C[q][1], C[q + 1][0]) for q in range(k, j - 1)]
        ws = np.array([weight(w) for w in words]); cum = np.concatenate([[0], np.cumsum(ws)]) / ws.sum()
        speech = (e - s) - sum(b - a for a, b in inner)
        def at(frac):           # map a fraction of speech time onto the real timeline, skipping inner pauses
            t = s + frac * speech
            for a, b in inner:
                if t > a: t += b - a
            return t
        bounds = [s]
        for q in range(1, len(words)):
            g = at(cum[q])
            # snap: if an inner pause is close, use its end; else the deepest dip within ±110 ms
            near = [b for a, b in inner if abs(a - g) < 0.18 or abs(b - g) < 0.18]
            if near: t = near[0]
            elif WIN <= 0: t = g
            else:
                lo, hi = int((g - WIN) * SR / HOP), int((g + WIN) * SR / HOP)
                lo = max(lo, int((bounds[-1] + 0.07) * SR / HOP)); hi = max(hi, lo + 1)
                win = db[lo:hi]
                t = (lo + int(np.argmin(win))) * HOP / SR if len(win) else g
            bounds.append(max(t, bounds[-1] + 0.07))
        bounds.append(e)
        for q, w in enumerate(words):
            out.append({'text': w, 'type': 'word', 'start': round(bounds[q], 3), 'end': round(bounds[q + 1] if q + 1 < len(words) else e, 3)})
    return out, C, spans


if __name__ == '__main__':
    audio, script, dst = sys.argv[1:4]
    lines = [l.strip() for l in open(script) if l.strip()]
    words, C, spans = align(audio, lines)
    json.dump({'words': words, 'source': 'tools/align.py'}, open(dst, 'w'), indent=0)
    for l, (k, j) in zip(lines, spans): print(f'{C[k][0]:6.2f}-{C[j-1][1]:6.2f}  [{j-k} chunk]  {l}')
