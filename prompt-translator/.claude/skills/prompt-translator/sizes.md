# Sizes

Count words before sending. If out of range, trim or add concrete detail (never filler).

## Small — simple, quick tasks

- 1–2 sentences, **25–45 words**.
- Subject + action + setting + 1–2 style cues + aspect ratio.
- No negative prompt, no variations.
- Output: PROMPT + 2–3 lines of "What I translated".

## Medium — content and creative posts (the everyday size)

- One flowing paragraph, **60–120 words**, in the niche file's order.
- Output: PROMPT · NEGATIVE (if the tool uses one, or no tool named) · What I translated · New words (if any).

## Large — big projects, client work, serious stuff

Ask which tool first if he hasn't named one. **200–500 words total** for everything below.

1. **Style bible** (4–6 lines): character's fixed look (clothes, build, faceless rule), location, light,
   color palette, grade, lens family. Reuse these **exact words** in every shot so the shots match.
2. **Shot list**, 3–6 shots. Each: a one-line purpose (hook, build-up, payoff, end card) + its own full
   Medium-size prompt in a code block (keep each near the low end, ~60–80 words, to stay in budget).
   Image niche: a set of 3–6 matching frames instead (cover, carousel, slideshow).
3. **NEGATIVE** prompt (one, shared).
4. **Audio and edit notes:** ambient sound per shot, where the cuts land, text-on-screen spots.
5. **Variations:** 2 alternate directions, one line each.
6. **Model notes:** tips for his tool from `models.md`.

## Default negative (edit per job)

```
visible face, clear facial features, blurry, distorted hands, extra fingers, text, watermark, logo, cartoon, oversaturated
```
(For an ebook cover that should carry the title, drop "text" and follow `niches/image.md`.)
