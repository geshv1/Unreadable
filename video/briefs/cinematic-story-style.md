# THE CINEMATIC STORY FORMAT: "The Reactive / The Unreadable"
Locked with **Ep. 17 "Composure"** (`episodes/ep17-composure/`, the template; copy it).
Read this before making any episode in this format. It records everything the owner asked for over many revisions, so
none of it has to be explained again.

---

## 1 · The structure (≈ 45–60 s)
1. **Narrator hook** (2 scenes). The jacked front narrator states the book principle. Each sentence gets its own world.
2. **Black card "THE REACTIVE"** (deep trailer announcer).
3. **Reactive scene A** (e.g. the ring) and **Reactive scene B** (e.g. the office). He fails under pressure.
4. **Black card "THE UNREADABLE"**.
5. **Unreadable scene A and B**: the *same* two situations, the same side characters and the same pressure lines. He wins.
6. **Narrator conclusion**: 2–3 short, strong sentences about the *life principle*, one scene each. The last one hands
   straight into the CTA.
7. **CTA**: "Who are you really, when no one's watching? Take the free quiz from my bio and find out." The quiz card
   shows the **four types from the book** (Nice Guy, Overthinker, Hothead, Dreamer), never "Reactive vs Steady".

**Cast:** minimal. **One side character per scene**: the sparring partner and the boss. The main characters keep their
signature looks: the red-cap Reactive (`kind:'reactive'`) and the white Unreadable/Steady (`kind:'steady'`). Side
characters use `kind:'other'`; the boss wears a tie via `drawHeld: tie`.

## 1b · Variant B: the COLD-OPEN ANNOUNCEMENT (owner's request, for future episodes)
Same style, same quality, same minimalism and every rule in this file. Only the order changes, so the video opens on the
hook that grabs attention:
1. **Cold open: the cinematic announcement.** The deep trailer announcer opens the video on black (or over a striking
   first image) with a short, powerful announcement. **Ask the owner what the announcement says**; never invent it
   without asking. The first frame is already gripping, with the title slamming in on the word.
2. **THE REACTIVE**: his announcement card, **in a different visual style from the cold open** (vary the type
   treatment, reveal and motion), then his scenes doing his thing.
3. **THE UNREADABLE**: his announcement card (again a different style), then the same situations handled his way.
4. **The narrator explains the situation**: what we just watched and why it happened (the principle).
5. **The conclusion**: 2–3 short, strong lines about the life principle, the last one handing into the CTA.
6. **The CTA**: the four-types quiz card.

## 1c · Variant D: "TWO MEN, ONE MOMENT", narrated the whole way (owner's spec)
Same style, quality and minimalism, and every rule in this file. **The narration runs continuously through the whole video.**
1. **Hook, said by the narrator ON SCREEN** (his first scene): "Two men. Exact same moment. One of them succeeds, the
   other only fails." The first frame grips. (Made for Ep. 18; ask the owner before reusing workflow D.)
2. **Short black transition.**
3. **"The first one… The Unreadable."** Dramatic, cinematic, heavily authoritative. The narration explains who he is
   and his strong points. Show the situation; he solves the problem in his style (composed, `knowing`/`resolve`/`assured`).
4. **Short black transition.**
5. **"The second one… The Reactive."** The exact same structure: his traits, the same situation, and he fails in his
   style (emotion takes over).
6. **Short black transition.**
7. **The narrator character returns on screen** and talks to the viewer: both outcomes, the two characters' traits,
   how to handle it like the Unreadable, then a direct connection into the CTA (the four-types quiz card).
Note the order: **the Unreadable comes first** here, then the Reactive.

## 0 · Before starting ANY new video: ask which workflow
Ask the owner first which workflow to use, and don't start until they answer:
- **A. Narrator style** (`briefs/narrator-style.md`, template Ep. 11)
- **B. Story format, narrator first** (this file §1, template Ep. 17)
- **C. Story format, cold-open announcement** (this file §1b). For C, also ask what the opening announcement is.
- **D. "Two men, one moment", narrated the whole way** (this file §1c): hook → black → the Unreadable → black → the Reactive → black → the narrator explains → CTA.

