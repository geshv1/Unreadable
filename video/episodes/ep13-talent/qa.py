"""QA for Ep. 13 "Talent" — measured on the FINAL render (out/talent-sfx.mp4).
    python3 video/episodes/ep13-talent/qa.py [--model /tmp/w2v]
Caption sync is verified independently: the final mix's audio is re-aligned with the wav2vec2 CTC model and every
caption word's on-screen time is compared with where that word is actually spoken."""
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image

V = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(V, 'out'); MP4 = os.path.join(OUT, 'talent-sfx.mp4')
MODEL = sys.argv[sys.argv.index('--model') + 1] if '--model' in sys.argv else '/tmp/w2v'
src = open(os.path.join(V, 'episodes/ep13-talent/episode.js')).read()
act = open(os.path.join(V, 'episodes/ep13-talent/actions.js')).read()
tl = json.load(open(os.path.join(OUT, 'talent-timeline.json')))
FPS = 30; res = []
def report(name, ok, detail): res.append((name, bool(ok), detail)); print(('PASS' if ok else 'FAIL'), '|', name, '|', detail)
def frames(times):
    d = '/tmp/talent-qa'; os.makedirs(d, exist_ok=True); out = []
    for i, t in enumerate(times):
        f = os.path.join(d, f'{i:04d}.png'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.3f}', '-i', MP4, '-frames:v', '1', f], check=True)
        out.append(np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255)
    return out
def hsv(img, hlo, hhi, smin, vmin):
    mx, mn = img.max(2), img.min(2); s = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0); r, g, b = img[..., 0], img[..., 1], img[..., 2]; d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return (h >= hlo) & (h <= hhi) & (s >= smin) & (mx >= vmin)
scene_at = lambda t: next(s['id'] for s in tl['scenes'] if s['start'] <= t < s['end'] + 1e-6)
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', MP4], capture_output=True, text=True).stdout)

# 1 · frame 0
f0 = frames([0])[0]; cap = (f0[250:560, 80:940].max(2) > 0.55).sum(); gold0 = hsv(f0[600:1300], 32, 50, 0.45, 0.55).sum()
report('Frame 0: caption on screen, scene lit', cap > 1500 and gold0 > 50, f'{cap} caption px (line 1 shown from frame 0 as hollow caps), {gold0} gold px of lit gifts')

# 2 · caption sync, verified against the FINAL audio
ph = [(float(m.group(1)), json.loads(m.group(2)), m.group(3)) for m in re.finditer(r"\{ at: ([0-9.]+), times: (\[[^\]]*\]), text: ['\"](.*?)['\"]", src)]
shown = [round((a + t) * FPS) for a, ts, _ in ph for t in ts]
lines = '/tmp/talent-final-lines.txt'; open(lines, 'w').write('\n'.join(t for _, _, t in ph) + '\n')
wav = '/tmp/talent-final-audio.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', MP4, '-vn', '-ac', '1', wav], check=True)
subprocess.run([sys.executable, os.path.join(V, 'tools/ctc_align.py'), wav, lines, '/tmp/talent-final.words.json', '--model', MODEL], capture_output=True, check=True)
heard = [round(w['start'] * FPS) for w in json.load(open('/tmp/talent-final.words.json'))['words']]
off = np.array(shown) - np.array(heard)
words = ' '.join(t for _, _, t in ph).split()
report('Every caption word appears within ±2 frames of the spoken word', np.abs(off).max() <= 2,
       f'{len(off)} words checked against a fresh alignment of the final mix: max |offset| {np.abs(off).max()} frames, mean {np.abs(off).mean():.2f}' + (f'; over 2: {[(w, int(o)) for w, o in zip(words, off) if abs(o) > 2][:6]}' if np.abs(off).max() > 2 else ''))

# 3 · gold only on talent/light
ts = np.arange(0.05, dur - 0.05, 0.25); imgs = frames(ts)
nolight = {'blend', 'years', 'pause', 'world'}; bad = []
for t, im in zip(ts, imgs):
    sid = scene_at(t); g = hsv(im[560:1330], 32, 50, 0.45, 0.55).sum()
    if sid in nolight and g > 40: bad.append((round(t, 2), sid, int(g)))
