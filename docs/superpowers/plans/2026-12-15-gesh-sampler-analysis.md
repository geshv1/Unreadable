# GESH STUDIO part 2: Sampler & Reference Analysis Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Import audio on the phone, edit it as a sample, analyze a reference song, make an inspired beat, and build beats on a sample, all locally.

**Architecture:** Three new plain-JS files (`analyze.js` pure DSP, `audio.js` DSP + Web Audio rendering, `samples.js` IndexedDB) plus small hooks in `beats.js` and a new sampler UI file (`sampler-ui.js`) wired through a tiny API exported by `app.js`.

**Tech Stack:** Vanilla JS (ES5 style like the rest), Web Audio (AudioContext, OfflineAudioContext), IndexedDB, Node tests, Playwright with preinstalled Chromium.

**Spec:** `docs/superpowers/specs/2026-12-15-gesh-sampler-analysis-design.md`

## Global Constraints

- Nothing is uploaded; no new network calls; no paid service; no AI needed.
- "Never invent measurements": every analysis value has a confidence; what isn't measured is shown as "not measured".
- Inspired beat copies no notes/sounds: only tempo, key, swing and a style/mood guess are taken.
- Copy shown under import: "Use audio you own or may use. Files stay on this phone."
- Files over 60 MB are refused; undecodable files: "This phone can't open this file. Try MP3, WAV or M4A."
- Saved beats from part 1 must generate identical events (RNG order unchanged).
- Service worker VERSION becomes `gesh-v5` and caches the new files.
- Run tests with `NODE_PATH=$(npm root -g)`; Playwright uses `devices['iPhone 15']`.

## Review Focus

- Very short file (< 1 s) or silence: analysis must return low confidence, not crash or claim a tempo.
- Very long file (10 min): analysis uses at most 90 s; decode memory stays bounded by trimming the analysis copy.
- Tempo octave errors (70 vs 140): `bpmAlt` gives the half/double; UI shows "or N".
- Changing the tempo slider while a sample beat plays: sample keeps bar sync (rate recomputed per trigger).
- Deleting a saved sample from Saved removes the IndexedDB file; opening a sample whose file is gone says so.

---

### Task 1: Analyze (pure DSP)

**Files:** Create `studio/analyze.js`; Test `studio/tests/analyze.test.js`

**Interfaces:**
- Produces: `Analyze.run(mono: Float32Array, sr: number) -> Report` where Report =
  `{dur, bpm|null, bpmAlt|null, bpmConf, root|null, scale:"major"|"minor"|null, key:string|null, keyConf,
    meter:"4/4"|"3/4"|null, meterConf, swing:number, drums:{kick:number[16],snare:number[16],hat:number[16]}|null,
    chords:string[] (per bar, "?" when unsure), energy:{level:"low"|"medium"|"high", curve:number[]},
    bass:"heavy"|"medium"|"light", bright:number(0..1), sections:[{t:number,label:string}],
    guess:{style, mood, why:string[], conf}}`; confidences are 0..1.
  `Analyze.confWord(c) -> "sure"|"fairly sure"|"guess"` (≥.7, ≥.4, else).
  Also `Analyze._fft`, `Analyze._downsample` for tests. Exports via module.exports and `window.Analyze`.

- [ ] Step 1: tests (Node, synthetic, sr 22050):
  - click track (short 60 Hz-decayed kick every beat) at 90, 120, 140 bpm → `|bpm-target| ≤ 2` or bpmAlt does; `bpmConf ≥ .5`.
  - sustained C-major triad chords cycling I–IV–V–I with tonic bass → `key === "C major"`; A-minor i–iv–v → `key === "A minor"`.
  - 1 s of silence → `bpm === null`, `key === null`, no throw.
  - swung hats (every 2nd 8th delayed 1/3) → `swing > .1`; straight → `swing < .06`.
  - `confWord(.8)==="sure"`, `confWord(.5)==="fairly sure"`, `confWord(.1)==="guess"`.
