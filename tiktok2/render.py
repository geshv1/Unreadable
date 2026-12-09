"""Render the 4:3 TikTok edit "Which one are you?" (1440x1080, 30 fps).

usage: python render.py [preview t1,t2,...]   (preview writes stills to checks/ instead of a video)
Needs: vo_words.json (word timings of voiceover.mp3), images/, fonts/Fraunces.ttf, audio_mix.wav (from sound.py)
"""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W, H, FPS, DUR = 1440, 1080, 30, 27.9
IVORY, CRIMSON = (243, 238, 227), (222, 58, 50)
FONT = "fonts/Fraunces.ttf"
VW = json.load(open("vo_words.json"))

def font(size):
    f = ImageFont.truetype(FONT, size); f.set_variation_by_axes([144, 900, 0, 1]); return f
def ease_io(u): return 0.5 - 0.5 * math.cos(math.pi * min(max(u, 0), 1))
def ease_out(u): u = min(max(u, 0), 1); return 1 - (1 - u) ** 3
def ease_in(u): u = min(max(u, 0), 1); return u ** 2.2

# ---------------- shots ----------------
# img, crop box (x0,y0,x1,y1 normalised), t0, t1, zoom from/to, focal from/to, easing, extras
S = [
 dict(img="guilt_bound", box=(0, .06, 1, .94), t0=2.30, t1=3.60, z=(1.05, 1.16), f=((.34, .55), (.30, .56)), fade_in=.16),
 dict(img="guilt_bound", box=(0, .06, 1, .94), t0=3.60, t1=4.42, z=(1.80, 1.92), f=((.21, .58), (.21, .58)), flash=(3.62, "w"), ease="out"),
 dict(img="guilt_folds", box=(.15, .17, .85, .82), t0=4.42, t1=6.62, z=(1.0, 1.14), f=((.55, .50), (.63, .62)), ease="out", sink=5.62),
 dict(img="over_stairs", box=(.03, .25, .97, .78), t0=6.62, t1=7.95, z=(1.02, 1.16), f=((.5, .35), (.5, .65))),
 dict(img="over_doubt", box=(0, 0, 1, 1), t0=7.95, t1=8.75, z=(1.45, 1.55), f=((.47, .40), (.47, .40)), flash=(7.98, "w"), ease="out"),
 dict(img="over_sure", box=(0, 0, 1, .91), t0=8.75, t1=11.55, z=(1.05, 1.26), f=((.47, .42), (.47, .36)), freeze=10.58),
 dict(img="hot_volcano", box=(0, 0, 1, 1), t0=11.55, t1=12.60, z=(1.04, 1.18), f=((.35, .55), (.30, .60)), rumble=3, ease="in"),
 dict(img="hot_fight", box=(0, 0, 1, 1), t0=12.60, t1=14.70, z=(1.08, 1.20), f=((.50, .45), (.52, .48)), punch=(13.74, 1.28), shake=13.74, flash=(13.76, "r")),
 dict(img="dream_moon", box=(0, 0, 1, 1), t0=14.70, t1=15.78, z=(1.0, 1.09), f=((.42, .40), (.40, .32)), glow=True),
 dict(img="dream_hype", box=(0, .05, 1, .73), t0=15.78, t1=16.48, z=(1.22, 1.04), f=((.6, .35), (.5, .45)), flash=(15.80, "w"), ease="out", glow=True),
 dict(img="dream_wave", box=(0, 0, 1, 1), t0=16.48, t1=18.18, z=(1.0, 1.28), f=((.50, .55), (.43, .74)), ease="in", shake=17.22),
 dict(img="crowd_bull", box=(0, 0, 1, 1), t0=18.18, t1=19.14, z=(1.0, 1.10), f=((.5, .5), (.52, .55))),
 dict(img="crowd_bull", box=(0, 0, 1, 1), t0=19.14, t1=20.70, z=(1.85, 2.10), f=((.53, .58), (.55, .62)), shake=19.96, flash=(19.98, "r"), ease="out"),
 dict(img="end_wanderer", box=(0, .17, 1, .755), t0=24.70, t1=DUR, z=(1.0, 1.12), f=((.5, .45), (.5, .40)), fade_out=(27.15, 27.75)),
]
GRID = dict(t0=22.05, t1=24.70, tiles=[("guilt_folds", (.15, .17, .85, .82), (.66, .62), "the nice guy"),
                                        ("over_sure", (0, 0, 1, .91), (.47, .36), "the overthinker"),
                                        ("hot_fight", (0, 0, 1, 1), (.52, .47), "the hothead"),
                                        ("dream_moon", (0, 0, 1, 1), (.42, .40), "the dreamer")])

