// node studio/tests/scanai.test.js — AI.scanText: asks with the chosen sense, keeps only words that are in the text
const assert = require('assert');
const AI = require('../ai.js');
const enc = new TextEncoder();
let answer = '', bodies = [];
function sse(t) { return new ReadableStream({ start(c) { c.enqueue(enc.encode('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }) + '\r\n\r\n')); c.close(); } }); }
global.fetch = async (url, init) => {
  if (/models\?/.test(url)) return new Response(JSON.stringify({ models: [{ name: 'models/gemini-9-flash', supportedGenerationMethods: ['generateContent'] }] }), { status: 200 });
  bodies.push(init.body);
  return new Response(sse(answer), { status: 200 });
};
AI.configure({ geminiKey: () => 'K', groqKey: () => '', timeoutMs: 2000, store: {} });
const TEXT = 'I wear these chains like a crown. The night took my brother.';
(async () => {
  answer = JSON.stringify({ mood: 'heavy, proud pain', themes: ['loss', 'power'], keywords: [
    { word: 'Chains', why: 'being trapped by the past' }, { word: 'crown', why: 'pride, rule' }, { word: 'dragon', why: 'not in the text' }, { word: 'night,', why: 'darkness' }] });
  const r = await AI.scanText(TEXT, 'en', 'Dark & symbolic');
  assert(bodies[0].includes('Dark & symbolic'), 'sense sent'); assert(bodies[0].includes('chains like a crown'), 'text sent');
  assert.deepEqual(r.keywords.map(k => k.word), ['chains', 'crown', 'night']);
  assert.equal(r.keywords[0].why, 'being trapped by the past'); assert.equal(r.mood, 'heavy, proud pain'); assert.deepEqual(r.themes, ['loss', 'power']);
  console.log('ok keeps only words from the text (any case/punctuation), sends sense and text');
  answer = JSON.stringify({ mood: 'x', themes: [], keywords: [{ word: 'dragon', why: 'y' }] }); AI._resetCooldown();
  await assert.rejects(AI.scanText(TEXT, 'en', 'Love / pain'), e => e.kind === 'parse');
  console.log('ok an answer with no real words from the text is an error');
  answer = JSON.stringify({ mood: 'студено', themes: ['зима'], keywords: [{ word: 'Нощта', why: 'мрак' }] }); AI._resetCooldown();
  const b = await AI.scanText('Нощта ме гледа.', 'bg', 'cold winter');
  assert.deepEqual(b.keywords.map(k => k.word), ['нощта']); assert(bodies[bodies.length - 1].includes('cold winter'));
  console.log('ok Bulgarian, own sense');
  console.log('scanai ok');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
