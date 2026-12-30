# TikTok Part 6: "Stop chasing it" (the law of attraction)

`final_4x3.mp4` is the upload file (1440x1080, 30 fps, about 63 s). Real photographs, voice and sound effects only, no music.
One golden butterfly is "it". While everything hunts it the world is cold and blue. At "Gravity" the sun arrives and the world
turns gold. The tiger that strikes at the butterfly in the first shot lies still at the end, and the butterfly lands on its nose.
The word STOP is fully on screen from the first frame.

How it is made:
- `engine.py`, `fxlib.py`: motion engine and effects (cut-out figures, particles, animated type, transitions)
- `render.py`: the scenes and the transitions between them, timed to `vo_words.json`
- `sound.py`: sound effects only, synthesised, timed to the same words
- `voiceover_elevenlabs.mp3` / `voiceover.wav`: narration (`voice.py` tightens the pauses, `vo_take.json` = raw timings)
- `images/`, `cut/`: photos, clean backgrounds, cut-outs. Rights in `images/sources.json`

Rebuild: `python voice.py`, `python sound.py`, `python render.py part K 4` for K = 0..3, `python render.py join 4`.

Exact lines from the book: "The person who needs the conversation less holds it, and the calm one sets the pace." /
"You don't think your way into a new identity; you act your way into it."

Voice: ElevenLabs "Jerry B." (eleven_v4, free credits), lowered 3 semitones so the energy stays but it sounds mature:
`ffmpeg -af "rubberband=pitch=0.8409:formant=shifted:pitchq=quality:transients=smooth"`. Direction used per part: intense, urgent (hook) /
frustrated, emotional (love, money, sleep) / building intensity (the tighter) / heartfelt, pained (empty) / low, confident (book line) /
fired up, powerful, in awe (gravity, the sun) / heartfelt (the less you search) / urgent, driving (act, build) / softly, moved (there it is) /
warm, confident (book, quiz). Key words in capitals.