def grade(im, glow=False):
    a = np.asarray(im.convert("RGB"), np.float32) / 255
    l = a @ np.array([.299, .587, .114], np.float32)
    a = l[..., None] + (a - l[..., None]) * 0.78                                  # desaturate a little
    a = np.clip((a - 0.5) * 1.10 + 0.5, 0, 1)                                     # contrast
    a *= np.array([1.04, 0.99, 0.92], np.float32)                                 # warm: bronze / ivory
    m = float((a @ np.array([.299, .587, .114], np.float32)).mean())
    a *= np.clip(0.34 / max(m, 1e-3), 0.55, 1.15)                                  # same exposure for every shot
    if glow:                                                                      # dreamy bloom
        b = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(25)), np.float32) / 255
        a = 1 - (1 - a) * (1 - b * 0.35)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))

CACHE = {}
def source(name, box, zmax, size=(W, H)):
    key = (name, box, zmax, size)
    if key not in CACHE:
        im = Image.open(f"images/{name}.jpg").convert("RGB")
        x0, y0, x1, y1 = box; im = im.crop((int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height)))
        s = max(size[0] * zmax / im.width, size[1] * zmax / im.height)
        if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        CACHE[key] = (grade(im, glow=any(sh.get("glow") for sh in S if sh["img"] == name)), size)
    return CACHE[key][0]

def view(src, z, fx, fy, size=(W, H), dx=0, dy=0):
    """crop a window showing 1/z of the cover area, centred on focal point, then resize with filtering"""
    cs = min(src.width / size[0], src.height / size[1])       # source px per output px at zoom 1
    w, h = size[0] * cs / z, size[1] * cs / z
    cx = min(max(fx * src.width + dx * cs / z, w / 2), src.width - w / 2)
    cy = min(max(fy * src.height + dy * cs / z, h / 2), src.height - h / 2)
    return src.resize(size, Image.BICUBIC, box=(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), reducing_gap=2.0)

def shake_at(t, t0, amp=16):
    a = t - t0
    if a < 0 or a > 0.35: return 0, 0
    k = amp * (1 - a / 0.35) ** 2
    return k * math.sin(a * 97), k * math.cos(a * 71)

def shot_frame(sh, t):
    z0, z1 = sh["z"]; (fx0, fy0), (fx1, fy1) = sh["f"]
    tm = min(t, sh["freeze"]) if "freeze" in sh else t
    u = (tm - sh["t0"]) / (sh["t1"] - sh["t0"])
    e = {"out": ease_out, "in": ease_in}.get(sh.get("ease"), ease_io)(u)
    z = z0 + (z1 - z0) * e; fx = fx0 + (fx1 - fx0) * e; fy = fy0 + (fy1 - fy0) * e
    if "punch" in sh and t >= sh["punch"][0]:
        z *= 1 + (sh["punch"][1] - 1) * ease_out((t - sh["punch"][0]) / 0.10)
    dx = dy = 0
    if "shake" in sh: dx, dy = shake_at(t, sh["shake"])
    if sh.get("rumble"): dx += sh["rumble"] * math.sin(t * 53); dy += sh["rumble"] * math.cos(t * 61)
    if "sink" in sh and t > sh["sink"]: dy -= 40 * ease_out((t - sh["sink"]) / 0.8)
    zmax = max(z0, z1) * (sh["punch"][1] if "punch" in sh else 1) * 1.02
    a = np.asarray(view(source(sh["img"], sh["box"], zmax), z, fx, fy, dx=dx, dy=dy), np.float32) / 255
    if "freeze" in sh and t > sh["freeze"]:                 # "And he stops." -> motion stops, colour drains
        k = ease_out((t - sh["freeze"]) / 0.45)
        l = (a @ np.array([.299, .587, .114], np.float32))[..., None]
        a = (a * (1 - k) + l * k) * (1 - 0.18 * k)
    if "fade_in" in sh: a *= min(1, (t - sh["t0"]) / sh["fade_in"])
    if "fade_out" in sh: a *= 1 - ease_io((t - sh["fade_out"][0]) / (sh["fade_out"][1] - sh["fade_out"][0]))
    if "flash" in sh and t >= sh["flash"][0]:
        k = max(0, 1 - (t - sh["flash"][0]) / 0.17) ** 1.5 * (0.55 if sh["flash"][1] == "w" else 0.45)
        c = np.array([1, .97, .9] if sh["flash"][1] == "w" else [c / 255 for c in CRIMSON], np.float32)
        a = a * (1 - k) + c * k
    return a

