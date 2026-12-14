# GESH STUDIO — design (approved in chat, 2026-12-14)

## Intent
Turn Word Lab (geshv1.com/studio) into GESH STUDIO: a small, fast, free iPhone home-screen app for a
Bulgarian/English songwriter. Three sections only: Words, Beats, Saved. Settings behind a small icon.
The owner is not a programmer and uses it on an iPhone. Budget is zero.

## Goals
- Words answer instantly from local dictionaries (no key, no limit, works offline), then add a richer
  AI part when online. Internet use for richer results is fine (owner's words).
- AI is an add-on: Gemini first, other free Gemini/Gemma models on 429, Groq if a key is set, and the
  local result always stays on screen. No blank screen, no fake AI text, results labelled by source.
- Fix "Couldn't reach Google" at the root: likely the request runs too long (thinking model) or is cut
  when the app goes to the background. Use streaming, a timeout, retry on the next model, clear message.
- Beats: better sound, more variety, percussion, Play/Pause + Stop, per-part control, save, export WAV.
- Saved: one library for word results, single phrases/words, and beats; Open / Copy / Delete; kept
  across updates (localStorage + navigator.storage.persist()).
- Rebrand to GESH STUDIO (name, icon, title), black/dark grey with orange.

## Non-goals / anti-goals
- No on-device AI model (1–2 GB download, slow, weak Bulgarian).
- No paid service, no server, no Claude, no ElevenLabs, no bypassing provider limits.
- No extra pages, menus or dashboards. Don't present local guesses as dictionary facts, or local
  results as AI.

## Local language data (free licences, credited in Settings)
- English: WordNet 3.1 (MIT-style licence, npm `wordnet-db`) for meanings, synonyms, related words;
  CMU Pronouncing Dictionary (npm `cmu-pronouncing-dictionary`) for true rhymes. Trimmed to common words.
- Bulgarian: bgOffice thesaurus (LibreOffice `th_bg_BG_v2`, GPL) for synonyms/related words;
  frequency list (FrequencyWords bg 50k, CC BY-SA 4.0) for rhyme search (Bulgarian spelling is
  phonetic; rhymes by matching the ending from the last stressed-vowel guess, labelled "rhymes by ending").
- Offline BG<->EN translation only if a freely licensed list is found; otherwise translation comes from AI.
- Data is split per language, loaded on first use, cached by the service worker (works offline).

## Approaches considered
1. Local dictionaries first + AI add-on (chosen): instant, unlimited core; AI adds vibe, examples, slang.
2. AI only with model fallback (current): richest, but limits and network errors leave nothing.
3. On-device AI model: offline and unlimited, but too heavy and weak in Bulgarian on iPhone.

## Left to the builder
Exact data trimming, UI details within the existing look, beat sound design, test harness.
Testing is on a simulated iPhone in Chromium; real-iPhone checks are the owner's.
