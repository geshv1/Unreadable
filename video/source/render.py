#!/usr/bin/env python3
"""geshv1 — 'Unreadable' v2. Marble on oxblood. Native 4:3, 1440x1080, 30 fps."""
import sys, math, json, subprocess, functools
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS, DUR = 1440, 1080, 30, 40.0
D = '/tmp/claude-0/s/167219566492/scratchpad/'
SERIF_I = D + 'ttf/instrument-serif-latin-400-italic.ttf'
SANS = D + 'ttf/archivo-latin-500-normal.ttf'
BONE = np.array([241, 235, 226], np.float32)
MUTED = (201, 178, 170)
M = 104  # safe margin

def ease_out(x):
    x = min(max(x, 0.0), 1.0); return 1 - (1 - x) ** 3
def ease(x):
    x = min(max(x, 0.0), 1.0); return 0.5 - 0.5 * math.cos(math.pi * x)
def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

# ---------------- background: deep oxblood, soft vignette ----------------
def make_bg():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W * 0.5) / (W * 0.62)) ** 2 + ((yy - H * 0.46) / (H * 0.70)) ** 2)
    v = 1 - smooth(0.25, 1.25, r) * 0.78
    centre = np.array([66, 13, 16], np.float32)
    return centre[None, None, :] * v[..., None]
BG = make_bg()
GRAIN = np.random.default_rng(11).normal(0, 1, (10, H, W)).astype(np.float32)

# ---------------- subjects ----------------
# crop: fraction box (l, t, r, b) of the cut-out to keep; fade: fraction of height faded at the bottom
SUBJ = {
    'm248118': dict(crop=(0, 0, 1, 0.90), fade=0.22),
    'm251040': dict(crop=(0, 0, 1, 0.86), fade=0.20),
    'hd245829': dict(crop=(0, 0, 1, 0.80), fade=0.24),
    'm247990': dict(crop=(0, 0, 1, 0.90), fade=0.20),
    'p257613': dict(crop=(0, 0, 1, 1), fade=0.10),
    'm248800': dict(crop=(0, 0, 1, 0.88), fade=0.20),
    'k254608': dict(crop=(0, 0, 1, 1), fade=0.16),
    'k247001': dict(crop=(0, 0, 1, 1), fade=0.10),
    'd248802': dict(crop=(0, 0, 1, 1), fade=0.0),
    'k250678': dict(crop=(0, 0, 1, 1), fade=0.18),
    'k252932': dict(crop=(0, 0, 1, 1), fade=0.20),
    'lh242361': dict(crop=(0, 0, 1, 1), fade=0.18),
}

@functools.lru_cache(None)
def subject(name, light_from):
    """Desaturated, high-contrast marble with directional light; returns float RGBA array (cropped to bbox)."""
    im = Image.open(D + f'cut/{name}.png').convert('RGBA')
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]
    l, t, r, b = SUBJ[name]['crop']
    a = a[int(t * h):int(b * h), int(l * w):int(r * w)]
    al = a[..., 3] / 255.0
    ys, xs = np.where(al > 0.05)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    al = a[..., 3] / 255.0
    h, w = al.shape
    L = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]) / 255.0
    # normalise marble tones, then an S-curve for carved contrast
    lo, hi = np.percentile(L[al > 0.5], [2, 99.5])
    L = np.clip((L - lo) / (hi - lo), 0, 1)
    L = L ** 1.15
    L = L * L * (3 - 2 * L) * 0.65 + L * 0.35
    # side light: falls off across the form, away from the caption side
    x = np.linspace(0, 1, w)[None, :]
    g = x if light_from == 'r' else 1 - x
    light = 0.48 + 0.52 * smooth(0.0, 0.85, g)
    L = L * light
    # shadows sink into the oxblood; highlights stay bone
    shadow = np.array([30, 5, 7], np.float32)
    rgb = shadow[None, None, :] * (1 - L[..., None]) + BONE[None, None, :] * L[..., None]
    # bottom fade into darkness
    f = SUBJ[name]['fade']
    if f > 0:
        yy = np.linspace(0, 1, h)[:, None]
        al = al * (1 - smooth(1 - f, 1.0, yy))
    out = np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

