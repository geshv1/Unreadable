# GESH STUDIO Text Scan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Paste a long text, choose a sense, get the key words from it with the full word features.
**Architecture:** pure `scan.js` (offline key words + highlighting), an `AI.scanText` task in `ai.js`, Text mode UI in `app.js`/`index.html`.
**Tech Stack:** vanilla JS, Node tests, Playwright (iPhone 15) with Google mocked.
**Spec:** `docs/superpowers/specs/2026-12-15-gesh-text-scan-design.md`

## Global Constraints
- Key words must occur in the user's text; others are dropped.
- Max 5,000 characters. BG and EN.
- Copy: sense chips exactly: Dark & symbolic, Love / pain, Street / raw, Spiritual, Hope / rise, Anger, Poetic images, Your own…
- Service worker VERSION gesh-v6 with scan.js.

## Review Focus
- Text with only filler words / one word: offline list empty → says "No strong words found"; no crash.
- AI returns a word in another case/form ("Chains" vs "chains,") → still matched and highlighted.
- Very long text (5,000 chars) highlighting stays fast and safe (text is rendered with textContent, never HTML).
- Switching Word ↔ Text keeps each side's state.
- AI fails (limit/offline) → offline list shown with the reason.

### Task 1: scan.js
**Files:** Create `studio/scan.js`; Test `studio/tests/scan.test.js`
**Produces:** `Scan.keywords(text, lang, max=15) -> [{word, count}]` (lowercase, filler words removed, score = count*2 + min(len,10)/3, ties by first position); `Scan.segments(text, words) -> [{t:string, key:string|null}]` (whole-word, case-insensitive, Cyrillic-aware; joined t equals text); `Scan.lang(text) -> "bg"|"en"`; `Scan.MAX = 5000`.
- [ ] tests: EN paragraph → "chains" (x3) first, no "the/and/i"; BG paragraph → "нощ" present, no "и/на/се"; segments join back to the text and mark "Chains," as key "chains"; only fillers → []; 5,000-char text segments in < 50 ms.
- [ ] fail → implement → pass → commit.

### Task 2: AI.scanText
**Files:** Modify `studio/ai.js`; Test `studio/tests/ai.test.js` (extend)
**Produces:** `AI.scanText(text, lang, sense, onPartial?) -> Promise<{mood, themes[], keywords:[{word, why}]}>` (up to 15 keywords; clean drops words not in the text, case-insensitive whole word; throws AIError "parse" if none remain and text had content words).
- [ ] tests with fake SSE fetch: sense text appears in the request body; a keyword not in the text is dropped; "Chains" kept for text containing "chains".
- [ ] fail → implement → pass → commit.

### Task 3: Text mode UI
**Files:** Modify `studio/index.html`, `studio/style.css`, `studio/app.js`, `studio/sw.js`; Test `studio/tests/textscan.test.js`
**Interfaces:** `#kind-seg` buttons data-kind word/text; `#text-pane` with `#long` (textarea, maxlength 5000), `#long-count`, `#btn-scan`; `#scan-out` (sense chips `.sense` + `#sense-own` + `#btn-sense`, then results: `#scan-text` with `mark.kw`, `#scan-list` rows `.kw-row`, `#scan-mood`, ☆ `#btn-save-scan`); word view gets `#back-text` when opened from a scan. Saved item type "text" (badge "Text").
- [ ] tests (Google mocked): switch to Text, paste paragraph, Scan → 8 sense chips; tap Dark & symbolic → request contains "Dark & symbolic"; marks for returned words; invented word not shown; tap a key word → word card for it, Back returns with marks; Your own… "cold winter" → in request; save → Saved "Text" → reload → open shows marks; Offline mode → keywords listed with the note, no request sent; AI error → offline list + reason; old ui.test still passes.
- [ ] fail → implement → pass → commit.
