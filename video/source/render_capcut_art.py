#!/usr/bin/env python3
"""geshv1 — the user's CapCut caption edit, with artwork backgrounds and geshv1 highlights.
Captions = the user's own export, used as a white text matte (exact font, positions, timing).
1398x1080, 24 fps."""
import sys, json, math, subprocess, functools
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as ndi

D = '/tmp/claude-0/s/167219566492/scratchpad/'
W, H, FPS = 1398, 1080, 24
N_SRC = 840                    # frames in the CapCut export (35.0 s)
DUR = 38.6
RED = (214, 62, 74)            # site --red-soft #c4323f, lifted a touch for video
SERIF_I = D + 'ttf/instrument-serif-latin-400-italic.ttf'

def ease(x):
    x = min(max(x, 0.0), 1.0); return 0.5 - 0.5 * math.cos(math.pi * x)

# ---------------- matte ----------------
@functools.lru_cache(maxsize=8)
def matte(i):
    i = min(max(i, 1), N_SRC)
    return np.asarray(Image.open(D + f'mt/{i:04d}.png')).astype(np.float32) / 255.0

def word_boxes(m):
    b = m > 0.4
    d = ndi.binary_dilation(b, structure=np.ones((5, 15)))
    lab, n = ndi.label(d)
    out = []
    for sl in ndi.find_objects(lab):
        sub = b[sl]
        if sub.sum() < 60: continue
        ys, xs = np.where(sub)
        out.append((sl[1].start + xs.min(), sl[0].start + ys.min(), sl[1].start + xs.max(), sl[0].start + ys.max()))
    out.sort(key=lambda bb: (round(((bb[1] + bb[3]) / 2) / 40), bb[0]))
    return out

# highlight words: (text to draw, reference frame, index in reading order)
# styles: it_red = geshv1 italic, red (feelings) · it_bone = geshv1 italic, bone (the mind)
#         tint = the user's bold, in red (actions) · mark = red block behind the user's white bold (hard truths)
HL_SPEC = [('strong', 14, 1, 'tint'), ('loud', 115, 2, 'it_red'), ('reads', 163, 2, 'it_bone'),
           ('before', 216, 2, 'mark'), ('react', 292, 0, 'it_red'), ('push', 314, 1, 'tint'),
           ('poke', 336, 0, 'tint'), ('snap', 376, 2, 'it_red'), ('body', 460, 2, 'mark'),
           ('mind', 489, 0, 'it_bone'), ('stand', 564, 1, 'it_red'), ('everything', 614, 0, 'it_red'),
           ('weakness', 672, 1, 'mark'), ("don't", 741, 0, 'tint'), ('read', 770, 2, 'it_bone'),
           ('calm', 806, 1, 'it_red'), ('up', 830, 1, 'mark')]
BONE = (240, 232, 218)
MARK = (140, 19, 34)            # site --red #8c1322

def same(a, b, tol=7):
    return all(abs(a[k] - b[k]) <= tol for k in range(4))

def build_highlights():
    hl = []
    for text, ref, k, style in HL_SPEC:
        box = word_boxes(matte(ref))[k]
        frames = {}
        for direction in (-1, 1):
            f = ref
            while 1 <= f <= N_SRC:
                bs = word_boxes(matte(f))
                hit = [b for b in bs if same(b, box, 10)]
                if not hit: break
                frames[f] = hit[0]
                f += direction
        hl.append(dict(text=text, box=box, frames=frames, style=style, first=min(frames)))
    return hl

@functools.lru_cache(None)
def italic_word(text, box_h, box_w):
    """Instrument Serif Italic, sized so its ink height equals the original word's (same letters)."""
    big = 300
    f = ImageFont.truetype(SERIF_I, big)
    im = Image.new('L', (int(f.getlength(text)) + big, int(big * 1.6)), 0)
    ImageDraw.Draw(im).text((big * 0.3, big * 0.1), text, font=f, fill=255)
    im = im.filter(ImageFilter.MaxFilter(5))     # a hair more weight beside the heavy display face
    bb = im.getbbox(); im = im.crop(bb)
    s = (box_h * 1.08) / im.height
    w = im.width * s
    if w > box_w * 1.18:               # never crowd the neighbouring word
        s *= box_w * 1.18 / w
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255.0

