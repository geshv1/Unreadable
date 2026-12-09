# TikTok Part 2: the overthinker

`final_tiktok_4x3.mp4` is ready to upload: 1440x1080 (4:3), 30 fps, 29.9 s, H.264 High, AAC 48 kHz, -14 LUFS, +faststart.
It has the same look as Part 1 (tiktok2/): paintings and black screens (51% / 49%), ivory and red Fraunces captions, grain, gate weave.

- Voice: `voiceover.mp3`, made by the user in ElevenLabs ("Chuck Miller"). Used untouched; only levelled in the mix.
- Words: `vo_words.json` (Whisper timings). The recording opens with "Have you won every argument in your head…?", a question.
  It ends on the quiz: there is no book line in this take.

## The first 2 seconds (the hook)
- Frame 0 already shows the picture and the full question, "have you won / every argument": no fade-in, readable as a still.
- An extreme close-up on the marble eyes snaps out in 0.45 s, with a red flash, a colour split, a shake and a bass hit, all on frame 0.
- 1.13 s, "in your head?": a hard cut into Piranesi's prison maze. On "head?" the frames jump back and forth with ticks (the thought replays).

## Timeline
| Time | Voice | Screen |
|---|---|---|
| 0.00 | Have you won every argument | marble face, snap zoom |
| 1.13 | in your head? | Piranesi maze, replay stutter |
| 1.82 | and missed every chance you didn't take? | Friedrich, Monk by the Sea |
| 4.62 | That's the overthinker. | black |
| 6.68 | He waits for a certainty that never comes, | Friedrich, Two Men Contemplating the Moon |
| 9.24 | so one question stops him. | black, clock ticking |
| 11.70 | Are you sure? | man with hourglass; freezes and drains on "sure?", the clock stops |
| 13.14 | That's his button. | black |
| 14.90 | Doubt. | Ribera, St Jerome, startled |
| 16.02 | The ring taught me the fix. | boxing painting (club fight) |
| 18.06 | Stop replaying. | every picture flashes past backwards, then a dead stop |
| 19.54 | Decide. | boxing lithograph, the punch lands |
| 20.54 | Don't wait to be sure. Move anyway. | Turner, Hannibal Crossing the Alps |
| 23.58 | Are you the overthinker? | black, heartbeat |
| 24.76 | Comment yes or no. | black |
| 27.58 | Free 2-minute quiz in bio. | the four types, then the "in bio." pill and geshv1.com |

## Checks
- `check_sync.py`: voice offset 0.000 s, every word captioned. "have" is flagged only because the hook text is shown from frame 0 on purpose.
- `check_captions.py`: every caption passes contrast (at least 3:1 for large text).
- Build: `python sound.py` (needs scipy), then `python render.py`. Image rights are in `images/sources.json`.
