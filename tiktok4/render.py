"""TikTok Part 3 "Let him think he's right": paintings only, motion-only transitions.

Style taken from the user's reference: a hard cut on every phrase, every picture
always moving (push, pull, pan, tilt, slow roll), word-by-word captions, grain.
Added: a short settle on each cut, one consistent grade over all paintings,
a title card for the book, and a soft fade out.

  python3 -I render.py preview 0.5,3,...   -> checks/p_<t>.png
  python3 -I render.py                     -> final_4x3.mp4 (needs audio_mix.wav)
"""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1440, 1080, 30
WORDS = json.load(open(os.path.join(HERE, "vo_words.json")))
DUR = round(WORDS[-1]["end"] + 2.6, 2)
IVORY, RED = (232, 221, 201), (183, 71, 50)
FONT = os.path.join(HERE, "fonts/PlayfairDisplay-var.ttf")


def ws(i): return WORDS[i]["start"]
def we(i): return WORDS[i]["end"]
def clamp(u): return min(max(u, 0.0), 1.0)
def ease_io(u): u = clamp(u); return u * u * (3 - 2 * u)
def ease_out(u): return 1 - (1 - clamp(u)) ** 3
def glide(u):  # near-constant speed with soft ends, like a slider move
    u = clamp(u); return 0.12 * ease_io(u) + 0.88 * u


def font(size):
    f = ImageFont.truetype(FONT, size); f.set_variation_by_name("Bold"); return f


# ---------------------------------------------------------------- shots
# z: zoom (1 = cover fit) start->end, f: focus point (0..1 of image) start->end,
# r: roll in degrees start->end, ex: exposure, cut: word index the shot starts on.
SHOTS = [
    dict(img="statue",   cut=0,  z=(1.12, 1.30), f=((.50, .44), (.50, .40)), r=(0, 0),   ex=1.00, bot=1.9),
    dict(img="ring",     cut=5,  z=(1.10, 1.22), f=((.42, .40), (.56, .38)), r=(-1.2, 0.4), ex=1.00),
    dict(img="bearded",  cut=10, z=(1.22, 1.32), f=((.50, .40), (.50, .37)), r=(0, 0),   ex=1.00, bot=2.4),
    dict(img="pollice",  cut=12, z=(1.04, 1.26), f=((.50, .55), (.42, .62)), r=(0, 0),   ex=0.95, top=True),
    dict(img="socrates", cut=22, z=(1.45, 1.30), f=((.60, .42), (.55, .44)), r=(0.8, -0.4), ex=1.05),
    dict(img="crowd",    cut=25, z=(1.05, 1.18), f=((.35, .45), (.60, .45)), r=(0, 0),   ex=1.00),
    dict(img="demon",    cut=31, z=(1.10, 1.30), f=((.50, .52), (.50, .48)), r=(1.0, -1.0), ex=1.00),
    dict(img="folds",    cut=34, z=(1.25, 1.12), f=((.52, .55), (.50, .55)), r=(0, 0),   ex=0.80, bot=2.0),
    dict(img="wanderer", cut=37, z=(1.08, 1.16), f=((.50, .80), (.50, .30)), r=(0, 0),   ex=0.84, bot=1.6),
    dict(img="bocklin",  cut=42, z=(1.30, 1.55), f=((.38, .36), (.66, .22)), r=(0, 0),   ex=1.00),
    dict(img="punch",    cut=51, z=(1.06, 1.22), f=((.48, .40), (.52, .36)), r=(-0.8, 0.8), ex=1.00),
    dict(img="dyck",     cut=55, z=(1.36, 1.04), f=((.50, .40), (.50, .48)), r=(0, 0),   ex=1.05),
    dict(img="francis",  cut=59, z=(1.10, 1.24), f=((.50, .38), (.50, .30)), r=(0, 0),   ex=0.75),
    dict(img="moon",     cut=68, z=(1.04, 1.14), f=((.45, .50), (.40, .45)), r=(0, 0),   ex=1.00),
]
PRE = 0.08  # cut lands just before the first word
for k, s in enumerate(SHOTS):
    s["t0"] = 0.0 if k == 0 else ws(s["cut"]) - PRE
