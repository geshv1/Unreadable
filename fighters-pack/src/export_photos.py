"""Export every archive photo in photos.json as iPhone + Android wallpapers and write PHOTO-SOURCES.md.
usage: python3 -I export_photos.py photos.json SOURCE_DIR PACK_DIR [code ...]"""
import json, subprocess, sys, os
spec = json.load(open(sys.argv[1])); src_dir, pack = sys.argv[2], sys.argv[3]
only = set(sys.argv[4:])
here = os.path.dirname(os.path.abspath(__file__))
dev = {"iphone": (1320, 2868, "IPHONE"), "android": (1440, 3200, "ANDROID")}
for p in spec:
    if only and p["code"] not in only: continue
    src = os.path.join(src_dir, p["file"])
    for d, (w, h, folder) in dev.items():
        out = f"{pack}/01-WALLPAPERS/{folder}/FP-{p['code']}-{p['slug']}-{d}.jpg"
        os.makedirs(os.path.dirname(out), exist_ok=True)
        if p.get("mode") == "band":
            tmp = f"/tmp/band-{p['code']}.png"
            g = ["--w", "3600", "--h", str(int(3600 * p.get("band_ratio", .72)))]
            subprocess.run([sys.executable, "-I", f"{here}/grade.py", src, tmp, *g, *p.get("args", [])], check=True, capture_output=True)
            subprocess.run([sys.executable, "-I", f"{here}/band.py", tmp, out, str(w), str(h), str(p.get("top", .36))], check=True, capture_output=True)
        else:
            subprocess.run([sys.executable, "-I", f"{here}/grade.py", src, out, "--w", str(w), "--h", str(h), *p.get("args", [])], check=True, capture_output=True)
        print("ok", out)
lines = ["# Photo sources", "", "All photos are public domain, as marked on Wikimedia Commons.",
         "Before release, check each original record (Library of Congress, NARA, museum) to confirm 'no known restrictions'.", ""]
for p in spec:
    lines += [f"- FP-{p['code']} {p['slug']}: {p['title']}", f"  - Licence: {p['lic']} · Date: {p['date']}", f"  - Source: {p['page']}"]
open(f"{pack}/../PHOTO-SOURCES.md", "w").write("\n".join(lines) + "\n")
