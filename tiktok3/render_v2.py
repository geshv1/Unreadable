"""Part 2, v2 ("what it costs"): new narration, new picture story. Reuses the caption/grade engine of render.py.

Story in pictures, one idea per shot:
  He's not lazy. He's careful.          the young man's stare (portrait) — a slow, controlled pull back
  He checks the plan... then once more. 3D: his pawn alone on the board — the same move plays twice (checking again)
  And while he's still deciding,         the pawn, still alone
  someone else has already moved.       the same frame — a black queen is simply there now (we never see the move)
  That's what it costs him. Not effort. 3D: the brass clock ticks...
  Timing.                                ...and the room dims around it
  The chance never leaves loudly.       3D: an empty chair in the light of an open door
  It just stops waiting.                 the light through the door dies; the chair goes dark
  I know him well. ...                   the same young man again, now in shadow — the narrator was him
  How to stop is in the book...          the cover, revealed by a single slow light; quiz in bio, quieter

usage: python render_v2.py [preview t1,t2,...]
"""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE)
import render as R

R.VW = json.load(open("vo2_words.json")); VW = R.VW; ws = R.ws
def we(i): return VW[i]["end"]
W, H, FPS = R.W, R.H, R.FPS
DUR = R.DUR = round(we(len(VW) - 1) + 2.8, 2)
n_frames = int(DUR * FPS) + 10
rr = np.random.default_rng(11)
R.WEAVE = rr.normal(0, 0.45, (n_frames, 2)) * 0.35                      # barely-there gate weave: no visible wobble
R.FLICK = 1 + rr.normal(0, 0.006, n_frames)
R.T0 = R.T1 = -1                                                         # no v1 quiz list
clamp, ease_io, ease_out = R.clamp, R.ease_io, R.ease_out

# ---------------- shots ----------------
c1 = ws(5) - 0.15; c2 = ws(12) - 0.12; c3 = ws(15) - 0.10; c4 = ws(20) - 0.06
c5 = ws(25) - 0.15; c6 = ws(33) - 0.25; c7 = ws(42) - 0.35; c8 = ws(60) - 0.30
S = [
 dict(img="hook_stare", box=(0, .10, 1, .70), t0=0.0, t1=c1, z=(2.30, 1.30), f=((.50, .39), (.50, .45)), ease="out", lift=0.35),
 dict(img="chess_A", raw=True, box=(0, 0, 1, 1), t0=c1, t1=c2, z=(1.00, 1.06), f=((.47, .55), (.45, .56)), inn=("dissolve", .40)),
 dict(img="chess_A", raw=True, box=(0, 0, 1, 1), t0=c2, t1=c3, z=(1.00, 1.06), f=((.47, .55), (.45, .56)), inn=("fade", .16)),   # the same check, again
 dict(img="chess_A", raw=True, box=(0, 0, 1, 1), t0=c3, t1=c4, z=(1.06, 1.09), f=((.45, .56), (.44, .56))),
 dict(img="chess_B", raw=True, box=(0, 0, 1, 1), t0=c4, t1=c5, z=(1.09, 1.13), f=((.44, .56), (.46, .55))),
 dict(img="clock", clock=True, t0=c5, t1=c6, z=(1.00, 1.07), inn=("dissolve", .35), out=("fade", .35)),
 dict(img="door", door=True, t0=c6, t1=c7, z=(1.00, 1.05), f=((.48, .50), (.46, .50)), inn=("fade", .55), out=("fade", .30)),
 dict(img="hook_stare", box=(0, .10, 1, .70), t0=c7, t1=c8, z=(1.45, 1.70), f=((.40, .40), (.42, .38)), inn=("fade", .70), out=("fade", .45), shadow=True),
 dict(img="book", book=True, t0=c8, t1=DUR + 1, z=(1, 1), f=((.5, .5), (.5, .5))),
]
for k, s in enumerate(S):
    s.setdefault("inn", ("cut", None)); s.setdefault("out", ("cut",)); s.setdefault("box", (0, 0, 1, 1)); s.setdefault("f", ((.5, .5), (.5, .5)))
    s["prev"] = S[k - 1] if k and abs(S[k - 1]["t1"] - s["t0"]) < 1e-6 else None
R.S = S

_src = R.source
def source(sh):
    if not sh.get("raw"): return _src(sh)
    key = ("raw", sh["img"])
    if key not in R.CACHE:
        im = Image.open(f"render3d/{sh['img']}.png").convert("RGB")
        a = np.asarray(im, np.float32) / 255; l = (a @ np.array([.299, .587, .114], np.float32))[..., None]
        a = l + (a - l) * 0.9                                              # sit with the paintings' palette
        R.CACHE[key] = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return R.CACHE[key]
R.source = source

