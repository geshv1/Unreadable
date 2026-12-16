# GESH STUDIO Real Sounds + Remake Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Real recorded sounds in every beat, your own kit, producer effects, and "Remake a song" that hears a song file and rebuilds it with real sounds.

**Architecture:** Samples in `studio/sounds/` (MP3 + `index.json`) loaded by `sounds.js` and played by the existing event engine (`beats.js` `voice()`), falling back to synthesis. `remake.js` turns a decoded song into an engine pattern for the whole song using the existing analyzer grid, band-onset drum detection and Basic Pitch notes (`vendor/basic-pitch.js`, lazy).

**Tech Stack:** Vanilla ES5 browser JS, Web Audio, TF.js via an esbuild bundle of @spotify/basic-pitch, Python + ffmpeg for the build script, Node/Playwright tests.

**Spec:** `docs/superpowers/specs/2026-12-15-gesh-remake-design.md`

## Global Constraints
- €0; no server; the user's audio never leaves the phone; no fetching audio from sites.
- Keys never logged or committed. Text from files/AI rendered with textContent only.
- Song files: compressed ≤ 20 MB, WAV ≤ 60 MB (existing guards).
- Credits for every sound set in `studio/sounds/CREDITS.md`; Basic Pitch licence in `studio/vendor/LICENSE-basic-pitch.txt`.
- sw.js VERSION bumps to "gesh-v7"; sounds and the Basic Pitch model go to the "gesh-data" cache (cache-first).
- Never call a remake "1:1"; the UI shows what was heard and how sure.

## Review Focus
- A song with no drums (piano ballad): drums come back mostly empty, remake still builds (no crash, notes only).
- A song whose tempo the analyzer misreads by 2x: remake still lines up (grid follows the detected beats, not a fixed BPM).
- Sounds not downloaded yet and no internet: beat plays with synth sounds and says the real sounds need one download.
- A 4-minute song on a phone: Basic Pitch shows progress and can be cancelled; memory stays bounded (process at 22.05 kHz mono).
- Switching kit while playing: the change is heard on the next notes, no stop or error.

---

### Task 1: Sound library
**Files:** Create `studio/tools/make-sounds.py`, `studio/sounds/**` (MP3s, `index.json`, `CREDITS.md`); Test `studio/tests/sounds-files.test.js`
**Produces:** `index.json` = `{kits:{808|909|707:{label, kick, snare, clap, hat, ohat, rim, perc, crash, b808:{file, base}}}, instruments:{piano|strings|brass:{label, zones:[{file, n}]}}}`; paths relative to `sounds/`. 909/707 `b808` = the 808 kit's long kick.
- [ ] Test: every listed file exists; every kit has kick/snare/clap/hat/ohat/b808; each instrument ≥ 4 zones covering MIDI 36–84 within 6 semitones; total size ≤ 6 MB; CREDITS names Fischer, Baker/Rob Roy, hyperreal, VSCO-2-CE, VCSL, CC0.
- [ ] Fail → write the script (npm pack sources into a temp dir, ffmpeg → mono 44.1 kHz MP3 160k drums / 96k instruments, base note of the 808 measured by pitch) → run → pass → commit.

