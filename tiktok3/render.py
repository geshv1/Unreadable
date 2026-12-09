"""Render the 4:3 TikTok edit "The overthinker" (Part 2; 1440x1080, 30 fps): same look as Part 1, ~50% black / 50% paintings.

Hook: frame 0 already shows a painting + the full first question (no fade-in), snap zoom, flash, bass hit.
Rhythm: set-ups sit on black; answers land as paintings on the spoken word.
usage: python render.py [preview t1,t2,...]
Needs: vo_words.json (word timings of voiceover.mp3), images/, fonts/Fraunces.ttf, audio_mix.wav (from sound.py)
"""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "visual-library", "motion"))
import motion as M
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W, H, FPS, DUR = 1440, 1080, 30, 32.0
IVORY, CRIMSON, PILL = (232, 221, 201), (183, 71, 50), (122, 38, 28)      # #E8DDC9 warm ivory, #B74732 deep muted red
FONT = "fonts/Fraunces.ttf"                       # 3D/legacy only
CAP_FONT = "fonts/PlayfairDisplay-var.ttf"       # captions: Playfair Display Bold (OFL)
VW = json.load(open("vo_words.json"))
def ws(i): return VW[i]["start"]

def font(size):
    f = ImageFont.truetype(CAP_FONT, size); f.set_variation_by_name("Bold"); return f
def clamp(u): return min(max(u, 0.0), 1.0)
def ease_io(u): return 0.5 - 0.5 * math.cos(math.pi * clamp(u))
def ease_out(u): return 1 - (1 - clamp(u)) ** 3
def ease_in(u): return clamp(u) ** 2.2

# ---------------- shots (paintings). Anything not covered is black. ----------------
# inn: ("cut", flash) | ("fade", secs) | ("dissolve", secs)   out: ("cut",) | ("fade", secs)
S = [
 # HOOK, frame 0: a young man's direct stare (19th-c. portrait), extreme close on the eyes; snaps out. The question is already on screen.
 dict(img="hook_stare", box=(0, .10, 1, .70), t0=0.0, t1=1.13, z=(2.05, 1.18), f=((.50, .40), (.50, .45)), ease="out",
      inn=("cut", "r"), shake=0.0, chroma=0.0, snap=True),
 # "in your head?" — La Tour: a woman lost in thought by a candle; the replay stutter on "head?"
 dict(img="head_candle", box=(.22, 0, 1, .50), t0=1.13, t1=1.82, z=(1.02, 1.32), f=((.56, .48), (.66, .42)), ease="out",
      inn=("cut", "w"), stutter=(1.55, 0.22), chroma=1.55),
 # "and missed every chance you didn't take?" — a ship burning in the night: the chances, gone; embers rise
 dict(img="missed_fire", box=(0, 0, 1, 1), t0=1.82, t1=4.30, z=(1.30, 1.12), f=((.42, .56), (.44, .56)), ease="out",
      inn=("dissolve", .30), out=("fade", .55), fx=["embers"]),
 # "That's the overthinker." — the marble mind emerges from darkness, and cracks on "overthinker."
 dict(img="statue_head", box=(0, .01, 1, .55), t0=4.52, t1=6.58, z=(1.10, 1.18), f=((.48, .50), (.48, .46)),
      reveal=((0.85, 0.15), (0.40, 0.38), 1.3), cracks=(4.98, 0.75), out=("fade", .30)),
 # "He waits for a certainty that never comes," — Caravaggio's St Francis with the skull; fog of uncertainty drifts in
 dict(img="wait_francis", box=(0, .38, 1, .92), t0=6.61, t1=9.17, z=(1.0, 1.12), f=((.45, .40), (.42, .45)),
      inn=("fade", .35), out=("fade", .35), fx=["fog"]),
 # "Are you sure?" — the whisper of doubt; freezes on "sure?" (the clock stops), hard cut to black
 dict(img="sure_demon", box=(0, .20, 1, .76), t0=11.63, t1=13.07, z=(1.25, 1.42), f=((.56, .45), (.58, .45)), ease="out",
      inn=("cut", "w"), freeze=12.04, blur_in=.16),
 # "Doubt." — Caravaggio's Doubting Thomas: the finger in the wound
 dict(img="doubt_thomas", box=(0, .10, 1, .69), t0=14.83, t1=15.95, z=(1.45, 1.62), f=((.55, .55), (.56, .56)), ease="out",
      inn=("cut", "w"), shake=14.83, chroma=14.83, blur_in=.14),
 # "The ring taught me the fix." — Bellows-style club fight; warm light
 dict(img="ring_club", box=(0, 0, 1, 1), t0=15.95, t1=17.99, z=(1.10, 1.30), f=((.42, .40), (.40, .36)), ease="out",
      inn=("cut", "r"), leak=(16.0, 1.8, (255, 170, 110))),
 # "Stop replaying." — every picture of the video flashes past backwards, then a dead stop
 dict(img="rewind", box=None, t0=17.99, t1=18.94, z=(1, 1), f=((.5, .5), (.5, .5)), rewind=True),
 # "Decide." — the punch lands
 dict(img="decide_punch", box=(0, 0, 1, 1), t0=19.47, t1=20.47, z=(1.55, 1.38), f=((.36, .28), (.38, .32)), ease="out",
      inn=("cut", "r"), shake=19.47, chroma=19.47),
 # "Don't wait to be sure. Move anyway." — a man bent into the storm, walking on; rain drives across
 dict(img="move_storm", box=(0, .04, 1, .54), t0=20.47, t1=22.95, z=(1.0, 1.16), f=((.32, .50), (.36, .48)), ease="in",
      inn=("dissolve", .25), shake=22.14, out=("fade", .30), fx=["rain"], dark=0.75),
 # END CARD: the cracked statue returns in low light behind the quiz — then stillness
 dict(img="statue_head", box=(0, .06, 1, .62), t0=27.45, t1=31.95, z=(1.18, 1.24), f=((.48, .46), (.48, .46)),
      reveal=((0.15, 0.10), (0.62, 0.30), 2.2), cracks=(0, 0.01), dim=0.30, inn=("fade", .6)),
]
for k, s in enumerate(S):
    s.setdefault("inn", ("cut", None)); s.setdefault("out", ("cut",)); s["prev"] = S[k - 1] if k and abs(S[k - 1]["t1"] - s["t0"]) < 1e-6 else None

