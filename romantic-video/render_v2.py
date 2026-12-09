"""v2 render: paintings only on the dramatic beats, black elsewhere (like the original).

usage: python3 render_v2.py [plan_v2.json]   (run from romantic-video/)
Outputs: bg_v2.mp4 (paintings track), final_v2.mp4 (1398x1080), final_v2_tiktok.mp4 (1080x1920).
Captions stay on top via lighten blend in RGB; audio is stream-copied untouched.
"""
import json, subprocess, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None

SRC, W, H, FPS = "source.mov", 1398, 1080, 24
BRIGHT = (0.45, 0.55)   # per-painting brightness range; brighter paintings are darkened more
SAT = 0.75              # slight desaturation (stone / ivory palette)
SS = 3                  # supersampling for smooth zoompan
INSET = 0.015           # shave scan edges
GRAIN = 3               # film grain strength (paintings only; black stays pure black)
X264 = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS)]
EASE = {"linear": "on/{N}", "out": "(1-pow(1-on/{N},3))", "inout": "(0.5-0.5*cos(PI*on/{N}))"}

plan = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "plan_v2.json"))
segs, END = plan["segments"], plan["end"]
F = lambda t: round(t * FPS)
total = F(END)

def brightness(img, contrast=1.0):
    im = Image.open(f"images/{img}.jpg"); im.draft("L", (400, 400))
    a = np.asarray(im.convert("L"), np.float32); h, w = a.shape
    p95 = np.percentile(a[h // 5: 4 * h // 5, w // 6: 5 * w // 6], 95)   # where captions sit
    p95 = 128 + (p95 - 128) * contrast          # account for the contrast boost
    return float(np.clip(100 / max(p95, 1), *BRIGHT))

# transition at the start of each segment, in frames: [B - a, B - a + d)
bounds = []
for i, s in enumerate(segs):
    typ, dur = s.get("in", ["cut", 0])
    d = 1 if typ == "cut" else max(2, F(dur))
    bounds.append((F(s["t"]), d, d // 2))

inputs, chains = [], []
for i, s in enumerate(segs):
    B, d, a = bounds[i]
    start = 0 if i == 0 else B - a
    if i + 1 < len(segs):
        B2, d2, a2 = bounds[i + 1]; stop = B2 - a2 + d2
    else:
        stop = total
    n = stop - start
    if s["img"] is None:
        inputs += ["-f", "lavfi", "-i", f"color=black:s={W}x{H}:r={FPS}:d={n / FPS + 1:.3f}"]
        chains.append(f"[{i}:v]format=yuv420p,setsar=1,trim=end_frame={n},setpts=PTS-STARTPTS[c{i}]")
        continue
    sat, con = s.get("sat", SAT), s.get("contrast", 1.0)
    b = brightness(s["img"], con)
    N = max(n - 1, 1)
    e = EASE[s.get("ease", "inout")].format(N=N)
    z = f"{s['z0']}+({s['z1']}-{s['z0']})*{e}"
    print(f"  {s['t']:5.2f}s {s['img']}: {n / FPS:.2f}s, brightness {b:.2f}, sat {sat}, contrast {con}, zoom {s['z0']}->{s['z1']}")
    inputs += ["-i", f"images/{s['img']}.jpg"]
    chains.append(
        f"[{i}:v]crop=iw*{1 - 2 * INSET}:ih*{1 - 2 * INSET},"
        f"scale={W * SS}:{H * SS}:force_original_aspect_ratio=increase:flags=lanczos,crop={W * SS}:{H * SS},setsar=1,"
        f"zoompan=z='{z}':d={n}:x='(iw-iw/zoom)*{s['fx']}':y='(ih-ih/zoom)*{s['fy']}':s={W}x{H}:fps={FPS},"
        f"eq=contrast={con}:saturation={sat / SAT:.3f},hue=s={SAT},colorbalance=rh=0.03:gh=0.015:bh=-0.03:rs=0.02:bs=-0.02,"
        f"colorchannelmixer=rr={b:.3f}:gg={b:.3f}:bb={b:.3f},vignette=angle=PI/4.5,"
        f"noise=alls={GRAIN}:allf=t,format=yuv420p,trim=end_frame={n},setpts=PTS-STARTPTS[c{i}]")

prev = "c0"
for i in range(1, len(segs)):
    B, d, a = bounds[i]
    chains.append(f"[{prev}][c{i}]xfade=transition=fade:duration={d / FPS:.4f}:offset={(B - a) / FPS:.4f}[x{i}]")
    prev = f"x{i}"
fo = plan.get("fade_out_end", 0)
chains.append(f"[{prev}]trim=end_frame={total},setpts=PTS-STARTPTS"
              + (f",fade=t=out:st={END - fo:.3f}:d={fo}" if fo else "") + "[bg]")

def run(args):
    print("+ ffmpeg", args[args.index("-filter_complex") - 1] if "-filter_complex" in args else "", flush=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)

run([*inputs, "-filter_complex", ";".join(chains), "-map", "[bg]",
     "-c:v", "libx264", "-preset", "veryfast", "-crf", "10", "-pix_fmt", "yuv420p", "-r", str(FPS), "bg_v2.mp4"])
run(["-i", SRC, "-i", "bg_v2.mp4", "-filter_complex",
     "[0:v]format=gbrp,setsar=1[t];[1:v]format=gbrp,setsar=1[b];[t][b]blend=all_mode=lighten,format=yuv420p[v]",
     "-map", "[v]", "-map", "0:a", *X264, "-c:a", "copy", "-movflags", "+faststart", "final_v2.mp4"])
TW, TH = 1080, 1920
fh = round(H * TW / W / 2) * 2
run(["-i", "final_v2.mp4", "-i", "bg_v2.mp4", "-filter_complex",
     f"[1:v]scale=-2:{TH},crop={TW}:{TH},gblur=sigma=40,eq=brightness=-0.04[fill];"
     f"[0:v]scale={TW}:{fh}:flags=lanczos[fg];[fill][fg]overlay=0:({TH}-{fh})/2,setsar=1,format=yuv420p[v]",
     "-map", "[v]", "-map", "0:a", *X264, "-c:a", "copy", "-movflags", "+faststart", "final_v2_tiktok.mp4"])
print("done")
