# Project notes for Claude

- TikTok series for @GESHV1, rendered with the canvas engine in `video/` (see `video/README.md`).
- **OWNER HANDOFF — read `video/briefs/owner-handoff.md` FIRST for every Reactive vs Unreadable episode**: data insights, the rules
  (UNREADABLE label, 1 principle × 3 real scenarios, ≤20 s, action from frame 1, split stage, Unreadable 1–2 words, no music, one red wipe
  into a looping ending, phone-readable text), his real experiences, and the 6-step workflow (ask about his life → storyboard → 3 stills → render).
- **APPROVED FORMAT (Ep. 31, owner: "we are getting somewhere")**: for Reactive vs Unreadable, follow §6 of `video/briefs/owner-handoff.md`. The template is `video/episodes/ep31-head/`: fight opening → 2 lessons, each split into a Reactive scene and an Unreadable scene → a sparring ending that matches its captions → a big bold quiz and book CTA.
- **F. VERTICAL SPLIT COMPARISON (new style, Ep. 33, template `video/episodes/ep33-split/`)**: the same Reactive vs Unreadable look, restaged. STARTS STRAIGHT IN THE SPLIT (owner: no fight intro): an intro header that introduces the video (e.g. "WHAT BOXING TAUGHT ME / Same bait. Different man.") while both men already act → RULE I / RULE II headers (header at y≈215/318) → `scene.split` = two stacked stages (top REACTIVE y430–1020, floor y910; bottom UNREADABLE y1030–1620, floor y1510; each a full sub-render at zoom 0.7 with its own beam, dust, grid and reflection, edges faded; a 2px separator at y1026). The SAME trigger lands in both panels on the same frame, and the outcomes land within ~0.3 s. 2 lessons in one split scene (shared header swaps per lesson; the title may swap mid-lesson). Red wipe out → the CTA: "Which one are you?" / "Find out in 2 minutes. Free quiz in bio." + the quiz card, above y1620. 15–20 s, no music, room for VO and sfx. Show 4 stills (hook, L1, L2, CTA) before rendering.
- **ANIMATION DIRECTION PRIORITIES (owner, every video) — `video/briefs/owner-handoff.md` §7**: 1) a cinematic first 3–5 s hook (reveal, camera, atmosphere, suspense) → 2) mature, gradual facial acting (rig `f.fx` + `fxAt`, eyes lead, blinks) → 3) characters, objects, background and camera telling the story together → 4) pacing and transitions with a reason. "No wasted seconds" ≠ constant motion: aim for constant *engagement*; a dramatic pause on an expressive close-up often beats more effects.
- **BRAND PHILOSOPHY — read `video/briefs/brand-philosophy.md` before writing any script or designing any scene** (quietly provocative,
  editorial, no motivational clichés; observation → recognisable moment → principle → reflection → natural CTA; motion craft: weight,
  anticipation, follow-through, secondary motion; recurring brand assets; captions centred italic, one highlighted word, no quote marks).
