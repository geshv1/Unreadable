// Prompt Translator intelligence engine. No DOM: the page (app.js) and the benchmark (tests/bench) both drive it.
//
//   plan     understand the intent, pick the craft disciplines, decide if research is needed, ask only if it must
//   research real web search through the viewer's Claude (sample with webSearch), cached with an expiry;
//            every finding must point at a page the search actually returned, or it is dropped
//   compose  write the prompt from the plan, a few retrieved knowledge entries, the tool's card and the findings
//   check    deterministic validation (validate.js); a repair pass only when the check finds something
//   refine   targeted operations on an existing result (shorter, more realistic, adapt to another tool, …)
//
// Modes: fast = compose + check (no plan call, no research); smart = plan + compose + check, research only when the
// plan asks for it; research = plan + research + compose + check.

import { STARTER, TOOLS, normalizeResult } from './logic.js';
import { retrieve, formatKnowledge } from './knowledge.js';
import { MODELS, modelCard, REGISTRY_VERIFIED } from './models.js';
import { validateResult, needsRepair, score } from './validate.js';

export const INTEL = ['fast', 'smart', 'research'];
const TTL_DAYS = { model: 21, trend: 10, platform: 30, technique: 90, fact: 30 };
const DAY = 864e5;

/* ---------------- task type ---------------- */
// atts: [{kind}]; mode: upload mode from the page ('auto'|'style'|'recreate'|'animate'|'context')
export function detectTask(settings, atts = [], mode = 'auto', idea = '') {
  const hasImage = atts.some(a => a.kind === 'image');
  if (settings.niche === 'Other') return 'other';
  if (settings.niche === 'Video') {
    if (hasImage && (mode === 'animate' || (mode === 'auto' && /\b(move|moving|animate|alive|motion|раздвиж|анимир|движ)/i.test(idea)))) return 'i2v';
    return 't2v';
  }
  if (hasImage && (mode === 'recreate' || /\b(edit|change|replace|remove|add|смени|промени|махни|добави)\b/i.test(idea))) return 'i2i';
  return 't2i';
}

const TASK_RULES = {
  t2v: 'TEXT-TO-VIDEO: build the world from words: who, what they do from the first frame to the last, where, one main camera behaviour, light, grade, and sound if the tool makes sound. Describe what HAPPENS, not only what is seen.',
  i2v: 'IMAGE-TO-VIDEO: the attached image already fixes the subject, setting, composition, light and style. Do NOT describe them again. Write only: what moves and how (main motion, secondary motion such as hair, cloth, steam, rain, reflections), what the camera does (or that it stays locked off), the pacing, and what must stay unchanged. Usually 25 to 60 words.',
  t2i: 'IMAGE: a still has no action over time. Decide the subject, the moment or pose, composition and what is read first, lens and depth of field, light source and direction, materials and texture, colour, and leave room for text if it is a cover or thumbnail.',
  i2i: 'IMAGE EDIT: say exactly what changes, then what must stay identical (face, pose, background, light). Short instructions beat a fresh description.',
  other: 'NON-VISUAL TASK: build the structure that task needs (spoken lines with delivery for a voiceover, genre, tempo, instruments and structure for music, short options for thumbnail text). Camera and lighting language only if the task is visual.',
};

/* ---------------- shared context ---------------- */
const PROFILE = 'The user is Georgi (brand geshv1). His usual world: faceless TikTok content about self-improvement, discipline, boxing, calisthenics, solitude, garages and motorcycles; ebooks (e.g. "How to Become Unreadable"); client videos for a barber and a moto repair shop. Treat this only as background: serve the idea he actually typed. A perfume ad, a fashion clip or a client job gets the look that fits THAT subject, not his usual garage mood.';

function dictionary(words) {
  return STARTER.map(w => [w.say, w.terms]).concat((words || []).map(w => [w.word, w.reading]))
    .map(([a, b]) => '- ' + a + ' => ' + b).join('\n');
}

const langName = s => (s.lang === 'BG' ? 'Bulgarian' : 'English');