# ---------------- shots ----------------
# side: where the subject sits ('r', 'l', or 'mirror'); h: subject height as fraction of frame
SHOTS = [
    (0.00, 5.40, 'm248118', 'r', 0.90),
    (5.40, 7.70, 'm251040', 'l', 0.86),
    (7.70, 10.45, 'hd245829', 'r', 0.92),
    (10.45, 12.80, 'm247990', 'l', 0.86),
    (12.80, 16.10, 'p257613', 'mirror', 0.84),
    (16.10, 17.76, 'm248800', 'r', 0.88),
    (17.76, 20.78, 'k254608', 'l', 0.92),
    (20.78, 24.30, 'k247001', 'r', 0.96),
    (24.30, 30.55, 'd248802', 'l', 0.98),
    (30.55, 31.92, 'k250678', 'r', 0.80),
    (31.92, 34.90, 'k252932', 'l', 0.88),
    (34.90, 38.30, 'lh242361', 'r', 0.90),
]

def place(img, cx, top, scale, canvas, flip=False):
    if flip:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    w, h = img.size
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    im = img.resize((nw, nh), Image.LANCZOS)
    x = round(cx - nw / 2); y = round(top)
    canvas.alpha_composite(im, (x, y)) if (0 <= x and x + nw <= W and 0 <= y and y + nh <= H) else paste_clip(canvas, im, x, y)

def paste_clip(canvas, im, x, y):
    l, t = max(0, -x), max(0, -y)
    r, b = min(im.width, W - x), min(im.height, H - y)
    if r <= l or b <= t:
        return
    canvas.alpha_composite(im.crop((l, t, r, b)), (x + l, y + t))

def draw_subject(canvas, t, shot):
    t0, t1, name, side, hf = shot
    u = (t - t0) / (t1 - t0)
    enter = ease_out((t - t0) / 0.45)
    push = 1 + 0.045 * u                      # slow push-in, ~4.5% over the shot
    light = 'l' if side == 'r' else 'r'        # light comes from the caption side
    if side == 'mirror':
        img = subject(name, 'r')
        base = (H * hf) / img.height
        s = base * push
        nw, nh = img.width * s, img.height * s
        top = H * 0.5 - nh * 0.5
        off = (1 - enter) * W * 0.22
        place(img, -nw * 0.12 + nw / 2 - off, top, s, canvas, flip=True)    # left copy faces inward
        place(img, W + nw * 0.12 - nw / 2 + off, top, s, canvas)
        return
    img = subject(name, light)
    base = min((H * hf) / img.height, (W * 0.42) / img.width)
    s = base * push
    nw, nh = img.width * s, img.height * s
    bw = img.width * base                       # settled width, before push-in
    cx = W * (0.71 if side == 'r' else 0.29)
    if side == 'r':
        cx = max(cx, W * 0.535 + bw / 2)        # never cross into the caption half
    else:
        cx = min(cx, W * 0.465 - bw / 2)
    if name == 'd248802':
        cx = W * 0.465 - bw / 2 - W * 0.06     # the disc breaks the edge a little: weight, not decoration
    top = H * 0.52 - nh * 0.5 if name not in ('k247001', 'd248802') else H * 0.5 - nh * 0.5
    off = (1 - enter) * W * 0.24 * (1 if side == 'r' else -1)
    place(img, cx + off, top, s, canvas)

# ---------------- captions ----------------
WORDS = json.load(open(D + 'words.json'))
FIX = {23.98: 24.38}  # 'Most' — onset taken from the silence boundary
WORDS = [[FIX.get(a, a), b, w.strip()] for a, b, w in WORDS]

# Pages: (t_show, t_hide, label, first_word_index, last_word_index_inclusive, zone, emphasis set)
def idx_of(t):
    return min(range(len(WORDS)), key=lambda i: abs(WORDS[i][0] - t))

