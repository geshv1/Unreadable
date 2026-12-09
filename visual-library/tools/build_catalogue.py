"""Step 3: build the library from resolved.json + hires.json + manual entries.

usage: python build_catalogue.py CACHE_DIR   (run from anywhere; writes into visual-library/)
Outputs: library/<category>/<id>.jpg, thumbs/<id>.jpg, catalogue.json, catalogue.csv,
         contact_sheets/<category>.jpg, vertical/<id>.jpg, SHORTLIST.md, index.html
"""
import csv, html, json, os, shutil, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from manual_entries import M

cache = sys.argv[1]
MAX_SIDE = 3000          # masters are capped to keep the repo light; the source URL gives the full file
SHORTLIST = [
 "friedrich--the-wanderer-above-the-sea-of-fog", "friedrich--the-monk-by-the-sea", "friedrich--two-men-contemplating-the-moon",
 "friedrich--the-sea-of-ice", "friedrich--the-abbey-in-the-oakwood", "friedrich--woman-at-a-window", "friedrich--the-chasseur-in-the-forest",
 "aivazovsky--the-ninth-wave", "turner--snow-storm-steamboat-off-a-harbour-s-mouth", "turner--the-fighting-temeraire-tugged-to-her-last-berth-to-be-broken",
 "bocklin--the-isle-of-the-dead", "bocklin--self-portrait-with-death-as-a-fiddler", "khnopff--i-lock-my-door-upon-myself",
 "hammershoi--interior-with-young-woman-from-behind", "goya--the-dog", "goya--fight-with-cudgels", "goya--the-sleep-of-reason-produces-monsters",
 "rembrandt--philosopher-in-meditation", "rosa--diogenes-throwing-away-his-drinking-cup", "caravaggio--david-with-the-head-of-goliath",
 "delacroix--jacob-s-fight-with-the-angel", "durer--knight-death-and-the-devil", "piranesi--carceri-plate", "claesz--still-life-skull-and-writing-quill",
 "dore--abdiel-and-satan", "cole--the-course-of-empire-destruction", "greek--marble-portrait-of-a-bearded-philosopher",
]
CAT_NAMES = {
 "01_German_Romanticism": "German Romanticism", "02_Dark_Romanticism": "Dark Romanticism", "03_Symbolism": "Symbolism",
 "04_Stoic_Philosophy": "Stoic Philosophy", "05_Classical_Sculpture": "Classical Sculpture", "06_Warriors_and_Fighting": "Warriors & Fighting",
 "07_Portraits_and_Character": "Portraits & Character", "08_Chiaroscuro": "Chiaroscuro", "09_Gothic_Architecture": "Gothic Architecture & Engravings",
 "10_Memento_Mori": "Memento Mori", "11_Solitude_and_Contemplation": "Solitude & Contemplation", "12_Nature_and_Adversity": "Nature & Adversity",
 "13_Classical_Interiors": "Classical Interiors"}

res = json.load(open(os.path.join(cache, "resolved.json")))
hi = json.load(open(os.path.join(cache, "hires.json")))
for d in ["library", "thumbs", "contact_sheets", "vertical"]:
    shutil.rmtree(os.path.join(ROOT, d), ignore_errors=True); os.makedirs(os.path.join(ROOT, d))

def save_master(src, cat, id_):
    im = Image.open(src); im.draft("RGB", (MAX_SIDE, MAX_SIDE)); im = im.convert("RGB")
    full = Image.open(src).size
    if max(im.size) > MAX_SIDE: im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    os.makedirs(os.path.join(ROOT, "library", cat), exist_ok=True)
    p = os.path.join("library", cat, id_ + ".jpg"); im.save(os.path.join(ROOT, p), quality=90)
    t = im.copy(); t.thumbnail((520, 520), Image.LANCZOS); t.save(os.path.join(ROOT, "thumbs", id_ + ".jpg"), quality=82)
    return p, full, im

