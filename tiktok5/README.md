# TikTok Part 4: "You're not doing him a favor"

`final_4x3.mp4` is the upload file (1440x1080, 30 fps, about 47 s). One red rope runs through every scene, snaps on
"let go of the rope" and ends up as the three ropes on the book cover.

How it is made:
- `engine.py`: motion engine (cut-out figures, depth, living water, rope, particles, animated type)
- `render.py`: the 15 scenes and the transitions between them, timed to `vo_words.json`
- `sound.py`: sound effects, synthesised, timed to the same words (music is switched off: `MUSIC = False`)
- `voiceover_elevenlabs.mp3` / `voiceover.wav`: narration (`voice.py` adds the pauses)
- `images/`, `cut/`: paintings, clean backgrounds, cut-outs, depth maps. Rights in `images/sources.json`

Rebuild: `python render.py tiles`, `python sound.py`, `python render.py part K 4` for K = 0..3, `python render.py join 4`.

Exact lines from the book: "Judge the pattern, not the good days." / "Not cold. Not fake. Just in control." /
"Save your energy for fights you can win."
