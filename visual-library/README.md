# GESHV1 Visual Library

Historical artwork for videos on Stoicism, self-mastery and fighter psychology.

| What | Where |
|---|---|
| Searchable gallery (open in a browser) | `index.html` |
| Full catalogue (every field, incl. rights) | `catalogue.json`, `catalogue.csv` |
| Images, sorted by category | `library/01_German_Romanticism/` … `library/13_Classical_Interiors/` |
| Contact sheets (one page per category) | `contact_sheets/` |
| Strongest references | `SHORTLIST.md` |
| 1080x1920 vertical-ready versions of the shortlist | `vertical/` |
| Visual identity, animation, effects, sound guides | `guides/` |
| Scripts that rebuild all of this | `tools/` |

## Rights: how to read the `rights_status` field

- **verified: CC0 / Public Domain Mark**: the file came from a museum or Wikimedia Commons release
  recorded in the PD12M dataset. Safe to use; crediting artist, title and museum is good practice.
- **UNVERIFIED reproduction rights**: the painting is old enough to be public domain, but this copy is a
  750 px WikiArt scan whose photo rights were not checked. Fine for planning and drafts. Before publishing,
  replace it with a museum or Commons copy (search the title + "Wikimedia Commons").
- Works marked "identification unverified" (some engravings and busts) are real museum objects, but the
  exact title or sitter was not confirmed. Don't name the sitter on screen without checking.

Masters are capped at 3000 px on the long side to keep the repo light. `source_url` points to the full file.

## Rebuild

From `visual-library/tools/` with a cache folder holding the datasets:
`resolve.py CACHE` → `match_hires.py CACHE 40` → `build_catalogue.py CACHE`.