def grade(im, glow=False):
    a = np.asarray(im.convert("RGB"), np.float32) / 255
    l = a @ np.array([.299, .587, .114], np.float32)
    a = l[..., None] + (a - l[..., None]) * 0.78
    a = np.clip((a - 0.5) * 1.12 + 0.5, 0, 1)
    a *= np.array([1.04, 0.99, 0.92], np.float32)
    m = float((a @ np.array([.299, .587, .114], np.float32)).mean())
    a *= np.clip(0.34 / max(m, 1e-3), 0.55, 1.15)
    if glow:
        b = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(25)), np.float32) / 255
        a = 1 - (1 - a) * (1 - b * 0.35)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))

CACHE = {}
def source(sh):
    zmax = max(sh["z"]) * 1.03
    key = (sh["img"], sh["box"], zmax)
    if key not in CACHE:
        im = Image.open(f"images/{sh['img']}.jpg").convert("RGB")
        x0, y0, x1, y1 = sh["box"]; im = im.crop((int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height)))
        s = max(W * zmax / im.width, H * zmax / im.height)
        if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        CACHE[key] = grade(im, sh.get("glow", False))
    return CACHE[key]

def view(src, z, fx, fy, dx=0.0, dy=0.0):
    cs = min(src.width / W, src.height / H)
    w, h = W * cs / z, H * cs / z
    cx = min(max(fx * src.width + dx * cs / z, w / 2), src.width - w / 2)
    cy = min(max(fy * src.height + dy * cs / z, h / 2), src.height - h / 2)
    return src.resize((W, H), Image.BICUBIC, box=(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), reducing_gap=2.0)

