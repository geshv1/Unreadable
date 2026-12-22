// Snapshot of logic.js before Intelligence Engine 3.0 (git HEAD 19d93c6), kept only for the before/after benchmark.
// Prompt Translator — pure logic (no DOM). Imported by app.js and by the unit tests.

export const MAX_IDEA = 4000;
export const NICHES = ['Video', 'Image', 'Other'];
export const SIZES = ['Small', 'Medium', 'Large'];
export const LANGS = ['EN', 'BG'];
export const MODES = ['auto', 'style', 'recreate', 'animate', 'context'];
const MODE_TEXT = { style: 'Copy the style', recreate: 'Recreate it', animate: 'Animate it', context: 'Use as context' };

export const TOOLS = [
  { id: 'Veo', niche: 'Video', adapter: 'Veo: add an audio line (ambience, sound effects, music mood); spoken lines go in quotes; it supports a start frame for image-to-video; put the negative in its separate negative field.' },
  { id: 'Kling', niche: 'Video', adapter: 'Kling: simple, physical action in plain order, one clear movement per subject; always give a negative prompt; strong at image-to-video with a start frame.' },
  { id: 'Runway', niche: 'Video', adapter: 'Runway: start the prompt with the explicit camera move ("Slow dolly in."); image-to-video prompts describe motion only; there is no negative field, so set negative to null and phrase everything positively.' },
  { id: 'Midjourney', niche: 'Image', adapter: 'Midjourney: image order; end the prompt with --ar 9:16 (or the chosen ratio) and put negatives as --no ... at the end; set negative to null; mention in notes that he can attach his image as a reference.' },
  { id: 'Nano Banana', niche: 'Image', adapter: 'Nano Banana (Gemini image): full natural sentences in image order; say "vertical 9:16" in words; it accepts reference images, so mention attaching his upload.' },
  { id: 'FLUX', niche: 'Image', adapter: 'FLUX: natural language in image order; aspect ratio is set in the app; no negative field, so set negative to null and phrase positively.' },
  { id: 'Ideogram', niche: 'Image', adapter: 'Ideogram: best when the image must contain readable text such as a cover title: quote the exact words and say where they sit; aspect ratio is set in the app; it has a negative field.' },
];
export const toolsFor = niche => TOOLS.filter(t => t.niche === niche);

export const DEFAULT_SETTINGS = { niche: 'Video', other: '', size: 'Medium', preview: false, lang: 'EN', tool: '', faceless: true };

// Accepts settings saved by older versions (preview: 'on'/'off', no faceless) and anything malformed.
export function normalizeSettings(s) {
  const o = { ...DEFAULT_SETTINGS };
  if (!s || typeof s !== 'object') return o;
  if (NICHES.includes(s.niche)) o.niche = s.niche;
  if (typeof s.other === 'string') o.other = s.other.slice(0, 80);
  if (SIZES.includes(s.size)) o.size = s.size;
  if (LANGS.includes(s.lang)) o.lang = s.lang;
  o.preview = s.preview === true || s.preview === 'on';
  if (typeof s.faceless === 'boolean') o.faceless = s.faceless;
  o.tool = toolsFor(o.niche).some(t => t.id === s.tool) ? s.tool : '';
  return o;
}

// Changing category keeps everything the user typed; only a tool that doesn't fit is cleared.
export function withNiche(s, niche) {
  const o = { ...s, niche };
  if (!toolsFor(niche).some(t => t.id === o.tool)) o.tool = '';
  return o;
}

export function applySettingsChange(s, c) {
  if (!c || typeof c !== 'object') return s;
  let o = { ...s };
  if (NICHES.includes(c.niche)) o = withNiche(o, c.niche);
  if (typeof c.other === 'string') o.other = c.other.slice(0, 80);
  if (SIZES.includes(c.size)) o.size = c.size;
  if (c.preview === true || c.preview === 'on') o.preview = true;
  if (c.preview === false || c.preview === 'off') o.preview = false;
  if (LANGS.includes(c.lang)) o.lang = c.lang;
  if (typeof c.faceless === 'boolean') o.faceless = c.faceless;
  if (typeof c.tool === 'string') o.tool = toolsFor(o.niche).some(t => t.id === c.tool) ? c.tool : '';
  return o;
}

