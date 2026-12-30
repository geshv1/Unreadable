# tiktok8: "Lights off" (45 s, never give up on what you love, free-quiz call in the first 15 s)

1440x1080, 24 fps (cinema rate), no voice, no music.

**The brand device (reuse it in every video):** everybody who loves something is lit out of deep black. The moment they say "f**k it", the
light switch clicks, picture and room sound die. In that darkness the quiz asks "Who are you when no one's watching?". Then the light comes back.
Look: silver-black, clean (no grain, no worn type), crimson is the only colour; full colour only once, at the peak ("to the world").
Small GESHV1 mark top right. The film starts with the boxer's head down (STOP) and ends with him looking up (NEVER GIVE UP).

**Quiz call: 8.5-15.0 s.** Question -> four types with the site's own taglines -> "Free quiz. 2 minutes. 10 questions." -> geshv1.com ->
"See your strength, your weakness and how people use it on you." End card 43-45 s repeats it. All facts from index.html.
Words: the user's own message; "Fear isn't a stop sign." is his book line.

Build: download the clips in `sources.json` to `src/<id>.mp4` and sounds to `sfx/<id>.wav`; `python3 look.py r <shot names from edl.py>`;
`calm.py` (removes the strobing of the stage lights); `film.py r <a> <b>` in parts of 90 frames; `sound.py -4`; join with ffmpeg. `chk.py` checks it.
All clips are Mixkit *Free* licence (never use *Restricted* ones: personal use only).

**Captions, version 2 (user: version 1 was "too bulked up and too big", wanted "a little softer").** Same condensed family in SemiBold instead of
Black, about a quarter smaller with a size ceiling (`KS`, `ZMAX` in `type3.py`), small words in Archivo 560, softer entrances and shakes,
no red slabs except behind geshv1.com. Still upright condensed capitals, not a soft serif.

**Captions, version 3 (user on version 2: "just plain and not that eye-catching", "more aesthetic").** Two typefaces with a meaning: upright condensed
capitals (Saira Extra Condensed SemiBold) = the hard words (STOP, F**K IT, NEVER); flowing italic (Playfair Display Italic 600, the site's own serif)
= what you love (love, talent, special, people); wide small capitals (Archivo) = the rest. Letters are lit from above (gradient), have a soft glow, and
light passes over them. Moves: light sweep, rack focus, lamp flicker, rise, soft push, fall. In the quiz the four types light up red in turn.

**Sound, version 3 (user: "more silent").** About 9 dB quieter (-23.5 LUFS, peak -7.5 dBFS), fewer hits, duller top end.
