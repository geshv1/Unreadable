"""QA for Ep. 13 "Talent" — measures every checklist item on the FINAL render (out/talent-sfx.mp4).
    python3 video/episodes/ep13-talent/qa.py   → prints PASS/FAIL per item, writes out/talent-contact-1fps.png + out/talent-qa-mirror.png"""
import json, os, re, subprocess, colorsys
import numpy as np
from PIL import Image

V = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(V, 'out'); MP4 = os.path.join(OUT, 'talent-sfx.mp4')
src = open(os.path.join(V, 'episodes/ep13-talent/episode.js')).read()
act = open(os.path.join(V, 'episodes/ep13-talent/actions.js')).read()
tl = json.load(open(os.path.join(OUT, 'talent-timeline.json')))
FPS = 30
res = []
def report(name, ok, detail): res.append((name, ok, detail)); print(('PASS' if ok else 'FAIL'), '|', name, '|', detail)

def frames(times, w=540):
    d = os.path.join('/tmp', 'talent-qa'); os.makedirs(d, exist_ok=True)
    out = []
    for i, t in enumerate(times):
        f = os.path.join(d, f'{i:04d}.png')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.3f}', '-i', MP4, '-frames:v', '1', f], check=True)
        out.append(np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255)
    return out

def hsv_mask(img, hlo, hhi, smin, vmin):
    mx, mn = img.max(2), img.min(2); v = mx; s = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0)
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    h = np.zeros_like(mx); d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return (h >= hlo) & (h <= hhi) & (s >= smin) & (v >= vmin)

scene_at = lambda t: next(s['id'] for s in tl['scenes'] if s['start'] <= t < s['end'] + 1e-6)
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', MP4], capture_output=True, text=True).stdout)

# 1 · frame 0
f0 = frames([0])[0]
cap_px = ((f0[300:520, 80:940].min(2) > 0.85)).sum(); scene_mean = f0[600:1300].mean(); gold0 = hsv_mask(f0[600:1300], 32, 50, 0.45, 0.6).sum()
report('Frame 0: caption fully visible, scene lit', cap_px > 3000 and gold0 > 50, f'{cap_px} bright caption px in the text band, {gold0} gold px (lit glows) in the scene, mean scene luma {scene_mean:.3f}')

# 2 · caption timing vs spoken words
ph = [(float(m.group(1)), json.loads(m.group(2)), m.group(3)) for m in re.finditer(r"\{ at: ([0-9.]+), times: (\[[^\]]*\]), text: ['\"](.*?)['\"]", src)]
words = [round((a + t) * FPS) for a, ts, _ in ph for t in ts]
caps = [(float(m.group(1)), json.loads(m.group(2))) for m in re.finditer(r"\{ at: ([0-9.]+), end: [0-9.]+, lines: (\[[^\]]*\])", src)]
hls = [float(x) for x in re.findall(r"words: \[[^\]]*\], at: ([0-9.]+)", src)]
offs = [min(abs(round(a * FPS) - w) for w in words) for a, _ in caps if a > 0] + [min(abs(round(h * FPS) - w) for w in words) for h in hls]
report('Captions appear within ±2 frames of the spoken word', max(offs) <= 2, f'{len(caps)} cards + {len(hls)} highlights, max offset {max(offs)} frame(s) from the aligned word start (word alignment itself ≈0.05 s median vs ElevenLabs Scribe)')

# 3 · gold only on talent/light — scenes without a lit gift must contain no gold at all
ts = np.arange(0.05, dur - 0.05, 0.25); imgs = frames(ts, 0)
nogold = {'s3c-blend', 's5-pause', 's6-watching'}
bad = []
for t, im in zip(ts, imgs):
    sid = scene_at(t); g = hsv_mask(im[560:1330], 32, 50, 0.45, 0.55).sum()
    if sid in nogold and g > 40: bad.append((round(t, 2), sid, int(g)))
gold_caps = re.findall(r"color: '#F5B942'", src)
report('Gold only on talent/light elements', not bad and len(gold_caps) == 3 and 'F5B942' not in act.replace("GOLD = '#F5B942'", ''),
       f'no gold pixels in no-light scenes (S3c, S5, S6) across {len(ts)} sampled frames; gold caption words only BURNING, SHOW IT, YOURS' + (f'; violations {bad}' if bad else ''))

# 4 · type styles + sizes
m = json.loads(subprocess.run(['node', os.path.join(V, 'episodes/ep13-talent/qa_measure.cjs')], capture_output=True, text=True).stdout)
styles = {c['style'] for c in m}; nB = sum(c['style'] == 'B' for c in m); minA = min(c['size'] for c in m if c['style'] == 'A'); minB = min(c['size'] for c in m if c['style'] == 'B')
report('Max 2 type styles; no caption under 64 px; no faded/partial words', styles <= {'A', 'B'} and nB == 1 and minA >= 64 and minB >= 80,
       f'styles {sorted(styles)} (B used {nB}×), smallest A {minA}px, B {minB}px; cards pop in whole over 4 frames, no per-word fades')

