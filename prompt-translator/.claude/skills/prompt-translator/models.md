# Model adapters

Generated from `app/models.js` by `app/tests/models-md.mjs`: edit models.js, not this file.
Last verified against official docs: 2026-12-22.

Apply only the adapter for the tool he named. Tools change fast: if a card is more than about a month old, or he asks for the newest version, check the official docs with WebSearch first. Update `app/models.js` (facts, date, sources), then regenerate this file.

## Video tools

### Veo (Google)

- **Current:** Veo 3.1 (Standard, Fast; Lite in preview) (checked 2026-12-22)
- **Length:** 4, 6 or 8 s per clip (extension adds 7 s; not on Lite)
- **Ratios:** 16:9 (default) or 9:16
- **Audio:** native, synchronised sound: dialogue, sound effects, ambience
- **Negatives:** separate negative prompt parameter: list unwanted things as plain nouns, without "no" or "don't"
- Order that works: cinematography (shot, angle, move), subject, action, context, style and ambience; not every element is needed every time.
- Write the sound: dialogue in quotes with who says it, named sound effects, and the ambient bed. Audio is generated either way, so leave it undescribed only if you accept a random soundtrack.
- Image-to-video: the start frame fixes the look; spend the words on motion and sound.
- Limit: Long prompts are cut off (a 1,024-token input limit is reported by third parties, unconfirmed).
- Limit: Lite: no 4K, no extension.
- Sources: [Generate videos with Veo 3.1 in Gemini API](https://ai.google.dev/gemini-api/docs/veo), [Ultimate prompting guide for Veo 3.1](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1), [Veo 3.1 model page](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate)

### Kling (Kuaishou)

- **Current:** Kling 4.5 Preview (14 Dec 2026); Kling 4.0 is the stable release (checked 2026-12-22)
- **Length:** 4.0: 3–30 s in one pass; 4.5 Preview: 3–45 s
- **Ratios:** set in the app (9:16 available)
- **Audio:** native audio can be switched on: dialogue, sound effects and music, with timing
- **Negatives:** current models take negatives inside the prompt text; Kling's 4.0 guide warns that negatives can add errors and that only "no subtitles" and "no background music" are usually needed
- Order: subject, subject movement, scene, then camera language, lighting and atmosphere.
- Multi-shot is on by default and the model cuts on its own: for one continuous take, say "one continuous shot, no cuts".
- For several shots, write a timed shot list (e.g. "Shot 1, 0–4 s: …") with framing and camera move per shot.
- Audio timing can be written out ("no music for the first 4 seconds"); keep ambience under the dialogue.
- Limit: Older API versions had a separate negative_prompt field (2,500 characters); the newest web app may not.
- Sources: [Kling 4.5 Preview release note](https://kling.ai/release-note/release-notes/Kling_4_5_Preview), [Kling 4.0 user guide](https://kling.ai/quickstart/kling-4-model-user-guide), [Kling 4.0 video prompt guide](https://kling.ai/document-api/api/usage-guide/kling-4-0-prompt-guide)

### Runway (Runway)

- **Current:** Gen-4.5 (text and image to video); Aleph 2.0 edits existing video (checked 2026-12-22)
- **Length:** 2–10 s
- **Ratios:** set in the app
- **Audio:** not covered in the Gen-4.5 guides checked: plan sound for the edit
- **Negatives:** no negative field: describe the state you want; negative wording can produce the thing you named
- Text-to-video needs both what is seen and how it moves; a loose order is camera, subject, action, environment, then supporting detail.
- Image-to-video: describe the motion only; the image already sets subject, composition, light and style.
- Start with the critical motion, then add detail. Sequence events with "then" or rough timestamps like [00:01].
- For a still frame write "The locked-off camera remains perfectly still."
- Avoid motion that fights the image (a pose mid-stride, motion blur); clean up blurry hands or faces first, they get worse.
- Limit: Several stacked actions in one clip tend to glitch: prefer one or two.
- Sources: [Creating with Gen-4.5](https://help.runwayml.com/hc/en-us/articles/46974685288467-Creating-with-Gen-4-5), [Text to Video Prompting Guide](https://help.runwayml.com/hc/en-us/articles/42460036199443-Text-to-Video-Prompting-Guide), [Image to Video Prompting Guide](https://help.runwayml.com/hc/en-us/articles/48324313115155-Image-to-Video-Prompting-Guide), [Runway API models](https://docs.dev.runwayml.com/guides/models/)

## Image tools

### Midjourney (Midjourney)

- **Current:** V9 (default since 9 Dec 2026); Edit Model for changes to an image (checked 2026-12-22)
- **Ratios:** --ar width:height in whole numbers (default 1:1; up to 14:1, 4:1 in HD)
- **Negatives:** --no item, item at the end (official parameter; guides describe it as lowering the chance, not a hard filter, and say "no X" written in the prompt is ignored)
- Descriptive prompt in plain language, parameters at the very end: --ar 9:16, --no …
- V9 reads prompts up to 4,096 characters (V8.x cut at 1,024), but the opening words still steer the most.
- Optional --thinking (V9) puts more reasoning into composition; slower.
- The Edit Model takes instructions ("replace the sky with dusk") instead of a description.
- Limit: Readable text is less reliable than Ideogram.
- Sources: [Version](https://docs.midjourney.com/hc/en-us/articles/32199405667853-Version), [Aspect Ratio](https://docs.midjourney.com/hc/en-us/articles/31894244298125-Aspect-Ratio), [Parameter List](https://docs.midjourney.com/hc/en-us/articles/32859204029709-Parameter-List), [Edit Model](https://docs.midjourney.com/hc/en-us/articles/48495453462797-Edit-Model)

### Nano Banana (Google)

- **Current:** Nano Banana 3 (Gemini image); Nano Banana 2.1 before it (checked 2026-12-22)
- **Ratios:** presets from 1:8 to 8:1 including 9:16; without one it picks from the prompt
- **Negatives:** no separate negative field documented: describe what you want instead
- Full natural sentences: subject, composition, action, location, style, plus camera angle and light; naming a film stock or grade helps.
- Up to 14 reference images; keeps characters and objects consistent across them.
- Edits: say exactly what changes and end with what must stay identical ("keep the face, pose and background unchanged").
- Dense text or fine texture: ask for 2K output.
- Limit: Repeated "keep unchanged" edit passes can build up artefacts (one user report): branch from the best version instead of chaining.
- Sources: [Nano Banana 3 announcement](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/), [Ultimate prompting guide for Nano Banana](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana-2026), [Nano Banana image generation (Gemini API)](https://ai.google.dev/gemini-api/docs/image-generation)

### FLUX (Black Forest Labs)

- **Current:** FLUX 3.1 Image; FLUX 3 Image and FLUX.2 still offered (checked 2026-12-22)
- **Ratios:** FLUX 3: 15 fixed ratios from 21:9 to 9:21 or auto; 3.1 picks from the prompt unless set
- **Negatives:** no negative prompts: "a person without glasses" tends to add glasses; describe the scene you want ("an empty street")
- Natural language; the first words carry the most weight, so lead with the subject and the key look.
- Write the exact text for signs and labels in quotes.
- Tie colours to objects ("a #1E1E1E matte tank") rather than listing a palette.
- Say the framing in words too: the ratio setting and the prompt should agree.
- Sources: [Working Without Negative Prompts](https://docs.bfl.ai/guides/prompting_guide_t2i_negative), [Technical Parameters](https://docs.bfl.ai/guides/prompting_unified_technical), [Prompting Guide FLUX.2](https://docs.bfl.ml/guides/prompting_guide_flux2), [FLUX 3.1 Image](https://docs.bfl.ai/flux_3_1/flux31_image_overview)

### Ideogram (Ideogram)

- **Current:** Ideogram 4.x (4.0, 4.5 for editing); 3.0 still available (checked 2026-12-22)
- **Ratios:** set in the app
- **Negatives:** only Ideogram 3.0 has a negative prompt; on 4.x describe what you want ("clean white background")
- Put the exact words in quotes near the start and describe the lettering next to them.
- Keep each quoted line short: 2–5 words is safest, 7 at most.
- Magic Prompt rewrites the prompt: switch it off when the wording must stay exact.
- It is not built for long text: add paragraphs later in an editor.
- Limit: Non-Latin scripts (Cyrillic included) render less reliably than English.
- Sources: [Prompting Basics](https://docs.ideogram.ai/prompting/prompting), [Text and Typography](https://docs.ideogram.ai/using-ideogram/getting-started/prompting-guide/2-prompting-fundamentals/text-and-typography), [Ideogram FAQ](https://ideogram.ai/features/faq/), [How to JSON prompt for Ideogram 4.0](https://ideogram.ai/blog/ideogram-4-json-prompting/)

## Not named

Default structure, no tool syntax. Include NEGATIVE at Medium/Large. At Large, ask which tool first.

## Image-to-video vs text-to-video

With a start image, the image already fixes subject, look, light and composition: describe only the motion (subject, then camera, then what changes), in about 20–60 words. Text-to-video must describe both what is seen and how it moves.
