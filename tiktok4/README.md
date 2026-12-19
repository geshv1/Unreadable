# TikTok Part 3: "Let him think he's right"

Upload file: `final_4x3.mp4`. 1440x1080 (4:3), 30 fps, H.264 High, yuv420p, AAC 48 kHz,
+faststart, 34.3 s, −14 LUFS.

- Style: follows the user's reference clip. A hard cut on every phrase, and each picture keeps
  moving the whole time (push, pull, pan, tilt, slight roll). Captions build word by word.
- Added: a small settle as each cut lands, one shared grade and grain across all the paintings,
  a "How to Become UNREADABLE" title card, and the geshv1.com end line.
- Voice: ElevenLabs, Chuck Miller voice (the user's own account), model eleven_v4, take B
  (`voiceover_elevenlabs.mp3`, `voiceover.wav`). The words were checked against `script.txt`.
- Sound (`sound.py`): low drone, a soft hit on each cut, swishes on "fears/weak", a swell into
  "You win the man", a low tone under the title.
- Pictures: `images/` (sources and rights notes in `images/sources.json`). Pollice Verso and
  Charles I in Three Positions are small WikiArt scans (rights unverified, artworks public domain
  by age), so they look slightly soft when zoomed in.

Rebuild: `python3 -I render.py preview 1.5,12.7` (checks/), then
`<python with scipy> -I sound.py` and `python3 -I render.py`.