R = np.random.default_rng(11); WEAVE = R.normal(0, 0.45, (int(DUR * FPS) + 10, 2)); FLICK = 1 + R.normal(0, 0.012, int(DUR * FPS) + 10)
def shake_at(t, t0, amp=18):
    a = t - t0
    if a < 0 or a > 0.4: return 0, 0
    k = amp * (1 - a / 0.4) ** 2
    return k * math.sin(a * 97), k * math.cos(a * 71)

def rewind_frame(sh, t, i):
    """'Stop replaying.': every earlier picture flashes past backwards (newest first), torn and drained, then a dead stop."""
    subs = [s for s in S if s["t1"] <= sh["t0"] + 1e-6 and not s.get("rewind")][::-1]
    u = clamp((t - sh["t0"]) / (sh["t1"] - sh["t0"])) * len(subs)
    k = min(int(u), len(subs) - 1); loc = u - k; s = subs[k]
    z0, z1 = s["z"]; (fx0, fy0), (fx1, fy1) = s["f"]
    e = 1 - 0.6 * loc                                                    # runs backwards through its own move
    im = view(source(s), z0 + (z1 - z0) * e, fx0 + (fx1 - fx0) * e, fy0 + (fy1 - fy0) * e, *WEAVE[i] * 6)
    a = np.asarray(im, np.float32) / 255
    l = (a @ np.array([.299, .587, .114], np.float32))[..., None]
    a = a * 0.45 + l * 0.55
    d = 6                                                                # light colour split
    a = np.dstack([np.roll(a[..., 0], d, 1), a[..., 1], np.roll(a[..., 2], -d, 1)])
    return a * (0.9 + 0.2 * ((i % 2) == 0))

def raw_shot(sh, t, i):
    if sh.get("rewind"): return rewind_frame(sh, t, i)
    if "stutter" in sh and sh["stutter"][0] <= t < sh["stutter"][0] + sh["stutter"][1]:
        t = t - 0.10 * (int((t - sh["stutter"][0]) * FPS / 2) % 2)       # the thought replays: jump back, again, again
    z0, z1 = sh["z"]; (fx0, fy0), (fx1, fy1) = sh["f"]
    tm = min(t, sh["freeze"]) if "freeze" in sh else t
    span = 0.45 if sh.get("snap") else sh["t1"] - sh["t0"]              # hook: the zoom snaps out fast, then holds
    e = {"out": ease_out, "in": ease_in}.get(sh.get("ease"), ease_io)((tm - sh["t0"]) / span)
    if sh.get("snap"): e = min(1.0, e) * 0.92 + 0.08 * clamp((tm - sh["t0"]) / (sh["t1"] - sh["t0"]))
    z = z0 + (z1 - z0) * e; fx = fx0 + (fx1 - fx0) * e; fy = fy0 + (fy1 - fy0) * e
    dx, dy = WEAVE[i]                                                    # film gate weave
    if "freeze" in sh and t > sh["freeze"]: dx = dy = 0
    if "shake" in sh: sx, sy = shake_at(t, sh["shake"]); dx += sx; dy += sy
    if "rumble" in sh:
        amp = sh["rumble"][0] + (sh["rumble"][1] - sh["rumble"][0]) * clamp((t - sh["t0"]) / (sh["t1"] - sh["t0"]))
        dx += amp * math.sin(t * 53); dy += amp * math.cos(t * 61)
    if "sink" in sh and t > sh["sink"]: dy -= 40 * ease_out((t - sh["sink"]) / 0.8)
    im = view(source(sh), z, fx, fy, dx, dy)
    if "cracks" in sh:                                                   # marble cracks, only on the stone (bright pixels)
        p = clamp((t - sh["cracks"][0]) / sh["cracks"][1]) if sh["cracks"][1] > 0.02 else 1.0
        if p > 0:
            if "crk" not in sh: sh["crk"] = M.Cracks(W, H, seed=5, origin=(0.47, 0.34))
            dk, lt = sh["crk"].mask(p if sh["cracks"][1] > 0.02 else 1.0)
            b = np.asarray(im, np.float32) / 255; stone = np.clip((b.mean(2) - 0.28) * 5, 0, 1)
            b = b * (1 - 0.85 * (dk * stone)[..., None]) + (lt * stone)[..., None] * 0.22
            im = Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8))
    if "blur_in" in sh and t - sh["t0"] < sh["blur_in"]:               # focus pull
        im = im.filter(ImageFilter.GaussianBlur(14 * (1 - ease_out((t - sh["t0"]) / sh["blur_in"]))))
    a = np.asarray(im, np.float32) / 255
    if "freeze" in sh and t > sh["freeze"]:
        k = ease_out((t - sh["freeze"]) / 0.45)
        l = (a @ np.array([.299, .587, .114], np.float32))[..., None]
        a = (a * (1 - k) + l * k) * (1 - 0.2 * k)
    if "reveal" in sh:                                                   # emerges from darkness under a travelling light
        p0, p1, dur = sh["reveal"]
        a = a * M.spotlight(t - sh["t0"], W, H, path=(p0, p1), dur=dur, radius=0.5, floor=0.0)[..., None]
    if "dark" in sh: a = a * sh["dark"]
    if "dim" in sh: a = a * sh["dim"]
    return a * FLICK[i]