# ---------------- spliced 'become' (the user's own glyphs) ----------------
def glyphs_from(frame, box_index, take):
    m = matte(frame)
    bx = word_boxes(m)[box_index]
    x0, y0, x1, y1 = bx
    sub = (m[y0:y1 + 1, x0:x1 + 1] > 0.35)
    lab, n = ndi.label(ndi.binary_dilation(sub, structure=np.ones((3, 1))))
    objs = sorted(ndi.find_objects(lab), key=lambda s: s[1].start)
    out = []
    for i in take:
        sl = objs[i]
        g = m[y0:y1 + 1, x0:x1 + 1][:, sl[1].start:sl[1].stop]
        out.append(g)
    return out, y1 - y0 + 1

def build_become():
    # 'because' -> b, e, c ; 'of' -> o ; 'them' -> m
    f_because = 506; f_of = 755; f_them = 758
    return None

# ---------------- backgrounds ----------------
# (t_in, t_out, file, crop0 (x,y,w), crop1, mode)
BGS = [
    (0.20, 3.46, 'david1.jpg',   (520, 260, 1500), (640, 300, 1300), 'mono'),
    (6.18, 10.38, 'thinker.jpg', (300, 950, 2600), (420, 1020, 2380), 'mono'),
    (12.74, 16.06, 'wave.jpg', (70, 190, 2300), (330, 330, 1850), 'colour'),
    (18.66, 24.26, 'perseus.jpg', (330, 380, 2200), (230, 430, 1950), 'mono'),
    (24.36, 30.46, 'ugolino.jpg', (520, 680, 2000), (650, 760, 1760), 'mono'),
    (34.92, 38.10, 'wanderer.jpg', (0, 520, 2327), (230, 560, 1860), 'colour'),
]
FADE = 0.28

@functools.lru_cache(None)
def graded(name, mode):
    im = Image.open(D + 'wk/' + name).convert('RGB')
    a = np.asarray(im).astype(np.float32) / 255.0
    L = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    if mode == 'mono':
        lo, hi = np.percentile(L, [1, 99.6])
        L = np.clip((L - lo) / (hi - lo), 0, 1)
        L = L * L * (3 - 2 * L) * 0.7 + L * 0.3          # carved contrast
        rgb = np.dstack([L, L * 0.985, L * 0.96])          # a breath of warmth
    else:
        sat = 0.55
        rgb = L[..., None] * (1 - sat) + a * sat
        lo, hi = np.percentile(L, [1, 99.6])
        rgb = np.clip((rgb - lo) / (hi - lo), 0, 1)
    return Image.fromarray((rgb * 255).clip(0, 255).astype(np.uint8))

YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = 1 - 0.55 * np.clip((np.sqrt(((XX - W / 2) / (W * 0.62)) ** 2 + ((YY - H / 2) / (H * 0.62)) ** 2) - 0.35) / 0.75, 0, 1) ** 1.6

def background(t):
    for t0, t1, name, c0, c1, mode in BGS:
        if t0 <= t < t1:
            u = ease((t - t0) / (t1 - t0))
            x, y, w = [c0[i] + (c1[i] - c0[i]) * u for i in range(3)]
            im = graded(name, mode)
            k = w / W
            fr = im.transform((W, H), Image.AFFINE, (k, 0, x, 0, k, y), resample=Image.BICUBIC)
            a = np.asarray(fr).astype(np.float32) / 255.0
            a = a * 0.30 * VIG[..., None]                    # dark enough that white type always reads
            fade = min(ease((t - t0) / FADE), ease((t1 - t) / FADE))
            return a * fade
    return np.zeros((H, W, 3), np.float32)

# ---------------- tail (after the CapCut export ends) ----------------
def tail_matte(t, become, unreadable_img):
    m = np.zeros((H, W), np.float32)
    rgb_red = np.zeros((H, W), np.float32)
    return m, rgb_red

def paste_alpha(dst, src, x, y):
    h, w = src.shape
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return
    dst[y0:y1, x0:x1] = np.maximum(dst[y0:y1, x0:x1], src[y0 - y:y1 - y, x0 - x:x1 - x])

HL = None
BECOME = None