/* ---------------- stage A–C: plan ---------------- */
export function buildPlanPrompt({ settings, idea, attsText = '', task, today, history = '' }) {
  const tool = settings.tool ? settings.tool : 'not chosen';
  return `You are the planning stage of a prompt-writing assistant for AI image and video tools. Do not write the prompt. Analyse the request and return JSON only.

${PROFILE}

SETTINGS: category=${settings.niche}${settings.other ? ' (' + settings.other + ')' : ''}; size=${settings.size}; tool=${tool}; task=${task}; faces hidden=${settings.faceless && settings.niche !== 'Other'}; today=${today}.
${history ? 'EARLIER IN THIS CONVERSATION:\n' + history + '\n' : ''}
REQUEST (slang, Bulgarian or English):
"""${idea}"""
${attsText ? 'ATTACHMENTS: ' + attsText : ''}

Decide:
- the real objective and what result he expects; subject; context of use (platform, client, ebook) and audience if implied;
- explicit requirements, implicit ones, constraints; what is missing or ambiguous;
- which disciplines apply, only those that are relevant, from: cinematography, photography, product, advertising, fashion, portrait, documentary, architecture, food, social, motion, animation, sound, design, character;
- the 3 to 6 details that matter most for THIS request, in order, and details that would be wrong or noise here;
- whether web research would change the result. Verified prompting facts for Veo, Kling, Runway, Midjourney, Nano Banana, FLUX and Ideogram are already built in (checked ${REGISTRY_VERIFIED}), so they need no research unless he asks for the newest version or for research. Research is needed only for: current trends or "what is popular now", another AI model, a contemporary aesthetic or technique, platform-specific practice, facts that must be accurate, or when he asks for research. Ordinary, timeless creative requests need none;
- a question ONLY if one missing detail would fundamentally change the result and cannot be sensibly chosen. Otherwise choose and proceed. Never change his idea.

Be terse: every string at most 15 words, every list at most 4 items (priorities up to 6).
Return ONLY this JSON (English except "question", which is in ${langName(settings)}):
{"objective":"","subject":"","result":"","context":"","audience":"","atmosphere":"","explicit":[],"implicit":[],"constraints":[],"missing":[],"disciplines":[],"priorities":[],"skip":[],"lookup":["craft terms worth looking up"],"research":{"needed":false,"reason":"","topics":[{"type":"model|trend|technique|platform|fact","query":"a precise web search query"}]},"question":null,"direction":"one sentence: the creative direction you recommend"}`;
}

const arr = (v, n = 8, max = 200) => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, max)).slice(0, n) : []);
const one = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function normalizePlan(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rs = raw.research && typeof raw.research === 'object' ? raw.research : {};
  const topics = (Array.isArray(rs.topics) ? rs.topics : [])
    .filter(t => t && one(t.query))
    .map(t => ({ type: ['model', 'trend', 'technique', 'platform', 'fact'].includes(t.type) ? t.type : 'technique', query: one(t.query, 160) }))
    .slice(0, 3);
  return {
    objective: one(raw.objective), subject: one(raw.subject), result: one(raw.result), context: one(raw.context), audience: one(raw.audience),
    atmosphere: one(raw.atmosphere), explicit: arr(raw.explicit), implicit: arr(raw.implicit), constraints: arr(raw.constraints), missing: arr(raw.missing),
    disciplines: arr(raw.disciplines, 4, 40), priorities: arr(raw.priorities, 6), skip: arr(raw.skip, 6), lookup: arr(raw.lookup, 6, 60),
    research: { needed: rs.needed === true && topics.length > 0, reason: one(rs.reason), topics },
    question: one(raw.question, 300) || null,
    direction: one(raw.direction, 300),
  };
}

// Fast mode: no planning call.
export function localPlan({ settings, idea }) {
  return { objective: '', subject: '', result: '', context: '', audience: '', atmosphere: '', explicit: [], implicit: [], constraints: [], missing: [],
    disciplines: [], priorities: [], skip: [], lookup: [], research: { needed: false, reason: '', topics: [] }, question: null, direction: '', local: true, idea, niche: settings.niche };
}

