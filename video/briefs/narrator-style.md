# THE NARRATOR STYLE — house format for @GESHV1 videos

This is the default format for new videos. It was locked in with Ep. 10 "Health is the one" and Ep. 11 "Underestimated".
Reference episodes: `episodes/ep11-underestimated/` (the cleanest template) and `episodes/ep10-health/`.

## Tone
- Dark-psychology motivational. Emotional, composed and quietly confident, never loud.
- Second person: talk *to* the viewer ("you").
- The narrator is confident and sophisticated, **not confrontational and never angry**. He is serious when he points, and warm when he closes.

## Length and pace (TikTok)
- About 40–45 s in total. Every scene is roughly 1–4 s.
- **Not a single wasted second**: every second illustrates the line being spoken.
- Cut scenes on the voice, **0.1 s before each phrase starts**. Use black fades (`transition: {type:'fade', pre:0.08, post:0.08}`).
- The voice starts within the first ~0.5 s (`VO` ≈ 0.45–0.55).

## Hook
The first 2 scenes are always the narrator.
- One short, punchy, dark-psychology line, split in two, e.g. "The most dangerous person in the room… / is the one they underestimate."
- Scene 1 is a wide shot of him in a real-looking set: arms folded, eyes narrowed, glancing away, one brow raised.
- Scene 2 is a **hard-cut** punch-in close-up (`cut: 'hard'` on the scene, so no black dip mid-sentence; his pose must match across the cut) (`cam {zoom:[1.3,1.38], y:-30}`): he points at the lens, then a slow one-sided smirk.

## The narrator ("host")
- A jacked white stickman with black spiky hair (front rig, `front:true, jacked:true`), facing and talking straight to camera.
- `host(tl, sc, {...})` merges `V.narratorLife()`, which gives lip flap from the captions, blinks, breathing, weight shift, small eye movements, speech nods and emphasis brows.
- Gestures blend with `V.frontGesture(tl, [[t,'name'],...])`:
  - idle, explain, palms, chest, shrug, present, point (plus `point:0..1`), wave, count, cuff, steeple
  - shh (plus `finger:1`), temple (plus `finger`), chin, hips, fold, hold, lowPalm
- Expressions:
  - `firm` (serious brows), `calm`, `smile`, `smirk:0..1` (one-sided)
  - `narrow:0..1` (squint), `browUp:±1` (one raised brow)
  - `yaw:-1..1` (head turn), `look:[x,y]`, `headTilt`, `nod`
- Motion must look human: overshoot and settle on gestures, the second hand lagging slightly, never frozen.
- He appears in about 5–6 scenes: the hook, a reaction/"turn" line, a gesture line (shh, temple, cards…), and the CTA.

## Scenes between his lines
- **Each sentence gets its own illustrated world with its own background**, matching what it says. Examples:
  - hospital, neon city, showroom, rainy bedroom, marble hall
  - lounge, casino, iceberg, chessboard, fog, ring, stairs, podium
- Use "you" (red-cap stickman, `V.R`), "they" (grey crowd, `kind:'crowd'`/`'shadow'`) and complex objects or metaphors that *explain* the principle visually:
  - balance scale, 1 + zeros, iceberg, chessboard, card fan, leashes, battery, streak calendar…
- Keep the look clean: no star dots, dust or grid; a vignette; zoomed out (`zoom ≈ 0.84`); film grain 0.05.
- Keep content inside the cinema panel (`panel {top:560,bottom:1330}`), x ≈ 100–960.

