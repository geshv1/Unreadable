# GESH Beats part 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Old School Hip-Hop, G-Funk and UK Drill styles with their own moods, a song form with sections, a "describe a beat" field, and a folded mixer.

**Architecture:** Extend `studio/beats.js` (seeded Web Audio engine): style branches add loop material, new voices, and a song assembler. The assembler arranges the 4-bar loop and a second hook lead into sections. A new pure module `studio/typebeat.js` maps free text to {style, mood, bpm}. When the text names an artist that module doesn't know, `ai.js` gets a small `beatHint` call. `app.js` and `index.html` add the UI.

**Tech Stack:** Plain JS (ES5 style as in the repo), Web Audio API, Playwright + Chromium for audio tests, Node for pure tests.

**Spec:** `docs/superpowers/specs/2026-12-14-gesh-beats-styles-design.md`

## Global Constraints
- Free, local, offline; no new services. AI only as an optional fallback for unknown names.
- Deterministic: same {style, mood, bpm, seed, form} → same events (JSON-equal).
- Every style × mood × form: RMS > 0.02, peak < 1, no NaN.
- No copying of real melodies; artist names only select style/mood/BPM.
- Song form order: Intro 4, Verse 8, Hook 8, Verse 8, Hook 8, Break 4, Hook 8, Outro 4 bars (52 bars). The spec's "about 44" was an estimate; this order is the one the spec lists.
- UI copy in English, as in the rest of the app.

## Review Focus
- A beat saved before this change (no `form`, mood "sad" etc.) opens as Loop and plays. Pinned in Task 4.
- Switching style when the current mood isn't in the new style's list falls back to that style's first mood. Pinned in Task 4.
- Describe text with nothing recognizable shows "Couldn't tell the style…" and changes nothing. Pinned in Task 3/4.
- Cyrillic and mixed-case names ("доктор дре", "DR DRE", "dre") are recognized. Pinned in Task 3.
- Exporting a full song finishes and is under 30 MB at the slowest style tempo. Pinned in Task 2.

---

### Task 1: Classic styles, style moods, new voices
**Files:** Modify `studio/beats.js`. Test: `studio/tests/beats.test.js`.
**Interfaces — Produces:**
- `STYLES[k].moods: string[]` (first is default). `MOODS[k]` gains keys soulful, funky, jazzy, relaxed, street, classic, smooth, westdark, gangsta, cruising, energetic. Each has label, scales, progs, bright, bpm offset and find.
- New style keys: `oldschool`, `gfunk`, `ukdrill`. `defaultBpm(style, mood)` is unchanged.
- New instruments: `ebass` and `synbass` (bass sounds via `fx.bass`); `rhodes`, `horn`, `gtr` (chord/lead sounds); `whistle` (lead with `e.from` glide + vibrato). `e.j` is timing jitter in steps.
- [ ] Step 1: Extend the test so it loops over `BE.STYLES[s].moods` and adds the identity checks.
  - `gfunk`: ≥ 6 `lead` events with `from != null`; `fx.lead === "whistle"`; `fx.bass === "synbass"`; no hat events with fractional step inside a beat (no rolls).
  - `oldschool`: `fx.bass === "ebass"`; swing ≥ 0.1; `["rhodes","horn","gtr","keys"]` includes the chord or lead sound; some events have `j`.
  - `ukdrill`: ≥ 50% of bass events have `g != null`.
- [ ] Step 2: Run `node studio/tests/beats.test.js`. Expect FAIL (unknown style).
- [ ] Step 3: Implement as the spec's musical design says.
- [ ] Step 4: Run the test. Expect "beats ok".
- [ ] Step 5: Commit.