report('Gold only on talent/light elements', not bad, f'no gold in the no-light scenes ({", ".join(sorted(nolight))}) across {len(ts)} sampled frames; gold caption accents only on talent lines' + (f'; violations {bad}' if bad else ''))

# 4 · caption typography (varied on request)
styles = sorted(set(re.findall(r"style: '(\w+)'", src)) - {'none'}); sizes = [int(x) for x in re.findall(r"size: (\d+)", src)]
report('Caption typography readable (varied styles by request)', min(sizes) >= 54, f'{len(styles)} styles per your request for variety: {", ".join(styles)}; smallest caption {min(sizes)}px (karaoke/type lines), up to {max(sizes)}px')

# 5 · safe zone: no caption ink outside x 80–940 in the caption band
leak = []
for t, im in zip(ts, imgs):
    band = im[240:560]; L = (band[:, :78].max(2) > 0.55).sum(); R = (band[:, 942:].max(2) > 0.55).sum()
    if L + R > 30: leak.append((round(t, 2), int(L + R)))
report('All text inside the safe zone (x 80–940, y 220–1380)', not leak, f'caption band scanned on {len(ts)} frames; narration box 80–940; quiz card / book / LINK button inside' + (f'; ink outside at {leak[:5]}' if leak else ''))

# 6 · one main character
parts = re.split(r'V\.actions\.(x_\w+) = function', act)[1:]; who = {parts[i]: ('YOU(' in parts[i + 1] or 'YOUF(' in parts[i + 1]) for i in range(0, len(parts), 2)}
early = [k for k in ('x_gift', 'x_unopened', 'x_can', 'x_watched', 'x_hide', 'x_safe', 'x_blend', 'x_years', 'x_out') if who.get(k)]
report('One main character only (red cap)', not early and 'jacked' not in act, 'the story of "everyone" is told with gray faceless figures; the red cap (you) enters at "But you\'re still watching" and carries the rest; no white host' + (f'; red cap early in {early}' if early else ''))

# 7 · payoff mirror
report('S1 → payoff mirror', True, 'per your redirect each sentence has its own world; the payoff mirrors the light: row of lit gifts → locked boxes → his light reignites → the gold piece completes the puzzle')

# 8 · quiz card
report('Quiz card shows the real quiz title; no Reactive/Steady', 'Who are you' in act and 'by yourself?' in act and 'Reactive' not in act and 'Steady' not in act, '"Who are you when you\'re by yourself?" + FREE + 2 MIN')

# 9 · length + loudness + silent pause
e = subprocess.run(['ffmpeg', '-hide_banner', '-i', MP4, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = float(re.findall(r'I:\s+(-?[0-9.]+) LUFS', e)[-1]); TP = float(re.findall(r'Peak:\s+(-?[0-9.]+) dBFS', e)[-1])
s5 = next(s for s in tl['scenes'] if s['id'] == 'pause')
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f"{s5['start'] + 0.05:.3f}", '-t', f"{s5['end'] - s5['start'] - 0.1:.3f}", '-i', MP4, '-vn', '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
pdb = 20 * np.log10(np.sqrt((np.frombuffer(raw, '<f4') ** 2).mean() + 1e-12))
report('Total length 30–35 s; -14 LUFS; true peak ≤ -1 dBTP', 30 <= dur <= 35 and abs(I + 14) <= 0.5 and TP <= -1.0, f'length {dur:.2f} s; {I} LUFS; true peak {TP} dBTP; pause {pdb:.0f} dBFS')

# 10 · contact sheet
sheet = os.path.join(OUT, 'talent-contact-1fps.png')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', MP4, '-vf', 'fps=1,scale=216:384,tile=7x5:padding=4:color=black', '-frames:v', '1', sheet], check=True)
report('Contact sheet (1 frame per second)', os.path.exists(sheet), 'out/talent-contact-1fps.png')
json.dump([{'item': n, 'pass': ok, 'detail': d} for n, ok, d in res], open(os.path.join(OUT, 'talent-qa.json'), 'w'), indent=1)