TW, TH, GAP = 560, 300, 22
def grid_frame(t):
    g = GRID; a = np.zeros((H, W, 3), np.float32)
    x0 = (W - 2 * TW - GAP) // 2; y0 = 52
    for i, (name, box, (fx, fy), label) in enumerate(g["tiles"]):
        ts = g["t0"] + i * 0.09; age = t - ts
        if age < 0: continue
        z = 1.25 + 0.10 * ease_io((t - g["t0"]) / (g["t1"] - g["t0"]))
        tile = np.asarray(view(source(name, box, 1.45, (TW, TH)), z, fx, fy, size=(TW, TH)), np.float32) / 255
        k = ease_out(age / 0.22); tile = tile * k
        x = x0 + (i % 2) * (TW + GAP); y = y0 + (i // 2) * (TH + GAP) + int(24 * (1 - k))
        a[y:y + TH, x:x + TW] = tile
        if age > 0.05: a = paste(a, label_sprite(label), x + 20, y + TH - 62, min(1, (age - 0.05) / 0.15))
    if t > 23.04:                                            # "quiz." accent: thin crimson frame around the grid
        k = min(1, (t - 23.04) / 0.2)
        c = np.array(CRIMSON, np.float32) / 255
        for (yy, xx, hh, ww) in [(y0 - 8, x0 - 8, 3, 2 * TW + GAP + 16), (y0 + 2 * TH + GAP + 5, x0 - 8, 3, 2 * TW + GAP + 16),
                                 (y0 - 8, x0 - 8, 2 * TH + GAP + 16, 3), (y0 - 8, x0 + 2 * TW + GAP + 5, 2 * TH + GAP + 16, 3)]:
            a[yy:yy + hh, xx:xx + ww] = a[yy:yy + hh, xx:xx + ww] * (1 - k) + c * k
    return a

# ---------------- captions ----------------
# (display word, voice word index, style) ; style k = crimson keyword, K = big crimson keyword
G = [
 dict(lines=[[("every", 0), ("man", 1)], [("has", 2), ("a", 3), ("button.", 4, "k")]], y=540, size=118),
 dict(lines=[[("the", 5), ("nice", 6), ("guy?", 7)]]),
 dict(lines=[[("guilt.", 8, "K")]]),
 dict(lines=[[("one", 9), ("sigh", 10)], [("and", 11), ("he", 12), ("folds.", 13, "k")]]),
 dict(lines=[[("the", 14), ("overthinker?", 15)]]),
 dict(lines=[[("doubt.", 16, "K")]]),
 dict(lines=[[("one,", 17)], [("are", 18), ("you", 19), ("sure?", 20)]]),
 dict(lines=[[("and", 21), ("he", 22), ("stops.", 23, "k")]]),
 dict(lines=[[("the", 24), ("hothead?", 25)]]),
 dict(lines=[[("one", 26), ("comment", 27)], [("and", 28), ("he", 29), ("bites.", 30, "k")]]),
 dict(lines=[[("the", 31), ("dreamer?", 32)]]),
 dict(lines=[[("hype.", 33, "K")]]),
 dict(lines=[[("every", 34), ("shortcut", 35)], [("gets", 36), ("him.", 37, "k")]]),
 dict(lines=[[("people", 38), ("see", 39), ("it,", 40)], [("then", 41), ("they", 42), ("press", 43, "k"), ("it.", 44)]], end=20.70),
 dict(lines=[[("so", 45), ("which", 46), ("one", 47)], [("are", 48), ("you?", 49, "k")]], y=540, size=140),
 dict(lines=[[("take", 50), ("the", 51), ("free", 52)], [("2-minute", 53), ("quiz.", 55)]], y=850, size=92),
 dict(lines=[[("link", 56), ("in", 57), ("bio.", 58)]], y=845, size=86, pill=True),
 dict(lines=[[("find", 59), ("your", 60), ("button", 61, "k")], [("before", 62), ("someone", 63)], [("else", 64), ("does.", 65)]], y=780, size=104, end=27.6),
]
for i, g in enumerate(G):
    ws = [w for l in g["lines"] for w in l]
    g["start"] = VW[ws[0][1]]["start"] - 0.07
    last = VW[ws[-1][1]]["end"]
    nxt = VW[G[i + 1]["lines"][0][0][1]]["start"] - 0.07 if i + 1 < len(G) else DUR
    g.setdefault("end", nxt if nxt - last < 0.75 else last + 0.45)

SPR = {}
def word_sprite(text, size, color):
    key = (text, size, color)
    if key not in SPR:
        f = font(size); l, tp, r, b = f.getbbox(text, anchor="ls"); pad = int(size * 0.45)
        w, h = r - l + 2 * pad, b - tp + 2 * pad
        m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).text((pad - l, pad - tp), text, font=f, fill=255, anchor="ls")
        sh = np.minimum(1, np.asarray(m.filter(ImageFilter.MaxFilter(2 * int(size * 0.04) + 1)).filter(ImageFilter.GaussianBlur(size * 0.16)), np.float32) / 255 * 1.1) * 0.9
        sh2 = np.asarray(m.filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
        sh2 = np.maximum(np.roll(sh2, 4, axis=0) * 0.9, np.asarray(m.filter(ImageFilter.MaxFilter(2 * int(size * 0.03) + 1)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255 * 0.85)
        ta = np.asarray(m, np.float32) / 255
        alpha = 1 - (1 - ta) * (1 - np.maximum(sh, sh2))
        rgb = np.zeros((h, w, 3), np.float32) + np.array(color, np.float32) / 255 * (ta / np.maximum(alpha, 1e-4))[..., None]
        SPR[key] = (np.dstack([rgb, alpha]), pad, -l, pad - tp, r - l, f)
    return SPR[key]

def label_sprite(text):
    return word_sprite(text, 40, IVORY)[0]

def paste(a, spr, x, y, alpha=1.0, scale=1.0):
    if scale != 1.0:
        h, w = spr.shape[:2]; nw, nh = max(1, int(w * scale)), max(1, int(h * scale))
        im = Image.fromarray((spr * 255).astype(np.uint8), "RGBA").resize((nw, nh), Image.BICUBIC)
        spr = np.asarray(im, np.float32) / 255; x -= (nw - w) // 2; y -= (nh - h) // 2
    h, w = spr.shape[:2]; x, y = int(x), int(y)
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x1 <= x0 or y1 <= y0: return a
    s = spr[y0 - y:y1 - y, x0 - x:x1 - x]; k = s[..., 3:4] * alpha
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - k) + s[..., :3] * k
    return a

def layout(g):
    if "lay" in g: return g["lay"]
    base = g.get("size", 108); out = []; lh = []
    for line in g["lines"]:
        items = []
        for wd in line:
            st = wd[2] if len(wd) > 2 else ""
            size = int(base * 1.55) if st == "K" else base
            spr, pad, ox, bl, adv, f = word_sprite(wd[0], size, CRIMSON if st else IVORY)
            items.append((wd, spr, pad, bl, adv, size))
        space = base * 0.26
        lw = sum(i[4] for i in items) + space * (len(items) - 1)
        lh.append(max(i[5] for i in items) * 1.0); out.append((items, lw, space))
    total = sum(lh); top = g.get("y", 800) - total / 2; res = []
    for (items, lw, space), hh in zip(out, lh):
        x = (W - lw) / 2; base_y = top + hh * 0.78           # shared baseline for the whole line
        for wd, spr, pad, bl, adv, size in items:
            res.append((wd, spr, x - pad, base_y - bl))
            x += adv + space
        top += hh
    g["lay"] = res; return res

def pill(a, g, t):
    ws = [w for l in g["lines"] for w in l]
    age = t - g["start"]; k = ease_out(age / 0.18)
    lay = layout(g)
    xs = [x + spr.shape[1] * 0.25 for _, spr, x, y in lay]; xe = [x + spr.shape[1] * 0.75 for _, spr, x, y in lay]
    x0, x1 = min(x for _, spr, x, y in lay) + 18, max(x + spr.shape[1] for _, spr, x, y in lay) - 18
    yc = g["y"]; hh = 120; c = np.array((150, 30, 30), np.float32) / 255
    w = (x1 - x0) * (0.85 + 0.15 * k); cx = (x0 + x1) / 2
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).rounded_rectangle((cx - w / 2, yc - hh / 2, cx + w / 2, yc + hh / 2), radius=22, fill=255)
    mk = np.asarray(m, np.float32)[..., None] / 255 * k
    a = a * (1 - mk) + c * mk
    sub = word_sprite("geshv1.com", 44, IVORY)[0]
    return paste(a, sub, (W - sub.shape[1]) / 2, yc + hh / 2 + 6, alpha=k)

def captions(a, t):
    for g in G:
        if not (g["start"] <= t < g["end"]): continue
        out = 1 - ease_io((t - (g["end"] - 0.12)) / 0.12) if t > g["end"] - 0.12 and g is not G[-1] else 1
        if g is G[-1] and t > 27.15: out = 1 - ease_io((t - 27.15) / 0.45)
        if g.get("pill"): a = pill(a, g, t)
        for wd, spr, x, y in layout(g):
            age = t - (VW[wd[1]]["start"] - 0.07)
            if age < 0: continue
            k = ease_out(age / 0.14); big = len(wd) > 2 and wd[2] == "K"
            sc = 1 + (0.35 if big else 0.14) * (1 - k)
            a = paste(a, spr, x, y, alpha=min(1, age / 0.06) * out, scale=sc if sc > 1.003 else 1.0)
    return a

# ---------------- finishing ----------------
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = 1 - 0.55 * np.clip(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.66)) ** 2, 0, 1) ** 1.4
LOWER = 1 - 0.38 * np.clip((yy - 430) / 380, 0, 1)                    # darker where the captions sit
SHADE = (VIG * LOWER)[..., None]
rng = np.random.default_rng(7); GRAIN = [np.asarray(Image.fromarray(((rng.normal(0, 1, (H // 2, W // 2)) * 40) + 128).clip(0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR), np.float32)[..., None] * (3.4 / 255 / 40) - 128 * (3.4 / 255 / 40) for _ in range(10)]

def frame(t, i=0):
    sh = next((s for s in S if s["t0"] <= t < s["t1"]), None)
    if sh is not None: a = shot_frame(sh, t) * SHADE
    elif GRID["t0"] <= t < GRID["t1"]: a = grid_frame(t) * VIG[..., None]
    else: a = np.zeros((H, W, 3), np.float32)
    a = captions(a, t)
    if a.max() > 0: a = a + GRAIN[i % len(GRAIN)]
    return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)

if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "preview":
        os.makedirs("checks", exist_ok=True)
        for t in map(float, sys.argv[2].split(",")):
            Image.fromarray(frame(t, int(t * FPS))).save(f"checks/still_{t:05.2f}.png")
        sys.exit()
    n = int(round(DUR * FPS))
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", "audio_mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-maxrate", "14M", "-bufsize", "28M", "-tune", "film", "-profile:v", "high",
           "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{DUR}", "-movflags", "+faststart", "final_tiktok_4x3.mp4"]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(frame(i / FPS, i).tobytes())
        if i % 60 == 0: print(f"{i}/{n}", flush=True)
    p.stdin.close(); p.wait(); print("done", p.returncode)