### Task 2: Song form, sections, part volume
**Files:** Modify `studio/beats.js`. Test: `studio/tests/beats.test.js`.
**Interfaces — Produces:**
- `generate({..., form: "song"|"loop"})` → adds `len` (steps; loop 64, song 832) and `sections: [{name, start, bars}]`. Names: Intro, Verse, Hook, Break, Outro.
- `Player.onSection(name)`. `Player.setVolume(part, 0..1)`. `Player.play()` loops over `len`.
- `renderWav(P, mix, loops)`: `mix` maps part → number (0 = muted; `true` = muted, for old callers). A song renders once.
- [ ] Step 1: Add tests.
  - Song: `len === 832`; section names in order.
  - Intro has no kick or bass.
  - Hook has more melody events per bar than Verse.
  - Break has no kick, or no chords.
  - Loop form is unchanged: `len === 64`.
  - Full song renders, with peak < 1 and WAV size < 30 MB for the slowest style.
- [ ] Step 2: Run the test. Expect FAIL.
- [ ] Step 3: Implement the assembler.
  - Copy loop events per section with step offset.
  - Filter by part group per the section rules.
  - Add the hook lead: a second melody from `r2`.
  - Add an `ohat` accent at the start of each Hook.
  - Thin the Outro.
  - Player and renderWav use `P.len`.
- [ ] Step 4: Run the test. Expect PASS.
- [ ] Step 5: Commit.

### Task 3: Describe-a-beat parser (+ AI fallback)
**Files:** Create `studio/typebeat.js`; modify `studio/ai.js`. Test: `studio/tests/typebeat.test.js`.
**Interfaces — Produces:**
- `TypeBeat.parse(text, styles, moods)` → `{style|null, mood|null, bpm|null, why: string[], unknown: string|null}`.
  - `styles` and `moods` are BeatEngine's objects, used to validate.
  - `unknown` is the leftover name when no style was found.
- `AI.beatHint(text, styleKeys, moodKeysByStyle)` → Promise of `{style, mood, bpm, why}`. Results are validated against the lists.
- [ ] Step 1: Write the tests.
  - "Dr. Dre type beat" → gfunk/classic, bpm 88–96, why contains "Dr. Dre".
  - "доктор дре" → gfunk.
  - "DJ Premier" → oldschool.
  - "Metro Boomin dark" → trap/dark.
  - "central cee" → ukdrill.
  - "90s boom bap 92 bpm sad" → boombap/sad/92.
  - "Галена" → popfolk.
  - "asdf qwerty" → style null, unknown "asdf qwerty".
  - `AI.beatHint` with a fake fetch returning `{"style":"gfunk","mood":"smooth","bpm":300}` → bpm clamped to 60–170; an invalid style → rejects.
- [ ] Step 2: Run `node studio/tests/typebeat.test.js`. Expect FAIL.
- [ ] Step 3: Implement.
  - About 60 artist/producer entries, BG included, plus genre, mood, era and tempo words; normalize case and Cyrillic.
  - `beatHint` reuses the Gemini → Groq chain with a tiny schema.
- [ ] Step 4: Run the test and `node studio/tests/ai.test.js`. Expect both ok.
- [ ] Step 5: Commit.

### Task 4: Beats UI
**Files:** Modify `studio/index.html`, `studio/app.js`, `studio/style.css`, `studio/sw.js` (VERSION gesh-v4, add typebeat.js). Test: `studio/tests/ui.test.js`.
**Interfaces — Consumes:** Tasks 1–3.
- [ ] Step 1: Extend the UI test.
  - Describe "Dr. Dre type beat" + Make → info shows "G-Funk"; mood chips show G-Funk moods.
  - Song/Loop toggle; the section label changes while playing (Intro shown).
  - Mixer slider changes the volume without errors.
  - Gibberish → message, style unchanged.
  - Old saved beat `{style:"trap", mood:"sad", seed, bpm}` opens as Loop.
  - Style switch to G-Funk from mood "sad" → mood "classic".
- [ ] Step 2: Run it. Expect FAIL.
- [ ] Step 3: Implement.
  - Describe field + Make button at the top of Beats.
  - Mood chips from `STYLES[style].moods`.
  - Song/Loop segmented control.
  - Section label next to beat-info.
  - `<details>` Mixer with 5 range inputs.
  - Saved beats store `form` and `vol`.
  - Export name includes the form.
- [ ] Step 4: Run all tests. Expect PASS.
- [ ] Step 5: Commit, push, update the PR, and ask the owner before merging.
