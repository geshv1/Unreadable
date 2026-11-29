"""Storyboard: one still per scene at its key moment + a contact sheet → video/out/storyboard/.
    python3 video/episodes/ep13-talent/storyboard.py"""
import json, re, os, glob, shutil, subprocess
from PIL import Image, ImageDraw, ImageFont
V = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
src = open(os.path.join(V, 'episodes/ep13-talent/episode.js')).read()
ph = [(float(m.group(1)), json.loads(m.group(2))) for m in re.finditer(r"\{ at: ([0-9.]+), times: (\[[^\]]*\])", src)]
w = lambda p, i: ph[p][0] + ph[p][1][i]
subprocess.run(['node', os.path.join(V, 'render.cjs'), 'ep13-talent', '--timeline'], check=True, capture_output=True)
S = {s['id']: s for s in json.load(open(os.path.join(V, 'out/talent-timeline.json')))['scenes']}
mid = lambda k: (S[k]['start'] + S[k]['end']) / 2
picks = [('00-frame0', 0), ('01-S1-gift', w(1, 1) + 0.55), ('02-S2-scared', w(3, 8) - 0.1), ('03-S3a-hide', S['s3a-hide']['end'] - 0.1), ('04-S3b-safe', S['s3b-safe']['end'] - 0.1),
         ('05-S3c-blend', mid('s3c-blend')), ('06-S4-years', w(8, 4) - 0.15), ('07-S5-pause', mid('s5-pause')), ('08-S6-watching', mid('s6-watching')), ('09-S7-burning', w(10, 5) + 0.25),
         ('10-S8-know', w(11, 2) + 0.1), ('11-S9-show', w(14, 0) + 0.25), ('12-S10-missing', w(16, 2) + 0.6), ('13-S11-quiz', w(20, 0) + 0.4)]
for f in glob.glob(os.path.join(V, 'out/still-*.png')): os.remove(f)
subprocess.run(['node', os.path.join(V, 'render.cjs'), 'ep13-talent', '--stills', ','.join(f'{t:.3f}' for _, t in picks)], check=True, capture_output=True)
byf = {int(os.path.basename(f)[6:10]): f for f in glob.glob(os.path.join(V, 'out/still-*.png'))}
out = os.path.join(V, 'out/storyboard'); os.makedirs(out, exist_ok=True)
for f in glob.glob(os.path.join(out, '*.png')): os.remove(f)
items = []
for name, t in picks:
    fr = min(byf, key=lambda k: abs(k - round(t * 30))); dst = os.path.join(out, f'{name}.png'); shutil.copy(byf[fr], dst); items.append((name, t, dst))
for f in byf.values(): os.remove(f)
cols, tw, th = 7, 300, 533
sheet = Image.new('RGB', (cols * tw, 2 * (th + 40)), '#000'); d = ImageDraw.Draw(sheet)
font = ImageFont.truetype(os.path.join(V, 'fonts/Archivo-VF.ttf'), 20)
for i, (name, t, p) in enumerate(items):
    x, y = (i % cols) * tw, (i // cols) * (th + 40); sheet.paste(Image.open(p).resize((tw, th)), (x, y + 40)); d.text((x + 8, y + 10), f'{name}  {t:.2f}s', fill='#fff', font=font)
sheet.save(os.path.join(out, 'contact-sheet.png')); print('storyboard:', len(items), 'stills + contact-sheet.png')
