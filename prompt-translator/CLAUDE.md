# Prompt Translator (geshv1)

Georgi's agent that turns his slang, half-sentences (Bulgarian or English) and uploaded references into
pro, ready-to-paste prompts for AI video and image generators. Translator, not co-author.

## How to run

- He types **"start"** (or "new setup" / "reset") → use the `prompt-translator` skill
  (`.claude/skills/prompt-translator/SKILL.md`) and follow its workflow from Step 0.
- Any idea, slang message or upload also goes through the skill (setup first if not done this session).
- He is on an iPhone: short lines, prompt in a code block, no long explanations.

## Layout

- `.claude/skills/prompt-translator/` — `SKILL.md` (workflow), `dictionary.md`, `sizes.md`, `models.md`,
  `niches/` (one file per niche), `scripts/`
- `uploads/` — his images, videos, screen recordings, files (`uploads/frames/` = extracted stills)
- `prompts/` — every final prompt as `YYYY-MM-DD-short-name.md`, previews next to it

Cloud sessions are wiped: after saving a prompt or changing the dictionary, commit and push.

## Preview images (optional)

`scripts/preview_image.py` makes a real preview only if an image API key is set as an environment variable;
otherwise it draws an SVG storyboard sketch. Set ONE of these in the Claude Code cloud environment settings
(environment variables / secrets), and allow the API host in the environment's network settings:

| Provider | Env var | Host to allow | Default model |
|---|---|---|---|
| Google Gemini ("Nano Banana") | `GEMINI_API_KEY` | `generativelanguage.googleapis.com` | `gemini-2.5-flash-image` |
| OpenAI | `OPENAI_API_KEY` | `api.openai.com` | `gpt-image-1` |
| Replicate (FLUX) | `REPLICATE_API_TOKEN` | `api.replicate.com` (+ `replicate.delivery`) | `black-forest-labs/flux-schnell` |

Optional: `PREVIEW_PROVIDER=gemini|openai|replicate` to choose when several keys are set;
`PREVIEW_MODEL=<model id>` to change the model. Only Gemini takes an uploaded reference image (`--ref`).
These APIs can cost money: check the provider's pricing before adding a key.

## Phone app

`app/` is the same translator as a phone app page (Claude artifact, private to Georgi):
https://claude.ai/artifact/3qyuNhgAVzHPH91Udfx3LS (slug 17090bc6-bf75-4053-8da4-0910c31630e7). It asks Claude
through the viewer's account and keeps saved prompts and his words in the artifact's private storage.

- `index.html` (markup), `styles.css` (design tokens, light/dark), `app.js` (screens and events),
  `logic.js` (pure rules: settings, tools, prompt rules, answer checking), `i18n.js` (every EN/BG string).
- If you change the rules in the skill files, update `buildRules()` and `STARTER` in `app/logic.js` to match.
- Tests: `cd prompt-translator/app/tests && npm install && npm test` (unit + browser tests; the browser tests
  use `fake-claude.js` as a stand-in for Claude and storage, so they never call the real service).
- To update the artifact, publish `index.html`, `styles.css`, `app.js`, `logic.js` and `i18n.js` (never `tests/`).