rows = []
def rights(license_url, source, hires):
    if hires and license_url and ("publicdomain/zero" in license_url):
        return "verified: CC0 (per PD12M metadata)", "None required (CC0). Courtesy credit: artist, title, collection."
    if hires and license_url and ("publicdomain/mark" in license_url or "PD-Art" in license_url or "Public domain" in license_url):
        return "verified: Public Domain Mark (per PD12M / Commons metadata)", "None required. Courtesy credit: artist, title, collection."
    return "UNVERIFIED reproduction rights (WikiArt scan); artwork itself is public domain by age", "Use the full-resolution PD/CC0 copy once located; until then treat as unverified."

for e in res:
    h = hi.get(e["id"], {})
    if "url" in h and os.path.exists(os.path.join(cache, "hires", h["file"])):
        p, full, im = save_master(os.path.join(cache, "hires", h["file"]), e["category"], e["id"])
        src = dict(hires=True, source=h["source"], source_url=h["url"], license=h["license"], source_page=h.get("commons_page", ""), match_similarity=h["sim"])
    else:
        p, full, im = save_master(os.path.join(cache, "refs", e["id"] + ".jpg"), e["category"], e["id"])
        src = dict(hires=False, source="WikiArt (via Hugging Face dataset asahi417/wikiart-all)", source_url=e["wikiart_page"], license="", source_page=e["wikiart_page"], match_similarity=None)
    st, attr = rights(src["license"], src["source"], src["hires"])
    rows.append(dict(id=e["id"], category=e["category"], artist=e["artist"], title=e["title"], year=e["year"], movement=", ".join(e["movement"]),
                     collection=e["collection"], identification="confident (WikiArt metadata" + ("; full-res copy matched visually" if src["hires"] else "") + ")",
                     themes=e["themes"], use=e["use"], file=p, thumb=f"thumbs/{e['id']}.jpg", resolution=f"{full[0]}x{full[1]}",
                     master_resolution=f"{im.size[0]}x{im.size[1]}", rights_status=st, attribution=attr, wikiart_page=e["wikiart_page"], **src))

for m in M:
    b = json.load(open(os.path.join(cache, f"browse_{m['pick'][0]}.json")))[m["pick"][1]]
    p, full, im = save_master(b["file"], m["category"], m["id"])
    st, attr = rights(b["license"], b["source"], True)
    rows.append(dict(id=m["id"], category=m["category"], artist=m["artist"], title=m["title"], year=m["year"], movement=", ".join(m["movement"]),
                     collection=m["collection"], identification=m["identification"], themes=m["themes"], use=m["use"], file=p, thumb=f"thumbs/{m['id']}.jpg",
                     resolution=f"{full[0]}x{full[1]}", master_resolution=f"{im.size[0]}x{im.size[1]}", rights_status=st, attribution=attr, wikiart_page="",
                     hires=True, source=b["source"], source_url=b["url"], license=b["license"], source_page="", match_similarity=None))

