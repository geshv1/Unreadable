# GESH STUDIO part 2: import audio, sampler, reference analysis, inspired beat

Approved direction (user, "давай част 2"): import audio, a sampler with effects, analysis of a reference
song, a new beat "in the same spirit", beats built on a sample, and samples kept in Saved.
Everything runs on the phone. Nothing is uploaded. No paid service, no AI needed.

## Approaches considered

1. **Server analysis (e.g. a hosted Python/Essentia service).** Most accurate, but it costs money or needs a
   host, and it uploads the user's audio. Rejected (budget €0, "do not upload user audio").
2. **A big WASM library (Essentia.js, ~2–8 MB).** Good BPM/key, but heavy on a phone, an extra licence
   (AGPL for Essentia), and hard to test here. Rejected for now.
3. **Small plain-JS DSP written for this app (chosen).** Onset envelope + autocorrelation for tempo,
   chroma + Krumhansl key profiles, band energy for drums. Few hundred lines, works offline, testable in
   Node with synthetic signals and in Chromium with beats of known tempo/key from our own engine.
   Accuracy is lower than (2): every result shows a confidence, and low confidence says so.

## Pieces

- `studio/analyze.js` (`Analyze`, pure JS, Node + browser). Input: mono Float32Array + sample rate.
  Works on a 11 025 Hz copy, at most 90 s (taken from the middle of longer files).
  Returns `{bpm, bpmAlt, bpmConf, key, root, scale, keyConf, meter, meterConf, swing, drums:{kick,snare,hat}
  (16-step strengths of one bar), chords:[per bar], energy:{level, curve}, bass, sections:[{t,label}],
  bright, guess:{style, mood, why[], conf}}`.
  Things it can't measure (instruments, vocals, arrangement beyond energy changes) are not reported as
  facts: the UI says "not measured".
- `studio/audio.js` (`AudioTools`). Pure parts (Node-testable): `trim`, `reverse`, `stretch` (WSOLA:
  tempo changes, pitch stays), `resample`, `pitchShift` (stretch + resample: pitch changes, length stays),
  `peaks`. Browser parts: `decode(arrayBuffer)` (also Safari's callback form), `render(buffer, edits)`
  with OfflineAudioContext: speed (tape: pitch and tempo together), volume, tone filter (dark ↔ thin),
  3-band EQ (200 Hz shelf, 1 kHz peak, 5 kHz shelf, ±12 dB), reverb (generated room), delay (synced to the
  tempo, with feedback). Edits are a small JSON object, so they can be saved and redone.
- `studio/samples.js` (`Samples`): IndexedDB store `gesh`/`samples` keeping the original file (Blob) +
  name, edits and analysis. The Saved list keeps a small `{type:"sample", id, name, dur, bpm, key}` entry;
  deleting it deletes the file too.
- `beats.js`:
  - `generate({root, scale})` makes a beat in a given key (the random sequence is unchanged, so saved
    beats sound the same).
  - Sample layer: `BeatEngine.withSample(P, {buffer, bars})` adds `smp` events every `bars` bars (not in
    the Break of a song). They go to a new mixer group "sample". The sample plays at a rate that makes
    it last exactly `bars` bars at the current tempo (like speeding up a record, limited to 0.5–2×).
    Using a sample sets the tempo to the sample's measured tempo, so the rate is ~1.
  - `toWav` is exported for sample export.
- UI (Beats tab top): four big buttons **New beat · Find beats · Import audio · Analyze song**.
  After choosing a file a **Sample** card shows: name, length, waveform with start/end handles and
  a moving play line, play/stop, loop, "Edit sound" (folded sliders: pitch, speed, stretch, volume,
  tone, low/mid/high, reverb, delay, reverse), **Analyze**, **Make a beat like this** (inspired beat:
  measured tempo/key/feel → our style/mood, new notes, song form), **Use in beat** (sample loop + our
  drums and bass; chords/melody start muted), **Save sample**, **Export sample**.
  Analysis shows each value with "sure / fairly sure / guess", and what isn't measured.
  Note under the buttons: "Use audio you own or may use. Files stay on this phone."
- Limits: files over 60 MB are refused; types the phone can't decode get "This phone can't open this
  file. Try MP3, WAV or M4A."
- Service worker: version gesh-v5 with the new files.

## Tests

- Node: analyze on synthetic clicks (tempo), chords (key), swing; DSP length/pitch checks
  (stretch keeps pitch, pitch shift keeps length, measured by zero-crossings/FFT).
- Chromium: render our own beats (known tempo and key) and measure analysis accuracy over many seeds;
  the result is written down as measured, not claimed.
- UI (iPhone 15 emulation): import WAV/MP3/M4A made with ffmpeg; trim, loop, reverse, pitch; analyze;
  inspired beat; use in beat; saved sample survives reload; sample and beat export.
- Not testable here: a real iPhone, real songs, how it sounds to a person.