# 3D clock: ticks with the sound, then on "Timing." the room dims around it
TICKS = [ws(25) + 0.55 * k for k in range(5)]
def clock_frame(sh, t, i):
    if t >= ws(32) - 0.05: name = "s29_dim"
    else:
        n = sum(1 for x in TICKS if x <= t); name = f"s{23 + n}"
        if n:
            dt = t - TICKS[n - 1]
            if dt < 1 / 30 + 1e-6: name += "_j1"
            elif dt < 2 / 30 + 1e-6: name += "_j2"
    p = R.plate(name); z0, z1 = sh["z"]; z = z0 + (z1 - z0) * ease_io((t - sh["t0"]) / (sh["t1"] - sh["t0"]))
    im = Image.fromarray((p * 255).astype(np.uint8)); cw, ch = W / z, H / z; x0, y0 = (W - cw) / 2, (H - ch) * 0.42
    im = im.transform((W, H), Image.EXTENT, (x0, y0, x0 + cw, y0 + ch), Image.BICUBIC)
    a = np.asarray(im, np.float32) / 255 * R.CLOCK_WIN
    if t >= ws(32) - 0.05:                                              # the moment passes: light drains a little more
        a *= 1 - 0.25 * ease_out((t - ws(32)) / 0.8)
    return a

# 3D doorway: two linear light passes, mixed exactly; the door light dies on "It just stops waiting."
DOOR = {}
def door_frame(sh, t, i):
    if not DOOR:
        DOOR["amb"] = np.load("render3d/door_amb.npy").astype(np.float32); DOOR["sun"] = np.load("render3d/door_sun.npy").astype(np.float32)
    k = 1 - 0.96 * ease_io((t - ws(38)) / (we(41) + 0.5 - ws(38)))
    x = (DOOR["amb"] + DOOR["sun"] * k) * 2.4
    x = x / (1 + x); x = np.clip(x, 0, 1) ** (1 / 2.2)
    x = x * np.array([1.04, 1.0, 0.93], np.float32)
    im = Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8))
    z0, z1 = sh["z"]; (fx0, fy0), (fx1, fy1) = sh["f"]; e = ease_io((t - sh["t0"]) / (sh["t1"] - sh["t0"]))
    return np.asarray(R.view(im, z0 + (z1 - z0) * e, fx0 + (fx1 - fx0) * e, fy0 + (fy1 - fy0) * e, *R.WEAVE[i]), np.float32) / 255

# the book: one slow light finds the cover; nothing else moves
COVER = {}
def book_frame(sh, t, i):
    if not COVER:
        c = Image.open("../cover.jpg").convert("RGB"); ch = 560; cw = round(c.width * ch / c.height)
        COVER["img"] = np.asarray(c.resize((cw, ch), Image.LANCZOS), np.float32) / 255
        sh_m = Image.new("L", (W, H), 0); x0 = (W - cw) // 2; y0 = 70
        ImageDraw.Draw(sh_m).rectangle((x0 + 6, y0 + 22, x0 + cw + 6, y0 + ch + 22), fill=255)
        COVER["shadow"] = np.asarray(sh_m.filter(ImageFilter.GaussianBlur(26)), np.float32)[..., None] / 255
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        COVER["pool"] = (np.exp(-(((xx - W / 2) / 520) ** 2 + ((yy - 360) / 420) ** 2)) * 0.085)[..., None] * np.array([1.0, 0.80, 0.62], np.float32)
        COVER["xy"] = (x0, y0)
    age = t - sh["t0"]; k = ease_io(age / 0.9)
    a = COVER["pool"] * k * (1 - COVER["shadow"] * 0.9)
    img = COVER["img"]; ch, cw = img.shape[:2]; x0, y0 = COVER["xy"]
    s = 1.035 - 0.035 * ease_out(age / 2.2); dy = 10 * (1 - ease_out(age / 1.4))
    spr = Image.fromarray((img * 255).astype(np.uint8)).resize((round(cw * s), round(ch * s)), Image.BICUBIC)
    sa = np.asarray(spr, np.float32) / 255; h2, w2 = sa.shape[:2]
    u = clamp((age - 0.5) / 1.6)                                          # the light sweep: a soft diagonal band crossing once
    if 0 < u < 1:
        gy, gx = np.mgrid[0:h2, 0:w2].astype(np.float32)
        d = (gx / w2 + gy / h2 * 0.6) - (-0.3 + 1.9 * u)
        sa = 1 - (1 - sa) * (1 - (np.exp(-(d / 0.09) ** 2) * 0.16 * math.sin(math.pi * u))[..., None])
    X, Y = int(W / 2 - w2 / 2), int(y0 + ch / 2 - h2 / 2 + dy)
    a[Y:Y + h2, X:X + w2] = a[Y:Y + h2, X:X + w2] * (1 - k) + sa * k
    return a

_raw = R.raw_shot
def raw_shot(sh, t, i):
    if sh.get("clock"): return clock_frame(sh, t, i)
    if sh.get("door"): return door_frame(sh, t, i)
    if sh.get("book"): return book_frame(sh, t, i)
    a = _raw(sh, t, i)
    if sh.get("lift"): a = a * (0.55 + 0.45 * ease_out(t / sh["lift"]))   # the opening frame breathes up from shadow, no flash
    if sh.get("shadow"):                                                   # second appearance: half the face falls into shadow
        if "shm" not in sh:
            gx = np.linspace(0, 1, W, dtype=np.float32)[None, :, None]
            sh["shm"] = 0.25 + 0.75 * np.clip(1.25 - gx * 1.5, 0, 1) ** 1.3
        l = (a @ np.array([.299, .587, .114], np.float32))[..., None]
        a = (l * 0.45 + a * 0.55) * sh["shm"] * 0.85
    return a