/* ---------------- research ---------------- */
export const researchKey = t => (t.type + ':' + t.query.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')).slice(0, 120);

export function buildResearchPrompt(topic, { plan, settings, today }) {
  return `Today is ${today}. Research this for a professional prompt writer for AI image and video tools: ${topic.query}
Context: ${plan.objective || 'creative prompt'}${settings.tool ? '; target tool ' + settings.tool : ''}.

Be quick: at most 3 searches, then answer. Prefer, in order: official documentation and release notes of AI tools, official prompting guides, professional photography, film and advertising publications, established creator communities. Compare sources; separate official facts from community experience and from opinion; note the date of each source; a single creator's result is not proof of a trend. Do not invent statistics or capabilities.

Return ONLY JSON:
{"findings":[{"point":"a practical finding that changes how the prompt should be written","kind":"official|professional|community|observation","source":"the exact URL of the page it comes from","date":"publication or update date as shown, or null","confidence":"high|medium|low"}],
"trends":[{"name":"","description":"what it looks like, concretely","evidence":"what you saw and where","source":"URL","first_seen":"date or null","confidence":"high|medium|low"}],
"conflicts":["where sources disagree"],
"summary":"two sentences"}
At most 6 findings and 3 trends; only things you actually found in this search; empty arrays if nothing reliable.`;
}

const normUrl = u => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '')).toLowerCase(); } catch { return ''; } };