def leak(a, t, t0, dur, color):
    """warm light leak drifting across the frame"""
    u = (t - t0) / dur
    if not 0 <= u <= 1: return a
    gy, gx = np.mgrid[0:135, 0:180].astype(np.float32)
    cx, cy = 180 * (-0.1 + 0.9 * u), 135 * 0.35
    m = np.exp(-(((gx - cx) / 70) ** 2 + ((gy - cy) / 60) ** 2))
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR), np.float32)[..., None] / 255
    k = math.sin(math.pi * u) * 0.55
    return 1 - (1 - a) * (1 - m * k * np.array(color, np.float32) / 255)

def shot_frame(sh, t, i):
    a = raw_shot(sh, t, i)
    kind = sh["inn"][0]; age = t - sh["t0"]
    if kind == "fade": a *= ease_io(age / sh["inn"][1])
    if kind == "dissolve" and sh["prev"] is not None and age < sh["inn"][1]:
        k = ease_io(age / sh["inn"][1]); a = raw_shot(sh["prev"], t, i) * (1 - k) + a * k
    if sh["out"][0] == "fade": a *= 1 - ease_io((t - (sh["t1"] - sh["out"][1])) / sh["out"][1])
    fl = sh.get("flash") or ((sh["t0"] + 0.02, sh["inn"][1]) if kind == "cut" and sh["inn"][1] else None)
    if fl and t >= fl[0]:
        k = max(0, 1 - (t - fl[0]) / 0.2) ** 1.5 * (0.6 if fl[1] == "w" else 0.45)
        c = np.array([1, .97, .9] if fl[1] == "w" else [x / 255 for x in CRIMSON], np.float32)
        a = a * (1 - k) + c * k
    if "chroma" in sh and 0 <= t - sh["chroma"] < 0.3:                  # colour-split shudder on the hit
        d = int(round(9 * (1 - (t - sh["chroma"]) / 0.3)))
        if d: a = np.dstack([np.roll(a[..., 0], d, 1), a[..., 1], np.roll(a[..., 2], -d, 1)])
    if "leak" in sh: a = leak(a, t, *sh["leak"])
    for fx in sh.get("fx", []):
        if fx == "embers": a = a + M.embers(t, W, H, area=(0.25, 0.7)) * 0.9
        if fx == "fog": f = M.fog(t, W, H, density=0.42)[..., None]; a = a * (1 - f) + f * np.array([.42, .44, .48], np.float32)
        if fx == "rain": r = M.rain(t, W, H)[..., None]; a = a + r * 0.32 * (1 - a)
    return a