PAGES = [
    (0.20, 5.22, None, 0, 13, 'l', {'loud.'}),
    (5.45, 7.55, 'ONE', 15, 17, 'r', {'reads'}),
    (7.72, 10.32, None, 18, 25, 'l', {'before'}),
    (10.48, 12.66, 'TWO', 27, 29, 'r', {'react.'}),
    (12.82, 15.98, None, 30, 39, 'c', {'snap.'}),
    (16.14, 17.62, None, 40, 45, 'l', {'give'}),
    (17.80, 20.66, 'THREE', 47, 52, 'r', {'body'}),
    (20.81, 24.20, None, 53, 62, 'l', {'stand'}),
    (24.36, 30.42, None, 63, 75, 'r', {'everything,'}),
    (30.60, 31.84, None, 76, 80, 'l', {'Don’t'}),
    (31.94, 32.72, None, 81, 82, 'r', {'Read'}),
    (32.80, 33.76, None, 83, 84, 'r', {'calm.'}),
    (33.84, 34.82, None, 85, 87, 'r', {'Back'}),
    (34.93, 37.70, None, 88, 89, 'l', {'unreadable.'}),
]
DISPLAY = {'1.': None, '2.': None, '3.': None, "Don't": 'Don’t', "doesn't": 'doesn’t', "can't": 'can’t', 'recognized': 'recognized'}

@functools.lru_cache(None)
def fnt(path, size):
    return ImageFont.truetype(path, size)

@functools.lru_cache(None)
def layout(pi):
    t_show, t_hide, label, ws, we, zone, emph = PAGES[pi]
    i0, i1 = ws, we
    words = []
    for a, b, w in WORDS[i0:i1 + 1]:
        w2 = DISPLAY.get(w, w)
        if w2 is None:
            continue
        words.append((a, w2))
    n = len(' '.join(w for _, w in words))
    size = 118 if n <= 12 else (112 if n <= 20 and pi == len(PAGES) - 1 else (80 if len(words) <= 9 else 72))
    f = fnt(SERIF_I, size)
    if zone == 'c':
        x0, x1 = W * 0.29, W * 0.71
    elif zone == 'l':
        x0, x1 = M, W * 0.465 - 40
    else:
        x0, x1 = W * 0.535 + 40, W - M
    space = f.getlength(' ')
    def wrap(maxw):
        lines, cur, cw = [], [], 0
        for a, w in words:
            ww = f.getlength(w)
            if cur and cw + space + ww > maxw:
                lines.append(cur); cur, cw = [], 0
            cur.append((a, w, ww)); cw += (space if len(cur) > 1 else 0) + ww
        lines.append(cur)
        return lines
    maxw = x1 - x0
    lines = wrap(maxw)
    # balance: narrowest measure that keeps the same number of lines (no widows)
    lo = maxw * 0.5
    while maxw - lo > 4:
        mid = (lo + maxw) / 2
        if len(wrap(mid)) == len(lines): maxw = mid
        else: lo = mid
    lines = wrap(maxw)
    lh = size * 1.10
    label_h = 64 if label else 0
    block_h = label_h + lh * len(lines)
    y = H * 0.47 - block_h / 2
    items = []
    if label:
        items.append((t_show, label, 'label', x0 if zone != 'c' else W / 2, y))
        y += label_h
    for ln in lines:
        lw = sum(w for _, _, w in ln) + space * (len(ln) - 1)
        x = x0 if zone != 'c' else W / 2 - lw / 2
        for a, w, ww in ln:
            items.append((a, w, 'word', x, y)); x += ww + space
        y += lh
    return items, size, zone

@functools.lru_cache(None)
def word_img(text, size, color, kind):
    if kind == 'label':
        f = fnt(SANS, 26); track = 10
        wdt = sum(f.getlength(c) + track for c in text) - track
        im = Image.new('L', (int(wdt) + 8, 40), 0); d = ImageDraw.Draw(im); x = 0
        for c in text:
            d.text((x, 4), c, font=f, fill=255); x += f.getlength(c) + track
    else:
        f = fnt(SERIF_I, size)
        im = Image.new('L', (int(f.getlength(text)) + size, int(size * 1.4)), 0)
        ImageDraw.Draw(im).text((size * 0.25, size * 0.05), text, font=f, fill=255)
    layer = Image.new('RGBA', im.size, color + (0,)); layer.putalpha(im)
    return layer