- [ ] Step 2: run `node studio/tests/analyze.test.js` → fails (module missing).
- [ ] Step 3: implement. Approach: downsample to ~11025 Hz (box filter + decimate), keep the middle 90 s; STFT 1024/hop 256 (radix-2 FFT); onset = half-wave-rectified spectral flux; tempo = autocorrelation of onset over 60–180 bpm with a mild prior around 100, conf from peak/mean ratio; beat phase by comb sum; 16-step bars from the phase; band energies per step (kick <150 Hz, snare 1.5–4 kHz flux, hat >4.5 kHz); swing = mean delay of odd-16th onsets; chroma (bins 55–2000 Hz) → Krumhansl–Kessler correlation over 24 keys, conf from best–second gap; per-bar triad templates; meter: autocorrelation at 3 vs 4 beats; sections: bar-RMS jumps > 40% labelled "louder"/"quieter"; guess rules from bpm, swing, drum pattern (four-on-floor → house, dembow → reggaeton, hat density ≥12 & bpm 130–160 or 65–80 → trap, low bright & bpm < 88 → lofi, swing ≥ .1 → boombap/oldschool, else boombap), mood from scale + bright.
- [ ] Step 4: tests pass.
- [ ] Step 5: commit.

### Task 2: AudioTools (DSP + rendering)

**Files:** Create `studio/audio.js`; Test `studio/tests/audio.test.js` (Node) + browser checks inside Task 5's UI test.

**Interfaces:**
- Produces (pure, arrays are Float32Array per channel: `chans: Float32Array[]`):
  `trim(chans, sr, start, end)`, `reverse(chans)`, `stretch(chans, sr, factor)` (factor>1 longer, pitch kept),
  `resample(chans, ratio)`, `pitchShift(chans, sr, semis)` (length kept), `peaks(mono, n) -> number[n]` (0..1).
  Browser: `decode(arrayBuffer) -> Promise<AudioBuffer>`, `fromChans(chans, sr) -> AudioBuffer`,
  `toChans(AudioBuffer)`, `mono(AudioBuffer|chans) -> Float32Array`,
  `render(buffer: AudioBuffer, edits, bpm) -> Promise<AudioBuffer>`;
  `DEFAULT_EDITS = {start:0,end:1 (fractions), reverse:false, pitch:0, speed:1, stretch:1, vol:1, tone:0 (-1 dark..1 thin), low:0, mid:0, high:0 (dB), reverb:0, delay:0 (0..1), loop:true}`.
- [ ] Step 1: Node tests: 440 Hz sine 1 s: `stretch(…,1.5)` length ≈1.5 s ±2% and zero-crossing freq 440±5; `pitchShift(…,12)` length within 2% and freq 880±10; `reverse` twice equals original; `trim` 0.25–0.75 → 0.5 s; `peaks` length n, max ≤ 1.
- [ ] Step 2: fails. Step 3: implement (WSOLA frame 2048@44.1k scaled by sr, overlap 50%, Hann, search ±tolerance by correlation on every 4th sample). `render`: trim/reverse/stretch/pitch on arrays first, then OfflineAudioContext: source.playbackRate=speed → gain → highpass/lowpass by tone → lowshelf/peaking/highshelf → dry + convolver (generated decaying noise impulse 1.8 s) + delay (time = 3/16 note at bpm, feedback .35) → destination; length = trimmed/stretched length / speed + tail when reverb/delay > 0.
- [ ] Step 4: pass. Step 5: commit.

### Task 3: Samples store + engine hooks

**Files:** Create `studio/samples.js`; Modify `studio/beats.js`; Tests: extend `studio/tests/beats.test.js`, new browser test for Samples inside the UI test.

