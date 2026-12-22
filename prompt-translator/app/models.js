// Model capability registry. Every fact below was checked against the source named next to it on the date in
// `verified`. "official" = the maker's own docs or blog; "secondary" = third-party guides, kept only where they agree
// with each other and say so. Research mode re-checks a tool on the web and, when its findings are newer, they are
// shown next to this card instead of silently replacing it. Update `verified` whenever you edit an entry.

export const REGISTRY_VERIFIED = '2026-12-22';

export const MODELS = {
  Veo: {
    maker: 'Google', family: 'video', current: 'Veo 3.1 (Standard, Fast; Lite in preview)', verified: '2026-12-22',
    modes: { t2v: true, i2v: true, firstLast: true, references: true, extend: true, edit: false },
    duration: '4, 6 or 8 s per clip (extension adds 7 s; not on Lite)', ratios: '16:9 (default) or 9:16',
    audio: 'native, synchronised sound: dialogue, sound effects, ambience',
    negative: 'separate negative prompt parameter: list unwanted things as plain nouns, without "no" or "don\'t"',
    guidance: [
      'Order that works: cinematography (shot, angle, move), subject, action, context, style and ambience; not every element is needed every time.',
      'Write the sound: dialogue in quotes with who says it, named sound effects, and the ambient bed. Audio is generated either way, so leave it undescribed only if you accept a random soundtrack.',
      'Image-to-video: the start frame fixes the look; spend the words on motion and sound.',
    ],
    limits: ['Long prompts are cut off (a 1,024-token input limit is reported by third parties, unconfirmed).', 'Lite: no 4K, no extension.'],
    sources: [
      { url: 'https://ai.google.dev/gemini-api/docs/veo', kind: 'official', title: 'Generate videos with Veo 3.1 in Gemini API' },
      { url: 'https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1', kind: 'official', title: 'Ultimate prompting guide for Veo 3.1' },
      { url: 'https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate', kind: 'official', title: 'Veo 3.1 model page' },
    ],
  },
  Kling: {
    maker: 'Kuaishou', family: 'video', current: 'Kling 4.5 Preview (14 Dec 2026); Kling 4.0 is the stable release', verified: '2026-12-22',
    modes: { t2v: true, i2v: true, firstLast: true, references: true, extend: false, edit: true },
    duration: '4.0: 3–30 s in one pass; 4.5 Preview: 3–45 s', ratios: 'set in the app (9:16 available)',
    audio: 'native audio can be switched on: dialogue, sound effects and music, with timing',
    negative: 'current models take negatives inside the prompt text; Kling\'s 4.0 guide warns that negatives can add errors and that only "no subtitles" and "no background music" are usually needed',
    guidance: [
      'Order: subject, subject movement, scene, then camera language, lighting and atmosphere.',
      'Multi-shot is on by default and the model cuts on its own: for one continuous take, say "one continuous shot, no cuts".',
      'For several shots, write a timed shot list (e.g. "Shot 1, 0–4 s: …") with framing and camera move per shot.',
      'Audio timing can be written out ("no music for the first 4 seconds"); keep ambience under the dialogue.',
    ],
    limits: ['Older API versions had a separate negative_prompt field (2,500 characters); the newest web app may not.'],
    sources: [
      { url: 'https://kling.ai/release-note/release-notes/Kling_4_5_Preview', kind: 'official', title: 'Kling 4.5 Preview release note' },
      { url: 'https://kling.ai/quickstart/kling-4-model-user-guide', kind: 'official', title: 'Kling 4.0 user guide' },
      { url: 'https://kling.ai/document-api/api/usage-guide/kling-4-0-prompt-guide', kind: 'official', title: 'Kling 4.0 video prompt guide' },
    ],
  },
  Runway: {
    maker: 'Runway', family: 'video', current: 'Gen-4.5 (text and image to video); Aleph 2.0 edits existing video', verified: '2026-12-22',
    modes: { t2v: true, i2v: true, firstLast: false, references: false, extend: false, edit: true },
    duration: '2–10 s', ratios: 'set in the app',
    audio: 'not covered in the Gen-4.5 guides checked: plan sound for the edit',
    negative: 'no negative field: describe the state you want; negative wording can produce the thing you named',
    guidance: [
      'Text-to-video needs both what is seen and how it moves; a loose order is camera, subject, action, environment, then supporting detail.',
      'Image-to-video: describe the motion only; the image already sets subject, composition, light and style.',
      'Start with the critical motion, then add detail. Sequence events with "then" or rough timestamps like [00:01].',
      'For a still frame write "The locked-off camera remains perfectly still."',
      'Avoid motion that fights the image (a pose mid-stride, motion blur); clean up blurry hands or faces first, they get worse.',
    ],
    limits: ['Several stacked actions in one clip tend to glitch: prefer one or two.'],
    sources: [
      { url: 'https://help.runwayml.com/hc/en-us/articles/46974685288467-Creating-with-Gen-4-5', kind: 'official', title: 'Creating with Gen-4.5' },
      { url: 'https://help.runwayml.com/hc/en-us/articles/42460036199443-Text-to-Video-Prompting-Guide', kind: 'official', title: 'Text to Video Prompting Guide' },
      { url: 'https://help.runwayml.com/hc/en-us/articles/48324313115155-Image-to-Video-Prompting-Guide', kind: 'official', title: 'Image to Video Prompting Guide' },
      { url: 'https://docs.dev.runwayml.com/guides/models/', kind: 'official', title: 'Runway API models' },
    ],
  },
  Midjourney: {
    maker: 'Midjourney', family: 'image', current: 'V9 (default since 9 Dec 2026); Edit Model for changes to an image', verified: '2026-12-22',
    modes: { t2i: true, i2i: true, references: true, edit: true },
    ratios: '--ar width:height in whole numbers (default 1:1; up to 14:1, 4:1 in HD)',
    negative: '--no item, item at the end (official parameter; guides describe it as lowering the chance, not a hard filter, and say "no X" written in the prompt is ignored)',
    guidance: [
      'Descriptive prompt in plain language, parameters at the very end: --ar 9:16, --no …',
      'V9 reads prompts up to 4,096 characters (V8.x cut at 1,024), but the opening words still steer the most.',
      'Optional --thinking (V9) puts more reasoning into composition; slower.',
      'The Edit Model takes instructions ("replace the sky with dusk") instead of a description.',
    ],
    limits: ['Readable text is less reliable than Ideogram.'],
    sources: [
      { url: 'https://docs.midjourney.com/hc/en-us/articles/32199405667853-Version', kind: 'official', title: 'Version' },
      { url: 'https://docs.midjourney.com/hc/en-us/articles/31894244298125-Aspect-Ratio', kind: 'official', title: 'Aspect Ratio' },
      { url: 'https://docs.midjourney.com/hc/en-us/articles/32859204029709-Parameter-List', kind: 'official', title: 'Parameter List' },
      { url: 'https://docs.midjourney.com/hc/en-us/articles/48495453462797-Edit-Model', kind: 'official', title: 'Edit Model' },
    ],
  },
  'Nano Banana': {
    maker: 'Google', family: 'image', current: 'Nano Banana 3 (Gemini image); Nano Banana 2.1 before it', verified: '2026-12-22',
    modes: { t2i: true, i2i: true, references: true, edit: true },
    ratios: 'presets from 1:8 to 8:1 including 9:16; without one it picks from the prompt',
    negative: 'no separate negative field documented: describe what you want instead',
    guidance: [
      'Full natural sentences: subject, composition, action, location, style, plus camera angle and light; naming a film stock or grade helps.',
      'Up to 14 reference images; keeps characters and objects consistent across them.',
      'Edits: say exactly what changes and end with what must stay identical ("keep the face, pose and background unchanged").',
      'Dense text or fine texture: ask for 2K output.',
    ],
    limits: ['Repeated "keep unchanged" edit passes can build up artefacts (one user report): branch from the best version instead of chaining.'],
    sources: [
      { url: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/', kind: 'official', title: 'Nano Banana 3 announcement' },
      { url: 'https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana-2026', kind: 'official', title: 'Ultimate prompting guide for Nano Banana' },
      { url: 'https://ai.google.dev/gemini-api/docs/image-generation', kind: 'official', title: 'Nano Banana image generation (Gemini API)' },
    ],
  },
  FLUX: {
    maker: 'Black Forest Labs', family: 'image', current: 'FLUX 3.1 Image; FLUX 3 Image and FLUX.2 still offered', verified: '2026-12-22',
    modes: { t2i: true, i2i: true, references: true, edit: true },
    ratios: 'FLUX 3: 15 fixed ratios from 21:9 to 9:21 or auto; 3.1 picks from the prompt unless set',
    negative: 'no negative prompts: "a person without glasses" tends to add glasses; describe the scene you want ("an empty street")',
    guidance: [
      'Natural language; the first words carry the most weight, so lead with the subject and the key look.',
      'Write the exact text for signs and labels in quotes.',
      'Tie colours to objects ("a #1E1E1E matte tank") rather than listing a palette.',
      'Say the framing in words too: the ratio setting and the prompt should agree.',
    ],
    limits: [],
    sources: [
      { url: 'https://docs.bfl.ai/guides/prompting_guide_t2i_negative', kind: 'official', title: 'Working Without Negative Prompts' },
      { url: 'https://docs.bfl.ai/guides/prompting_unified_technical', kind: 'official', title: 'Technical Parameters' },
      { url: 'https://docs.bfl.ml/guides/prompting_guide_flux2', kind: 'official', title: 'Prompting Guide FLUX.2' },
      { url: 'https://docs.bfl.ai/flux_3_1/flux31_image_overview', kind: 'official', title: 'FLUX 3.1 Image' },
    ],
  },
  Ideogram: {
    maker: 'Ideogram', family: 'image', current: 'Ideogram 4.x (4.0, 4.5 for editing); 3.0 still available', verified: '2026-12-22',
    modes: { t2i: true, i2i: true, references: true, edit: true },
    ratios: 'set in the app',
    negative: 'only Ideogram 3.0 has a negative prompt; on 4.x describe what you want ("clean white background")',
    guidance: [
      'Put the exact words in quotes near the start and describe the lettering next to them.',
      'Keep each quoted line short: 2–5 words is safest, 7 at most.',
      'Magic Prompt rewrites the prompt: switch it off when the wording must stay exact.',
      'It is not built for long text: add paragraphs later in an editor.',
    ],
    limits: ['Non-Latin scripts (Cyrillic included) render less reliably than English.'],
    sources: [
      { url: 'https://docs.ideogram.ai/prompting/prompting', kind: 'official', title: 'Prompting Basics' },
      { url: 'https://docs.ideogram.ai/using-ideogram/getting-started/prompting-guide/2-prompting-fundamentals/text-and-typography', kind: 'official', title: 'Text and Typography' },
      { url: 'https://ideogram.ai/features/faq/', kind: 'official', title: 'Ideogram FAQ' },
      { url: 'https://ideogram.ai/blog/ideogram-4-json-prompting/', kind: 'official', title: 'How to JSON prompt for Ideogram 4.0' },
    ],
  },
};

// Whether the tool takes a separate negative field (true), only in-prompt negatives (inline) or none (false).
export const NEGATIVE = { Veo: true, Kling: 'inline', Runway: false, Midjourney: 'param', 'Nano Banana': false, FLUX: false, Ideogram: false };

// A compact card for the instructions sent to Claude: only what changes how the prompt is written.
export function modelCard(tool, task) {
  const m = MODELS[tool];
  if (!m) return '';
  const g = m.guidance.filter(x => !(task === 't2v' && /^Image-to-video/.test(x)));
  return [
    `TARGET TOOL: ${tool}: ${m.current} (checked ${m.verified}).`,
    m.duration ? `Length: ${m.duration}. Ratios: ${m.ratios}.` : `Ratios: ${m.ratios}.`,
    m.audio ? `Audio: ${m.audio}.` : '',
    `Negatives: ${m.negative}.`,
    ...g.map(x => '- ' + x),
    ...m.limits.map(x => '- Limit: ' + x),
  ].filter(Boolean).join('\n');
}