rows.sort(key=lambda r: (r["category"], r["artist"], r["title"]))
for r in rows: r["shortlist"] = r["id"] in SHORTLIST
json.dump(rows, open(os.path.join(ROOT, "catalogue.json"), "w"), indent=1, ensure_ascii=False)
with open(os.path.join(ROOT, "catalogue.csv"), "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)

# contact sheets
try: font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
except Exception: font = ImageFont.load_default()
for cat in CAT_NAMES:
    items = [r for r in rows if r["category"] == cat]
    if not items: continue
    cols = 4; cw, ch = 420, 380
    S = Image.new("RGB", (cols * cw, 70 + ch * ((len(items) + cols - 1) // cols)), (12, 12, 12)); dr = ImageDraw.Draw(S)
    dr.text((20, 22), f"{cat.replace('_', ' ')}  ·  {len(items)} works", fill=(237, 230, 214), font=font)
    for i, r in enumerate(items):
        x, y = (i % cols) * cw + 10, 70 + (i // cols) * ch
        im = Image.open(os.path.join(ROOT, r["thumb"])); im.thumbnail((cw - 20, ch - 80)); S.paste(im, (x, y))
        dr.text((x, y + ch - 74), r["title"][:44], fill=(237, 230, 214), font=font)
        dr.text((x, y + ch - 54), f"{r['artist'][:30]} · {r['year'] or '?'}", fill=(160, 150, 135), font=font)
        dr.text((x, y + ch - 34), f"{r['resolution']}  {'HI-RES' if r['hires'] else 'preview 750px'}", fill=(140, 107, 63) if r["hires"] else (142, 27, 27), font=font)
    S.save(os.path.join(ROOT, "contact_sheets", cat + ".jpg"), quality=85)

# vertical-ready 9:16 compositions for the shortlist (brand grade, blurred fill)
def grade(im, b=0.55):
    im = ImageEnhance.Color(im).enhance(0.8); return ImageEnhance.Brightness(im).enhance(b)
for r in rows:
    if not r["shortlist"]: continue
    im = Image.open(os.path.join(ROOT, r["file"])).convert("RGB")
    W, H = 1080, 1920
    bg = im.copy(); s = max(W / bg.width, H / bg.height); bg = bg.resize((int(bg.width * s) + 1, int(bg.height * s) + 1), Image.LANCZOS)
    bg = bg.crop(((bg.width - W) // 2, (bg.height - H) // 2, (bg.width - W) // 2 + W, (bg.height - H) // 2 + H)).filter(ImageFilter.GaussianBlur(40))
    bg = grade(bg, 0.35)
    fg = im.copy(); s = min(W / fg.width, H * 0.8 / fg.height); fg = grade(fg.resize((int(fg.width * s), int(fg.height * s)), Image.LANCZOS))
    bg.paste(fg, ((W - fg.width) // 2, (H - fg.height) // 2)); bg.save(os.path.join(ROOT, "vertical", r["id"] + ".jpg"), quality=88)

# shortlist markdown
with open(os.path.join(ROOT, "SHORTLIST.md"), "w") as f:
    f.write("# Shortlist — strongest references\n\nThe images to reach for first. All have a vertical-ready version in `vertical/`.\n\n| Image | Artist · year | Use it for | Resolution | Rights |\n|---|---|---|---|---|\n")
    for r in rows:
        if r["shortlist"]: f.write(f"| **{r['title']}** | {r['artist']} · {r['year'] or '?'} | {r['use']} | {r['resolution']} | {r['rights_status'].split(' (')[0]} |\n")

# gallery
cats_html = "".join(f'<button data-c="{c}">{html.escape(n)}</button>' for c, n in CAT_NAMES.items() if any(r["category"] == c for r in rows))
cards = []
for r in rows:
    badge = "hi" if r["hires"] else "lo"
    cards.append(f'''<figure class="card" data-c="{r['category']}" data-s="{html.escape((r['title'] + ' ' + r['artist'] + ' ' + r['themes'] + ' ' + r['use'] + ' ' + r['movement']).lower())}" data-short="{int(r['shortlist'])}">
<a href="{html.escape(r['source_url'])}" target="_blank" rel="noopener"><img loading="lazy" src="{r['thumb']}" alt="{html.escape(r['title'])}"></a>
<figcaption><b>{html.escape(r['title'])}</b><span>{html.escape(r['artist'])} · {r['year'] or '?'}</span>
<em>{html.escape(r['themes'])}</em><small class="{badge}">{'Hi-res ' + r['resolution'] if r['hires'] else 'Preview 750px'} · {html.escape(r['rights_status'].split(' (')[0])}</small></figcaption></figure>''')
page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GESHV1 Visual Library</title>
<meta name="claude:search" content="A searchable gallery of historical paintings, engravings and classical sculpture for short videos about discipline and calm. Filter by category chips, a shortlist toggle or a search box; each card shows title, artist, year, themes, resolution and rights status. Dark museum-catalogue look with serif type.">
<style>
/* VOICE: quiet, museum-serious
   IDEA: a printed museum collection catalogue at night
   PICTURE: the artworks themselves, in a dense grid
   COLOUR and TYPE: near-black, aged ivory, bronze accent, muted crimson for warnings; Georgia serif
   LAYOUT: header with search and chips, then an auto-fill grid that stacks to one or two columns on phones */
:root{{color-scheme:dark}}
:root{{--bg:#0a0a0a;--ink:#ede6d6;--mut:#8d867a;--line:#2b2b2b;--bronze:#8c6b3f;--crimson:#8e1b1b}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 Georgia,"Times New Roman",serif}}
header{{padding:28px 18px 10px;max-width:1300px;margin:auto}}h1{{font-weight:400;letter-spacing:.04em;margin:0 0 4px;font-size:28px}}
p.sub{{color:var(--mut);margin:0 0 16px;font-family:system-ui,sans-serif;font-size:13px}}
.bar{{display:flex;flex-wrap:wrap;gap:6px;align-items:center}}input{{flex:1 1 240px;background:#141414;border:1px solid var(--line);color:var(--ink);padding:10px 12px;border-radius:6px;font:16px Georgia,serif}}
button{{background:#141414;color:var(--mut);border:1px solid var(--line);border-radius:999px;padding:6px 13px;min-height:44px;font:13px system-ui,sans-serif;cursor:pointer}}
button:focus-visible,input:focus-visible{{outline:2px solid var(--bronze);outline-offset:2px}}
*{{min-width:0}}body{{overflow-x:clip}}
button.on{{color:var(--ink);border-color:var(--bronze)}}main{{max-width:1300px;margin:auto;padding:10px 18px 60px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:18px}}
.card{{margin:0;background:#111;border:1px solid var(--line);border-radius:8px;overflow:hidden}}.card img{{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;filter:brightness(.92)}}
figcaption{{padding:10px 12px 12px;display:flex;flex-direction:column;gap:3px}}figcaption span{{color:var(--mut);font:12px system-ui,sans-serif}}
figcaption em{{color:#b9b0a1;font-size:13px}}small{{font:11px system-ui,sans-serif;color:var(--bronze)}}small.lo{{color:#b04a4a}}
@media(max-width:600px){{.chips{{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}}.chips button{{flex:none}}}}
.count{{color:var(--mut);font:12px system-ui,sans-serif;margin-left:6px}}</style></head><body>
<header><h1>GESHV1 · Visual Library</h1><p class="sub">Historical art for videos about self-mastery. Tap an image for its source file. Bronze = verified hi-res; red = 750px preview, rights unverified.</p>
<div class="bar"><input id="q" placeholder="Search: storm, solitude, skull, Friedrich, courage…"><button id="short">★ Shortlist</button><span class="count" id="n"></span></div>
<div class="bar chips" style="margin-top:8px"><button data-c="" class="on">All</button>{cats_html}</div></header>
<main id="g">{''.join(cards)}</main><script>
let c="",s=false;const q=document.getElementById("q"),n=document.getElementById("n"),cards=[...document.querySelectorAll(".card")];
function f(){{const t=q.value.toLowerCase().trim();let k=0;cards.forEach(e=>{{const ok=(!c||e.dataset.c===c)&&(!s||e.dataset.short==="1")&&(!t||e.dataset.s.includes(t));e.style.display=ok?"":"none";k+=ok}});n.textContent=k+" works"}}
document.querySelectorAll("button[data-c]").forEach(b=>b.onclick=()=>{{c=b.dataset.c;document.querySelectorAll("button[data-c]").forEach(x=>x.classList.toggle("on",x===b));f()}});
document.getElementById("short").onclick=e=>{{s=!s;e.target.classList.toggle("on",s);f()}};q.oninput=f;f();</script></body></html>'''
open(os.path.join(ROOT, "index.html"), "w").write(page)
print(len(rows), "works;", sum(r["hires"] for r in rows), "hi-res;", sum(r["shortlist"] for r in rows), "shortlisted")