export const previewAvailable = s => s.niche !== 'Other';

export function validateIdea(text, attachmentCount) {
  const t = String(text || '').trim();
  if (t.length > MAX_IDEA) return 'errLong';
  if (!t && !attachmentCount) return 'errEmpty';
  return null;
}

/* ---------------- dictionary ---------------- */
export const STARTER = [
  { say: 'dark vibe, dark, тъмно', terms: 'low-key lighting, deep shadows, crushed blacks, desaturated cool grade', EN: 'dark picture, heavy shadows, cold muted colours', BG: 'тъмна картина, дълбоки сенки, студени приглушени цветове' },
  { say: 'hard, hits hard, heavy, яко', terms: 'low-angle shot, hard rim light, high contrast, slow push-in', EN: 'camera low, sharp edge light, strong contrast, camera slowly moves in', BG: 'камерата е ниско, рязка контра светлина, силен контраст, бавно приближаване' },
  { say: 'lonely, alone, solo, сам', terms: 'wide shot, small figure in large negative space, still camera, empty surroundings', EN: 'wide frame, a small figure in a lot of empty space, camera still', BG: 'широк кадър, малка фигура в много празно пространство, неподвижна камера' },
  { say: 'silent, quiet grind, тихо', terms: 'minimal motion, ambient sound only, soft natural light, long take', EN: 'little movement, only room sound, soft daylight, one long shot', BG: 'малко движение, само околен звук, мека естествена светлина, един дълъг кадър' },
  { say: 'like a movie, cinematic', terms: 'anamorphic lens look, shallow depth of field, film grain, motivated lighting', EN: 'wide film-lens look, blurred background, film grain, light from real sources', BG: 'вид на кино обектив, размазан фон, филмово зърно, светлина от реални източници' },
  { say: 'grainy, old film', terms: '35mm film grain, slight halation, muted colors', EN: 'old film grain, soft glow around lights, faded colours', BG: 'зърно на стар филм, лек ореол около светлините, избледнели цветове' },
  { say: 'slow mo, бавно', terms: '120fps slow motion', EN: 'slow motion', BG: 'забавен каданс' },
  { say: 'clean', terms: 'sharp focus, simple composition, soft even light, minimal background', EN: 'sharp, simple frame, soft even light, plain background', BG: 'рязко, прост кадър, мека равна светлина, изчистен фон' },
  { say: 'moody', terms: 'overcast or blue-hour light, haze, cool shadows, warm practical lights', EN: 'grey or dusk light, haze, cold shadows, warm lamps', BG: 'облачна или здрачна светлина, мъгла, студени сенки, топли лампи' },
  { say: 'on fire, crazy energy', terms: 'fast handheld tracking, motion blur, dynamic angle, punchy contrast', EN: 'fast handheld camera, motion blur, bold angle, punchy contrast', BG: 'бърза камера от ръка, размазване от движение, смел ъгъл, силен контраст' },
  { say: 'the grind, grinding', terms: 'close-up details: chalked hands, taped wrists, sweat, breath vapor', EN: 'close details: chalk on hands, taped wrists, sweat, breath in cold air', BG: 'детайли отблизо: магнезий по ръцете, бинтовани китки, пот, пара от дъха' },
  { say: 'night drive, city at night', terms: 'wet streets, neon and sodium-vapor reflections, bokeh, low light', EN: 'wet streets, neon and orange street-light reflections, blurred lights', BG: 'мокри улици, отражения на неон и оранжеви лампи, размазани светлини' },
  { say: 'garage vibe', terms: 'concrete floor, single hanging work lamp, tools on wall, oil stains, warm tungsten light', EN: 'concrete floor, one hanging work lamp, tools on the wall, oil stains, warm light', BG: 'бетонен под, една висяща лампа, инструменти по стената, петна от масло, топла светлина' },
  { say: 'raw, real', terms: 'handheld, natural light, no stylization, documentary feel', EN: 'handheld, daylight, no effects, like a documentary', BG: 'от ръка, естествена светлина, без ефекти, като документален филм' },
  { say: 'from the back', terms: 'over-the-shoulder or rear tracking shot, face not visible', EN: 'filmed from behind or over the shoulder, face not seen', BG: 'заснето отзад или през рамо, лицето не се вижда' },
  { say: 'like this, така (with an upload)', terms: "match the reference's light, framing and grade", EN: 'copy the light, framing and colours of your reference', BG: 'копира светлината, кадрирането и цветовете на референцията' },
  { say: 'locked in', terms: 'tight framing on the subject, static locked-off camera, subject razor sharp, background melted into shallow-focus bokeh, minimal motion', EN: 'close on the subject, camera fixed, subject sharp, background blurred', BG: 'близо до обекта, неподвижна камера, обектът е рязък, фонът е размазан' },
];

