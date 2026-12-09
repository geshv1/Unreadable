# TikTok Part 2: "The overthinker" (dark version)

**Deliverable:** `final_tiktok_4x3.mp4`
- 1440x1080 (4:3), 30 fps, H.264 High, yuv420p, AAC 48 kHz, +faststart.
- 32.0 s long, loudness −14 LUFS.
- The voiceover is the user's ElevenLabs file (Chuck Miller voice), untouched.

## Look
- **Captions:** Playfair Display Bold (OFL, `fonts/`).
  - Warm ivory #E8DDC9, with key words in muted red #B74732.
  - A soft shadow, plus a feathered shade behind captions on paintings. No outline boxes.
  - Sentence case, at most two lines.
  - Words reveal with the voice: a fade with a small settle, and key words zoom in.
- **Hook:** a young man staring straight at the viewer, extreme close on the eyes, then a snap out.
  - "Have you won" is on screen from frame 0 at a large size. "every / argument" reveals word by word, with "argument" in red.
- **End:** "Comment / YES or NO?" in large type, with a thin red rule drawing out underneath.
  - Then the quiz line, then the end card: the cracked statue dimly lit, the four quiz results, the "in bio." pill and geshv1.com.
  - The end card is held about 4 s.

## Shots and motion (each tied to the words)
| Time | Words | Picture | Motion |
|---|---|---|---|
| 0–1.1 | Have you won every argument | young man staring at the viewer (19th-c. portrait) | snap zoom, flash, bass hit |
| 1.1–1.8 | in your head? | La Tour, woman lost in thought by a candle | push in, replay stutter |
| 1.8–4.3 | and missed every chance… | ship burning at night | rising embers |
| 4.5–6.6 | That's the overthinker. | Roman marble head (photo, CC0) | emerges under a travelling light; cracks spread on "overthinker." (stone-crack sound) |
| 6.6–9.2 | He waits for a certainty… | Caravaggio, *St Francis in Meditation* | thin drifting fog |
| 9.2–11.6 | So one question stops him. | **3D brass clock (Blender, Cycles)** | ticks in sync with the sound; slow lens push |
| 11.6–13.1 | Are you sure? | demon face | freeze on "sure?" |
| 13.1–14.8 | That's his button. | the same clock, **stopped**, room dimmed | slow push |
| 14.8–16.0 | Doubt. | Caravaggio, *Incredulity of St Thomas* | hard cut |
| 16.0–18.0 | The ring taught me the fix. | Bellows-style club fight | warm light leak |
| 18.0–18.9 | Stop replaying. | earlier shots flash past backwards | light colour split, then a dead stop |
| 19.5–20.5 | Decide. | the punch | hit |
| 20.5–23.0 | Don't wait to be sure. Move anyway. | man walking bent into a storm | rain |
| 23.6–27.5 | Are you the overthinker? / YES or NO? | black (negative space) | heartbeat |
| 27.5–32 | Free 2-minute quiz in bio. | cracked statue end card | stillness |

## How it's made
- `render.py`: the frame renderer (numpy + PIL piped to ffmpeg).
- `sound.py`: the sound design and loudness pass (needs scipy).
- `clock3d/`: the 17 Blender renders. They come from `../visual-library/3d/clock_scene.py`.
- Overlays come from `../visual-library/motion/motion.py`.

## Checks
- `check_sync.py`: voice offset +0.000 s; every word is on screen when spoken.
- `check_captions.py`: 15 of 18 caption groups pass contrast.
  - "Doubt.", "Stop replaying." and "Decide." measure 1.9–2.9:1. The muted red on bright paint is below the 3:1 target, but readable at full size.
  - A brighter red would fix this if wanted.
