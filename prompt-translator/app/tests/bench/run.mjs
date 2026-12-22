// Before/after benchmark. Old = the pre-3.0 single-call rules (legacy/logic.js); new = engine.js.
// Every output comes from a real Claude call (claude-sample.mjs). Scoring = the deterministic checks of validate.js
// applied to both, plus a blind judge call per case (A/B order randomised, tool facts from models.js supplied).
// Usage: node run.mjs [caseId ...]   → writes results/<date>/raw.json and report.md

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeSample, usage } from './claude-sample.mjs';
import { CASES } from './cases.mjs';
import * as Legacy from './legacy/logic.js';
import { DEFAULT_SETTINGS, buildUserMessage, normalizeResult } from '../../logic.js';
import { generate, detectTask } from '../../engine.js';
import { validateResult, score } from '../../validate.js';
import { modelCard } from '../../models.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const TODAY = new Date().toISOString().slice(0, 10);
const OUT = path.join(here, 'results', TODAY);
fs.mkdirSync(OUT, { recursive: true });
const sample = makeSample({ model: 'sonnet' });
const only = process.argv.slice(2);
const cases = only.length ? CASES.filter(c => only.includes(c.id)) : CASES;
const CONC = 4;

const words = s => (String(s).match(/[\p{L}\p{N}'’-]+/gu) || []).length;

async function runOld(c, settings) {
  const t = Date.now();
  const msg = buildUserMessage(c.idea, c.atts || [], c.mode || 'auto');
  const raw = await sample.json([{ role: 'user', content: Legacy.buildRules(settings, [], TODAY) }, { role: 'user', content: msg }], {});
  return { r: Legacy.normalizeResult(raw), ms: Date.now() - t, calls: 1, rulesChars: Legacy.buildRules(settings, [], TODAY).length };
}

async function runNew(c, settings) {
  const t = Date.now();
  let calls = 0;
  const counted = (i, o) => { calls++; return sample(i, o); };
  counted.json = (i, o) => { calls++; return sample.json(i, o); };
  const stages = [];
  const env = { sample: counted, limits: { webSearch: true }, now: () => Date.now(), cache: null, onStage: s => stages.push(s) };
  const atts = c.atts || [];
  const out = await generate(env, {
    settings, idea: c.idea, atts, attsText: atts.map(a => `${a.kind} ${a.name}`).join(', '), mode: c.mode || 'auto',
    msg: buildUserMessage(c.idea, atts, c.mode || 'auto'), words: [], history: [], today: TODAY, intel: c.intel || 'smart', images: [],
  });
  return { ...out, ms: Date.now() - t, calls, stages };
}

const promptText = r => (r ? (r.question ? 'QUESTION: ' + r.question : [
  ...(r.style_bible?.length ? ['STYLE BIBLE:\n' + r.style_bible.join('\n')] : []),
  ...r.prompts.map(p => (r.prompts.length > 1 ? p.label + ': ' : '') + p.text),
  ...(r.negative ? ['NEGATIVE: ' + r.negative] : []),
].join('\n\n')) : '(no valid answer)');

async function judge(c, settings, A, B) {
  const tool = settings.tool;
  const p = `You are a strict senior creative director and AI-video/image prompt expert. Two assistants answered the same request. Judge them blind and independently. Length is not quality: a short precise prompt can beat a long one. Penalise invented model features, generic hype words, contradictions, details that do not serve the request, and changes to the user's idea. If an answer is a clarifying question, judge whether asking was the right call.

REQUEST: "${c.idea}"
SETTINGS: category=${settings.niche}; size=${settings.size}; tool=${tool || 'none named'}; faces hidden=${settings.faceless}; reply language=${settings.lang}; task=${detectTask(settings, c.atts || [], c.mode || 'auto', c.idea)}${c.atts ? ' (an image is attached; you cannot see it, and neither could the assistants)' : ''}.
${tool ? 'VERIFIED FACTS ABOUT THE TOOL (from its official docs, checked 2026-12-22):\n' + modelCard(tool, 't2v') : ''}

ANSWER A:
${A}

ANSWER B:
${B}

Score each answer 1-5 on: intent (keeps the user's idea and goal), specificity, technical (terms used correctly, coherent camera/light), natural (reads like a human professional, no robotic template or hype), creative (fitting, non-generic choices), model_fit (fits the target tool's documented behaviour, or tool-neutral if none), relevance (only details that matter), accuracy (no invented facts or features), coherence (no contradictions), usefulness (would get the intended result when pasted). Then pick the better answer overall.
Return ONLY JSON: {"A":{"intent":0,"specificity":0,"technical":0,"natural":0,"creative":0,"model_fit":0,"relevance":0,"accuracy":0,"coherence":0,"usefulness":0},"B":{...same keys},"better":"A|B|tie","why":"one or two sentences"}`;
  return sample.json(p, {});
}

async function runCase(c) {
  const settings = { ...DEFAULT_SETTINGS, ...c.s };
  const task = detectTask(settings, c.atts || [], c.mode || 'auto', c.idea);
  const res = { id: c.id, cat: c.cat, idea: c.idea, settings, task, intel: c.intel || 'smart' };
  try { res.old = await runOld(c, settings); } catch (e) { res.old = { error: e.code || String(e) }; }
  try { res.new = await runNew(c, settings); } catch (e) { res.new = { error: e.code || String(e), msg: e.message }; }
  for (const k of ['old', 'new']) {
    const r = res[k].r;
    if (r && !r.question) {
      const v = validateResult(r, { settings, task, tool: settings.tool });
      // the old pipeline had no validator: score its raw answer; the new answer has already been checked and fixed
      res[k].checks = k === 'old' ? v.issues : res.new.meta.checks;
      res[k].penalty = score(res[k].checks);
      res[k].words = r.prompts.map(p => words(p.text));
    }
    res[k].text = promptText(r);
  }
  const flip = Math.random() < 0.5;
  try {
    const j = await judge(c, settings, flip ? res.new.text : res.old.text, flip ? res.old.text : res.new.text);
    res.judge = { old: flip ? j.B : j.A, new: flip ? j.A : j.B, better: j.better === 'tie' ? 'tie' : ((j.better === 'A') === flip ? 'new' : 'old'), why: j.why };
  } catch (e) { res.judge = { error: e.code || String(e) }; }
  console.log(c.id, '→', res.judge?.better, res.old.ms, 'ms /', res.new.ms, 'ms');
  return res;
}

const results = [];
const queue = [...cases];
await Promise.all(Array.from({ length: CONC }, async () => { while (queue.length) results.push(await runCase(queue.shift())); }));
results.sort((a, b) => a.id.localeCompare(b.id));
const prev = fs.existsSync(path.join(OUT, 'raw.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'raw.json'), 'utf8')) : [];
const merged = [...prev.filter(p => !results.some(r => r.id === p.id)), ...results].sort((a, b) => a.id.localeCompare(b.id));
fs.writeFileSync(path.join(OUT, 'raw.json'), JSON.stringify(merged, null, 2));
console.log('usage', usage);
fs.writeFileSync(path.join(OUT, 'usage.json'), JSON.stringify(usage));