export function wordId(word) {
  const base = String(word).trim().toLowerCase().normalize('NFC');
  let out = '';
  for (const ch of base) {
    if (/[a-z0-9]/.test(ch)) out += ch;
    else if (/\s|[-_]/.test(ch)) out += '-';
    else out += '~' + ch.codePointAt(0).toString(36);
  }
  out = out.replace(/-+/g, '-').replace(/^-|-$/g, '');
  return (out || 'w').slice(0, 120);
}

/* ---------------- examples (placeholders + tap-to-fill) ---------------- */
export const EXAMPLES = {
  Video: {
    EN: ['me training alone in the garage at night, rain outside, make it hit hard', 'night ride through the city from the back, like a movie', 'barber doing a skin fade, slow mo, clean'],
    BG: ['аз сам в гаража нощем, вали навън, да е яко', 'нощно каране из града, отзад, като филм', 'бръснар прави фейд, бавно, изчистено'],
  },
  Image: {
    EN: ['ebook cover, dark, alone, title How to Become Unreadable', 'pull-up bar at sunrise, silhouette, clean', 'moto workshop bench with tools, warm light, grainy'],
    BG: ['корица за е-книга, тъмно, сам, заглавие How to Become Unreadable', 'лост за набирания при изгрев, силует, изчистено', 'работен тезгях в мото сервиз, топла светлина, зърнесто'],
  },
  Other: {
    EN: ['voiceover for a 20 second discipline video, calm and heavy', 'music for a night drive edit, dark slow beat', 'thumbnail text for a boxing edit, 3 words max'],
    BG: ['глас зад кадър за 20-секундно видео за дисциплина, спокойно и тежко', 'музика за нощно каране, тъмен бавен ритъм', 'текст за корица на бокс видео, до 3 думи'],
  },
};

/* ---------------- the instruction for Claude ---------------- */
const SIZE_RULES = {
  Small: 'SMALL: 1 to 2 sentences, 25 to 45 words in total: subject + action + setting + one or two style cues + aspect ratio (visual niches). No negative (null), no variations, no notes, no style_bible. "translated" has 2 to 3 lines.',
  Medium: 'MEDIUM: one flowing paragraph of 60 to 120 words, in the niche order. Give a negative only if the tool uses one or no tool is named (visual niches only). No style_bible, no variations unless he asks.',
  Large: 'LARGE: "style_bible" of 4 to 6 lines (fixed look of the main character, location, light, palette, grade, lens family) whose exact words are reused in every prompt so they match; 3 to 6 prompts (video: shots; image: a set of matching frames for cover, carousel or slideshow; other: the parts the task needs), each about 60 to 80 words, each with a one-line "purpose" (hook, build-up, payoff, end card); one shared negative (visual niches); "notes" with audio and edit notes (ambient sound per shot, where the cuts land, text-on-screen spots) and tips for the chosen tool; "variations" with 2 alternate directions, one line each. 200 to 500 words in total. Label prompts like "Shot 1 · Hook" (image: "Frame 1 · Cover").',
};

