# Effects & Motion Graphics Reference

The painting stays the star. Effects are seasoning: if you notice the effect before the painting, remove it.

## Always on (paintings only — black stays pure black)

| Effect | Setting that works | Why |
|---|---|---|
| Brightness 45–55 % per painting | `100 / p95(luma where text sits)`, clamped | Keeps white text readable (≥ 4.5 : 1) |
| Slight desaturation | ~75 % | Stone/ivory palette |
| Warm highlight lift | `colorbalance rh=0.03 gh=0.015 bh=-0.03` | Aged-ivory feel |
| Vignette | `vignette=angle=PI/4.5` | Pulls the eye to centre/text |
| Film grain | `noise=alls=3:allf=t` (subtle) | Filmic texture; alls 6 looks nicer but triples file size |
| Edge inset 1.5 % | crop before scaling | Removes scan borders and frame remnants |

## Per-beat accents

| Effect | Setting | Use |
|---|---|---|
| Contrast + colour boost | `contrast 1.12–1.15`, `sat 0.85–1.4` | Dramatic peaks (storms, fire) |
| Crimson accent | keep reds, desaturate the rest | One emotional word or image per video |
| Atmospheric haze (to add) | soft white gradient, 5–10 % opacity, slow drift | Mountains, sea, "clarity" lines |
| Dust / embers (to add) | sparse particles, < 30 on screen | Fire, ruins — once |
| Rain / snow overlay (to add) | PD texture, screen blend, 20 % | Storm passages |
| Light rays (to add) | radial gradient from the painting's own light source | Revelation, "the moment it clicks" |
| Slight camera shake | 1–2 px, 4–6 frames | Only on an impact word; never constant |

## Motion graphics (when the viewer needs context)

- **Artwork label:** `ARTIST · TITLE · YEAR`, small caps sans, ivory 70 %, bottom-left, fades in 0.3 s after the
  painting, out before the cut. Use it for famous works and when the message references the painting.
- **Detail callout:** thin ivory circle or bracket (1–2 px) drawn around the detail (skull, hand, face) over
  0.4 s, then the camera pushes to it. One per video.
- **Numbering:** "1 / 2 / 3" large and thin when a script has a list (here the captions already do this).
- **Quote marks:** large faded serif quote marks behind a real, sourced quotation only. Source in a label.
- **Timeline / dates:** a single thin line with 2–3 dates when history matters (e.g. Seneca → today).

## Don'ts

Constant particles · lens flares · glitch except when the script is about distortion · neon glows ·
emoji · sticker-style text · covering faces · effects on the black segments (black must stay `#000`).
