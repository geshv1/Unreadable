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
**Produces:** `index.json` = `{kits:{808|909|707:{label, kick, snare, clap, hat, ohat, rim, perc, crash, b808:{file, base}}}, instruments:{piano|strings|cello|pizz|horn|brass:{label, zones:[{file, n}]}}}`; paths relative to `sounds/`. 909/707 `b808` = the 808 kit's long kick.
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
**Files:** Modify `studio/analyze.js` (expose `grid: {beats:[sec], down:int}`); Create `studio/remake.js`; Test `studio/tests/remake-drums.test.js` (Playwright, songs rendered by the engine with the 808 kit = exact answers)
**Produces:** `Remake.drums(mono, sr, grid) -> {bars:[{kick:[16], snare:[16], hat:[16], roll:[{s, i:"hat", div:32|24}]}], kickSound, snareSound}` where step values are velocities 0..1 (0 = none).
- [ ] Tests (6 engine songs, trap/boom-bap/house, 8 bars each, with hat rolls): kick and snare hits found per step ≥ 90% F1, hats ≥ 80% F1, 32nd rolls found in ≥ 2 of 3 places; a piano-only file gives ≥ 90% empty steps; a grid with every other beat (half tempo) still finds kick/snare ≥ 80% F1.
- [ ] Fail → implement (per step: onset strength in low/mid/high bands at the grid time, adaptive threshold = median + k·MAD per band; snare vs kick by band ratio; rolls = hat onsets between 16ths) → pass → commit.

### Task 5: Hearing the notes (Basic Pitch)
**Files:** Create `studio/vendor/basic-pitch.js`, `studio/vendor/basic-pitch-model/*`, `studio/vendor/LICENSE-basic-pitch.txt`, `studio/tools/build-basic-pitch.sh`; Modify `studio/remake.js`; Test `studio/tests/remake-notes.test.js`
**Produces:** `Remake.hear(mono, sr, onProgress, signal) -> Promise<[{s:sec, d:sec, n:midi, a:0..1, bend:[]}]>` (lazy-loads the vendor script); `Remake.notes(notes, grid) -> {bass:[{s:step, d:steps, n, g?}], chords:[{s, d, ns:[midi]}], lead:[{s, d, n}]}` (steps from bar 0 of the grid).
- [ ] Tests: engine songs with 808 bass + piano chords + piano lead: bass note & onset (±1 step) ≥ 70%, lead ≥ 50%, chord pitch classes per bar ≥ 70%; glides marked where the source had `g`; cancelling via AbortSignal rejects with "cancelled".
- [ ] Fail → implement → pass → commit.

### Task 6: Building the remake
**Files:** Modify `studio/remake.js`; Test `studio/tests/remake-build.test.js`
**Produces:** `Remake.build({grid, bpm, key, drums, notes, sections, dur}) -> pattern` (engine format: events for every bar, `len = bars*16`, `sections` from loudness changes, `bpm`, `swing`, `form:"remake"`); `Remake.hits(mono, sr, grid, drums) -> {kick?, snare?, hat?: AudioBuffer}` (cleanest hit: strongest band ratio, 400 ms max, fade out).
- [ ] Tests: build of an engine song re-rendered with the same kit correlates with the original (envelope correlation > .7); len and sections valid; empty drums still builds; hits start within 5 ms of the transient.
- [ ] Fail → implement → pass → commit.

### Task 7: Remake screen + remake by name
**Files:** Modify `studio/index.html`, `studio/app.js`, `studio/style.css`, `studio/ai.js`, `studio/sw.js`; Create `studio/remake-ui.js`; Test `studio/tests/remake-ui.test.js`, extend `studio/tests/scanai.test.js` style for `AI.remakeRecipe`
**Produces:** `#act-remake` big action; `#remake-card` (progress `#rm-progress` + Cancel, report `#rm-heard`, Play `#rm-play`, parts, kit seg, inst select, "Sounds from the song" toggle `#rm-own`, Save, Export WAV); `#rm-name` + `#btn-rm-name` for by-name; saved item type "remake" (badge "Remake"); `AI.remakeRecipe(name) -> {bpm, key, kick:[16], snare:[16], hat:[16], bass:[{s,n,d}], chords:[...], fx:[...], note}`.
- [ ] Tests: import an engine-rendered song → progress → report shows BPM/key/bars → Play → Export WAV downloads; Save → reload → open plays; "Sounds from the song" uses cut hits; by name with fake AI builds a 8-bar remake labelled "AI guess"; invalid AI JSON → friendly error; offline → by-name disabled with note.
- [ ] Fail → implement → pass → commit.

### Task 8: Producer effects
**Files:** Modify `studio/beats.js`, `studio/app.js`, `studio/remake-ui.js`, `studio/index.html`; Test `studio/tests/fx.test.js`
**Produces:** `P.fx2 = {pump, tapeStop, riser, revCym, stutter, vinyl}` (booleans); toggles `.fx2` data-fx in maker and remake.
- [ ] Tests: pump → level after each kick dips ≥ 6 dB then recovers within one beat; tapeStop → last beat before each section change falls in pitch; riser/revCym → energy rises in the bar before Hook sections; stutter repeats the last half-beat; all off → render identical to before.
- [ ] Fail → implement → pass → full suite → commit.
