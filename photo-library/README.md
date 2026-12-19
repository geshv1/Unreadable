# GESHV1 photo & footage library

A browsable library of real photographs and free video clips for GESHV1 videos.
Open `index.html` (or the published gallery link) to browse. Every photo has a thumbnail, title,
category, source, Commons link, photographer (where the Commons page gives one), rights, matching
book line, caption placement, video use and format notes.

## What's here

| File | Deliverable |
|---|---|
| `index.html` | Visual gallery with every deliverable, as tabs |
| `catalogue.json` / `catalogue.csv` | **1. Master library**: 302 photographs, categories A–H |
| tabs in `index.html` | **3. Professional & status** (A+E), **4. Fitness & discipline** (B+D+H), **5. Psychology & mental strength** (C+F+G) |
| `iconic.json` | **2. Iconic cinema & culture**: 9 archive photos with a reuse licence (Ali, Arnold, Bolt, Kobe, Senna, Jordan, Sugar Ray Robinson, Jack Johnson, Bruce Lee) plus 25 copyrighted references (Getty, Magnum, SI, NBA, film stills), linked only |
| `footage.json`, `footage_thumbs/` | **6. Video footage**: 68 Mixkit clips, each checked as Free Licence on its own page |
| `quote_matching.json` | **7. Quote-to-image matching**: all 45 book lines from the brief, word for word, three visual directions each |
| `top50.json` | **8. Top 50** with reasons |
| `thumbs/` | 480 px previews |
| `fetch_full.py` | Downloads full-resolution files (`--top`, `--cat B`, or IDs) |

Categories: A high status & success (38) · B workout, fighting & discipline (66) · C confidence & composure (33) ·
D winning & elite performance (27) · E work ethic & ambition (22) · F solitude & independence (45) ·
G psychology & strategy (37) · H pain, pressure & resilience (34).

## Rights (read before posting)

- **Photos:** all 302 come from Wikimedia Commons via PD12M, a dataset that only accepts CC0 or Public
  Domain Mark images. 207 are CC0 and 94 carry a Public Domain Mark. One (p759) has no tag in the record,
  so it's marked unverified. Each file's MD5 matches the dataset record, so these are the original files.
  The "Find on Commons" link looks up the exact file by its SHA-1 fingerprint. Check the Commons page
  before commercial use: a Commons tag is the uploader's claim, not a legal guarantee.
- **People:** recognisable people (athletes, celebrities, politicians) can have publicity rights even in a
  public-domain photo. Don't make it look as if they endorse the book. US military photos are public
  domain but must not suggest military endorsement.
- **Creative Commons (iconic i03–i06):** show the credit line given in each entry. If you edit a BY-SA
  photo, the result keeps the same licence.
- **Getty / Magnum / SI / NBA / film stills:** copyrighted. Use them only as a reference for framing.
  They are linked, not copied.
- **Footage:** Mixkit Free Licence allows commercial use with no credit, but you can't resell a clip on its
  own. 45 clips found during research were under Mixkit's *Restricted* licence (personal use only)
  and were removed.

## Sources that couldn't be searched from here

Unsplash (anti-bot block), Pexels (needs a free API key), Pixabay (Cloudflare check), Openverse
(rate-limited) and Library of Congress (Cloudflare check). A free Pexels API key, added in the
environment settings, would let a later session add modern, commercial-free stills.

## Format

The brief asks for 9:16 (1080x1920); the current TikTok rule in `CLAUDE.md` is 4:3 (1440x1080).
Each photo's "format" note covers both: landscape photos are ideal for 4:3 and need a pan or blurred
fill for 9:16. The "Vertical-ready" filter shows the portrait-shaped ones.