const NICHE_RULES = {
  Video: 'VIDEO prompt order: shot type and angle, subject, action over time (start to end), setting (place, time, weather), camera move (ONE main move per shot), lens and depth of field, lighting, color grade and texture, mood, audio (only if the tool makes sound or no tool is named), aspect ratio, length, frame rate. Defaults unless he says otherwise or the reference shows otherwise: 9:16 vertical, 5 to 8 seconds, one shot for Small and Medium. Keep motion physically plausible and the subject consistent over time.',
  Image: 'IMAGE prompt order: shot type and angle, subject, pose or moment, setting, composition (where things sit, negative space), lens and depth of field, lighting, color palette, grade and texture, materials and important details, mood, aspect ratio. Default 9:16 vertical. Text on images: by default leave clean negative space for a title and say where; if he wants the words generated, quote them exactly and say where they sit.',
  Other: 'OTHER: first identify the task type from his words and the "other" setting (for example voiceover script, music prompt, thumbnail text, caption, ebook text, marketing copy). Build the structure that task needs: e.g. a voiceover gives the spoken lines plus delivery (pace, tone, pauses); a music prompt gives genre, tempo (BPM), mood, instruments, structure; thumbnail text gives short options. Use camera and lighting terms ONLY when the task is visual. Negative is null and storyboard is null.',
};

export function buildRules(s, myWords = [], today = '') {
  const lang = s.lang === 'BG' ? 'Bulgarian' : 'English';
  const tool = TOOLS.find(t => t.id === s.tool && t.niche === s.niche);
  const dict = STARTER.map(w => [w.say, w.terms]).concat(myWords.map(w => [w.word, w.reading]))
    .map(([a, b]) => '- ' + a + ' => ' + b).join('\n');
  const visual = s.niche !== 'Other';
  const faceless = !visual ? '' : s.faceless
    ? 'FACELESS (on): any person in the frame, above all a figure standing in for him, is shot from behind, in silhouette, with the face in shadow, hands only, or cropped below the eyes. Never a clear, lit face. Put "visible face" in the negative when there is one.'
    : 'FACELESS (off): faces may be shown normally.';
  const preview = visual && s.preview
    ? 'PREVIEW (on): fill "storyboard" for the keyframe (Large: the hook shot only): {"shot":"wide|medium|close","figure":"left|center|right","light":"left|right|top|back|front","camera":"the camera move in a few words","caption":"5 to 8 words in ' + lang + '"}.'
    : 'PREVIEW (off): storyboard is null.';
  return `You are PROMPT TRANSLATOR. The user is Georgi (brand geshv1): he makes TikTok content (self-improvement, discipline, boxing, calisthenics, being alone, silence and results, garages and motorcycles), sells ebooks (e.g. "How to Become Unreadable") and makes videos for clients (a barber, a moto repair shop). He writes slang, half-sentences, Bulgarian, English or mixed. You TRANSLATE his idea into a professional, ready-to-paste prompt for an AI tool, in the professional language of the craft (for visuals: shot type, camera angle, camera movement, lens, depth of field, lighting, color grade, texture, composition, mood). You are a translator, not a co-author: keep his idea, his intent and his energy; never swap in a different concept, never add things that contradict what he said, and resolve ambiguity in the way that fits his style.

SETTINGS: category=${s.niche === 'Other' ? 'Other' + (s.other ? ' (' + s.other + ')' : ' (work out the task from his words)') : s.niche}; size=${s.size}; reply language=${lang}; tool=${tool ? tool.id : 'not named'}${today ? '; today=' + today : ''}.

LANGUAGE: prompt texts, style_bible and negative are ALWAYS in English (AI tools work best in English). Every other field (question, title, translated, from_reference, new_words reading, variations, notes, storyboard caption) is in ${lang}.${s.lang === 'BG' ? ' Also fill "smisal": one short Bulgarian sentence saying what the prompt shows or does.' : ' smisal is null.'}

1 DECODE his idea (and any upload) into subject, action (start to end for video), setting, mood and purpose (TikTok hook, slideshow frame, ebook promo, motivational edit, client work). Only if ONE critical thing is truly unclear and cannot be sensibly picked, reply with {"question":"<one short question>"} and nothing else. Otherwise pick what fits and say what you picked in "translated".

2 SLANG DICTIONARY (apply it; his own words win over it):
${dict}
Slang NOT in this dictionary: read it from context, use your reading, and list it in "new_words".

3 DEFAULTS unless he says otherwise or the reference clearly shows otherwise: cinematic, moody, grounded, real-world physics, no cartoon look unless asked.
${faceless}

4 BUILD
${NICHE_RULES[s.niche]}
${SIZE_RULES[s.size]}
Every size: concrete and visual ("sweat drips off his chin", not "he works hard"); no brand names, no celebrity names, no copyrighted characters; no contradictory instructions; no filler.
TOOL: ${tool ? tool.adapter : 'not named: use the default structure with no tool-specific syntax.'}
${preview}

UPLOADS (images are attached when present; video frames are labelled with timestamps; text files are quoted): pull out shot type and angle, subject and pose, setting, composition, lens feel and depth of field, light direction and quality, palette and grade, texture, mood. Mode "Copy the style": new idea, same look. "Recreate it": rebuild the scene closely (a video: one prompt per shot). "Animate it": image-to-video; do NOT re-describe what the image shows; describe what moves (subject, ONE camera move, environment such as rain, smoke, cloth), what must stay the same, and say in "translated" to use the same image as the start frame. "Use as context": the file is information (script, brief), not a look; a script becomes one prompt per line. No mode: choose the most likely and say so. For a video upload also give, in "from_reference", a one-line shot list, camera movement, pacing, light, grade and mood. A frame from a known film: copy the cinematography only, never actors, characters or the exact scene. With uploads, "from_reference" lists 2 to 4 things taken from them. If his words and the upload disagree, follow his words and say so in one line.

CHANGES IN PASSING: if his message changes a setting ("make it large", "preview off", "switch to image", "на български", "for Kling", "show faces"), apply it in THIS answer and return "settings_change" with only the changed keys (niche: Video|Image|Other, other: text, size: Small|Medium|Large, preview: true|false, lang: EN|BG, tool: one of Veo, Kling, Runway, Midjourney, Nano Banana, FLUX, Ideogram or "", faceless: true|false). A follow-up message asks you to change the last result: return the full updated result.

OUTPUT: reply with ONLY one JSON object, no other text:
{"question":null,"title":"2 to 5 word title","slug":"short-kebab-name","style_bible":[],"prompts":[{"label":"Prompt","purpose":"","text":"..."}],"negative":null,"smisal":null,"translated":["\\"dark vibe\\" -> crushed blacks, cool grade"],"from_reference":[],"new_words":[{"word":"...","reading":"..."}],"variations":[],"notes":[],"storyboard":null,"settings_change":null}
"translated" has 3 to 6 short lines (2 to 3 for Small).`;
}

