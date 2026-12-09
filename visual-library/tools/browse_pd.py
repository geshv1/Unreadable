"""Browse PD12M art (Commons + museums) by description, for works without a reference image.

usage: python browse_pd.py CACHE_DIR key "description" AR_MIN AR_MAX N [source-regex]
-> CACHE_DIR/browse/<key>_<i>.<ext>, CACHE_DIR/browse_<key>.jpg (numbered sheet), CACHE_DIR/browse_<key>.json
Identify the right image by eye on the sheet, then register it with add_manual.py.
"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import pandas as pd
from PIL import Image, ImageDraw
from sklearn.feature_extraction.text import TfidfVectorizer
Image.MAX_IMAGE_PIXELS = None
cache, key, desc, lo, hi, N = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), float(sys.argv[5]), int(sys.argv[6])
src = sys.argv[7] if len(sys.argv) > 7 else None
t = pd.read_parquet(os.path.join(cache, "pd_art.parquet"))
t = t[(t.width / t.height > lo) & (t.width / t.height < hi)]
if src: t = t[t.source.str.contains(src, case=False, regex=True)]
vec = TfidfVectorizer(stop_words="english", sublinear_tf=True, min_df=2).fit(t.caption)
c = t.assign(s=(vec.transform(t.caption) @ vec.transform([desc]).T).toarray().ravel()).sort_values("s", ascending=False).head(N).reset_index(drop=True)
os.makedirs(os.path.join(cache, "browse"), exist_ok=True)
def dl(i):
    fn = os.path.join(cache, "browse", f"{key}_{i}{os.path.splitext(c.url[i])[1]}")
    if not os.path.exists(fn): subprocess.run(["curl", "-s", "-m", "180", "-o", fn, c.url[i]])
    return fn
with ThreadPoolExecutor(6) as ex: fns = list(ex.map(dl, range(len(c))))
cols = 6; S = Image.new("RGB", (cols * 250, 200 * ((len(c) + cols - 1) // cols)))
for i, fn in enumerate(fns):
    try:
        im = Image.open(fn); im.draft("RGB", (500, 500)); im = im.convert("RGB"); im.thumbnail((240, 175)); S.paste(im, ((i % cols) * 250 + 5, (i // cols) * 200 + 20))
    except Exception: pass
    ImageDraw.Draw(S).text(((i % cols) * 250 + 5, (i // cols) * 200 + 4), f"{i}: {c.width[i]}x{c.height[i]} {c.source[i][:18]}", fill="yellow")
S.save(os.path.join(cache, f"browse_{key}.jpg"))
c.assign(file=fns).drop(columns=["s"]).to_json(os.path.join(cache, f"browse_{key}.json"), orient="records", indent=0)
print("ok", key, len(c))