def draw_captions(canvas, t):
    for pi, (t_show, t_hide, label, *_rest) in enumerate(PAGES):
        if not (t_show <= t <= t_hide):
            continue
        items, size, zone = layout(pi)
        emph = PAGES[pi][6]
        out = ease((t_hide - t) / 0.18)
        for a, w, kind, x, y in items:
            ta = max(a - 0.04, t_show)
            if t < ta:
                continue
            k = ease_out((t - ta) / 0.14)
            alpha = k * out
            if kind == 'label':
                im = word_img(w, 0, (214, 150, 140), 'label')
                xx = x if zone != 'c' else x - im.width / 2
                yy = y
            else:
                col = (241, 235, 226) if w in emph else MUTED
                im = word_img(w, size, col, 'word')
                xx, yy = x - size * 0.25, y - size * 0.05 + (1 - k) * 8
            if alpha < 1:
                im = im.copy(); im.putalpha(im.getchannel('A').point(lambda v, a=alpha: int(v * a)))
            paste_clip(canvas, im, round(xx), round(yy))

def endcard(canvas, t):
    t0 = 38.30
    a1 = ease((t - t0 - 0.2) / 0.6) * (1 - ease((t - (DUR - 0.8)) / 0.7))
    a2 = ease((t - t0 - 0.7) / 0.6) * (1 - ease((t - (DUR - 0.8)) / 0.7))
    for (txt, kind, y, a) in (('GESHV1', 'brand', 474, a1), ('Calm is power.', 'tag', 534, a2)):
        if a <= 0: continue
        if kind == 'brand':
            f = fnt(SANS, 40); track = 16
            wdt = sum(f.getlength(c) + track for c in txt) - track
            im = Image.new('L', (int(wdt) + 10, 60), 0); d = ImageDraw.Draw(im); x = 0
            for c in txt:
                d.text((x, 4), c, font=f, fill=255); x += f.getlength(c) + track
            col = (241, 235, 226)
        else:
            f = fnt(SERIF_I, 52)
            im = Image.new('L', (int(f.getlength(txt)) + 30, 80), 0); ImageDraw.Draw(im).text((10, 4), txt, font=f, fill=255)
            col = (201, 178, 170)
        L = Image.new('RGBA', im.size, col + (0,)); L.putalpha(im.point(lambda v, a=a: int(v * a)))
        paste_clip(canvas, L, round(W / 2 - im.width / 2), y)

def render(t, fi):
    canvas = Image.fromarray(BG.clip(0, 255).astype(np.uint8)).convert('RGBA')
    for s in SHOTS:
        if s[0] <= t < s[1]:
            draw_subject(canvas, t, s)
            break
    draw_captions(canvas, t)
    arr = np.asarray(canvas.convert('RGB')).astype(np.float32)
    # helmet fades into darkness; background darkens to black for the sign-off (one theme, one exit)
    if t >= 37.5:
        k = ease((t - 37.5) / 0.8)
        arr *= (1 - k)
        tmp = Image.fromarray(arr.clip(0, 255).astype(np.uint8)).convert('RGBA')
        endcard(tmp, t)
        arr = np.asarray(tmp.convert('RGB')).astype(np.float32)
    if t < 0.5:
        arr *= ease(t / 0.5)
    arr += GRAIN[fi % 10][..., None] * 1.7
    return arr.clip(0, 255).astype(np.uint8)

if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        for ts in sys.argv[2:]:
            t = float(ts); Image.fromarray(render(t, 0)).save(D + f'st2/{t:05.2f}.jpg', quality=92)
    else:
        out = sys.argv[2]; n = int(DUR * FPS)
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
            '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', D + 'vo_norm.wav',
            '-filter_complex', '[1:a]apad,atrim=0:%g,afade=t=out:st=%g:d=0.8[a]' % (DUR, DUR - 0.8),
            '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19',
            '-pix_fmt', 'yuv420p', '-tune', 'film', '-movflags', '+faststart',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', out], stdin=subprocess.PIPE)
        for fi in range(n):
            ff.stdin.write(render(fi / FPS, fi).tobytes())
            if fi % 200 == 0: print(fi, '/', n, flush=True)
        ff.stdin.close(); ff.wait(); print('done')
