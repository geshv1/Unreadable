# GESH STUDIO: real sounds and "Remake a song"

## Intent
The user finds the generated beats fake ("AI slop"): every sound is synthesized from plain tones and noise.
They want beats that sound real and, above all, a remake of any song they choose: the same drums, 808,
chords, melody, mechanics (rolls, glides, drops) and effects, as close to 1:1 as possible.
For their own use only (they said they won't upload the remakes). They explicitly overrode the earlier
"don't copy songs" rule from their own spec for this personal use.

## Goals
- Real recorded sounds in every beat: classic drum machines and recorded instruments, working offline once downloaded.
- Use your own kit: pick WAV/MP3 one-shots from the phone for kick, snare, clap, hat, open hat, 808, perc.
- Remake from a song file the user has: hear tempo, key, bar grid, drums step by step (with hat rolls and triplets),
  the bass/808 line with glides, chords and the top melody, the song's sections; rebuild the whole song with
  real sounds; play, mute parts, switch kit and instrument, save, export WAV.
- "Sounds from the song": cut the cleanest kick, snare and hat hits out of the song itself and use them.
- Producer effects on any beat: sidechain pump, tape stop, riser and reverse cymbal before hooks, stutter, vinyl.
- Remake from a song name only: the online AI writes a recipe from what it knows (tempo, key, drum pattern,
  808 pattern, chords, effects), clearly labelled as a guess.

## Non-goals / anti-goals
- No downloading audio from YouTube, Spotify or any site (provider restrictions stay). The user brings the file.
- No paid services, no server. No uploading the user's audio anywhere: all analysis runs on the phone.
- Don't claim 1:1. Say plainly how close it got (the app shows what it heard); a full mix can't be split perfectly.

## Constraints
- Static PWA on GitHub Pages; iPhone Safari; €0. Memory guards from part 2 stay (song ≤ 20 MB compressed).
- Sound licences: TR-808 set by Michael Fischer (free, no restrictions), TR-909 by Jason Baker / Rob Roy Recordings
  and TR-707 from machines.hyperreal.org (free to share, not for profit), VSCO-2-CE and VCSL instruments (CC0).
  Credits in studio/sounds/CREDITS.md. Basic Pitch (Spotify, Apache-2.0) for note transcription.

## Approaches considered
1. **Transcribe and rebuild with real samples (chosen).** Measure the song's grid, drums and notes, then play them with
   real sounds through the existing beat engine. Editable, any kit, works offline after the first load.
2. Chop the song itself into loops (the existing sampler). Sounds identical but is the original, not a beat you can change;
   kept as the "Sounds from the song" option and the existing sampler.
3. Ask the AI to describe the song from its name only. Cheap, but it doesn't know the exact patterns; kept as the
   fallback when there's no file, labelled as a guess.

## Design
- `studio/sounds/` holds MP3 one-shots and multi-samples plus `index.json` (kits, instruments, base notes).
  A build script (`studio/tools/make-sounds.py`) makes them from the npm packages. Loader `sounds.js`: fetch, decode,
  trim leading silence (MP3 padding), cache in the "gesh-data" cache, so they work offline later.
- Beat engine: `P.sounds` (decoded kit + instruments). `voice()` plays a sample when one is loaded for the event's sound,
  pitched by playbackRate (808 with glide), else falls back to synthesis. New event `fx` sounds for the effects.
- Beat maker gets a "Sounds" row: Synth · 808 · 909 · 707 · My kit, and an instrument choice for chords/melody.
- `remake.js`: `Remake.drums(mono, sr, grid)`, `Remake.notes(noteEvents, grid)`, `Remake.build(analysis)` → a pattern in
  the engine's format for the whole song; `Remake.hits(mono, sr, drums)` → cut one-shots from the song.
  `vendor/basic-pitch.js` (+ model) loaded lazily.
- UI: Beats tab "Remake a song": choose file → progress → what it heard (BPM, key, bars, sections, how sure) →
  the remake with Play, parts, kit, instrument, effects, Save, Export. "No file? Type the name" → AI recipe.
- Accuracy is measured on songs made by the engine itself with real samples (exact answers known); results go
  in the report, not as promises.

## Left to the builder
Thresholds, the exact sample choices, layout details, effect timing.
