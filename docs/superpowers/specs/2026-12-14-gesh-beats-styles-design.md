# GESH STUDIO Beats, part 1: classic styles, song structure, type-beat search

Owner approved the order (4 parts, this is part 1) and the summary design on 2026-12-14 ("давай действай").
Parts 2–4 (import/sampler/analysis, real beat search + player, MP3) get their own designs later.

## Why
The owner makes music and wants Beats to feel like a producer's tool, not a random loop maker.
Old School Hip-Hop and G-Funk are the top priority and must sound clearly different from Trap/Drill.
Everything stays free, local, offline, and simple on an iPhone.

## Goals
- New styles: **Old School Hip-Hop**, **G-Funk**, **UK Drill** (the existing 7 stay).
- Each style has its own moods (Old School: Soulful, Funky, Dark, Jazzy, Aggressive, Relaxed, Street;
  G-Funk: Classic West Coast, Smooth, Funky, Dark West Coast, Gangsta, Cruising, Energetic; modern styles keep Sad/Dark/Happy/Aggressive).
- **Song form**: Intro, Verse, Hook, Verse, Hook, Break, Hook, Outro (about 44 bars), plus a **Loop** form (the 4-bar loop as today).
  The player shows the current section. Export renders the whole song (or 2 loops).
- **Describe a beat** field: "Dr. Dre type beat", "90s boom bap 92 bpm sad", "UK drill dark" →
  shows what it understood (style · mood · BPM · why) and makes an original beat in that direction.
  Works offline from a local table of artists/producers/genre/mood words; when online with a key, unknown names
  are mapped by the AI to the app's own style/mood list (never to melodies).
- **Mixer** (folded away): volume per part (Drums, Perc, Bass, Chords, Melody); tap a part chip to mute as today.
- Humanized timing and velocity on classic styles.

## Non-goals (this part)
Import audio, sampler, reference analysis, real beat search API + player, MP3 export, per-part regenerate.
No fake buttons for those: they appear when they work.

## Anti-goals
- Old School / G-Funk that is just Trap with another synth.
- Copying recognizable melodies, hooks or arrangements of real records. Artist names only steer broad style.
- Anything paid, any server.

## Musical design (decisions for the builder)
- **Old School**: 88–100 BPM, swing .10–.18, punchy dry kick, snare on 2 and 4, 8th hats with occasional open hat,
  funk kick patterns, small timing jitter; **electric bass** (plucked, warm, follows the kick, octave pops);
  harmony 7th/9th chords from soul/jazz progressions; instruments chosen per seed/mood from **Rhodes (FM e-piano)**,
  **horn stabs**, **guitar-like pluck**, piano; vinyl crackle + gentle low-pass + saturation for a dusty sample feel;
  chord rhythm like a chopped sample loop.
- **G-Funk**: 86–98 BPM, light swing, punchy kick, snare+clap on 2 and 4, 16th hats with funky accents and open hats,
  no trap rolls; **synth bass** (resonant saw/square, sustained, melodic, glides, octave moves);
  **high portamento lead** (sine/triangle "whistle" with slides between notes and vibrato) as the hook identity;
  warm pads and funky keyboard chords on offbeats; dorian/minor 7th/9th harmony.
- **UK Drill**: 140–144 BPM, skippy kick, snare on beat 3 plus late snares, triplet hat groups, 808 that slides almost always, dark bell/piano.
- **Song form**: Intro = chords + melody (+ hats/perc), no kick/bass; Verse = everything with a lighter melody;
  Hook = everything + a second, stronger lead line + open hat/crash accent at the start;
  Break = chords + bass (drums out) or drums only; Outro = Verse thinning to chords on the last bar.
  Section names and start steps travel with the pattern.

## Constraints
- Same engine: Web Audio, seeded and deterministic ({style, mood, bpm, seed, form} fully describes a beat).
- Beats saved before this change still open; with the new engine they may sound a little different (stated to the owner).
- Peak < 1, no NaN, every style × mood × form non-silent; renders fast enough on a phone.
- UI stays simple: Describe field, Style, Mood, Tempo, Song/Loop, Play/Pause/Stop/New, section indicator, parts, Save/Export, Find beats links; Mixer folded.

## Approaches considered
1. **Extend the current engine** (new style branches, new voices, a song assembler over the 4-bar loop material) — picked:
   keeps what works and tests, smallest risk.
2. Rewrite the engine around per-part generators — cleaner for per-part regenerate later, but a big rewrite now with no audible gain.
3. Sample-based sounds (free sample packs) — more realistic drums, but megabytes to download, licensing to check, and still needs the same engine.

## Left to the builder
Exact patterns, progressions, sound recipes, artist table contents (about 60 entries, BG artists included), wording.
