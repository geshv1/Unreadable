// node studio/tests/ai.test.js  — AI client with a fake fetch (no network)
const assert = require('assert');
const AI = require('../ai.js');
const enc = new TextEncoder();
function sse(chunks, opts = {}) {
  return new ReadableStream({ start(c) { chunks.forEach(t => c.enqueue(enc.encode(t))); if (!opts.hang) c.close(); } });
}
function geminiSSE(jsonText, parts = 4) {
  const n = Math.ceil(jsonText.length / parts), out = [];
  for (let i = 0; i < jsonText.length; i += n) out.push('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: jsonText.slice(i, i + n) }] } }] }) + '\r\n\r\n');
  return out;
}
const full = JSON.stringify({ kind: 'common word', meaning: 'M', translation: 'T', vibe: ['dark'], vibe_note: 'n', topics: ['t'],
  synonyms: ['s1', 's2'], words: [{ word: 'w1', note: 'x' }], rhymes: ['r1'], phrases: ['p1', 'p2'], sentences: ['e1'], how_to_use: ['h1'] });
let calls = [], behave = {};
global.fetch = async (url, init) => {
  const model = (url.match(/models\/([^:?]+)[:?]/) || [])[1] || (url.includes('groq') ? 'groq' : 'list');
  calls.push(model);
  if (url.endsWith('/openai/v1/models')) return new Response(JSON.stringify({ data: [{ id: 'openai/gpt-oss-120b' }] }), { status: 200 });
  if (model === 'list') return new Response(JSON.stringify({ models: ['gemini-9-flash', 'gemini-9-flash-lite', 'gemma-5-27b-it'].map(n => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) }), { status: 200 });
  const b = behave[model] || 'ok';
  if (b === 'network') throw new TypeError('Load failed');
  if (b === '429') return new Response(JSON.stringify({ error: { code: 429, message: 'quota' } }), { status: 429 });
  if (b === 'hang') return new Response(sse(geminiSSE(full).slice(0, 1), { hang: true }), { status: 200 });
  if (model === 'groq') return new Response(sse(['data: ' + JSON.stringify({ choices: [{ delta: { content: full } }] }) + '\n\n', 'data: [DONE]\n\n']), { status: 200 });
  return new Response(sse(geminiSSE(full)), { status: 200 });
};
AI.configure({ geminiKey: () => 'K', groqKey: () => '', timeoutMs: 300, store: {} });
(async () => {
  // partial JSON
  assert.deepEqual(AI._partial('{"meaning": "Hel'), { meaning: 'Hel' });
  assert.deepEqual(AI._partial('{"vibe": ["a", "b'), { vibe: ['a', 'b'] });
  assert.deepEqual(AI._partial('```json\n{"x": 1, "y":'), { x: 1 });
  // streaming: partial results arrive before the end
  let partials = 0;
  let r = await AI.generate({ q: 'нощ', lang: 'bg', onPartial: () => partials++ });
  assert(partials >= 2, 'partials ' + partials); assert.deepEqual(r.synonyms, ['s1', 's2']); assert.equal(r.kind, 'common word');
  assert(r._ai && r._ai.startsWith('gemini'), r._ai);
  // 429 -> next model
  behave = { 'gemini-flash-latest': '429' }; calls = [];
  r = await AI.generate({ q: 'a', lang: 'en' }); assert.equal(r._ai, 'gemini-9-flash', calls.join());
  // hang -> timeout -> next model
  AI._resetCooldown(); behave = { 'gemini-flash-latest': 'hang' };
  r = await AI.generate({ q: 'b', lang: 'en' }); assert.equal(r._ai, 'gemini-9-flash');
  // network failure everywhere -> kind network, stops after two tries
  AI._resetCooldown(); behave = { 'gemini-flash-latest': 'network', 'gemini-9-flash': 'network', 'gemini-9-flash-lite': 'network', 'gemma-5-27b-it': 'network' }; calls = [];
  await assert.rejects(AI.generate({ q: 'c', lang: 'en' }), e => e.kind === 'network' && /Load failed/.test(e.detail));
  assert(calls.filter(c => c !== 'list').length <= 2, 'no retry storm: ' + calls.join());
  // all limited, no groq -> limit; with groq -> groq answers
  AI._resetCooldown(); behave = { 'gemini-flash-latest': '429', 'gemini-9-flash': '429', 'gemini-9-flash-lite': '429', 'gemma-5-27b-it': '429' };
  await assert.rejects(AI.generate({ q: 'd', lang: 'en' }), e => e.kind === 'limit');
  AI.configure({ groqKey: () => 'G' }); AI._resetCooldown();
  r = await AI.generate({ q: 'e', lang: 'en' }); assert(r._ai.startsWith('groq'), r._ai);
  console.log('ai ok');
})().catch(e => { console.error(e); process.exit(1); });