for k, s in enumerate(SHOTS):
    s["t1"] = SHOTS[k + 1]["t0"] if k + 1 < len(SHOTS) else DUR

_src = {}
def source(s):
    """Image pre-scaled so that zoom 1.0 covers the frame, oversampled for the max zoom."""
    key = s["img"]
    if key not in _src:
        im = Image.open(os.path.join(HERE, "images", key + ".jpg")).convert("RGB")
        cover = max(W / im.width, H / im.height)
        k = min(max(s["z"]) * 1.15, 2.6)
        size = (round(im.width * cover * k), round(im.height * cover * k))
        big = im.resize(size, Image.LANCZOS)
        if cover * k > 1.6:  # small source: recover a little edge after the upscale
            big = big.filter(ImageFilter.UnsharpMask(radius=2.2, percent=55, threshold=2))
        _src[key] = (big, k, (im.width * cover, im.height * cover))
    return _src[key]


def view(s, t):
    big, k, (cw, ch) = source(s)
    d = s["t1"] - s["t0"]; u = glide((t - s["t0"]) / d)
    age = t - s["t0"]
    settle = 1 + 0.035 * math.exp(-age / 0.11)  # small push that settles as the cut lands
    z = (s["z"][0] + (s["z"][1] - s["z"][0]) * u) * settle
    fx = s["f"][0][0] + (s["f"][1][0] - s["f"][0][0]) * u
    fy = s["f"][0][1] + (s["f"][1][1] - s["f"][0][1]) * u
    rot = math.radians(s["r"][0] + (s["r"][1] - s["r"][0]) * u)
    # keep the frame inside the picture (small allowance for the roll)
    m = abs(math.sin(rot)) * 0.5
    hx, hy = (W / 2 / z) * (1 + m), (H / 2 / z) * (1 + m)
    cx = min(max(fx * cw, hx), cw - hx); cy = min(max(fy * ch, hy), ch - hy)
    c, sn = math.cos(rot), math.sin(rot)
    a, b = k * c / z, k * sn / z
    dd, e = -k * sn / z, k * c / z
    x0, y0 = W / 2, H / 2
    coef = (a, b, k * cx - a * x0 - b * y0, dd, e, k * cy - dd * x0 - e * y0)
    return big.transform((W, H), Image.AFFINE, coef, resample=Image.BICUBIC)


