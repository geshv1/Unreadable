# GESH STUDIO Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Word Lab becomes GESH STUDIO: instant local dictionary results plus streamed AI extras, better beats, one Saved library.

**Architecture:** Static PWA in `studio/` (no build step for the app). A one-off Python script turns free word data into compact JSON files in `studio/data/`; `lexicon.js` loads them lazily and answers lookups locally. `ai.js` streams Gemini (SSE) with model fallback, then Groq. `app.js` renders local results at once and fills the AI part as it streams.

**Tech Stack:** Plain JS (ES5-style, no framework), Web Audio API, Service Worker, localStorage. Build script: Python 3 stdlib. Tests: Playwright (preinstalled Chromium) with mocked Google/Groq.

**Spec:** `docs/superpowers/specs/2026-12-14-gesh-studio-design.md` (owner's full brief is in the conversation).

## Global Constraints
- Name "GESH STUDIO" everywhere; tabs exactly: Words, Beats, Saved; settings via small icon.
- No paid services, no server, no Claude, no ElevenLabs; Gemini/Groq only with the user's own free keys.
- Local results labelled "From the dictionary"; AI results labelled "AI · <model>". Never mix the labels.
- Rhymes: only real words from the word lists; Bulgarian rhymes labelled "by ending".
- Data files: per language, total under ~6 MB gzip; licences credited in Settings.
- Saved data keeps working after update (migrate `wl.saved`, `wl.beats`).

## Review Focus
- Google unreachable / slow / app backgrounded mid-request: local result stays, message says what happened, next model tried.
- Word not in local data (slang, typo, phrase): say "not in the offline dictionary" and still show AI part.
- Multi-word input: local lookup per word (last word for rhymes), AI for the phrase.
- Mixed or Latin-typed Bulgarian ("lubov"): treated as English locally; AI still answers.
- Offline first launch after update: app shell and data must come from cache; data not yet cached → clear note.

---

### Task 1: Word data build
**Files:** Create `studio/tools/build_data.py`; outputs `studio/data/en.json`, `studio/data/bg.json`.
- en.json: `{w: {d:[[pos, gloss]...], s:[syn...], r:[related...]}, rh: {rhymeKey: [words...]}, k: {word: rhymeKey}}` from WordNet (npm wordnet-db) limited to words in CMU dict / common list; rhyme key = phones from last stressed vowel (CMU).
- bg.json: `{s: {word: [syn...]}, words: [top 50k by frequency]}` from bgOffice thesaurus + FrequencyWords bg 50k.
- [ ] Run script; assert `love` rhymes include `dove`, `glove`; `dark` synonyms include `dim`/`gloomy`; bg `любов` has synonyms; sizes printed.
- [ ] Commit.

### Task 2: Local lexicon (`studio/lexicon.js`)
**Produces:** `Lexicon.lookup(text, lang) -> Promise<{lang, word, found, meanings:[{pos, text}], synonyms:[], related:[], rhymes:[], rhymeNote}>`.
- Bulgarian rhymes: words from list sharing the longest ending from the last vowel (min 2 chars, then 3+ ranked), excluding the word itself.
- [ ] Playwright test: lookup('love','en'), lookup('нощ','bg') returns rhymes incl. 'мощ' or 'помощ'; unknown word → found:false.
- [ ] Commit.

### Task 3: AI client (`studio/ai.js`) — streaming, timeout, fallback
**Produces:** `AI.generate({q, lang, avoid, onPartial(obj), signal}) -> Promise<result>`; errors with kind: key|limit|network|timeout|blocked|none.
- Gemini `:streamGenerateContent?alt=sse`, partial JSON parsed leniently each chunk; 45 s timeout per model; on limit/model/busy/timeout/network → next model; then Groq; then throw kind `none` with the reasons.
- Schema adds `synonyms`, `rhymes`; keeps prior fields.
- [ ] Tests (mock SSE): partial render happens before end; 429 → next model; network error on all → local result still shown + message.
- [ ] Commit.

### Task 4: Words screen + Saved library + rebrand
- Local card block renders immediately; AI block streams under it. Tap word → search; tap phrase → copy; Save on whole result and on single phrases (long-press not needed: small ☆ on rows).
- Saved: one list with type badges (Word, Phrase, Beat); Open/Copy/Delete; migrate old keys; `navigator.storage.persist()`.
- Rename to GESH STUDIO, new icon, manifest, SW version bump, data files cached.
- [ ] Tests: offline (route abort) search shows dictionary block; saved survives reload; old `wl.saved` migrated.
- [ ] Commit.

### Task 5: Beats upgrade
- Per-seed kit variation (kick tune/decay, snare tone, hat brightness), percussion layer per style, fills in bar 4, Pause vs Stop, extra variety in chord rhythm and melody.
- [ ] Test: every style×mood renders non-silent, no clipping (peak < 1), two seeds differ.
- [ ] Commit, push, open PR.
