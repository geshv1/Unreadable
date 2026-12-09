"""Step 2: find a full-resolution copy of each resolved artwork in PD12M (Wikimedia Commons + museum open access).

Shape filter (aspect ratio) -> caption ranking (TF-IDF on title/artist/use text) -> download top candidates ->
visual match against the WikiArt reference (64x64 grey correlation). Accepts >= ACCEPT, keeps the best.

usage: python match_hires.py CACHE_DIR [TOPN]   -> CACHE_DIR/hires/<id>.<ext>, CACHE_DIR/hires.json
"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pandas as pd
from PIL import Image
from sklearn.feature_extraction.text import TfidfVectorizer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from visual_desc import D
Image.MAX_IMAGE_PIXELS = None
cache, TOPN, ACCEPT = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 30, 0.93
items = json.load(open(os.path.join(cache, "resolved.json")))
done = json.load(open(os.path.join(cache, "hires.json"))) if os.path.exists(os.path.join(cache, "hires.json")) else {}
t = pd.read_parquet(os.path.join(cache, "pd_art.parquet"))
t["ar"] = t.width / t.height
vec = TfidfVectorizer(stop_words="english", sublinear_tf=True, min_df=2, max_features=300000).fit(t.caption.sample(400000, random_state=0))
os.makedirs(os.path.join(cache, "hires"), exist_ok=True); os.makedirs(os.path.join(cache, "tmp"), exist_ok=True)

def feat(im):
    a = np.asarray(im.convert("L").resize((64, 64), Image.BILINEAR), np.float32); a -= a.mean()
    return a / (np.linalg.norm(a) + 1e-6)

for e in items:
    if e["id"] in done and ("url" in done[e["id"]] or e["id"] not in D or done[e["id"]].get("desc")): continue
    ref = Image.open(os.path.join(cache, "refs", e["id"] + ".jpg")); ar = ref.width / ref.height; rf = feat(ref)
    c = t[(t.ar > ar * 0.92) & (t.ar < ar * 1.08) & (np.maximum(t.width, t.height) > max(ref.width, ref.height) * 1.6)]
    q = D.get(e["id"]) or f"{e['title']} {e['artist']} painting {e['use']} {e['themes']}"
    c = c.assign(s=(vec.transform(c.caption) @ vec.transform([q]).T).toarray().ravel()).sort_values("s", ascending=False).head(TOPN).reset_index(drop=True)
    def job(i):
        fn = os.path.join(cache, "tmp", f"{e['id']}_{i}")
        subprocess.run(["curl", "-s", "-m", "180", "-o", fn, c.url[i]])
        try:
            im = Image.open(fn); im.draft("RGB", (256, 256)); s = float((feat(im) * rf).sum())
        except Exception: s = -1
        return s, i, fn
    with ThreadPoolExecutor(10) as ex: res = sorted(ex.map(job, range(len(c))), reverse=True)
    best = res[0] if res else (-1, None, None)
    rec = {"sim": round(best[0], 3), "desc": e["id"] in D}
    if best[0] >= ACCEPT:
        r = c.iloc[best[1]]; ext = os.path.splitext(r.url)[1] or ".jpg"
        os.replace(best[2], os.path.join(cache, "hires", e["id"] + ext))
        rec.update(url=r.url, width=int(r.width), height=int(r.height), source=r.source, license=r.license, caption=r.caption, file=e["id"] + ext)
    for _, _, fn in res:
        if fn and os.path.exists(fn): os.remove(fn)
    done[e["id"]] = rec
    json.dump(done, open(os.path.join(cache, "hires.json"), "w"), indent=1)
    print(f"{e['id'][:55]:55s} sim={rec['sim']:.3f} {'MATCH ' + str(rec.get('width')) + 'x' + str(rec.get('height')) + ' ' + rec.get('source', '') if 'url' in rec else '-'}", flush=True)
print("MATCH DONE", flush=True)