# ---------------- captions ----------------
# word = (text, voice index, style); style k = crimson, K = big crimson.  y: block centre.  end: when the group leaves
BLACK_Y, PIC_Y = 560, 800
G = [
 dict(lines=[[("Have", 0), ("you", 1), ("won", 2)], [("every", 3), ("argument", 4, "k", 176)]], end=1.13, instant_n=3, size=132, y=870),
 dict(lines=[[("in", 5), ("your", 6), ("head?", 7, "K")]], end=1.80, hard=True, size=132, y=880),
 dict(lines=[[("and", 8), ("missed", 9), ("every", 10), ("chance", 11)], [("you", 12), ("didn't", 13), ("take?", 14, "k")]], end=4.20),
 dict(lines=[[("that's", 15), ("the", 16)], [("overthinker.", 17, "k")]], y=880, size=118, end=6.55),
 dict(lines=[[("he", 19), ("waits", 20), ("for", 21), ("a", 22), ("certainty", 23)], [("that", 24), ("never", 25), ("comes,", 26, "k")]], end=9.10),
 dict(lines=[[("so", 27), ("one", 28), ("question", 29)], [("stops", 30), ("him.", 31, "k")]], y=900, size=110, end=11.60),
 dict(lines=[[("are", 32), ("you", 33), ("sure?", 34, "k")]], end=13.07, hard=True),
 dict(lines=[[("that's", 35), ("his", 36), ("button.", 37, "k")]], y=900, size=118, end=14.83),
 dict(lines=[[("doubt.", 38, "K")]], end=15.95, hard=True),
 dict(lines=[[("the", 39), ("ring", 40, "k")], [("taught", 41), ("me", 42), ("the", 43), ("fix.", 44)]], end=17.96),
 dict(lines=[[("stop", 45), ("replaying.", 46, "k")]], end=18.94, hard=True),
 dict(lines=[[("decide.", 47, "K")]], end=20.44),
 dict(lines=[[("don't", 48), ("wait", 49), ("to", 50), ("be", 51), ("sure.", 52)]], end=22.05),
 dict(lines=[[("move", 53, "K"), ("anyway.", 54)]], end=22.90),
 dict(lines=[[("are", 55), ("you", 56), ("the", 57)], [("overthinker?", 58, "k")]], y=BLACK_Y, size=146, end=24.70),
 dict(lines=[[("Comment", 60, "", 76)], [("YES", 61, "B", 212), ("OR", 62, "k", 124), ("NO?", 63, "B", 212)]], y=BLACK_Y, size=120, space=0.30, gap=34, end=27.45, rule=True),
 dict(lines=[[("free", 64), ("2-minute", 65), ("quiz", 67)]], y=600, size=104, end=28.48),
 dict(lines=[[("in", 68), ("bio.", 69)]], y=600, size=92, pill=True, end=31.95, hard=True),
]
SENT = {15, 19, 27, 32, 35, 38, 39, 45, 47, 48, 53, 55, 64}       # sentence starts: editorial sentence case
for g in G:
    g["lines"] = [[(w[0][0].upper() + w[0][1:],) + tuple(w[1:]) if w[1] in SENT else w for w in l] for l in g["lines"]]
for g in G:
    g["start"] = 0.0 if g.get("instant") else ws([w for l in g["lines"] for w in l][0][1]) - 0.07
    g.setdefault("y", PIC_Y); g["black"] = g["y"] != PIC_Y and not any(s["t0"] <= g["start"] + 0.1 < s["t1"] for s in S)
for g, nxt in zip(G, G[1:]): g["end"] = min(g["end"], nxt["start"])     # one caption at a time, handed over cleanly

SPR = {}
def word_sprite(text, size, color):
    key = (text, size, color)
    if key not in SPR:
        f = font(size); l, tp, r, b = f.getbbox(text, anchor="ls"); pad = int(size * 0.45)
        w, h = r - l + 2 * pad, b - tp + 2 * pad
        m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).text((pad - l, pad - tp), text, font=f, fill=255, anchor="ls")
        sh = np.minimum(1, np.asarray(m.filter(ImageFilter.GaussianBlur(size * 0.20)), np.float32) / 255 * 1.7) * 0.80   # soft wide shadow
        sh2 = np.roll(np.asarray(m.filter(ImageFilter.GaussianBlur(max(2, size * 0.025))), np.float32) / 255, int(size * 0.035), axis=0) * 0.75  # close drop shadow
        ta = np.asarray(m, np.float32) / 255
        alpha = 1 - (1 - ta) * (1 - np.maximum(sh, sh2))
        rgb = np.zeros((h, w, 3), np.float32) + np.array(color, np.float32) / 255 * (ta / np.maximum(alpha, 1e-4))[..., None]
        SPR[key] = (np.dstack([rgb, alpha]), pad, pad - tp, r - l)
    return SPR[key]