## 2 · Voices (the owner records them in ElevenLabs; I write the script with files, voices and settings)
| Role | Voice (ID) | Settings |
|---|---|---|
| Narrator | **Brian** `nPczCjzI2devNBz1zQrb` | Multilingual v2 · stability 50 · similarity 80 · style 15–20 · speaker boost · speed 1.0 · **no tags** |
| Announcer | **Titan – Cinematic Trailer** `ZGgk7KqsgEdrlwJ93DA8` | Multilingual v2 · stability 60 · style 30 · speed 0.9 |
| Reactive | **Jett** `6IwYbsNENZgAB1dtBZDp` (alt. Harry `SOYHLrjzK2X1ezoPC6cr`) | Eleven v3 with tags `[angry][shouting]`, `[panicked]` |
| Unreadable | **Adam – Brooding** `IRHApOXLvnW57QJPQH2P` | Multilingual v2 · stability 65 · style 10 · speed 0.95 · calm, no tags |
| Sparring partner | **Callum – Husky Trickster** `N2lVS1w4EtoT3dr4eOWO` | Eleven v3 `[smug]` |
| Boss | **Atlas Pro** `NgBYGKDDq2Z8Hnhatgma` | Multilingual v2 · stability 60 · similarity 80 · style 20 · low, cold, controlled, never shouting |

- **Script rules:**
  - One file per line, named `N1, N2, A1, S1, R1, B2, U1, C1…`, with about 0.3 s of silence at each end.
  - Give the delivery notes and a target length for each line.