# ---------------------------------------------------------------- look
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
r2 = ((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.66)) ** 2
VIG = (1 - 0.42 * np.clip(r2, 0, 1.4) ** 1.6)[..., None].astype(np.float32)
TOP = (1 - 0.55 * np.clip((H * 0.34 - yy) / (H * 0.34), 0, 1) ** 1.2)[..., None].astype(np.float32)
BOT = (1 - 0.50 * np.clip((yy - H * 0.58) / (H * 0.42), 0, 1) ** 1.4)[..., None].astype(np.float32)
rng = np.random.default_rng(7)
GRAIN = []
for _ in range(6):
    g = Image.fromarray((rng.normal(128, 40, (H // 2, W // 2))).clip(0, 255).astype(np.uint8))
    g = g.resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.6))
    GRAIN.append((np.asarray(g, np.float32) - 128) / 128)


def grade(im, s, t, i):
    a = np.asarray(im, np.float32) / 255
    lum = a @ np.array([.2126, .7152, .0722], np.float32)
    a = lum[..., None] + (a - lum[..., None]) * 0.82                # calmer colour
    a = a * s["ex"] * (1 + 0.012 * math.sin(t * 9.1) * math.sin(t * 3.3))  # breathing light
    a = np.clip(a, 0, 1); a = a * a * (3 - 2 * a) * 0.35 + a * 0.65  # gentle S-curve
    a *= np.array([1.03, 1.0, 0.94], np.float32)                     # warm
    a = a * VIG * BOT ** s.get("bot", 1.0)
    if s.get("top"): a = a * TOP
    lum = a @ np.array([.2126, .7152, .0722], np.float32)
    a += GRAIN[i % 6][..., None] * (0.045 - 0.025 * lum[..., None])
    return a


# ---------------------------------------------------------------- captions
# (first word, last word, size, red word indices, y centre, lines split before index)
GROUPS = [
    (0, 4, 92, {4}, 905, None),
    (5, 6, 66, set(), 930, None),
    (7, 9, 66, set(), 930, None),
    (10, 11, 72, {11}, 930, None),
    (12, 19, 62, {19}, 175, 17),
    (20, 21, 66, {21}, 175, None),
    (22, 24, 66, set(), 930, None),
    (25, 30, 66, {30}, 930, None),
    (31, 33, 70, {33}, 930, None),
    (34, 36, 70, {36}, 930, None),
    (37, 41, 66, {40}, 930, None),
    (42, 48, 62, set(), 905, 47),
    (49, 50, 70, {49, 50}, 930, None),
    (51, 54, 66, set(), 930, None),
    (55, 58, 86, {56, 57, 58}, 915, None),
    (59, 63, 62, set(), 930, None),
    (68, 74, 62, set(), 905, None),
    (75, 83, 60, {83}, 905, 80),
]
SHOW_TEXT = {63: "book:"}  # spoken "book," reads better as a lead-in to the title
_spr = {}
def sprite(text, size, color):
    key = (text, size, color)
    if key not in _spr:
        f = font(size); b = f.getbbox(text)
        w, h = b[2] - b[0] + 40, int(size * 1.5)
        txt = Image.new("L", (w, h)); ImageDraw.Draw(txt).text((20 - b[0], int(size * 0.2)), text, font=f, fill=255)
        sh = np.maximum(np.asarray(txt.filter(ImageFilter.GaussianBlur(size * 0.07)), np.float32),
                        np.asarray(txt.filter(ImageFilter.GaussianBlur(size * 0.30)), np.float32) * 1.6)
        sh = Image.fromarray(np.clip(sh, 0, 255).astype(np.uint8))
        rgb = np.zeros((h, w, 3), np.float32); rgb[:] = np.array(color, np.float32) / 255
        _spr[key] = (rgb, np.asarray(txt, np.float32) / 255, np.asarray(sh, np.float32) / 255, b[2] - b[0])
    return _spr[key]


def blit(a, spr, x, y, alpha):
    rgb, al, sh, _ = spr; h, w = al.shape
    x, y = int(round(x)) - 20, int(round(y))
    x0, y0 = max(x, 0), max(y, 0); x1, y1 = min(x + w, W), min(y + h, H)
    if x1 <= x0 or y1 <= y0: return
    sl = (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x)); dst = a[y0:y1, x0:x1]
    s_ = (sh[sl] * 0.80 * alpha)[..., None]; dst *= (1 - s_)
    t_ = (al[sl] * alpha)[..., None]; dst[:] = dst * (1 - t_) + rgb[sl] * t_


def group_window(gi):
    g = GROUPS[gi]; t0 = ws(g[0]) - 0.04
    nxt = ws(GROUPS[gi + 1][0]) - 0.04 if gi + 1 < len(GROUPS) else DUR
    t1 = min(nxt, we(g[1]) + 1.1)
    if g[1] == 63: t1 = ws(64) - 0.02
    return t0, t1


def captions(a, t):
    for gi, g in enumerate(GROUPS):
        t0, t1 = group_window(gi)
        if not (t0 <= t < t1): continue
        first, last, size, reds, yc, split = g
        out = clamp((t1 - t) / 0.12) if gi + 1 < len(GROUPS) else 1.0
        lines = [list(range(first, last + 1))] if split is None else [list(range(first, split)), list(range(split, last + 1))]
        gap = size * 0.28; lh = size * 1.12
        ytop = yc - lh * len(lines) / 2 - size * 0.35
        for li, idx in enumerate(lines):
            sps = [sprite(SHOW_TEXT.get(i, WORDS[i]["w"]), size, RED if i in reds else IVORY) for i in idx]
            tw = sum(s[3] for s in sps) + gap * (len(sps) - 1); x = W / 2 - tw / 2
            for i, sp in zip(idx, sps):
                u = clamp((t - ws(i) + 0.03) / 0.16)
                if u > 0: blit(a, sp, x, ytop + li * lh + 8 * (1 - ease_out(u)), ease_out(u) * out)
                x += sp[3] + gap


def title_card(a, t):
    """'How to Become / UNREADABLE' over the hooded figure."""
    t0 = ws(64) - 0.05; t1 = SHOTS[-1]["t0"]
    if not (t0 <= t < t1): return
    out = clamp((t1 - t) / 0.18)
    s1 = sprite("HOW  TO  BECOME", 46, IVORY)
    u1 = ease_out((t - t0) / 0.35)
    blit(a, s1, W / 2 - s1[3] / 2, 392 + 10 * (1 - u1), u1 * out)
    big = "UNREADABLE"; f = font(150); xs = []
    total = sum(f.getlength(ch) for ch in big) + 6 * (len(big) - 1); x = W / 2 - total / 2
    for j, ch in enumerate(big):
        sp = sprite(ch, 150, RED if 2 <= j <= 5 else IVORY)
        u = ease_out((t - ws(67) + 0.10 - j * 0.035) / 0.30)
        if u > 0: blit(a, sp, x, 455 + 14 * (1 - u), u * out)
        x += f.getlength(ch) + 6
    # thin rule under the title
    u = ease_out((t - we(67)) / 0.5)
    if u > 0:
        wdt = int(260 * u); y = 664
        a[y:y + 2, W // 2 - wdt // 2: W // 2 + wdt // 2] = a[y:y + 2, W // 2 - wdt // 2: W // 2 + wdt // 2] * (1 - 0.8 * out) + np.array(RED, np.float32) / 255 * 0.8 * out


def end_card(a, t):
    t0 = we(83) + 0.25
    if t < t0: return
    sp = sprite("geshv1.com", 40, IVORY)
    u = ease_out((t - t0) / 0.5)
    blit(a, sp, W / 2 - sp[3] / 2, 1000 + 6 * (1 - u), u * 0.9)


def frame(t, i):
    k = max(j for j, s in enumerate(SHOTS) if s["t0"] <= t)
    s = SHOTS[k]
    a = grade(view(s, t), s, t, i)
    captions(a, t); title_card(a, t); end_card(a, t)
    if t > DUR - 0.7: a *= clamp((DUR - t) / 0.7)   # fade out
    if t < 0.12: a *= clamp(t / 0.12)
    return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)


def main():
    if len(sys.argv) > 2 and sys.argv[1] == "preview":
        os.makedirs(os.path.join(HERE, "checks"), exist_ok=True)
        for ts in sys.argv[2].split(","):
            t = float(ts); Image.fromarray(frame(t, int(t * FPS))).save(os.path.join(HERE, f"checks/p_{ts}.png"))
        return
    out = os.path.join(HERE, "final_4x3.mp4"); n = int(round(DUR * FPS))
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", os.path.join(HERE, "audio_mix.wav"), "-map", "0:v", "-map", "1:a",
           "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
           "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(frame(i / FPS, i).tobytes())
        if i % 150 == 0: print(f"{i}/{n}", flush=True)
    p.stdin.close(); p.wait(); print("done", out)


if __name__ == "__main__":
    main()