def paste(a, spr, x, y, alpha=1.0, scale=1.0, blur=0.0):
    if scale != 1.0 or blur > 0.3:
        h, w = spr.shape[:2]; im = Image.fromarray((spr * 255).astype(np.uint8), "RGBA")
        if scale != 1.0:
            nw, nh = max(1, int(w * scale)), max(1, int(h * scale)); im = im.resize((nw, nh), Image.BICUBIC)
            x -= (nw - w) / 2; y -= (nh - h) / 2
        if blur > 0.3: im = im.filter(ImageFilter.GaussianBlur(blur))
        spr = np.asarray(im, np.float32) / 255
    h, w = spr.shape[:2]; x, y = int(round(x)), int(round(y))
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
            size = wd[3] if len(wd) > 3 else (int(base * 1.55) if st == "K" else base)
            spr, pad, bl, adv = word_sprite(wd[0], size, CRIMSON if st in ("k", "K") else IVORY)
            items.append((wd, spr, pad, bl, adv, size))
        space = base * g.get("space", 0.26)
        out.append((items, sum(i[4] for i in items) + space * (len(items) - 1), space)); lh.append(max(i[5] for i in items))
    top = g["y"] - (sum(lh) + g.get("gap", 0) * (len(lh) - 1)) / 2; res = []
    for (items, lw, space), hh in zip(out, lh):
        x = (W - lw) / 2; base_y = top + hh * 0.78
        for wd, spr, pad, bl, adv, size in items:
            res.append((wd, spr, x - pad, base_y - bl)); x += adv + space
        top += hh + g.get("gap", 0)
    g["lay"] = res; return res

def pill(a, g, t, fade):
    lay = layout(g); k = ease_out((t - g["start"]) / 0.2) * fade
    x0 = min(x for _, spr, x, y in lay) + 30; x1 = max(x + spr.shape[1] for _, spr, x, y in lay) - 30
    yc, hh = g["y"], 118; w = (x1 - x0) * (0.8 + 0.2 * k); cx = (x0 + x1) / 2
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).rounded_rectangle((cx - w / 2, yc - hh / 2, cx + w / 2, yc + hh / 2), radius=22, fill=255)
    mk = np.asarray(m, np.float32)[..., None] / 255 * k
    a = a * (1 - mk) + np.array(PILL, np.float32) / 255 * mk
    sub = word_sprite("geshv1.com", 46, IVORY)[0]
    return paste(a, sub, (W - sub.shape[1]) / 2, yc + hh / 2 + 10, alpha=k)

TYPES = ["the nice guy", "the overthinker", "the hothead", "the dreamer"]
T0, T1 = 27.75, 31.95             # the four quiz results above the end card
def type_list(a, t):
    """quiz card on black: the four results, two per line, one after another"""
    if not T0 <= t < T1: return a
    fade = 1 - ease_io((t - (T1 - 0.18)) / 0.18)
    dot = word_sprite("·", 58, CRIMSON); gap = 70
    for row, (names, yb) in enumerate([(TYPES[:2], 300), (TYPES[2:], 385)]):
        items = [word_sprite(n, 58, IVORY) for n in names]
        x = (W - (items[0][3] + items[1][3] + gap)) / 2
        for j, (spr, pad, bl, adv) in enumerate(items):
            k = row * 2 + j; age = t - (T0 + 0.16 * k); kk = ease_out(age / 0.3)
            if age > 0:
                a = paste(a, spr, x - pad, yb - bl - 10 * (1 - kk), alpha=kk * fade * 0.92, blur=4 * (1 - kk))
                if j == 0: a = paste(a, dot[0], x + adv + gap / 2 - dot[1] - dot[3] / 2, yb - dot[2], alpha=kk * fade)
            x += adv + gap
    return a