def render(fi):
    global HL, BECOME
    t = fi / FPS
    bg = background(t)
    white = np.zeros((H, W), np.float32)
    red = np.zeros((H, W), np.float32)
    bone = np.zeros((H, W), np.float32)
    mark = np.zeros((H, W), np.float32)
    src_f = fi + 1                                  # mt/ is 1-based
    if src_f <= N_SRC:
        white = matte(src_f).copy()
        for h in HL:
            if src_f in h['frames']:
                x0, y0, x1, y1 = h['frames'][src_f]
                st = h['style']
                ys, xs = slice(max(0, y0 - 3), y1 + 4), slice(max(0, x0 - 3), x1 + 4)
                if st.startswith('it_'):
                    white[ys, xs] = 0
                    g = italic_word(h['text'], y1 - y0 + 1, x1 - x0 + 1)
                    gx = x0 + ((x1 - x0 + 1) - g.shape[1]) // 2
                    paste_alpha(red if st == 'it_red' else bone, g, gx, y0)
                elif st == 'tint':
                    red[ys, xs] = np.maximum(red[ys, xs], white[ys, xs]); white[ys, xs] = 0
                elif st == 'mark':
                    # block wipes in left to right over 4 frames, then holds
                    k = min(1.0, (src_f - h['first'] + 1) / 4)
                    px, py = 12, 8
                    bx0, bx1 = max(0, x0 - px), min(W, x1 + px + 1)
                    by0, by1 = max(0, y0 - py), min(H, y1 + py + 1)
                    mark[by0:by1, bx0:bx0 + max(1, int((bx1 - bx0) * ease(k)))] = 1.0
    else:
        tail(t, white, red)
    ink = np.maximum(np.maximum(white, red), np.maximum(bone, mark))
    if bg.max() > 0.01:   # low, soft shadow under the type, only where there is a picture
        sh = ndi.gaussian_filter(ink, 12)
        bg = bg * (1 - np.clip(sh * 0.9, 0, 0.45))[..., None]
    out = bg * (1 - mark[..., None]) + mark[..., None] * (np.array(MARK) / 255.0)
    out = out * (1 - white[..., None]) + white[..., None] * 1.0
    out = out * (1 - red[..., None]) + red[..., None] * (np.array(RED) / 255.0)
    out = out * (1 - bone[..., None]) + bone[..., None] * (np.array(BONE) / 255.0)
    # fade the whole picture out at the very end
    if t > DUR - 0.7:
        out *= ease((DUR - t) / 0.7)
    return (out * 255).clip(0, 255).astype(np.uint8)

# 'become' from the user's glyphs, 'unreadable' in the geshv1 italic, stacked centre
def make_become():
    m_because = matte(506); bx = [b for b in word_boxes(m_because)]
    return bx

def tail(t, white, red):
    b, u = BECOME
    if t >= 35.10:
        k = ease((t - 35.10) / 0.10)
        paste_alpha(white, b['img'] * k, b['x'], b['y'])
    if t >= 35.36:
        k = ease((t - 35.36) / 0.10)
        paste_alpha(red, u['img'] * k, u['x'], u['y'])

def setup():
    global HL, BECOME
    HL = build_highlights()
    # glyphs: b,e,c from 'because'; o from 'of'; m from 'them'
    spec = json.load(open(D + 'glyphs.json'))
    parts = []
    for frame, idx, gi in spec['seq']:
        g, hh = glyphs_from(frame, idx, [gi])
        parts.append(g[0])
    gap = spec['gap']
    hmax = max(p.shape[0] for p in parts)
    wsum = sum(p.shape[1] for p in parts) + gap * (len(parts) - 1)
    img = np.zeros((hmax, wsum), np.float32); x = 0
    for p in parts:
        img[hmax - p.shape[0]:, x:x + p.shape[1]] = np.maximum(img[hmax - p.shape[0]:, x:x + p.shape[1]], p)  # baseline-aligned (no descenders in 'become')
        x += p.shape[1] + gap
    xh = spec['word_h']
    u = italic_word('unreadable', int(xh * 1.0), 10 ** 6)
    yb = 250
    BECOME = (dict(img=img, x=W // 2 - img.shape[1] // 2, y=yb + (xh - hmax)),
              dict(img=u, x=W // 2 - u.shape[1] // 2, y=yb + xh + 26))

if __name__ == '__main__':
    setup()
    mode = sys.argv[1]
    if mode == 'stills':
        for ts in sys.argv[2:]:
            fi = int(round(float(ts) * FPS))
            Image.fromarray(render(fi)).save(D + f'st3/{float(ts):05.2f}.jpg', quality=92)
    else:
        out = sys.argv[2]; n = int(DUR * FPS)
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
            '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', D + 'vo_norm.wav',
            '-filter_complex', '[1:a]apad,atrim=0:%g,afade=t=out:st=%g:d=0.6[a]' % (DUR, DUR - 0.6),
            '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
            '-pix_fmt', 'yuv420p', '-tune', 'film', '-movflags', '+faststart',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', out], stdin=subprocess.PIPE)
        for fi in range(n):
            ff.stdin.write(render(fi).tobytes())
            if fi % 200 == 0: print(fi, '/', n, flush=True)
        ff.stdin.close(); ff.wait(); print('done')
