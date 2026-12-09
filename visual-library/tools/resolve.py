"""Step 1: resolve curation entries against WikiArt metadata and pull 750 px reference images.

usage: python resolve.py CACHE_DIR   (CACHE_DIR holds wikiart_meta.parquet; writes refs/ and resolved.json there)
"""
import json, os, re, sys, unicodedata
import pandas as pd, pyarrow.parquet as pq
from huggingface_hub import HfFileSystem
sys.path.insert(0, os.path.dirname(__file__))
from curation import C

cache = sys.argv[1]
t = pd.read_parquet(os.path.join(cache, "wikiart_meta.parquet"))
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()).strip("-")[:60]
out, missing = [], []
for cat, artist, pat, themes, use in C:
    m = t[t.artistName.str.contains(artist, case=False, regex=False) & t.title.str.contains(pat, case=True, regex=True)]
    if not len(m):
        missing.append((artist, pat)); continue
    r = m.sort_values("width", ascending=False).iloc[0]
    year = None if pd.isna(r.completitionYear) else int(r.completitionYear)
    out.append({
        "id": f"{slug(r.artistName.split()[-1])}--{slug(r.title)}", "category": cat, "artist": r.artistName, "title": r.title,
        "year": year, "movement": list(r.styles), "genre": list(r.genres), "media": list(r.media) if r.media is not None else [],
        "collection": (list(r.galleries) or [r.location or ""])[0], "size_cm": [r.sizeX, r.sizeY] if not pd.isna(r.sizeX) else None,
        "themes": themes, "use": use, "wikiart_page": f"https://www.wikiart.org/en/{r.artistUrl}/{r.url}",
        "ref": {"shard": int(r.shard), "row": int(r.row), "w": int(r.width), "h": int(r.height)}})
print(len(out), "resolved;", len(missing), "missing:", missing)

# pull the reference images (750 px) from the dataset, grouped per shard
fs = HfFileSystem(); os.makedirs(os.path.join(cache, "refs"), exist_ok=True)
by = {}
for e in out:
    if not os.path.exists(os.path.join(cache, "refs", e["id"] + ".jpg")): by.setdefault(e["ref"]["shard"], []).append(e)
for s, items in by.items():
    with fs.open(f"datasets/asahi417/wikiart-all/data/test-0000{s}-of-00009.parquet", "rb", block_size=1 << 20) as f:
        pf = pq.ParquetFile(f); starts, acc = [], 0
        for g in range(pf.num_row_groups): starts.append(acc); acc += pf.metadata.row_group(g).num_rows
        groups = {}
        for e in items:
            g = max(i for i, st in enumerate(starts) if st <= e["ref"]["row"]); groups.setdefault(g, []).append(e)
        for g, es in groups.items():
            tab = pf.read_row_group(g, columns=["image"])
            for e in es:
                img = tab.slice(e["ref"]["row"] - starts[g], 1).column("image")[0].as_py()
                open(os.path.join(cache, "refs", e["id"] + ".jpg"), "wb").write(img["bytes"])
    print("shard", s, "done", flush=True)
json.dump(out, open(os.path.join(cache, "resolved.json"), "w"), indent=1, ensure_ascii=False, default=str)