- **Before starting ANY new video, ASK which workflow to use** (and wait for the answer):
  A. Narrator style · B. Story format, narrator first (Ep. 17) · C. Story format, COLD-OPEN ANNOUNCEMENT
  (the announcer opens the video → Reactive card + scenes → Unreadable card + scenes, each card in a different style →
  the narrator explains the situation → conclusion → CTA). For C, also ask what the opening announcement says.
  D. "TWO MEN, ONE MOMENT", narrated the whole way: hook "Two men. Exact same moment. One of them succeeds, the other only fails."
  → black → "The first one… The Unreadable." (traits + he solves it) → black → "The second one… The Reactive." (same situation,
  he fails) → black → the narrator on screen explains both outcomes + how to be the Unreadable → CTA.
  Details: `video/briefs/cinematic-story-style.md` §0, §1, §1b and §1c.
  E. **"TWO MEN. SAME AGE." — the owner's favourite style (Ep. 22 "Buttons", template `video/episodes/ep22-buttons/`)**:
  ONE sophisticated, original life principle in ~25–30 s; the narrator (one take, owner records it; I give script + Brian settings, CTA = quiz then book in the same take)
  → `build.py` aligns it (tools/ctc_align.py) and cuts one scene per sentence. Opens PITCH DARK: on "Two" the red projector bangs on
  (flicker + `stage_light` sfx), on "men." the white one, the stage/haze light up, labels fade in. Then one scene per sentence with a
  clear OBJECT/geometric metaphor (chest buttons, remote, scanner, data leak, seal…), the Ep. 2 floor + star dust, Ep. 2 brightness
  (vignette 0.92, no dark grade), captions word-by-word WITH the voice (`captionGhost: 0, captionPop, captionRise 26`), italic serif styles,
  hard cuts, no other sfx; ends on the quiz card, then the book ("Become Unreadable.").
  **Workflow E steps (owner's order):** 1) agree the idea + opening line → 2) ASK the owner a few questions (his real moments, objects, CTA wording, length) BEFORE writing the script or rendering anything → 3) script + Brian settings → 4) he records, I align and build → 5) stills → 6) render. Current episode: "Different weekends", opening line "Two men. Same age. But different weekends."
- **The "Same age. Same city." REACTIVE vs STEADY series** (Ep. 2 format: dark stage, red/white spotlights, REACTIVE / STEADY labels,
  top line + big italic headline (red key word) + subline per scene, red swipe between scenes, physical sound): the owner wants it
  continued with **ONE rule / life principle per video**, the same comparison and style, fresh scenes, the characters' newer mechanics
  (smoothing, bounce, gait, Steady's knowing/resolve/assured), and a personal CTA (book + free quiz). In this series KEEP the Ep. 2 floor grid + star dust
  (`stars/dust/grid: true`, `gridBoost: 0.9`) — the owner wants that detail for attention; the "clean backgrounds" rule is for the other formats. Template: `video/episodes/ep21-consistency/`.
- **Story format "The Reactive / The Unreadable"** (narrator → cards → the same two situations for both men → conclusion → quiz CTA):
  read `video/briefs/cinematic-story-style.md` FIRST — it holds the whole workflow (voices + script, build.py pipeline,
  pacing, transitions, camera, realistic animation, faces, subtitles, sound rules, render/QA). Template: `video/episodes/ep17-composure/`.
- **Default format for new videos: the NARRATOR style.** Read `video/briefs/narrator-style.md` before making any new video.
  The template episode is `video/episodes/ep11-underestimated/`.
- User preferences:
  - The narrator is confident, sophisticated and human-like: never angry, never confrontational.
  - Every second has a purpose; no wasted seconds.
  - Each sentence gets its own illustrated background.
  - Caption styles vary from line to line, but **mainly the italic serif styles**: serif, quote, underline, strike, redact, giant, stack, whisper, dissolve. The sans styles (pop, outline, type, karaoke) are a rare accent at most.
  - Sound effects are mature and physical only (impacts, real objects). No whooshes, noise textures, ticks, scuffs or synthetic heartbeats.
  - Backgrounds are clean: no star dots, dust or grid.
  - Transitions: hard cuts between narrator scenes; quick 'pow' black flicker into title cards; short black dips (with a beat of black) between story scenes; a dramatic fade into the conclusion.
- **Voices: the owner can't generate them; I generate them myself** with the ElevenLabs connector (`creative_generate_speech`,
  `generations_count: 1`, never retry a call). The account is on the free tier (~10,000 credits/month); check `account_get_usage` first.
  Turbo v2.5 costs 0.5 credit per character. Record the narrator as ONE take of all lines (identical tone) and cut it at silences in build.py.
  Reuse existing recordings (e.g. the CTA) when the wording matches.
- Voice: ElevenLabs "Brian" (`nPczCjzI2devNBz1zQrb`, model `eleven_v4`). Download the voiceover from `elevenlabsusercontent.com`.
- Commit and push work on the session's branch. Send the finished `video/out/<title>-sfx.mp4` to the user.
