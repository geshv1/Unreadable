# TikTok Part 5: "You can't win an argument with an idiot"

`final_4x3.mp4` is the upload file (1440x1080, 30 fps, about 55 s). Real photographs instead of paintings.
First half: hot red chaos and a jagged sound line (the idiot). Second half: blue space and one calm wave (the genius).
The two bulls that smash into each other at the start are mirrored by two spacecraft that dock at the end.

How it is made:
- `engine.py`: motion engine (cut-out figures, depth, particles, animated type)
- `render.py`: the scenes and the transitions between them, timed to `vo_words.json`
- `sound.py`: sound effects only, synthesised, timed to the same words (no music)
- `voiceover_elevenlabs.mp3` / `voiceover.wav`: narration (`voice.py` tightens the pauses, `vo_take.json` = raw timings)
- `images/`, `cut/`: photos, clean backgrounds, cut-outs, depth maps. Rights in `images/sources.json`

Rebuild: `python voice.py`, `python sound.py`, `python render.py part K 4` for K = 0..3, `python render.py join 4`.

Exact lines from the book: "Being right feels good for a minute, but being honest about where you're wrong makes you
better for good." / "In a war of egos, the one who lets go wins."