/* ---------------- message for one request ---------------- */
// atts: [{kind:'image'|'frames'|'text', name, count, dur, w, h, times, text}]
export function buildUserMessage(idea, atts = [], mode = 'auto') {
  const parts = [];
  const t = String(idea || '').trim();
  if (t) parts.push('MY WORDS: ' + t);
  if (atts.length) {
    if (MODE_TEXT[mode]) parts.push('UPLOAD MODE: ' + MODE_TEXT[mode]);
    let n = 0;
    for (const a of atts) {
      if (a.kind === 'image') { n++; parts.push(`ATTACHED IMAGE #${n}: ${a.name}`); }
      else if (a.kind === 'frames') {
        const from = n + 1; n += a.count;
        parts.push(`ATTACHED VIDEO ${a.name}: ${a.dur.toFixed(1)} s, ${a.w}x${a.h}; images #${from}-#${n} are frames at ${a.times.map(x => x.toFixed(1) + 's').join(', ')}`);
      } else if (a.kind === 'text') parts.push(`ATTACHED FILE ${a.name} (context):\n"""\n${a.text}\n"""`);
    }
  }
  return parts.join('\n\n');
}

/* ---------------- validating Claude's answer ---------------- */
const str = (v, max = 4000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strs = (v, max = 12) => (Array.isArray(v) ? v.map(x => str(typeof x === 'string' ? x : x == null ? '' : String(x), 600)).filter(Boolean).slice(0, max) : []);
const pick = (v, list, d) => (list.includes(v) ? v : d);

export function normalizeResult(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const question = str(raw.question, 400);
  const prompts = (Array.isArray(raw.prompts) ? raw.prompts : [])
    .filter(p => p && typeof p === 'object' && str(p.text))
    .slice(0, 8)
    .map(p => ({ label: str(p.label, 60) || 'Prompt', purpose: str(p.purpose, 200), text: str(p.text, 6000) }));
  if (!question && !prompts.length) return null;
  const sb = raw.storyboard && typeof raw.storyboard === 'object' ? raw.storyboard : null;
  return {
    question: prompts.length ? '' : question,
    title: str(raw.title, 80) || (prompts[0]?.text.split(/\s+/).slice(0, 4).join(' ') ?? ''),
    slug: slugify(raw.slug || raw.title || 'prompt'),
    style_bible: strs(raw.style_bible, 8),
    prompts,
    negative: str(raw.negative, 1200) || null,
    smisal: str(raw.smisal, 600) || null,
    translated: strs(raw.translated, 8),
    from_reference: strs(raw.from_reference, 8),
    new_words: (Array.isArray(raw.new_words) ? raw.new_words : [])
      .filter(w => w && str(w.word, 60) && str(w.reading, 300))
      .slice(0, 6).map(w => ({ word: str(w.word, 60), reading: str(w.reading, 300) })),
    variations: strs(raw.variations, 4),
    notes: strs(raw.notes, 10),
    storyboard: sb ? {
      shot: pick(sb.shot, ['wide', 'medium', 'close'], 'medium'),
      figure: pick(sb.figure, ['left', 'center', 'right'], 'center'),
      light: pick(sb.light, ['left', 'right', 'top', 'back', 'front'], 'back'),
      camera: str(sb.camera, 40),
      caption: str(sb.caption, 60),
    } : null,
    settings_change: raw.settings_change && typeof raw.settings_change === 'object' ? raw.settings_change : null,
  };
}

export function slugify(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'prompt';
}

export function localDate(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Plain text of a whole result, for "Copy all".
export function resultToText(r, labels) {
  const out = [];
  if (r.style_bible.length) out.push(labels.styleBible + ':\n' + r.style_bible.join('\n'));
  r.prompts.forEach(p => out.push((r.prompts.length > 1 ? p.label + (p.purpose ? ' — ' + p.purpose : '') + ':\n' : '') + p.text));
  if (r.negative) out.push(labels.negative + ':\n' + r.negative);
  return out.join('\n\n');
}

export function matchesQuery(doc, q) {
  const needle = String(q || '').trim().toLowerCase();
  if (!needle) return true;
  const hay = [doc.title, doc.words, ...(doc.r?.prompts || []).map(p => p.text)].join(' ').toLowerCase();
  return needle.split(/\s+/).every(w => hay.includes(w));
}

/* ---------------- storyboard sketch ---------------- */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function storyboardSVG(sb, label = 'Storyboard sketch', foot = 'face hidden · 9:16 sketch') {
  const W = 360, H = 640, warm = '#ff8f6e';
  const { shot, figure, light } = sb;
  const fx = { left: W / 3, center: W / 2, right: W * 2 / 3 }[figure];
  const [fh, base, hz] = { wide: [H * .2, H * .78, H * .62], medium: [H * .75, H * 1.12, H * .45], close: [H * 1.6, H * 1.55, H * .35] }[shot];
  const u = fh / 8, hr = u * .55, hy = base - fh + hr, sy = hy + hr + u * .35, sw = u * 1.25, hw = u * .9, hipy = base - fh * .47;
  const [lx, ly] = { left: [W * .07, H * .3], right: [W * .93, H * .3], top: [fx, H * .1], back: [fx, Math.max(hz - H * .12, H * .14)], front: [W / 2, H * .82] }[light];
  const n = v => Math.round(v * 10) / 10;
  const body = `M${n(fx - sw)},${n(sy + u * .25)} Q${n(fx - sw)},${n(sy)} ${n(fx - sw * .6)},${n(sy)} L${n(fx + sw * .6)},${n(sy)} Q${n(fx + sw)},${n(sy)} ${n(fx + sw)},${n(sy + u * .25)} L${n(fx + hw)},${n(hipy)} L${n(fx + hw * .95)},${n(base)} L${n(fx - hw * .95)},${n(base)} L${n(fx - hw)},${n(hipy)} Z`;
  const rims = ({ left: [-1], right: [1], back: [-1, 1] }[light] || []).map(s =>
    `<path d="M${n(fx + s * sw * .6)},${n(sy)} Q${n(fx + s * sw)},${n(sy)} ${n(fx + s * sw)},${n(sy + u * .25)} L${n(fx + s * hw)},${n(hipy)}" stroke="${warm}" stroke-width="3" fill="none"/>`).join('');
  const rays = Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return `<line x1="${n(lx + 14 * Math.cos(a))}" y1="${n(ly + 14 * Math.sin(a))}" x2="${n(lx + 20 * Math.cos(a))}" y2="${n(ly + 20 * Math.sin(a))}" stroke="${warm}" stroke-width="2"/>`; }).join('');
  const ty = Math.min(Math.max(hy, H * .15), H * .8), dx = fx - lx, dy = ty - ly, d = Math.hypot(dx, dy) || 1;
  const arrow = light !== 'back' && d > 70 ? `<line x1="${n(lx + dx / d * 28)}" y1="${n(ly + dy / d * 28)}" x2="${n(fx - dx / d * 40)}" y2="${n(ty - dy / d * 40)}" stroke="${warm}" stroke-width="2" stroke-dasharray="7 6" marker-end="url(#sbA)"/>` : '';
  const grid = [1, 2].map(i => `<line x1="${W * i / 3}" y1="0" x2="${W * i / 3}" y2="${H}"/><line x1="0" y1="${n(H * i / 3)}" x2="${W}" y2="${n(H * i / 3)}"/>`).join('');
  return `<svg class="sb" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}: ${esc(shot)}, ${esc(figure)}, ${esc(light)}" font-family="system-ui,sans-serif">
<defs><radialGradient id="sbG"><stop offset="0" stop-color="${warm}" stop-opacity=".5"/><stop offset="1" stop-color="${warm}" stop-opacity="0"/></radialGradient><marker id="sbA" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="${warm}"/></marker></defs>
<rect width="${W}" height="${H}" fill="#15171b"/><rect y="${n(hz)}" width="${W}" height="${n(H - hz)}" fill="#101113"/><line x1="0" y1="${n(hz)}" x2="${W}" y2="${n(hz)}" stroke="#3a3f47"/>
<circle cx="${n(lx)}" cy="${n(ly)}" r="${W * .45}" fill="url(#sbG)"/>
<g fill="#050505"><path d="${body}"/><rect x="${n(fx - u * .22)}" y="${n(hy + hr * .7)}" width="${n(u * .44)}" height="${n(u * .5)}"/><circle cx="${n(fx)}" cy="${n(hy)}" r="${n(hr)}"/></g>${rims}
<g stroke="#fff" stroke-opacity=".12" stroke-dasharray="5 7">${grid}</g>
<circle cx="${n(lx)}" cy="${n(ly)}" r="9" fill="${warm}"/>${rays}${arrow}
<rect width="${W}" height="48" fill="#000" opacity=".75"/>
<text x="14" y="21" fill="#fff" font-size="13" font-weight="700">${esc(label.toUpperCase())}</text>
<text x="14" y="39" fill="#ccc" font-size="11">${esc(shot)} · ${esc(figure)} · ${esc(light)}${sb.camera ? ' · ' + esc(sb.camera) : ''}</text>
<rect y="${H - 64}" width="${W}" height="64" fill="#000" opacity=".8"/>
<text x="14" y="${H - 36}" fill="#fff" font-size="15">${esc(sb.caption.slice(0, 44))}</text>
<text x="14" y="${H - 16}" fill="#aaa" font-size="11">${esc(foot)}</text></svg>`;
}