R.raw_shot = raw_shot

# ---------------- captions: smaller, quieter; one red word at most per line ----------------
B, BIG, Y = 84, 98, 885
G = [
 dict(lines=[[("He's", 0), ("not", 1), ("lazy.", 2)]], instant_n=3, size=104, y=870),
 dict(lines=[[("He's", 3), ("careful.", 4, "k", 118)]], size=104, y=870),
 dict(lines=[[("He checks the plan", 5)], [("one more time…", 9)]], size=B, y=190),
 dict(lines=[[("then once more.", 12)]], size=B, y=190),
 dict(lines=[[("And while he's still deciding,", 15)]], size=B, y=190),
 dict(lines=[[("someone else has already", 20)], [("moved.", 24, "k", BIG)]], size=B, y=190),
 dict(lines=[[("That's what it costs him.", 25)]], size=B),
 dict(lines=[[("Not effort.", 30)]], size=B),
 dict(lines=[[("Timing.", 32, "k", 108)]], size=B),
 dict(lines=[[("The chance never", 33)], [("leaves loudly.", 36)]], size=76, y=985),
 dict(lines=[[("It just stops", 38)], [("waiting.", 41, "k", 88)]], size=76, y=985),
 dict(lines=[[("I know him well.", 42)]], size=B),
 dict(lines=[[("Every time I got serious", 46)], [("about something,", 51)]], size=B),
 dict(lines=[[("I", 53), ("missed", 54, "k"), ("my moment", 55)], [("exactly like that.", 57)]], size=B),
 dict(lines=[[("How to stop is in the book:", 60)], [("How to Become", 67), ("Unreadable.", 70, "k")]], size=64, y=800),
 dict(lines=[[("Not sure if you're him?", 71)]], size=64, y=800),
 dict(lines=[[("The free 2-minute quiz", 76)]], size=64, y=780),
 dict(lines=[[("is in my bio.", 81)]], size=60, y=870, pill=True, hard=True),
]
# phrase entries ("He checks the plan", 5) reveal as one phrase on the first word's time; words list for checks
PHRASE_WORDS = {}
for g in G:
    for l in g["lines"]:
        for wd in l: PHRASE_WORDS[wd[1]] = wd[0]
for g in G:
    g.setdefault("y", Y); g["end"] = DUR - 0.05
    first = [w for l in g["lines"] for w in l][0][1]
    g["start"] = ws(first) - 0.07 if "instant_n" not in g else 0.0
    g["black"] = False
for g, nxt in zip(G, G[1:]): g["end"] = min(g["end"], nxt["start"])
G[-2]["end"] = G[-1]["start"]
R.G = G

_pill = R.pill
def pill(a, g, t, fade):                                                  # a smaller, quieter pill
    lay = R.layout(g); k = ease_out((t - g["start"]) / 0.3) * fade
    x0 = min(x for _, spr, x, y in lay) + 26; x1 = max(x + spr.shape[1] for _, spr, x, y in lay) - 26
    yc, hh = g["y"], 84; w = (x1 - x0) * (0.85 + 0.15 * k); cx = (x0 + x1) / 2
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).rounded_rectangle((cx - w / 2, yc - hh / 2, cx + w / 2, yc + hh / 2), radius=16, fill=255)
    mk = np.asarray(m, np.float32)[..., None] / 255 * k
    a = a * (1 - mk) + np.array(R.PILL, np.float32) / 255 * mk
    sub = R.word_sprite("geshv1.com", 40, R.IVORY)[0]
    return R.paste(a, sub, (W - sub.shape[1]) / 2, yc + hh / 2 + 6, alpha=k * 0.85)
R.pill = pill

def frame(t, i=0):
    sh = next((s for s in S if s["t0"] <= t < s["t1"]), None)
    a = R.shot_frame(sh, t, i) * R.SHADE if sh is not None else np.zeros((H, W, 3), np.float32)
    a = R.captions(a, t)
    a = a + R.GRAIN[i % len(R.GRAIN)] * 0.7
    return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)

if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "preview":
        os.makedirs("checks", exist_ok=True)
        for t in map(float, sys.argv[2].split(",")):
            Image.fromarray(frame(t, int(t * FPS))).save(f"checks/v2_{t:05.2f}.png")
        sys.exit()
    n = int(round(DUR * FPS))
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", "audio_mix_v2.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-maxrate", "14M",
           "-bufsize", "28M", "-tune", "film", "-profile:v", "high", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
           "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{DUR}", "-movflags", "+faststart", "final_v2_4x3.mp4"]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(frame(i / FPS, i).tobytes())
        if i % 150 == 0: print(f"{i}/{n}", flush=True)
    p.stdin.close(); p.wait(); print("done", p.returncode)