## Captions
- Word-by-word with the voice, in the top black band (`narrationY: 420`). Key words are red (`#E0344A`).
- **Prefer the italic serif styles** (owner's preference): serif, quote, underline, strike, redact, giant, stack, whisper, dissolve. Use pop/outline/type/karaoke only rarely.
- **Vary the caption style on every line** and pick the one that matches the meaning (`engine/narration.js` → `V.captionStyles`):
  - `serif`: classic italic, ghost words
  - `quote`: words come out of a blur, with a quote mark and an optional `attrib`
  - `pop`: bold capitals punching in, key word on a red slab
  - `type`: typewriter with a red cursor
  - `dissolve`: the line breaks apart and drifts away (lines about disappearing or hiding)
  - `stack`: small spaced capitals, then one huge italic key word
  - `whisper`: light, opening letter spacing; `fade:true` makes it vanish word by word
  - `underline`: red brush stroke under the key word
  - `karaoke`: a box slides word to word
  - `outline`: hollow capitals that fill as each word is said
  - `strike`: the key word gets struck through (things you reject)
  - `giant`: one word, huge (lists: `index:'01 / 04'`)
  - `redact`: the key word is hidden under a bar, then revealed (secrets, "unreadable")

## Voice and sound
- ElevenLabs, voice **Brian** (`nPczCjzI2devNBz1zQrb`).
- **The read must be confident and energetic, never whispery.** Don't use [quiet]/[intense]/[whisper] style tags.
  - With `eleven_v4`, use tags like [confident, energetic] or [warm, confident].
  - `eleven_turbo_v2_5` (about half the credits) gives a clean, confident read with no tags. Drive the energy with punctuation (short sentences, "!").
- Pace: a little fast. Tighten pauses to ≤ 0.36 s, but keep a ~0.45 s beat after the hook and before the CTA. Then `atempo=1.05`, plus light presence EQ and compression (see the Ep. 11 voiceover build).
- Measure phrase times with `ffmpeg silencedetect=noise=-38dB:d=0.15`, then map phrases to segments 1:1.
- Sound effects are minimal, physical and mature only: a few thuds or punches under the voice. **No synth whooshes, beeps or bells.**

## CTA (the last ~6 s)
- "You wonder how to achieve all of that? How to Become Unreadable, plus a free personality quiz. Link in bio!"
- The question gets its own narrator beat (`u_wonder`: hand at the chin, then open palms, with symbols from the video around him). Then the CTA scene starts on "How to Become Unreadable".
- The narrator presents the book cover (`assets/cover-unreadable.jpg`). A "+" then the FREE Personality Quiz card appears. He points at the viewer as the LINK IN BIO pill pops.
- Copy `u_cta` from Ep. 11 and set `QUIZ`/`LINK` to the measured phrase times.

## Workflow
0. If the user records the VO themselves, give them the full narration with punctuation and the settings (Brian, Multilingual v2 or Turbo v2.5, stability 45–50, similarity 75–80, style 15–25, speaker boost, speed 1.0). Template build script: `episodes/ep12-one-thing/build.py`.
1. Write the script (about 100 words, 20–25 short phrases), then generate the Brian VO.
2. Download the voiceover from `elevenlabsusercontent.com`.
   **Sync to exact words:** run ElevenLabs Scribe (`creative_transcribe_audio`, `connect_from` = the speech node; it costs 0 credits) to get per-word timestamps.
   Scribe is free only on audio generated in the account. **For an uploaded take** (e.g. one the user made), it costs credits, so use `python3 video/tools/align.py <audio> <lines.txt> <audio>.words.json` instead.
   That aligner uses the known script plus the waveform; tested against Scribe it is ≈0.05 s median and 0.14 s at p90. Read one script line per file line, with the punctuation exactly as spoken.
   Build the tightened voiceover in Python (phrase cuts, then gaps, then `atempo`), mapping every word time through the edit. Write each phrase as `{at, times:[...]}`.
   Phrases read without a real pause (their padded audio would overlap) must stay **one continuous audio piece**. Never splice them, or a sliver of audio repeats (see `build_vo` logic: `JOIN`).
   In `actions.js`, key every animation beat to a spoken word with `W(sc, 'word', nth, end?)` (see Ep. 11), never to hand-typed seconds.
3. Write `episode.js`: scenes cut on the phrases, a caption style per phrase.
4. Write `actions.js`: one action per scene, each with its own background.
5. Check `node video/render.cjs <ep> --sections` and `--stills`, then do the full render.
6. The full render also writes `out/<title>-sfx.mp4` (with voice). Commit and push, then send that file.

## Character notes (locked with Ep. 17)
- **The Unreadable (Steady)**: default **confident and focused** (`focus`/`resolve`; `neutral` only in passing) — composed, unreadable. Confidence shows only when it is earned, never smug:
  - `knowing` (one brow a touch up, the corner of the mouth turns) when someone tries to bait him;
  - `resolve` (level, slightly low brows, set mouth) under pressure;
  - `assured` (relaxed lids, small closed one-sided smile) after he has handled it — he knows his boundaries.
  - Avoid `proud`/`grin`/`laugh` on him. Motion: loose and human (weight shifts, breath that settles him, follow-through).
- **The Reactive**: wears it all on his face — `shock` → `angry`/`shout` → `dizzy` → `shame`/`tearful` in the aftermath.
- Story beats: open on a beat to read the room, the line, the outcome, then **hold** the emotional aftermath (cold grade for a loss,
  warm gold for control) before a short black dip. Punches must physically connect (step into range); walking uses `gait()` (planted feet).