def scrim(a, g, t, fade):
    """soft, feathered darkening behind a caption on a picture: no box, no outline"""
    if "scr" not in g:
        lay = layout(g); pad = 40 if len(g["lines"]) > 1 or len(g["lines"][0]) > 1 else 90
        x0 = min(x + spr.shape[1] * 0.25 for _, spr, x, y in lay) - pad; x1 = max(x + spr.shape[1] * 0.75 for _, spr, x, y in lay) + pad
        y0 = min(y + spr.shape[0] * 0.3 for _, spr, x, y in lay) - pad / 2; y1 = max(y + spr.shape[0] * 0.75 for _, spr, x, y in lay) + pad / 2
        m = Image.new("L", (W // 4, H // 4), 0); ImageDraw.Draw(m).ellipse((x0 / 4, y0 / 4, x1 / 4, y1 / 4), fill=255)
        m = m.filter(ImageFilter.GaussianBlur(22)).resize((W, H), Image.BICUBIC)
        g["scr"] = np.asarray(m, np.float32)[..., None] / 255
    big = any(len(w) > 2 and w[2] == "K" for l in g["lines"] for w in l)   # big red words on bright paint need more shade
    k = ease_out((t - g["start"]) / 0.25) * fade * (0.92 if big else 0.72)
    return a * (1 - g["scr"] * k)

def captions(a, t):
    for g in G:
        if not (g["start"] <= t < g["end"]): continue
        fade = 1.0 if g.get("hard") else 1 - ease_io((t - (g["end"] - 0.16)) / 0.16)
        drift = 1 + 0.035 * clamp((t - g["start"]) / max(0.5, g["end"] - g["start"])) if g["black"] else 1.0
        if not g["black"]: a = scrim(a, g, t, fade)
        if g.get("pill"): a = pill(a, g, t, fade)
        if g.get("rule"):                                                # thin red rule draws out under the CTA
            yb = g["y"] + 178
            p = ease_out((t - ws(61)) / 0.6)
            if p > 0:
                half = 300 * p; ry = int(yb)
                a[ry:ry + 4, int(W / 2 - half):int(W / 2 + half)] = a[ry:ry + 4, int(W / 2 - half):int(W / 2 + half)] * (1 - fade) + np.array(CRIMSON, np.float32) / 255 * fade
        cy = g["y"]
        for wd, spr, x, y in layout(g):
            inst = wd[1] < g.get("instant_n", 99 if g.get("instant") else 0)
            age = 1.0 if inst else t - (ws(wd[1]) - 0.07)                    # hook words readable on frame 0
            if age < 0: continue
            big = len(wd) > 2 and wd[2] in ("K", "k", "B")
            k = ease_out(age / (0.22 if big else 0.26))
            sc = (1 + (0.30 if big else 0.06) * (1 - k))                      # key words zoom in; others settle
            h, w = spr.shape[:2]; mx, my = x + w / 2, y + h / 2         # drift: scale the block about its centre
            mx = W / 2 + (mx - W / 2) * drift; my = cy + (my - cy) * drift
            rise = 0 if big else 8 * (1 - k)
            out_blur = 0 if g.get("hard") else 6 * (1 - fade)
            a = paste(a, spr, mx - w / 2, my - h / 2 + rise, alpha=min(1, age / 0.14) * fade,
                      scale=sc * drift if abs(sc * drift - 1) > 0.003 else 1.0, blur=max(0 if big else 5 * (1 - k), out_blur))
    return type_list(a, t)

# ---------------- finishing ----------------
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = 1 - 0.55 * np.clip(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.66)) ** 2, 0, 1) ** 1.4
LOWER = 1 - 0.38 * np.clip((yy - 430) / 380, 0, 1)
SHADE = (VIG * LOWER)[..., None]
rng = np.random.default_rng(7)
CLOCK_WIN = (1 - 0.55 * np.clip((xx - 820) / 500, 0, 1) * np.clip((yy - 640) / 300, 0, 1))[..., None]   # grade down the table's hot reflection
GRAIN = [np.asarray(Image.fromarray(((rng.normal(0, 1, (H // 2, W // 2)) * 40) + 128).clip(0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR), np.float32)[..., None] * (3.4 / 255 / 40) - 128 * (3.4 / 255 / 40) for _ in range(10)]

TICKS = []
_tt = ws(27)
while _tt < ws(34) + 0.05: TICKS.append(_tt); _tt += 0.5             # same times as the ticks in sound.py
CLOCK_ON = [(9.17, 11.60, 1.0, (1.00, 1.05)), (13.07, 14.83, 1.0, (1.05, 1.09))]
CLOCK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "clock3d")
_plates = {}
def plate(name):
    if name not in _plates: _plates[name] = np.asarray(Image.open(os.path.join(CLOCK_DIR, name + ".png")).convert("RGB"), np.float32) / 255
    return _plates[name]
def clock_layer(a, t):
    """3D clock rendered in Blender (Cycles): ticks with the sound, stopped and dimmed after "sure?"."""
    for c0, c1, op, (z0, z1) in CLOCK_ON:
        if not c0 <= t < c1: continue
        k = op * ease_out((t - c0) / 0.35) * (1 - ease_io((t - (c1 - 0.18)) / 0.18))
        if c0 > 12: name = "s29_dim"
        else:
            n = sum(1 for x in TICKS if x <= t); name = f"s{23 + n}"
            if n:
                dt = t - TICKS[n - 1]
                if dt < 1 / 30 + 1e-6: name += "_j1"
                elif dt < 2 / 30 + 1e-6: name += "_j2"
        p = plate(name)
        z = z0 + (z1 - z0) * ease_io((t - c0) / (c1 - c0))           # slow lens push
        im = Image.fromarray((p * 255).astype(np.uint8))
        cw, ch = W / z, H / z; x0, y0 = (W - cw) / 2, (H - ch) * 0.42
        im = im.transform((W, H), Image.EXTENT, (x0, y0, x0 + cw, y0 + ch), Image.BICUBIC)
        a = np.asarray(im, np.float32) / 255 * k * SHADE * CLOCK_WIN
    return a

def frame(t, i=0):
    sh = next((s for s in S if s["t0"] <= t < s["t1"]), None)
    a = shot_frame(sh, t, i) * SHADE if sh is not None else clock_layer(np.zeros((H, W, 3), np.float32), t)
    a = captions(a, t)
    if sh is not None: a = a + GRAIN[i % len(GRAIN)]
    return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)

def picture_share():
    """fraction of the running time showing a painting (fades count by their opacity)"""
    n = int(round(DUR * FPS)); pic = 0.0
    for i in range(n):
        t = i / FPS; sh = next((s for s in S if s["t0"] <= t < s["t1"]), None)
        if sh is None: continue
        v = 1.0
        if sh["inn"][0] == "fade": v = min(v, ease_io((t - sh["t0"]) / sh["inn"][1]))
        if sh["out"][0] == "fade": v = min(v, 1 - ease_io((t - (sh["t1"] - sh["out"][1])) / sh["out"][1]))
        pic += v
    return pic / n

if __name__ == "__main__":
    print(f"pictures {picture_share() * 100:.1f}% / black {100 - picture_share() * 100:.1f}%")
    if len(sys.argv) > 2 and sys.argv[1] == "preview":
        os.makedirs("checks", exist_ok=True)
        for t in map(float, sys.argv[2].split(",")):
            Image.fromarray(frame(t, int(t * FPS))).save(f"checks/still_{t:05.2f}.png")
        sys.exit()
    n = int(round(DUR * FPS))
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", "audio_mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-maxrate", "14M",
           "-bufsize", "28M", "-tune", "film", "-profile:v", "high", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
           "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{DUR}", "-movflags", "+faststart", "final_tiktok_4x3.mp4"]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(frame(i / FPS, i).tobytes())
        if i % 120 == 0: print(f"{i}/{n}", flush=True)
    p.stdin.close(); p.wait(); print("done", p.returncode)
