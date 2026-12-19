"""Download full-resolution photos from the library.

usage (from the repo root):
  python3 photo-library/fetch_full.py p18 q6 q109      # chosen IDs
  python3 photo-library/fetch_full.py --cat B          # one category
  python3 photo-library/fetch_full.py --top            # the top 50
Files land in photo-library/full/ (not committed: they're large).
"""
import json, os, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
cat = json.load(open(os.path.join(HERE, "catalogue.json")))
args = sys.argv[1:]
if "--cat" in args:
    c = args[args.index("--cat") + 1].upper(); want = [p for p in cat if p["cat"] == c]
elif "--top" in args:
    ids = [t["id"] for t in json.load(open(os.path.join(HERE, "top50.json")))]; want = [p for p in cat if p["id"] in ids]
else:
    want = [p for p in cat if p["id"] in args]
os.makedirs(os.path.join(HERE, "full"), exist_ok=True)
for p in want:
    fn = os.path.join(HERE, "full", f"{p['id']}.jpg")
    if os.path.exists(fn):
        continue
    print("downloading", p["id"], p["title"], p["size"])
    urllib.request.urlretrieve(p["file"], fn)
print("done:", len(want), "photo(s) in", os.path.join(HERE, "full"))