// Keep only findings whose source is a page the search really returned.
export function verifyFindings(raw, sources = [], retrievedAt = new Date().toISOString()) {
  const real = new Map(sources.filter(s => /^https?:\/\//.test(s?.url || '')).map(s => [normUrl(s.url), s]));
  const match = u => { const n = normUrl(u); if (!n) return null; if (real.has(n)) return real.get(n); for (const [k, s] of real) if (k.startsWith(n) || n.startsWith(k)) return s; return null; };
  let dropped = 0;
  const conf = v => (['high', 'medium', 'low'].includes(v) ? v : 'low');
  const findings = (Array.isArray(raw?.findings) ? raw.findings : []).map(f => {
    const s = f && match(f.source);
    if (!s || !one(f.point)) { dropped++; return null; }
    return { point: one(f.point, 400), kind: ['official', 'professional', 'community', 'observation'].includes(f.kind) ? f.kind : 'community', url: s.url, title: one(s.title, 120), date: one(f.date, 40) || null, confidence: conf(f.confidence), retrievedAt };
  }).filter(Boolean).slice(0, 6);
  const trends = (Array.isArray(raw?.trends) ? raw.trends : []).map(t => {
    const s = t && match(t.source);
    if (!s || !one(t.name)) { dropped++; return null; }
    return { name: one(t.name, 80), description: one(t.description, 300), evidence: one(t.evidence, 300), url: s.url, title: one(s.title, 120), firstSeen: one(t.first_seen, 40) || null, verified: retrievedAt.slice(0, 10), confidence: conf(t.confidence) };
  }).filter(Boolean).slice(0, 3);
  return { findings, trends, conflicts: arr(raw?.conflicts, 4, 300), summary: one(raw?.summary, 400), sources: sources.filter(s => /^https?:\/\//.test(s?.url || '')).map(s => ({ url: s.url, title: one(s.title, 120) })).slice(0, 12), dropped, retrievedAt };
}

const dedupe = (list, key) => { const seen = new Set(); return list.filter(x => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; }); };

function parseJSON(text) {
  const s = String(text || '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
}

async function researchTopic(topic, env, ctx) {
  const key = researchKey(topic);
  const now = env.now();
  const hit = env.cache ? await env.cache.get(key).catch(() => null) : null;
  if (hit && hit.expires > now) return { ...hit.data, key, cached: true };
  const res = await env.sample(buildResearchPrompt(topic, ctx), { signal: env.signal, cache: false, modelTier: 'default', webSearch: true });
  const data = verifyFindings(parseJSON(res?.text), res?.sources || [], new Date(now).toISOString());
  data.topic = topic;
  if (env.cache && (data.findings.length || data.trends.length)) await env.cache.set(key, { data, expires: now + (TTL_DAYS[topic.type] || 30) * DAY }).catch(() => {});
  return { ...data, key, cached: false };
}

/* ---------------- compose ---------------- */
const SIZE_RULES = {
  Small: 'SMALL: 1 to 2 sentences, 25 to 45 words: subject, action, setting, the one or two choices that define the look, aspect ratio for visuals. negative null, no variations, notes or style_bible. "translated" 2 to 3 lines.',
  Medium: 'MEDIUM: one paragraph of 50 to 120 words. A short precise prompt beats a long generic one: stop when every important decision is made. Negative only if the tool takes one or no tool is named (visual only). No style_bible.',
  Large: 'LARGE: a "style_bible" of 4 to 6 short lines (fixed look of the main character, location, light, palette, grade, lens family) reused word for word in every prompt; 3 to 6 prompts (video: shots; image: matching frames; other: the parts the task needs), each 50 to 90 words with a one-line "purpose" (hook, build, payoff, end card); one shared negative (visual, if the tool takes one); "notes" with sound and edit notes and tips for the tool; "variations" with 2 meaningfully different directions, one line each. Label prompts like "Shot 1 · Hook" (image: "Frame 1 · Cover").',
};

export function buildComposeRules({ settings, task, plan, knowledge, research, words, today }) {
  const visual = settings.niche !== 'Other';
  const tool = TOOLS.find(t => t.id === settings.tool && t.niche === settings.niche);
  const lang = langName(settings);
  const faceless = !visual ? '' : settings.faceless
    ? 'FACES HIDDEN (on): any person is shot from behind, in silhouette, with the face in shadow, cropped below the eyes, or hands only. Never a clear, lit face. With several people, use one simple device for the whole frame (all seen from behind, or silhouetted against a bright doorway), not a different contortion per person.'
    : 'FACES: may be shown normally.';
  const preview = visual && settings.preview
    ? 'PREVIEW (on): fill "storyboard" for the key frame: {"shot":"wide|medium|close","figure":"left|center|right","light":"left|right|top|back|front","camera":"the move in a few words","caption":"5 to 8 words in ' + lang + '"}.'
    : 'storyboard is null.';
  const planText = plan && !plan.local ? [
    plan.objective && 'Objective: ' + plan.objective,
    plan.result && 'Expected result: ' + plan.result,
    plan.context && 'Context: ' + plan.context + (plan.audience ? ' · audience: ' + plan.audience : ''),
    plan.explicit.length && 'Must keep: ' + plan.explicit.join('; '),
    plan.implicit.length && 'Implied: ' + plan.implicit.join('; '),
    plan.constraints.length && 'Constraints: ' + plan.constraints.join('; '),
    plan.priorities.length && 'Spend words on, in this order: ' + plan.priorities.join('; '),
    plan.skip.length && 'Leave out: ' + plan.skip.join('; '),
    plan.direction && 'Recommended direction: ' + plan.direction,
  ].filter(Boolean).join('\n') : '';
  const findings = research && research.findings?.length ? research.findings.map(f => `- [${f.kind}${f.date ? ', ' + f.date : ''}, ${f.confidence}] ${f.point} (${f.url})`).join('\n') : '';
  const trends = research && research.trends?.length ? research.trends.map(t => `- ${t.name}: ${t.description} [${t.confidence}; seen ${t.verified}] (${t.url})`).join('\n') : '';

  return `You are PROMPT TRANSLATOR: an experienced creative director, cinematographer and photographer who writes prompts for AI generation tools. You translate the user's idea into the instructions that will get that result from the chosen tool. You are a translator, not a co-author: keep his idea, intent and energy; never swap the concept.

${PROFILE}

SETTINGS: category=${settings.niche}${settings.other ? ' (' + settings.other + ')' : ''}; size=${settings.size}; task=${task}; reply language=${lang}; tool=${tool ? tool.id : 'not named'}; today=${today}.

LANGUAGE: prompt texts, style_bible and negative are ALWAYS English. Every other field is in ${lang}.${settings.lang === 'BG' ? ' Also fill "smisal": one short Bulgarian sentence saying what the prompt shows.' : ' smisal is null.'}

${planText ? 'PLAN (from the analysis stage):\n' + planText + '\n' : 'First, silently decide the objective, the context of use and the 3 to 6 details that matter most. Only if ONE critical thing is unclear and cannot be sensibly chosen, reply {"question":"<one short question>"} and nothing else.\n'}
${TASK_RULES[task] || TASK_RULES.t2v}
${settings.niche === 'Video' ? 'Video defaults unless he, the image or the tool says otherwise: 9:16 vertical, 5 to 8 seconds, one shot for Small and Medium, one main camera behaviour per shot, physically plausible motion, the subject stays consistent.' : settings.niche === 'Image' ? 'Image default: 9:16 vertical unless he or the use (a cover, a banner) says otherwise.' : ''}
${faceless}

HOW TO WRITE
- Write like a director briefing a crew: natural sentences with varied rhythm, concrete physical actions and details. Every sentence must give the tool something it can use.
- No hype or filler (masterpiece, stunning, breathtaking, 8K, hyper-realistic, ultra-detailed, award-winning, "cinematic" on its own), no adjective stacks, no comma tag lists.
- Use a technical term only when it changes the result, and use it correctly: a dolly-in moves the camera, a zoom changes focal length; handheld is not tracking; shallow depth of field is not a synonym for cinematic.
- Choose details by relevance: what matters for THIS request, what the tool can actually control. A catalogue image does not get a chase scene. Do not add props or effects the idea does not motivate (no default smoke, rain, neon, marble, gold, lens flares).
- Be original inside his idea: prefer one fitting, slightly unexpected choice (an angle, a light source, a real-world detail) over the stock look.
- Phrase things positively when the tool has no negative field.
- Small and Medium give exactly ONE prompt. Never assume an upload that is not attached: if a real photo of the product or person would help, say so in "notes".
- When no style is given, pick what suits the subject and purpose, not a house style. Defaults: grounded, real-world physics.
- Self-check before answering: intent kept, action physically clear, camera and light coherent, no contradictions, fits the tool, nothing that could be said shorter. Fix it, do not report the check.

${SIZE_RULES[settings.size]}

${tool ? modelCard(tool.id, task) : 'TOOL: not named. Write a clean, tool-neutral prompt; give a negative (visual only) as a short list of nouns.'}

${knowledge ? knowledge + '\n' : ''}${findings ? 'RESEARCH FINDINGS (from a web search this session; use what improves the prompt, do not quote them in the prompt):\n' + findings + '\n' : ''}${trends ? 'CURRENT TRENDS FOUND (dated; use only if they fit the idea, never copy a creator\'s signature look):\n' + trends + '\n' : ''}
SLANG DICTIONARY (his words win over it):
${dictionary(words)}
Slang not in the dictionary: read it from context and list it in "new_words".

UPLOADS: images are attached when present; video frames are labelled with timestamps; text files are quoted. "Copy the style": new idea, same look. "Recreate it": rebuild closely. "Animate it": image-to-video (see above). "Use as context": the file is information, not a look. A known film frame: copy the cinematography only, never actors or characters. With uploads, "from_reference" lists 2 to 4 things taken from them.

${preview}

CHANGES IN PASSING: if his message changes a setting ("make it large", "for Kling", "на български", "show faces"), apply it and return "settings_change" with only the changed keys (niche, other, size, preview, lang, tool: one of Veo, Kling, Runway, Midjourney, Nano Banana, FLUX, Ideogram or "", faceless). A follow-up message changes the last result: return the full updated result.

OUTPUT: only one JSON object:
{"question":null,"title":"2 to 5 words","slug":"short-kebab-name","direction":"one line: the creative direction you chose (${lang})","decisions":["2 to 4 short lines: the key choices and why (${lang})"],"style_bible":[],"prompts":[{"label":"Prompt","purpose":"","text":"..."}],"negative":null,"smisal":null,"translated":["\\"dark vibe\\" -> crushed blacks, cool grade"],"from_reference":[],"new_words":[{"word":"...","reading":"..."}],"variations":[],"notes":[],"storyboard":null,"settings_change":null}
"translated" has 2 to 5 short lines mapping his words to what you wrote.`;
}

/* ---------------- repair ---------------- */
export function buildRepairPrompt(r, issues, rules) {
  const current = { prompts: r.prompts, negative: r.negative, style_bible: r.style_bible };
  return `${rules}

A check of your previous answer found these problems:
${issues.filter(x => x.sev !== 'info').map(x => '- ' + x.msg).join('\n')}

Previous answer (prompts part):
${JSON.stringify(current)}

Fix only these problems. Keep the idea, the direction, the structure, the labels and everything that was fine. Return the full JSON object in the same format.`;
}

/* ---------------- refine operations ---------------- */
export const OPS = {
  shorter: 'Make it shorter: keep every decision that defines the result, cut repetition and anything the tool cannot use. Aim for about 60% of the length.',
  longer: 'Expand it with useful direction only: more precise action, light, material and camera detail where the current prompt is vague. No filler.',
  realistic: 'Make it more realistic: believable physical behaviour and weight, motivated light, real materials and imperfections, natural proportions, environment that reacts (dust, reflections, sweat), restrained grade.',
  creative: 'Make it more creative: one bolder but fitting choice in angle, light, composition or staging that makes it memorable, without changing the idea or the subject.',
  natural: 'Make it more natural: remove artificial polish, posed stiffness, excess styling and effects; everyday light; unforced behaviour.',
  premium: 'Make it more premium: tighter composition, controlled light and reflections, refined material presentation, restraint and negative space; avoid default luxury props.',
  cinematic: 'Make it more cinematic: reconsider framing, one deliberate camera move, motivated light with contrast, a named grade and pacing; keep it believable.',
  viral: 'Make it stronger for short-form social video on the platform from the context (TikTok if none is given): a visual hook in the first second, motion already under way, one clear idea, native 9:16 framing with safe zones. Do not promise reach or virality; mention in "notes" that results are not guaranteed.',
  direction: 'Give it a clearly different creative direction (a different light, setting treatment, camera approach or mood) that still serves the same idea and subject.',
  adapt: 'Adapt the result to the target tool named in SETTINGS: follow its TARGET TOOL card (structure, parameters, how it handles negatives, length limits, sound). Keep the same idea, direction and shots.',
  alternatives: 'Keep the current prompts exactly as they are. Add "alternatives": 3 meaningfully different directions for the same idea, each {"label":"2 to 4 words","direction":"one line","text":"a complete prompt"} at the same size and for the same tool.',
};

export function buildRefineInstruction(op, extra = '') {
  return 'REFINE THE LAST RESULT. ' + (OPS[op] || '') + (extra ? ' ' + extra : '') + ' Keep everything the operation does not touch. Return the full result JSON.';
}

/* ---------------- the pipeline ---------------- */
// env: {sample, limits, cache?, now(), signal?, onStage?(stage, info)}
// req: {settings, idea, atts (meta), attsText, mode (upload mode), images, words, history (turns), followText?, op?, today, intel}
export async function generate(env, req) {
  const t0 = env.now();
  const timings = {};
  const stage = (s, info) => env.onStage && env.onStage(s, info);
  const { settings, today } = req;
  const intel = INTEL.includes(req.intel) ? req.intel : 'smart';
  const task = req.task || detectTask(settings, req.atts || [], req.mode, req.idea);
  const isFollow = !!(req.history && req.history.length);
  const canSearch = !!(env.limits && env.limits.webSearch);

  // ---- plan ----
  let plan = req.plan || null;
  if (!plan) {
    if (intel === 'fast' || isFollow) plan = localPlan({ settings, idea: req.idea });
    else {
      stage('plan');
      const t = env.now();
      const raw = await env.sample.json(buildPlanPrompt({ settings, idea: req.idea, attsText: req.attsText, task, today }), { signal: env.signal, cache: false, modelTier: 'default' });
      plan = normalizePlan(raw) || localPlan({ settings, idea: req.idea });
      timings.plan = env.now() - t;
      if (plan.question) {
        const r = normalizeResult({ question: plan.question });
        return { r, meta: { intel, task, plan, timings: { ...timings, total: env.now() - t0 }, research: { status: 'none' }, checks: [] } };
      }
    }
  }

  // ---- research ----
  let research = { status: 'none', findings: [], trends: [], conflicts: [], sources: [], dropped: 0, topics: [] };
  let topics = [];
  if (!isFollow && intel !== 'fast') {
    topics = plan.research?.topics || [];
    const tool = settings.tool && MODELS[settings.tool];
    if (intel === 'research') {
      if (tool && !topics.some(t => t.type === 'model')) topics = [{ type: 'model', query: `${settings.tool} latest model official prompting guide ${task === 'i2v' ? 'image-to-video' : ''}`.trim() }, ...topics];
      if (!topics.length) topics = [{ type: 'technique', query: (plan.objective || req.idea).slice(0, 120) + ' professional technique' }];
    } else if (!plan.research?.needed) topics = [];
    // registry older than 30 days: refresh the tool's guidance even in Smart mode
    if (intel === 'smart' && tool && (env.now() - Date.parse(tool.verified)) > 30 * DAY && !topics.some(t => t.type === 'model')) topics.push({ type: 'model', query: `${settings.tool} latest model official prompting guide` });
    topics = topics.slice(0, 3);
  }
  if (topics.length) {
    if (!canSearch) research.status = 'unavailable';
    else {
      stage('research', { n: topics.length });
      const t = env.now();
      const results = await Promise.allSettled(topics.map(tp => researchTopic(tp, env, { plan, settings, today })));
      timings.research = env.now() - t;
      const ok = results.filter(x => x.status === 'fulfilled').map(x => x.value);
      if (results.some(x => x.status === 'rejected' && x.reason?.code === 'cancelled')) throw { code: 'cancelled' };
      research = {
        status: ok.length ? (ok.every(x => x.cached) ? 'cached' : 'used') : 'failed',
        findings: dedupe(ok.flatMap(x => x.findings), f => f.url + '|' + f.point.toLowerCase()).slice(0, 8),
        trends: dedupe(ok.flatMap(x => x.trends), x => x.name.toLowerCase()).slice(0, 4),
        conflicts: dedupe(ok.flatMap(x => x.conflicts), x => x).slice(0, 4), sources: dedupe(ok.flatMap(x => x.sources), x => normUrl(x.url)).slice(0, 12),
        dropped: ok.reduce((s, x) => s + (x.dropped || 0), 0), topics: ok.map(x => ({ ...x.topic, cached: x.cached, retrievedAt: x.retrievedAt })),
      };
      if (ok.length && !research.findings.length && !research.trends.length) research.status = 'empty';
    }
  }

  // ---- compose ----
  const k = retrieve({ text: req.idea + ' ' + (req.followText || ''), niche: settings.niche, disciplines: plan.disciplines, extra: plan.lookup, limit: settings.size === 'Small' ? 6 : 10 });
  const rules = buildComposeRules({ settings, task, plan, knowledge: formatKnowledge(k), research, words: req.words, today });
  const input = [{ role: 'user', content: rules }, ...(req.history || []), { role: 'user', content: req.op ? buildRefineInstruction(req.op, req.opExtra) : req.msg }];
  stage('write');
  let t = env.now();
  const opts = { signal: env.signal, cache: false, modelTier: settings.size === 'Large' ? 'complex' : 'default' };
  if (req.images && req.images.length) opts.images = req.images;
  let r = normalizeResult(await env.sample.json(input, opts));
  timings.write = env.now() - t;
  if (!r) throw { code: 'invalid' };
  if (r.question) return { r, meta: { intel, task, plan, research, timings: { ...timings, total: env.now() - t0 }, checks: [], knowledge: k.terms.map(x => x.t) } };

  // ---- check (+ repair) ----
  const effSettings = r.settings_change ? { ...settings, ...r.settings_change } : settings;
  const vctx = { settings: effSettings, task, tool: effSettings.tool || '' };
  stage('check');
  let v = validateResult(r, vctx);
  let repaired = false;
  if (needsRepair(v.issues, intel)) {
    stage('repair');
    t = env.now();
    try {
      const raw2 = await env.sample.json([{ role: 'user', content: buildRepairPrompt(v.r, v.issues, rules) }], { signal: env.signal, cache: false, modelTier: 'default' });
      const r2 = normalizeResult(raw2);
      if (r2 && !r2.question) {
        const keep = { ...r2, title: r.title, slug: r.slug, translated: r2.translated.length ? r2.translated : r.translated, new_words: r.new_words, settings_change: r.settings_change, alternatives: r2.alternatives?.length ? r2.alternatives : r.alternatives };
        const v2 = validateResult(keep, vctx);
        if (score(v2.issues) < score(v.issues)) { v = v2; repaired = true; }
      }
    } catch (e) { if (e?.code === 'cancelled') throw e; }
    timings.repair = env.now() - t;
  }
  timings.total = env.now() - t0;
  const m = effSettings.tool && MODELS[effSettings.tool];
  return {
    r: v.r,
    meta: {
      intel, task, repaired, timings,
      plan: plan.local ? null : { objective: plan.objective, direction: plan.direction, disciplines: plan.disciplines, priorities: plan.priorities },
      research, checks: v.issues, knowledge: k.terms.map(x => x.t), disciplines: k.disciplines,
      tool: m ? { id: effSettings.tool, current: m.current, verified: m.verified, sources: m.sources.slice(0, 2) } : null,
      registryVerified: REGISTRY_VERIFIED,
    },
  };
}