- **Dialogue must make sense against both replies.** The same boss line is used for both men (e.g. "The whole board is
  watching. Lose this, and you're done." → "Are you serious?!" / "Even better. Let me show you.").
- **Conclusion lines:** short. The owner rejected long ones.
- **Spoken text vs the script:** the take may differ from the script (e.g. "Other reacts…", "But obeying it is.").
  **Caption what is actually spoken.** Check every file with the CTC model's greedy read and tell the owner.

## 3 · The build pipeline (`episodes/ep17-composure/build.py`, run it after every timing change)
1. Copy the uploads to `vo/<NAME>.mp3`, write `align/<NAME>.txt` with the exact spoken text, then run
   `python3 video/tools/ctc_align.py vo/X.mp3 align/X.txt align/X.words.json --model /tmp/claude-0/w2v`.
   The model is wav2vec2-base-960h ONNX from Hugging Face (Xenova), and it prints "MODEL HEARS" for checking.
2. **Pace the voice** with `TEMPO[name]` (ffmpeg **atempo**, i.e. WSOLA).
   - **Never use the Rubber Band phase-vocoder options** (long window, independent phase). They sounded echoey and robotic.
   - Stretched files are cached in `vo/slow/` and re-aligned in `align/slow/`.
   - `VOICE_FX` adds weight to the verdict lines: low shelf, presence and a light compressor.
3. **`CLIPS`**: pieces cut from each take. Cut only at measured silences (-45 dB or lower), and set the gaps between
   pieces deliberately. Levels: all voices are evened to the same speech RMS, with small per-role offsets.
4. **`SCENES`**: `(id, action, [(cue, clip, at | '+gap')], tail, extras)`.
   - `'+x'` places a line x s after the previous line's last word.
   - The scene length follows the voice.
   - Extras: `jab`, `die` (beat times), `fadeIn`, `fadeOut`, `blackHold`, `cam`.
5. **Generated output** (`episode.js`, never hand-edit it):
   - `narration` (word-synced narrator captions)
   - `dialog` (one subtitle card per sentence)
   - `vo` (every word's time)
   - `sfx` (cues relative to their scene)
   - one mixed `vo/composure-final.wav`
6. In `actions.js`, `W(sc, cue, word, end)` gives a spoken word's time inside the scene. **Every beat (punch, slam,
   gesture, camera move, grade) keys to a word.**

## 4 · Pacing (the owner's most repeated note)
- **Not rushed, not empty.** He rejected both extremes: "too fast, I couldn't comprehend" and "you waste seconds".
- Voices at a natural, slightly dynamic pace (~0.9–1.0×). Pauses **only where they mean something**: before the verdict
  word, between title words ("The… Reactive."), and after the hook line.
- **Every story scene opens with ~0.6 s of establishing time** (the fighters circle, he presents) before anything happens.
- **Every scene ends with a held beat** (~0.3 s after the outcome, more on story outcomes) so the viewer understands it
  and *feels* it.
- **Emotional payoff after each outcome:**
  - a slow-motion ramp on the impact (`slowmo`)
  - the camera slowly pushes into the main character's face
  - the grade shifts (`mood(g,'cold')` for a loss, `mood(g,'warm')` for control)
  - the room sound falls away
- Context lines in the top band of story scenes: **"THE PRESSURE · …"** at the start and **"THE RESULT · …"** at the
  outcome. These made the story understandable.

## 5 · Transitions (the owner's final choice)
- **Narrator ↔ narrator:** hard cut.
- **Into the black cards:** "pow". A flicker of black (`fadeOut 0.05` / `fadeIn 0.04`), then the title **slams in on the
  announcer's word**, with an anamorphic streak and a light sweep through the letters while the card drifts in.
- **Between story scenes:** a **short black dip with a beat of black** (`fadeOut ~0.16–0.2`, `fadeIn ~0.14–0.2`,
  `blackHold ~0.12–0.18`). The Reactive → Unreadable switch gets a slightly longer black beat.
- **Into the conclusion:** a **dramatic fade**: `fadeOut 0.45`, then `blackHold 0.3` and `fadeIn 0.4`.
- **Avoid:** long plain fades, dissolves (fine in the engine but not used), and snap zooms on cuts (`cutPunch`/`cutFlash`
  exist but are **off**).

## 6 · Camera (professional, never gimmicky)
- **Story scenes use `cam: {zoom: 1}`.** The action directs a **shot list**: `KEYS = [[t, {z, cx, cy, r}, moveSeconds]]`,
  read with `shotAt` → `camOf`.
- **Grammar:**
  - Open on a wide shot with a slow push.
  - A **medium shot on whoever speaks** (z ≈ 1.3–1.35).
  - Pull back to wide for the action.
  - Slow push into the face for the aftermath (z ≈ 1.45–1.5).
  - Moves take 0.4–0.7 s, eased. The aftermath push takes 1.5–1.8 s.
- **Tilt:** at most 0.02 rad, and only on the Reactive's anger. Handheld drift stays tiny.
- **Punch-zoom on impacts:** tiny (≈ 0.035) or none.
- **Depth:**
  - `dof(g, z)` darkens the background on tight shots.
  - Blurred foreground plates (`ringFG`, `officeFG`) sit in front with parallax.
  - Beams with drifting haze.
  - The cinema panel (top 560, bottom 1330).

## 7 · Animation: realism (engine + helpers in `ep17/actions.js`)
- **`ep.smooth: 0.045`**: temporal pose smoothing in `player.js`. Every numeric pose field is averaged over a gaussian
  window, so keyframes ease with natural follow-through. `mouth`, `blink`, `speak` and `face` are excluded.
- **Fighters never stand still.** `bounce(pose, tl, phase)` keeps them on the balls of their feet. Everyone else uses
  `alive()`: breathing and weight shifts.
- **Punches physically connect.** Compute reach (jab hand ≈ 46 rig units × 4.3 px) and **step the striker into range**.
  The strike sequence is chamber, snap out, hold a beat, then a slower recovery. The target reacts with **`snapBack()`**
  (the head snaps back and the torso recoils).
- **Walking:** `gait(base, phase, stride)`, with the phase taken from distance travelled, so feet stay planted. The body
  is highest at mid-stance, leans slightly forward, and the arms swing against the legs. Starts are eased with `ramp()`.
  Never slide a figure.
- **The Unreadable** is loose, never stiff:
  - his shoulders and chin drop as he breathes out before he moves
  - he leans to close the laptop
  - his weight and his free hand stay alive while he draws
  - he relaxes his guard after winning
- **The narrator** (front rig, `host()`, `V.frontGesture`) needs real body language for the verdict:
  - head down → eyes up to the lens on the key word → a slow head shake on "isn't the problem"
  - step forward with one hard `chop` on the verdict word → settle with folded arms
  - in the CTA, he leans in on the question, glances away on "no one's watching", then presents the card.

## 8 · Faces
- **The Unreadable:**
  - default **confident and focused** (`focus`/`resolve`, `assured` once he's handled it); `neutral` only in passing
  - `knowing` when baited (one brow up a touch, the corner of the mouth turns)
  - `resolve` under pressure
  - `assured` after handling it (relaxed lids, a small closed half-smile)
  - **never** `proud`/`grin`/`laugh` on him
- **The Reactive:** `focus` → `shock` → `nervous` → `fear` → `shout` → `dizzy` → `shame`/`tearful`.
- **Partner:** `sneer`.
- **Boss:** `focus` (cold) → `angry` at the outburst → `smile` when impressed.
- **While speaking:** set `speak: speak(sc, cue, tl)`. The rig keeps the expression's eyes and brows and animates only the
  mouth. Shouting expressions use their own mouth via `mouth:`.

## 9 · Captions
- **Narrator:** word-synced in the top band (`narrationY 420`). A **different style per line**, picked by meaning, and
  **mainly the italic serif styles** (owner's preference): serif, quote, underline, strike, redact, giant, stack, whisper,
  dissolve. Use the sans styles (pop, outline, type, karaoke) only as a rare accent.
  - Red for warnings, gold for control/talent.
  - The first line is on screen on frame 0.
- **Dialogue:** movie subtitles **directly under the speaker as the shot frames them** (`sub()`, with the position fixed
  per card so it never smears).
  - Instrument Serif at 62 px, white, with a small spaced-caps name label above (REACTIVE in red, UNREADABLE in white,
    others in grey).
  - **One card per sentence**, on with its first word and off ~0.3 s after its last.
  - Always clamp the whole line inside the frame.
- **Title cards:** a huge 900-weight word on black, "T H E" above it, and a line that grows under it. The Unreadable's
  card is revealed by a sliding redaction bar.

## 10 · Sound (the owner rejects anything "cheap")
- **Only real, physical, purposeful sounds:**
  - punches that land
  - a jab on the gloves
  - a body or knee hitting the canvas
  - the laptop slam and the lid closing
  - deep title-card booms (`bump`, heavy)
  - one hit on the hook's key word and one on the verdict word
  - bag punches
- **Never:** whooshes, the `air` noise textures (breaths, rumbles, room hiss), ticks/clicks, page flips, footstep scuffs,
  synthetic heartbeats, or a hit on every cut.
- Mix: two-pass loudnorm to **-14 LUFS** (`loudness` in the episode). Sound effects are automatically ducked under the voice.

## 11 · Render & QA
- **Stills first:** `node video/render.cjs <ep> --stills t1,t2,…`. Make contact sheets with ffmpeg `xstack`, and check:
  - punch contact frames
  - subtitle positions
  - aftermath shots
  - the title cards
  - the caption on frame 0
- **Full render:** `node video/render.cjs <ep>` (HQ: motion blur 5, bloom), run in the background. It writes
  `out/<title>.mp4` and `out/<title>-sfx.mp4`.
- **After the render:** check the length and loudness (`ebur128`), grab frames from the final file, **send
  `out/<title>-sfx.mp4`**, then commit and push.
- **Stop hook:** never commit an mp4 while a render is still writing it.

## 12 · Look
- Classic stickmen (the clothed "cine" rig was rejected as "too defined").
- Clean backgrounds: no star dots, dust or grid.
- Real-looking sets with practical lights, lens bokeh and haze.
- Film grain 0.05, vignette 0.85, and the cinema panel.
- Cinematic and emotional, "like a series people watch and actually learn from", never flat 2D.

## 13 · Design principle (the owner's direction since Ep. 19)
Combine **minimalism** (Ep. 17–18: a small cast, one situation per scene, room to breathe, an emotional payoff) with
**detail** (Ep. 10 / 16: a new world per sentence, with one precise, personal object that tells the story on its own, e.g.
"NEW ME v7"). Every episode needs a **deeper meaning** than the surface habit (Ep. 19: consistency = self-trust; each
quit teaches him his word means nothing, and each small proof teaches him to believe himself). No generic montages.

## 14 · What NOT to do (Ep. 19 "Small Proofs" was rejected: "not original, not much sense")
- Don't build a video from **generic self-improvement shorthand** (a notes app "NEW ME", sticky notes, marble jars, streak
  apps, rep and page counters, calendars full of crosses). Those are clichés, not stories.
- A concept list or montage is not a story. What worked (Ep. 17, Ep. 18): **one real situation** with real pressure, a choice,
  and a consequence you can feel, played for both men side by side.
- Originality comes from a **specific, surprising real-life moment** viewers recognise but haven't seen dramatised, and from
  the book's own sharp insight, not a motivational poster.

## 15 · Rejected (Ep. 20 preview "Everyday Life")
The "more detailed" look (rig `f.detail`: hoodie strings, pocket, cap seams, ear, nose, sneakers, plus a cluttered detailed
bedroom with a poster, shelf, chair and rug) was rejected as "a waste of time". Don't use `f.detail` or busy prop-heavy sets
unless the owner asks. The Ep. 17/18 look is the one that works.