### Task 2: Sample playback in the engine
**Files:** Create `studio/sounds.js`; Modify `studio/beats.js`; Test `studio/tests/sounds.test.js` (Playwright)
**Consumes:** Task 1 `index.json`.
**Produces:** `Sounds.load(kitId, instId) -> Promise<S>`, `S = {kit, inst, drums:{name:AudioBuffer}, b808:{buf, base}, zones:[{buf, n}]}`; `Sounds.trim(AudioBuffer, ctx) -> AudioBuffer` (leading silence below -50 dB removed); `Sounds.ready(kitId) -> bool`; `Sounds.custom(slot, AudioBuffer)` for My kit; `BeatEngine.withSounds(P, S) -> P'` (copy with `P.sounds = S`).
- [ ] Tests: render 1 bar with only a kick through `renderWav(withSounds(P, S))` — the first 50 ms correlates > .8 with the kit's kick sample; without sounds the synth kick still renders; bass event n=36 with 808 plays the sample at rate 2^((36-base)/12) (check pitch by zero-crossings within 3%); glide event `g` sweeps pitch; chord with piano uses the nearest zone; trim removes MP3 padding (first sample above -50 dB at index 0..20).
- [ ] Fail → implement (voice(): if `P.sounds` has a buffer for the event's sound play it with gain envelope; drums map snare→snare, clap→clap, hat→hat, ohat→ohat, rim→rim, shk/tamb/conga/cow→perc; else synth) → pass → commit.

### Task 3: Sounds in the beat maker + My kit
**Files:** Modify `studio/index.html`, `studio/app.js`, `studio/style.css`, `studio/sw.js`; Test `studio/tests/kit.test.js`
**Consumes:** Task 2.
**Produces:** beat state `beat.kit` ("synth"|"808"|"909"|"707"|"mine"), `beat.inst` ("synth"|instrument id); `#sound-seg` buttons data-kit, `#inst-sel` select, `#kit-card` with one row per slot (`.kit-slot` data-slot, file pick, play, clear); saved beats keep kit/inst; GeshBeat gains `sounds()`.
- [ ] Tests: default kit for trap/drill is 808, house 909; picking 909 while playing keeps playing and the next kick is the 909 kick; offline before download → toast "Real sounds need one download…" and synth plays; after download, offline reload plays real sounds (sw data cache); My kit: load a WAV as kick → beat uses it, survives reload (IndexedDB); old ui/sampler tests pass.
- [ ] Fail → implement → pass → commit.

### Task 4: Hearing the drums of a song
**Files:** Create `studio/remake.js` (its own full-song grid: analyze.js crops to 90 s, so it is not used for the grid); Test `studio/tests/remake-drums.test.js` (Playwright, songs rendered by the engine with real kits = exact answers)
**Produces:** `Remake.prepare(mono, sr, onProgress, signal) -> Promise` (the heavy listening in pieces; AbortError on cancel); `Remake.grid(mono, sr, bpmGuess) -> {beats:[sec], down, bpm}` (fixes half/double and 2/3–3/2 tempo misreads); `Remake.drums(mono, sr, grid) -> {bars:[{kick:[16], snare:[16], hat:[16], roll:[{s, i, v}]}], swing, t0, bpm}` where step values are velocities 0..1 (0 = none), `roll` holds hits between 16ths (s in steps within the bar), `t0` = time of bar 0 (a pickup bar comes first when the song starts mid-bar).
- [x] Tests (6 drum-only engine songs, trap/boom-bap/house on 808/707/909, with hat rolls; 3 full mixes): kick and snare F1 ≥ .9, hats ≥ .8, rolls found in ≥ 2 of 3 songs that have them; full mix kick/snare ≥ .75; a song without drums gets a hit on ≤ 10% of steps; told half the tempo it still lines up (kick/snare ≥ .8); a 2-minute song shows progress, can be stopped, keeps the screen alive.
- [x] Implemented: harmonic/percussive split (median filtering) so chords and 808 tails don't count as hits; per hit, the rise in lows / mids / highs / 2.5–5.5 kHz crack and the ring after it say kick / snare / hat; a fine (3 ms) hi-hat track for rolls; swing measured from the odd 16ths.
### Task 5: Hearing the notes (Basic Pitch)
**Files:** Create `studio/vendor/basic-pitch.js`, `studio/vendor/basic-pitch-model/*`, `studio/vendor/LICENSE-basic-pitch.txt`, `studio/tools/build-basic-pitch.sh`; Modify `studio/remake.js`; Test `studio/tests/remake-notes.test.js`
**Produces:** `Remake.hear(mono, sr, onProgress, signal) -> Promise<[{s:sec, d:sec, n:midi, a:0..1, bend:[]}]>` (lazy-loads the vendor script; listens twice: whole song for the bass, lows cut for chords and melody); `Remake.lowOnsets(mono, sr) -> [sec]`; `Remake.notes(heard, grid, lowOnsets?) -> {bass:[{s:step, d:steps, n, g?}], chords:[{s, d, ns:[midi]}], lead:[{s, d, n}]}` (steps from bar 0 of the grid, same bars as drums()).
- [x] Tests: engine songs with 808 bass + piano/strings chords + lead (one with drums and a heard grid): bass note & onset (±1 step) ≥ 70% (precision ≥ 60%), lead ≥ 50%, chord pitch classes per bar ≥ 70%; ≥ half the 808 slides marked; Stop rejects with AbortError.
- [x] Implemented, committed.
### Task 6: Building the remake
**Files:** Modify `studio/remake.js`; Test `studio/tests/remake-build.test.js`
**Produces:** `Remake.build({grid, bpm, key, drums, notes, sections, style?}) -> pattern` (engine format: events for every bar, `len = bars*16`, `bpm`, `swing`, `t0` (song time of bar 0), `fx` from the guessed style, `form:"remake"` so the 808 sample plays the bass); `Remake.sections(mono, sr, grid, bars) -> [{name,start,bars}]` (4-bar blocks: quiet blocks are Intro/Break/Outro by position, full blocks split into Hook/Verse at the biggest gap in mid-band level); `Remake.hits(mono, sr, grid, drums) -> {kick?, snare?, hat?: AudioBuffer, at:{kind: songSec}}` (cleanest hit of the pattern's usual step, cut at the biggest 1 ms jump near its swing-aware time; kick .4 s, snare .3 s, hat .12 s, 30% fade out). `Remake.notes` also takes the drums (bass follows the kick). `Remake.drums` swing is measured from odd 16ths only.
- [x] Tests: build of an engine song re-rendered with the same kit correlates with the original (envelope correlation > .7); len and sections valid; empty drums still builds; song parts 13 of 13; hits start within 5 ms of the attack (truth includes humanize, swing and the decoded file's ~6 ms lead-in).
- [x] Fail → implement → pass → commit.

### Task 7: Remake screen + remake by name
**Files:** Modify `studio/index.html`, `studio/app.js`, `studio/style.css`, `studio/ai.js`, `studio/sw.js`; Create `studio/remake-ui.js`; Test `studio/tests/remake-ui.test.js`, `studio/tests/remakeai.test.js`
**Produces:** `#act-remake` big action + `#file-remake`; `#remake-card` (progress `#rm-progress`/`#rm-bar`/`#rm-step` + `#rm-cancel`, report `#rm-heard`, fixes `#rm-half`/`#rm-x2`/`#rm-d2` (only for a heard song), Play `#rm-play`/`#rm-stop`, parts `#rm-parts`, kit seg `#rm-kit`, inst select `#rm-inst`, "Sounds from the song" `#rm-own`, Save `#rm-save`, Export `#rm-wav`); `#rm-name-form` (`#rm-name` + `#btn-rm-name`, note `#rm-name-note`); saved item type "remake" (badge "Remake"; pattern + cut hits kept in IndexedDB as `remake:<id>`); `AI.remakeRecipe(name) -> {bpm, key, kick:[16], snare:[16], hat:[16], bass:[{s,n,d}], chords:[{s,notes,d}], fx:[...], note}` (2 bars, built into an 8-bar loop); `GeshBeat.aiReady()`, `GeshBeat.aiWhyNot()`; `window.RemakeUI = {open(id), stop(), renderName()}`. The song is turned into one channel at 22.05 kHz before listening.
- [x] Tests: import an engine-rendered song → progress → report shows BPM/key/bars and "not an exact copy" → Play → Export WAV downloads; Cancel stops; fixes change the tempo (over 200 BPM refused); Save → reload → open plays; "Sounds from the song" uses cut hits; by name with fake AI builds an 8-bar remake labelled "AI guess"; invalid AI JSON → friendly error; offline → by-name disabled with note.
- [x] Fail → implement → pass → commit.

### Task 8: Producer effects
**Files:** Modify `studio/beats.js`, `studio/app.js`, `studio/remake-ui.js`, `studio/index.html`, `studio/style.css`; Test `studio/tests/fx.test.js` (+ effect toggles in `studio/tests/remake-ui.test.js`)
**Produces:** `P.fx2 = {pump, tapeStop, riser, revCym, stutter, vinyl}` (booleans); `BeatEngine.fx2Events(P)`, `BeatEngine.FX2_LABELS`; toggles `#fx2-chips` (maker, kept in the beat state and saved beats) and `#rm-fx2` (remake, kept in saved remakes), buttons carry `data-fx`. Tape stop and stutter happen before each new part and before the beat starts over; riser and reverse cymbal lead into each Hook (a loop with no Hook: into its start). Also fixed: the soft limiter's curve left a tiny constant offset (DC) in every render.
- [x] Tests: pump → level after each kick dips ≥ 6 dB then recovers within one beat; tapeStop → pitch in the last beat before a section change falls (and fades), back after; riser/revCym → energy rises in the bar before the Hook and nothing elsewhere; stutter repeats the first 32nd of the last half-beat; vinyl → hiss + crackle with every part muted; all off → render matches no effects (within the browser's own render-to-render difference); live player runs every effect.
- [x] Fail → implement → pass → full suite → commit.
