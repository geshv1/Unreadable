# Model adapters

Apply only the adapter for the tool he named. Features change fast: when he names a tool, check its current
prompting docs if you can (web search/fetch) and update this file, with the date, in the section below.

Last reviewed: 2026-12-21 (from general knowledge; not yet checked against live docs).

## Video

**Veo**
- Add an audio line (ambience, SFX, music mood). Spoken lines go in quotes: `A low voice says: "Nobody's coming."`
  Keep voices off-camera or from a faceless figure.
- Supports a start frame: for *Animate it*, tell him to upload the image as the first frame.
- Has a separate negative field: put the NEGATIVE there, not in the prompt.

**Kling**
- Simple, physical action in plain order; one clear movement per subject.
- Always fill the negative prompt field.
- Strong at image-to-video: start frame (and end frame where offered) for *Animate it*.

**Runway**
- Lead with the camera move, explicit: "Slow dolly in. ..." / "Static locked-off shot. ..."
- Image-to-video prompts describe motion only; the image carries the look.
- No negative field: phrase everything positively ("empty background", not "no people").

## Image tools

**Midjourney** — image order; end with `--ar 9:16`; negatives as `--no face, text, watermark`; mention he
can add his upload as an image/style reference.

**Nano Banana (Gemini image)** — full natural sentences in image order; state "vertical 9:16" in words (or
set it in the app); accepts reference images and edits well, so attach the upload when he has one.

**FLUX** — natural language, image order; set aspect ratio in the app; no negative field, phrase positively.

**Ideogram** — best when the image must contain readable text (ebook covers, thumbnails): put the exact
title in quotes and say where it sits; set aspect ratio in the app; has a negative field.

## Not named

Default structure, no extras. Include NEGATIVE at Medium/Large. At Large, ask which tool first.

## Updates log

<!-- Add dated notes here when you check a tool's current docs. -->