**Interfaces:**
- `Samples.put(rec:{id?, name, blob, edits, analysis, dur}) -> Promise<id>`, `get(id) -> Promise<rec|null>`, `del(id) -> Promise`, `list() -> Promise<rec[]>` (DB "gesh", store "samples", keyPath "id").
- `BeatEngine.generate({..., root?:0..11, scale?:"major"|"minor"|...})`: override after the RNG draws.
- `BeatEngine.withSample(P, {buffer:AudioBuffer, bars:1|2|4|8, gain?}) -> P'` (copy; adds `{s, i:"smp", d:bars*16, v:1}` every `bars` bars from 0 to len, skipping song sections named "Break"; `P'.sample = {buffer, bars}`).
- New mixer group "sample" (in `PARTS` list as `BeatEngine.PARTS` gets "sample" appended only via `GROUP.smp = "sample"` and buildGraph creating the group); voice `smp`: BufferSource with `playbackRate = clamp(buffer.duration / (bars*16*sd), .5, 2)`, stop after `bars*16*sd`, 10 ms fades.
- `BeatEngine.toWav(AudioBuffer) -> Blob`.
- [ ] Step 1: tests: same seed/opts without root → events identical to before (compare JSON with a snapshot computed from `HEAD~` engine loaded alongside); `generate({..., root:9, scale:"minor"}).key === "A minor"` for styles trap/boombap/lofi; withSample on a song: smp events count = (52-4)/bars when bars=4 and none inside Break; renderWav with a 2-bar 220 Hz sample layer at exactly 2 bars length: rms > .02 and the sample group muted (mix.sample=true) → lower rms.
- [ ] Step 2 fail; Step 3 implement; Step 4 pass; Step 5 commit.

### Task 4: Sampler UI

**Files:** Create `studio/sampler-ui.js`; Modify `studio/index.html`, `studio/style.css`, `studio/app.js`, `studio/sw.js`; Test `studio/tests/sampler.test.js` (Playwright, iPhone 15, local server).

**Interfaces:**
- app.js exposes `window.GeshBeat = {useSample(buffer, bars, bpm, root, scale), inspired(report), stopBeat(), lib(), addLib(entry), removeLib(id), toast(msg), showTab(name)}`; Saved renders `type:"sample"` items (badge "Sample", meta "dur s · bpm · key") and opening one calls `Sampler.open(id)`; deleting calls `Samples.del(id)`.
- sampler-ui.js: `Sampler.init()`, `Sampler.open(id)`, `Sampler.load(file, {analyze:boolean})`.
- HTML: `.big-actions` with `#act-new`, `#act-find`, `#act-import`, `#act-analyze`; hidden `<input type=file id="file-audio" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg">`; `#sample-card` (hidden until loaded) containing `#smp-name`, `#smp-wave` canvas, `#smp-play`, `#smp-stop`, `#smp-loop`, `<details id="smp-edit">` with sliders `#e-pitch #e-speed #e-stretch #e-vol #e-tone #e-low #e-mid #e-high #e-reverb #e-delay` + `#e-reverse` + `#e-reset`, buttons `#smp-analyze #smp-inspire #smp-use #smp-save #smp-export`, `#smp-report`, `#smp-msg`.
- Waveform: drag near start/end handles moves them (fractions in edits.start/end); tap elsewhere seeks.
- [ ] Step 1: tests: import WAV (ffmpeg-made 4 s 92 bpm loop rendered from our engine) → card visible, name shown, waveform drawn (canvas non-blank); play → `#smp-play` shows pause; set start .5 → duration label halves; reverse+pitch slider → re-render succeeds (no error msg); Analyze → `#smp-report` contains "BPM" and one of sure/fairly sure/guess; Make a beat like this → beat-info shows the analyzed BPM ±3 and `#desc-note` contains "nothing is copied"; Use in beat → mixer has a "Sample" row and player playing; Save sample → Saved shows "Sample" item; reload → open it → card shows same name; delete → IndexedDB record gone; MP3 and M4A import decode (if Chromium lacks AAC, the test records it and the UI shows the can't-open message); 61 MB file refused with message; export sample → download named `gesh-sample-*.wav`.
- [ ] Step 2 fail; Step 3 implement; Step 4 pass (also old ui.test.js still passes); Step 5 commit.

### Task 5: Measured accuracy

**Files:** Test `studio/tests/accuracy.test.js` (Playwright): render 30 engine loops (all styles, random seeds, 2 loops each), analyze them, print tempo accuracy (exact ±2 / octave), key accuracy (exact / relative), style-guess accuracy; assert tempo (incl. octave) ≥ 80% and key (incl. relative) ≥ 60%; save the numbers into the PR text.
- [ ] Step 1 write; Step 2 run; tune Task 1 if below; Step 3 commit.
