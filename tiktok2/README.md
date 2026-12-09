# "Which one are you?" — TikTok edit, 4:3 landscape

**Upload this:** `final_tiktok_4x3.mp4`, which is 1440x1080 (exact 4:3), 30 fps, 27.9 s, H.264 High with AAC 48 kHz at -14 LUFS, faststart.

## The cut (v2, about 50% black and 50% paintings)
Every set-up and question is on black: "every man has a button.", "the nice guy?", "the overthinker?", "the hothead?", "the dreamer?", "so which one are you?", the quiz card, and "before someone else does." Every answer is revealed as a painting on the spoken word. `render.py` prints the split: 48.7% pictures, 51.3% black.

| Time | On screen |
|---|---|
| 0.0 | black: every man has a **button.** |
| 2.3 | black: the nice guy? |
| 3.6 | hard cut with flash and focus pull: **guilt.**, then a dissolve to a man bowed to the floor: one sigh and he **folds.** |
| 6.6 | black, with a clock ticking: the overthinker? |
| 7.9 | **doubt.**, then the Piranesi prison stairs on "one,", then the man shading his eyes: are you sure? On "**stops.**" the frame freezes, its colour drains, and the clock stops. Hard cut to black. |
| 11.5 | black: the hothead? |
| 12.6 | a rumbling volcano: one comment… Then a snap cut to the marble fighter with shake, colour split and a red flash: and he **bites.** |
| 14.7 | black: the dreamer? |
| 15.75 | **hype.** with a light leak, then the Ninth Wave closing in: every shortcut gets **him.**, then the bullfight crowd: people see it, then a punch-in on the bull: then they **press** it. Hard cut to black. |
| 20.6 | silence and a heartbeat: so which one are **you?** |
| 22.05 | black quiz card listing the four types: take the free 2-minute quiz. Then a red pill with link in bio. and geshv1.com |
| 24.6 | the Wanderer fades in with a light leak: find your **button**. Fades out on: before someone else does. |

## What I fixed from the CapCut version
- The new voiceover (`voiceover.mp3`) is used, so the last line now has a picture and a caption. The CapCut video stopped at 24.7 s.
- The captions were rebuilt in the same font (Fraunces Black), with these fixes:
  - Missing words added: "has", "which", "in bio", and "the" before each type.
  - "1" changed to "one,".
  - Words no longer jump into the wrong caption, as in "a button the" and "it so which".
  - Punctuation added.
- Each word appears 2 frames (0.07 s) before it is spoken, with a short blur-and-rise. Captions on black drift slowly toward the viewer.
- Film finish: grain, gate weave, flicker, a vignette and a warm grade.
- Sound: the voice is levelled and lightly compressed. Everything else is synthesized here and sits 11 dB under the voice: a drone that swells under the paintings, impacts, risers into the hard cuts, a clock and a heartbeat.

## Checks
- `check_sync.py`: the voice matches `voiceover.mp3` at a 0.000 s offset, and every spoken word is captioned on time.
- `check_captions.py`: every caption passes the WCAG large-text contrast test.

## Images
`images/sources.json` lists each source URL and its licence. Every image is a public-domain or CC0 museum or Commons file from the PD12M dataset or `visual-library/`.

## Rebuild
`python sound.py && python render.py` (needs numpy, scipy, pillow and ffmpeg).