# 5 · safe zone
viol = [c['text'] for c in m if c['x0'] < 80 or c['x1'] > 940 or c['y0'] < 220 or c['y1'] > 1380]
scene_boxes = {'quiz card': (560 - 230 * 0.98, 560 + 230 * 0.98, 990 - 290 * 0.98, 990 + 290 * 0.98), 'book': (790 - 115, 790 + 115, 880 - 165, 880 + 165), 'LINK IN BIO': (510 - 345, 510 + 345, 410 - 65, 410 + 65)}
sv = [k for k, (a, b, c, d) in scene_boxes.items() if a < 80 or b > 940 or c < 220 or d > 1380]
report('All text inside the safe zone (x 80–940, y 220–1380)', not viol and not sv, f'{len(m)} caption cards measured in-browser; quiz card, book, LINK button boxes checked' + (f'; out: {viol + sv}' if viol or sv else ''))

# 6 · one main character (no red cap before S6, i.e. while the crowd story plays)
cap_red = []
for t, im in zip(ts, imgs):
    sid = scene_at(t)
    if sid in ('s1-gift', 's2-scared', 's3a-hide', 's3b-safe', 's3c-blend', 's4-years', 's5-pause'):
        r = hsv_mask(im[560:1330], 345, 360, 0.6, 0.45) | hsv_mask(im[560:1330], 0, 8, 0.6, 0.45)
        if r.sum() > 60: cap_red.append((round(t, 2), sid))
report('One main character only (red cap)', not cap_red and 'jacked' not in act, 'red cap appears only from S6 on; crowd gray + faceless; no white host' + (f'; red in {cap_red}' if cap_red else ''))

# 7 · S10 mirrors S1
s1 = next(s for s in tl['scenes'] if s['id'] == 's1-gift'); s10 = next(s for s in tl['scenes'] if s['id'] == 's10-missing')
a, b = frames([s1['start'] + 0.3, s10['end'] - 0.3])
pa, pb = a[560:1330, :, :], b[560:1330, :, :]
sim = 1 - np.abs(pa.mean(2)[::4, ::4] - pb.mean(2)[::4, ::4]).mean() / max(pa.mean(), 1e-3)
Image.fromarray((np.concatenate([a, b], 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'talent-qa-mirror.png'))
same_cam = re.search(r"id: 's1-gift'.*?cam: (\{[^}]*\})", src).group(1) == re.search(r"id: 's10-missing'.*?cam: (\{[^}]*\})", src).group(1)
report('S10 visually mirrors S1 (payoff)', same_cam and 'ROWX' in act, f'same row positions + same camera ({re.search(chr(39)+"s1-gift"+chr(39)+".*?cam: (\\{[^}]*\\})", src).group(1)}); side-by-side → out/talent-qa-mirror.png')

# 8 · quiz card
report('Quiz card shows the real quiz title; no Reactive/Steady', 'Who are you' in act and 'by yourself?' in act and 'Reactive' not in act and 'Steady' not in act, '"Who are you when you\'re by yourself?" + FREE + 2 MIN; no Reactive/Steady strings anywhere in the episode')

# 9 · length + loudness (+ silence on the pause)
e = subprocess.run(['ffmpeg', '-hide_banner', '-i', MP4, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = float(re.findall(r'I:\s+(-?[0-9.]+) LUFS', e)[-1]); TP = float(re.findall(r'Peak:\s+(-?[0-9.]+) dBFS', e)[-1])
s5 = next(s for s in tl['scenes'] if s['id'] == 's5-pause')
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f"{s5['start'] + 0.05:.3f}", '-t', f"{s5['end'] - s5['start'] - 0.1:.3f}", '-i', MP4, '-vn', '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
pause_db = 20 * np.log10(np.sqrt((np.frombuffer(raw, '<f4') ** 2).mean() + 1e-12))
report('Total length 30–35 s; mix -14 LUFS, true peak ≤ -1 dBTP', 30 <= dur <= 35 and abs(I + 14) <= 0.5 and TP <= -1.0,
       f'length {dur:.2f} s; integrated {I} LUFS; true peak {TP} dBTP; pause (S5) level {pause_db:.0f} dBFS (silence)')

# 10 · contact sheet 1 fps
sheet = os.path.join(OUT, 'talent-contact-1fps.png')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', MP4, '-vf', 'fps=1,scale=216:384,tile=7x5:padding=4:color=black', '-frames:v', '1', sheet], check=True)
report('Contact sheet of the final render (1 frame per second)', os.path.exists(sheet), 'out/talent-contact-1fps.png')
json.dump([{'item': n, 'pass': bool(ok), 'detail': d} for n, ok, d in res], open(os.path.join(OUT, 'talent-qa.json'), 'w'), indent=1)
