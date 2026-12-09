"""Render the Romantic-painting background under the burned-in captions.

usage: python3 render.py [--test]   (run from romantic-video/)
  --test  substitutes any missing image with one that exists (layout check only)

Outputs: bg.mp4 (paintings only), final.mp4 (1398x1080), final_tiktok.mp4 (1080x1920).
"""
import json, os, subprocess, sys

SRC, W, H, FPS, DUR = "source.mov", 1398, 1080, 24, 35.0
XF = 0.3            # crossfade length
BRIGHT = 0.50       # 45-55% brightness
SAT = 0.80          # slight desaturation
ZOOM = 0.08         # Ken Burns 1.00 -> 1.08
SS = 3              # supersample factor for smooth zoompan
X264 = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS)]

test = "--test" in sys.argv
segs = json.load(open("plan.json"))["segments"]
have = [s["image"] for s in segs if os.path.exists(f"images/{s['image']}.jpg")]

inputs, chains = ["-f", "lavfi", "-i", f"color=black:s={W}x{H}:r={FPS}:d={segs[0]['cut'] + XF / 2:.3f}"], ["[0:v]format=yuv420p,setsar=1[c0]"]
for i, s in enumerate(segs):
    img = s["image"]
    if not os.path.exists(f"images/{img}.jpg"):
        if not test:
            sys.exit(f"missing images/{img}.jpg")
        img = have[i % len(have)]
    start = s["cut"] - XF / 2
    end = segs[i + 1]["cut"] + XF / 2 if i + 1 < len(segs) else DUR
    n = round((end - start) * FPS)
    inputs += ["-i", f"images/{img}.jpg"]
    chains.append(
        f"[{i + 1}:v]scale={W * SS}:{H * SS}:force_original_aspect_ratio=increase:flags=lanczos,"
        f"crop={W * SS}:{H * SS},setsar=1,"
        f"zoompan=z='1+{ZOOM}*on/{max(n - 1, 1)}':d={n}:x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':s={W}x{H}:fps={FPS},"
        f"hue=s={SAT},colorchannelmixer=rr={BRIGHT}:gg={BRIGHT}:bb={BRIGHT},"
        f"format=yuv420p,trim=end_frame={n},setpts=PTS-STARTPTS[c{i + 1}]")

prev = "c0"
for i, s in enumerate(segs):
    out = f"x{i + 1}"
    chains.append(f"[{prev}][c{i + 1}]xfade=transition=fade:duration={XF}:offset={s['cut'] - XF / 2:.3f}[{out}]")
    prev = out
chains.append(f"[{prev}]trim=duration={DUR},setpts=PTS-STARTPTS[bg]")

def run(args):
    print("+", " ".join(args[:6]), "...", flush=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)

# 1) paintings-only track (near-lossless intermediate)
run([*inputs, "-filter_complex", ";".join(chains), "-map", "[bg]",
     "-c:v", "libx264", "-preset", "veryfast", "-crf", "10", "-pix_fmt", "yuv420p", "-r", str(FPS), "bg.mp4"])

# 2) final: lighten-blend in RGB so white captions stay on top; audio copied untouched
run(["-i", SRC, "-i", "bg.mp4", "-filter_complex",
     "[0:v]format=gbrp,setsar=1[t];[1:v]format=gbrp,setsar=1[b];"
     "[t][b]blend=all_mode=lighten,format=yuv420p[v]",
     "-map", "[v]", "-map", "0:a", *X264, "-c:a", "copy", "-movflags", "+faststart", "final.mp4"])

# 3) 9:16 TikTok: final centred, blurred painting fill above/below (captions not blurred into the fill)
TW, TH = 1080, 1920
fh = round(H * TW / W / 2) * 2
run(["-i", "final.mp4", "-i", "bg.mp4", "-filter_complex",
     f"[1:v]scale=-2:{TH},crop={TW}:{TH},gblur=sigma=40,eq=brightness=-0.04[fill];"
     f"[0:v]scale={TW}:{fh}:flags=lanczos[fg];"
     f"[fill][fg]overlay=0:({TH}-{fh})/2,setsar=1,format=yuv420p[v]",
     "-map", "[v]", "-map", "0:a", *X264, "-c:a", "copy", "-movflags", "+faststart", "final_tiktok.mp4"])
print("done")
