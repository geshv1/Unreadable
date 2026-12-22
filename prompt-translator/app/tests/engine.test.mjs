// Engine, validator, knowledge and model registry: pure tests with a scripted `sample` (no network).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';
import * as E from '../engine.js';
import { validateResult, needsRepair } from '../validate.js';
import { retrieve, formatKnowledge, TERMS, searchTerms } from '../knowledge.js';
import { MODELS, modelCard, NEGATIVE } from '../models.js';
import { STRINGS } from '../i18n.js';

const S = (o = {}) => ({ ...L.DEFAULT_SETTINGS, ...o });
const R = (text, extra = {}) => L.normalizeResult({ title: 't', prompts: [{ label: 'Prompt', text }], ...extra });

/* ---------- registry and knowledge ---------- */
test('registry: every tool has a dated, sourced card and the negative rules match the docs', () => {
  for (const tl of L.TOOLS) {
    const m = MODELS[tl.id];
    assert.ok(m, tl.id);
    assert.match(m.verified, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(m.sources.length >= 2 && m.sources.every(s => /^https:\/\//.test(s.url) && s.kind === 'official'), tl.id + ' sources');
    assert.ok(tl.id in NEGATIVE);
  }
  assert.equal(NEGATIVE.FLUX, false); assert.equal(NEGATIVE.Runway, false); assert.equal(NEGATIVE.Veo, true);
  const card = modelCard('Runway', 't2v');
  assert.match(card, /TARGET TOOL: Runway: Gen-4.5/); assert.match(card, /2–10 s/);
  assert.doesNotMatch(card, /Image-to-video: describe the motion only/, 'i2v advice left out for text-to-video');
  assert.match(modelCard('Runway', 'i2v'), /Image-to-video: describe the motion only/);
});

test('knowledge: retrieval returns a small, relevant brief, not the whole base', () => {
  const p = retrieve({ text: 'Make an advertisement for this perfume', niche: 'Image' });
  assert.ok(p.disciplines.includes('advertising') && p.disciplines.includes('product'));
  assert.ok(p.terms.some(x => x.t === 'controlled reflections'));
  assert.ok(p.terms.length <= 10);
  const chef = retrieve({ text: 'A realistic video of a chef preparing pasta', niche: 'Video' });
  assert.ok(chef.disciplines.includes('food'));
  assert.ok(chef.terms.some(x => x.t === 'food styling cues'));
  const bg = retrieve({ text: 'реклама за парфюм', niche: 'Image' });
  assert.ok(bg.disciplines.includes('advertising'), 'Bulgarian stems match');
  assert.ok(formatKnowledge(p).length < 2500, 'brief stays short');
  assert.ok(TERMS.length >= 60);
  assert.ok(searchTerms('dolly').some(x => /zoom/.test(x.not)), 'dolly entry warns about zoom');
});

/* ---------- planning, task, rules ---------- */
test('task detection: text vs image to video, edits, other', () => {
  assert.equal(E.detectTask(S(), [], 'auto', 'night ride'), 't2v');
  assert.equal(E.detectTask(S(), [{ kind: 'image' }], 'animate', ''), 'i2v');
  assert.equal(E.detectTask(S(), [{ kind: 'image' }], 'auto', 'Make this image move naturally'), 'i2v');
  assert.equal(E.detectTask(S(), [{ kind: 'image' }], 'style', 'same look, new scene'), 't2v');
  assert.equal(E.detectTask(S({ niche: 'Image' }), [{ kind: 'image' }], 'auto', 'replace the sky'), 'i2i');
  assert.equal(E.detectTask(S({ niche: 'Image' }), [], 'auto', 'cover'), 't2i');
  assert.equal(E.detectTask(S({ niche: 'Other' }), [], 'auto', 'voiceover'), 'other');
});

test('plan: malformed fields are cleaned, research needs topics, topics are capped', () => {
  const p = E.normalizePlan({ objective: 'x'.repeat(500), disciplines: ['food', 3, ''], research: { needed: true, topics: [] }, question: '' });
  assert.equal(p.objective.length, 300); assert.deepEqual(p.disciplines, ['food']);
  assert.equal(p.research.needed, false, 'needed without topics is ignored'); assert.equal(p.question, null);
  const q = E.normalizePlan({ research: { needed: true, topics: [1, 2, 3, 4].map(i => ({ type: 'bogus', query: 'q' + i })) } });
  assert.equal(q.research.topics.length, 3); assert.equal(q.research.topics[0].type, 'technique');
  assert.equal(E.normalizePlan(null), null);
});

test('compose rules: chosen size, task, tool card, faces, language, plan, findings', () => {
  const plan = E.normalizePlan({ objective: 'Sell the wallet', priorities: ['stitching detail'], skip: ['people'], direction: 'warm workshop light' });
  const r = E.buildComposeRules({ settings: S({ niche: 'Image', tool: 'FLUX', lang: 'BG', faceless: false }), task: 't2i', plan, knowledge: 'TERMS THAT MAY FIT: x', research: { findings: [{ kind: 'official', date: '2026-11-02', confidence: 'high', point: 'No negatives', url: 'https://docs.bfl.ai/x' }], trends: [] }, words: [{ word: 'мазно', reading: 'smooth' }], today: '2026-12-22' });
  assert.match(r, /MEDIUM: one paragraph/); assert.doesNotMatch(r, /LARGE:/);
  assert.match(r, /IMAGE: a still has no action over time/); assert.doesNotMatch(r, /IMAGE-TO-VIDEO/);
  assert.match(r, /TARGET TOOL: FLUX/); assert.match(r, /no negative prompts/);
  assert.match(r, /FACES: may be shown/); assert.match(r, /reply language=Bulgarian/); assert.match(r, /fill "smisal"/);
  assert.match(r, /Objective: Sell the wallet/); assert.match(r, /Leave out: people/);
  assert.match(r, /\[official, 2026-11-02, high\] No negatives \(https:\/\/docs\.bfl\.ai\/x\)/);
  assert.match(r, /- мазно => smooth/); assert.match(r, /today=2026-12-22/);
  assert.match(r, /not his usual garage mood/, 'profile is background, not a house style');
  const i2v = E.buildComposeRules({ settings: S({ tool: 'Runway' }), task: 'i2v', plan: E.localPlan({ settings: S(), idea: '' }), knowledge: '', research: null, words: [], today: 'x' });
  assert.match(i2v, /Do NOT describe them again/); assert.match(i2v, /FACES HIDDEN \(on\)/);
  assert.match(i2v, /First, silently decide the objective/, 'without a plan the composer plans itself');
  const other = E.buildComposeRules({ settings: S({ niche: 'Other', other: 'voiceover' }), task: 'other', plan: null, knowledge: '', research: null, words: [], today: 'x' });
  assert.doesNotMatch(other, /FACES/); assert.match(other, /NON-VISUAL TASK/);
});

test('research: findings without a page the search returned are dropped', () => {
  const v = E.verifyFindings({
    findings: [
      { point: 'real', kind: 'official', source: 'https://help.runwayml.com/hc/en-us/articles/1-Guide/', confidence: 'high' },
      { point: 'made up', kind: 'official', source: 'https://example.com/never-returned' },
      { point: 'no url', kind: 'official' },
    ],
    trends: [{ name: 'T', source: 'javascript:alert(1)' }],
  }, [{ url: 'https://help.runwayml.com/hc/en-us/articles/1-Guide', title: 'Guide' }, { url: 'javascript:alert(1)', title: 'bad' }], '2026-12-22T10:00:00Z');
  assert.equal(v.findings.length, 1); assert.equal(v.findings[0].url, 'https://help.runwayml.com/hc/en-us/articles/1-Guide');
  assert.equal(v.trends.length, 0); assert.equal(v.dropped, 3);
  assert.ok(v.sources.every(s => /^https?:/.test(s.url)), 'non-http sources removed');
  assert.equal(E.researchKey({ type: 'trend', query: 'Fashion Video: 2026!' }), 'trend:fashion-video-2026');
});

/* ---------- validator ---------- */
test('validator: hype words, contradictions, hidden faces', () => {
  const ctx = { settings: S(), task: 't2v', tool: '' };
  let v = validateResult(R('A stunning masterpiece: a man walks into a garage, 8K, hyper-realistic.'), ctx);
  assert.ok(v.issues.some(x => x.code === 'cliche' && /stunning/.test(x.msg) && /masterpiece/.test(x.msg) && /8k/.test(x.msg)));
  v = validateResult(R('Locked-off camera. The camera dollies in as he walks to the bag.'), ctx);
  assert.ok(v.issues.some(x => x.code === 'cam_conflict' && x.sev === 'error'));
  v = validateResult(R('He turns and looks directly at the camera, face fully lit.'), ctx);
  assert.ok(v.issues.some(x => x.code === 'face_shown'));
  v = validateResult(R('Golden hour light at midnight as he walks.'), ctx);
  assert.ok(v.issues.some(x => x.code === 'time_conflict'));
  v = validateResult(R('A chef lifts a pan of pasta and tosses it as steam rises.'), ctx);
  assert.equal(v.issues.filter(x => x.sev !== 'info').length, 0, 'a frying pan is not a camera pan');
});

test('validator: tool rules are fixed or flagged', () => {
  let v = validateResult(R('A wallet on walnut, soft window light.', { negative: 'no blur, text' }), { settings: S({ niche: 'Image', tool: 'Midjourney' }), task: 't2i', tool: 'Midjourney' });
  assert.match(v.r.prompts[0].text, /--no blur, text --ar 9:16$/); assert.equal(v.r.negative, null);
  v = validateResult(R('A wallet on walnut with no people and no text.', { negative: 'people' }), { settings: S({ niche: 'Image', tool: 'FLUX' }), task: 't2i', tool: 'FLUX' });
  assert.equal(v.r.negative, null); assert.ok(v.issues.some(x => x.code === 'negation')); assert.ok(v.issues.some(x => x.code === 'neg_unsupported'));
  v = validateResult(R('He walks for 15 seconds through rain.'), { settings: S({ tool: 'Veo' }), task: 't2v', tool: 'Veo' });
  assert.ok(v.issues.some(x => x.code === 'too_long'));
  v = validateResult(R('Poster with the title "Непробиваем" in bold letters.'), { settings: S({ niche: 'Image', tool: 'Ideogram' }), task: 't2i', tool: 'Ideogram' });
  assert.ok(v.issues.some(x => x.code === 'cyrillic_text' && x.sev === 'info'));
});

test('validator: task fit, length and writing quality', () => {
  const long = 'A man in a grey hoodie with short dark hair and silver rings stands in a concrete garage with tools on the wall, a red motorcycle, a workbench, oil stains, a hanging lamp, warm tungsten light, cool shadows, '.repeat(3) + 'he breathes.';
  let v = validateResult(R(long), { settings: S({ tool: 'Runway' }), task: 'i2v', tool: 'Runway' });
  assert.ok(v.issues.some(x => x.code === 'i2v_long'));
  v = validateResult(R('A quiet garage at night under a single lamp.'), { settings: S(), task: 'i2v', tool: '' });
  assert.ok(v.issues.some(x => x.code === 'i2v_no_motion' && x.sev === 'error'));
  v = validateResult(R('A quiet garage at night under a single lamp.'), { settings: S(), task: 't2v', tool: '' });
  assert.ok(v.issues.some(x => x.code === 'no_action'));
  v = validateResult(R('moody, dark, garage, night, cinematic, lamp, smoke, grain, bike, hoodie, alone'), { settings: S({ niche: 'Image' }), task: 't2i', tool: '' });
  assert.ok(v.issues.some(x => x.code === 'tag_list'));
  v = validateResult(R(Array(30).fill('He walks slowly.').join(' ')), { settings: S({ size: 'Small' }), task: 't2v', tool: '' });
  assert.ok(v.issues.some(x => x.code === 'long_small'));
  assert.equal(needsRepair([{ sev: 'warn' }], 'fast'), false); assert.equal(needsRepair([{ sev: 'warn' }], 'smart'), true);
  assert.equal(needsRepair([{ sev: 'error' }], 'fast'), true);
});

/* ---------- the pipeline with a scripted sample ---------- */
function scripted(answers, { webSearch = true } = {}) {
  const log = [];
  const pick = (kind, input, opts) => { log.push({ kind, input, opts }); const a = answers[kind]; return typeof a === 'function' ? a(input, log) : a; };
  const kindOf = i => (typeof i === 'string' ? (i.startsWith('You are the planning stage') ? 'plan' : 'research') : /A check of your previous answer/.test(i[0].content) ? 'repair' : 'compose');
  const sample = async (input, opts) => pick('research', input, opts);
  sample.json = async (input, opts) => pick(kindOf(input), input, opts);
  return { sample, log, limits: { webSearch } };
}
const good = { title: 'Garage', prompts: [{ label: 'Prompt', text: 'Wide shot from behind as a man walks into a cold garage at night under one lamp. Slow push-in. 9:16, 8 seconds.' }] };
const env = (s, extra = {}) => ({ sample: s.sample, limits: s.limits, now: () => Date.parse('2026-12-22T10:00:00Z'), ...extra });
const req = (o = {}) => ({ settings: S(), idea: 'garage at night', msg: 'MY WORDS: garage at night', today: '2026-12-22', intel: 'smart', words: [], history: [], ...o });

test('pipeline: fast = one call; smart = plan then compose with the plan inside', async () => {
  let s = scripted({ compose: good });
  let out = await E.generate(env(s), req({ intel: 'fast' }));
  assert.deepEqual(s.log.map(x => x.kind), ['compose']);
  assert.equal(out.meta.plan, null); assert.equal(out.r.prompts.length, 1);
  s = scripted({ plan: { objective: 'Lonely garage clip', priorities: ['figure from behind'], research: { needed: false, topics: [] } }, compose: good });
  out = await E.generate(env(s), req());
  assert.deepEqual(s.log.map(x => x.kind), ['plan', 'compose']);
  assert.match(s.log[1].input[0].content, /Objective: Lonely garage clip/);
  assert.equal(out.meta.plan.objective, 'Lonely garage clip'); assert.equal(out.meta.research.status, 'none');
  assert.ok(out.meta.timings.total >= 0);
});

test('pipeline: the plan can stop with one question, and nothing is written', async () => {
  const s = scripted({ plan: { question: 'Which shop: barber or moto?' }, compose: good });
  const out = await E.generate(env(s), req({ idea: 'make something for the shop' }));
  assert.equal(out.r.question, 'Which shop: barber or moto?');
  assert.deepEqual(s.log.map(x => x.kind), ['plan']);
});

test('pipeline: research runs in parallel, keeps only real sources, is cached, and is honest when unavailable', async () => {
  const plan = { objective: 'Fashion video', research: { needed: true, topics: [{ type: 'trend', query: 'fashion video trends' }, { type: 'technique', query: 'flash at night' }] } };
  const research = { text: JSON.stringify({ findings: [{ point: 'p', kind: 'professional', source: 'https://mag.example.com/a', confidence: 'medium' }, { point: 'x', kind: 'official', source: 'https://fake.example.com' }] }), sources: [{ url: 'https://mag.example.com/a', title: 'Mag' }] };
  const store = new Map();
  const cache = { get: async k => store.get(k) || null, set: async (k, v) => { store.set(k, v); } };
  let s = scripted({ plan, research, compose: good });
  let out = await E.generate(env(s, { cache }), req());
  assert.deepEqual(s.log.map(x => x.kind), ['plan', 'research', 'research', 'compose']);
  assert.ok(s.log.filter(x => x.kind === 'research').every(x => x.opts.webSearch === true));
  assert.equal(out.meta.research.status, 'used'); assert.equal(out.meta.research.dropped, 2);
  assert.equal(out.meta.research.findings.length, 1, 'the same finding from two searches is kept once');
  assert.equal(out.meta.research.sources.length, 1);
  assert.match(s.log[3].input[0].content, /RESEARCH FINDINGS/);
  assert.equal(store.size, 2);
  // same request again: served from the cache, no web search
  s = scripted({ plan, research, compose: good });
  out = await E.generate(env(s, { cache }), req());
  assert.deepEqual(s.log.map(x => x.kind), ['plan', 'compose']); assert.equal(out.meta.research.status, 'cached');
  // expiry depends on the kind: after 2 months the trend (10 days) is refreshed, the technique (90 days) is not
  s = scripted({ plan, research, compose: good });
  out = await E.generate(env(s, { cache, now: () => Date.parse('2027-02-22T00:00:00Z') }), req());
  assert.deepEqual(s.log.filter(x => x.kind === 'research').map(x => /fashion video trends/.test(x.input)), [true]);
  // no web search in this view: say so, never pretend
  s = scripted({ plan, compose: good }, { webSearch: false });
  out = await E.generate(env(s), req());
  assert.deepEqual(s.log.map(x => x.kind), ['plan', 'compose']); assert.equal(out.meta.research.status, 'unavailable');
  assert.doesNotMatch(s.log[1].input[0].content, /RESEARCH FINDINGS/);
});

test('pipeline: research mode always checks the chosen tool; fast never searches', async () => {
  let s = scripted({ plan: { objective: 'x' }, research: { text: '{}', sources: [] }, compose: good });
  let out = await E.generate(env(s), req({ intel: 'research', settings: S({ tool: 'Kling' }) }));
  assert.match(s.log.find(x => x.kind === 'research').input, /Kling latest model official prompting guide/);
  assert.equal(out.meta.research.status, 'empty');
  s = scripted({ compose: good });
  out = await E.generate(env(s), req({ intel: 'fast', settings: S({ tool: 'Kling' }) }));
  assert.deepEqual(s.log.map(x => x.kind), ['compose']);
});

test('pipeline: a failed check triggers one repair; the better answer is kept', async () => {
  const bad = { title: 'G', prompts: [{ label: 'Prompt', text: 'Locked-off camera, the camera dollies in as he walks. A stunning masterpiece.' }] };
  let s = scripted({ plan: { objective: 'x' }, compose: bad, repair: good });
  let out = await E.generate(env(s), req());
  assert.deepEqual(s.log.map(x => x.kind), ['plan', 'compose', 'repair']);
  assert.match(s.log[2].input[0].content, /asks for a still camera and a camera move at once/);
  assert.equal(out.meta.repaired, true); assert.equal(out.r.prompts[0].text, good.prompts[0].text);
  // a repair that is no better is thrown away
  s = scripted({ plan: { objective: 'x' }, compose: bad, repair: bad });
  out = await E.generate(env(s), req());
  assert.equal(out.meta.repaired, false); assert.ok(out.meta.checks.some(x => x.code === 'cam_conflict'));
  // fast mode repairs only real errors, not style warnings
  s = scripted({ compose: { title: 'G', prompts: [{ label: 'Prompt', text: 'A stunning shot as he walks into the garage.' }] } });
  out = await E.generate(env(s), req({ intel: 'fast' }));
  assert.deepEqual(s.log.map(x => x.kind), ['compose']); assert.ok(out.meta.checks.some(x => x.code === 'cliche'));
});

test('pipeline: refine operations reuse the conversation and never re-plan', async () => {
  const s = scripted({ compose: good });
  const history = [{ role: 'user', content: 'MY WORDS: garage' }, { role: 'assistant', content: JSON.stringify(good) }];
  await E.generate(env(s), req({ op: 'shorter', history, msg: 'Shorter' }));
  assert.deepEqual(s.log.map(x => x.kind), ['compose']);
  const input = s.log[0].input;
  assert.equal(input.length, 4);
  assert.match(input[3].content, /^REFINE THE LAST RESULT\. Make it shorter/);
  for (const op of Object.keys(E.OPS)) assert.ok(E.buildRefineInstruction(op).length > 60, op);
});

test('pipeline: errors and cancel propagate; invalid answers are rejected', async () => {
  let s = scripted({ plan: () => { throw { code: 'rate_limited' }; } });
  await assert.rejects(E.generate(env(s), req()), e => e.code === 'rate_limited');
  s = scripted({ compose: { prompts: [] } });
  await assert.rejects(E.generate(env(s), req({ intel: 'fast' })), e => e.code === 'invalid');
});

test('i18n: every dynamic key family used by the engine UI exists', () => {
  const need = [...L.INTELS.flatMap(m => ['intel_' + m, 'intelDesc_' + m, 'intelHelp_' + m]),
    ...['shorter', 'longer', 'realistic', 'natural', 'creative', 'cinematic', 'premium', 'viral', 'direction', 'alternatives'].map(o => 'op_' + o),
    ...['used', 'cached', 'unavailable', 'failed', 'empty'].map(x => 'research_' + x),
    ...['official', 'professional', 'community', 'observation'].map(x => 'kind_' + x), ...['high', 'medium', 'low'].map(x => 'conf_' + x),
    ...['plan', 'research', 'write', 'check', 'repair'].map(x => 'stage_' + x), ...['plan', 'research', 'write', 'repair', 'total'].map(x => 't_' + x)];
  for (const lang of ['EN', 'BG']) for (const k of need) assert.ok(STRINGS[lang][k], `${lang}.${k}`);
  for (const o of ['shorter', 'longer', 'realistic', 'natural', 'creative', 'cinematic', 'premium', 'viral', 'direction', 'alternatives', 'adapt']) assert.ok(E.OPS[o], o);
});
