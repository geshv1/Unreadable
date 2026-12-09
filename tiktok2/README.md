# "Which one are you?" — TikTok edit, 4:3 landscape

**Upload this:** `final_tiktok_4x3.mp4`, which is 1440x1080 (exact 4:3), 30 fps, 27.9 s, H.264 High with AAC 48 kHz at -14 LUFS, faststart.

## What changed from the CapCut version
- The new voiceover (`voiceover.mp3`) is used, so the ending line "find your button before someone else does" now has a picture and a caption. The CapCut video stopped at 24.7 s.
- The captions were rebuilt in the same font (Fraunces Black) and timed to every spoken word, with these fixes:
  - Missing words added: "has", "which", "in bio", and "the" before each type.
  - "1" changed to "one,".
  - Words no longer jump into the wrong caption, as in "a button the", "he folds the", "him people see" and "it so which".
  - Punctuation added: `guy?` `guilt.` `sure?` `stops.` `you?` and the rest.
  - Keywords are in crimson.
- Each type gets painted metaphors, with punch-ins, shakes and flashes on the keywords.
  - "And he stops." freezes the frame and drains its colour.
  - "So which one are you?" plays on a black screen with a heartbeat.
  - A quiz card shows the four types, then "link in bio." and geshv1.com.
- Sound: the voice is levelled and lightly compressed. Everything else is synthesized here: a low drone, impacts on the keywords, whooshes on the cuts, and a clock that ticks through the Overthinker part and stops on "stops". The effects sit 10.6 dB under the voice.

## Checks
- `check_captions.py`: every caption passes the WCAG large-text contrast test.
- The voice in the final file matches `voiceover.mp3` at a 0.000 s offset.

## Images
`images/sources.json` lists each source URL and its licence. Every image is a public-domain or CC0 museum or Commons file from the PD12M dataset or `visual-library/`.

## Rebuild
`python sound.py && python render.py` (needs numpy, scipy, pillow and ffmpeg).
