// node studio/tests/remakeai.test.js — AI.remakeRecipe: a song name -> a rough 2-bar recipe (a guess, labelled as one)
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
const row = (on) => Array.from({ length: 16 }, (_, i) => on.includes(i) ? 1 : 0);
(async () => {
  answer = JSON.stringify({ bpm: 93, key: 'A minor', kick: row([0, 7, 10]), snare: row([4, 12]), hat: row([0, 2, 4, 6, 8, 10, 12, 14]),
    bass: [{ s: 0, n: 33, d: 6 }, { s: 10, n: 36, d: 4 }, { s: 99, n: 33, d: 2 }, { s: 16, n: 200, d: 2 }],
    chords: [{ s: 0, notes: [57, 60, 64], d: 16 }, { s: 16, notes: [], d: 8 }], fx: ['vinyl', 'riser'], note: 'Rough guess of the drum pattern' });
  const r = await AI.remakeRecipe('Some Artist - Some Song');
  assert(bodies[0].includes('Some Artist - Some Song'), 'name sent');
  assert.equal(r.bpm, 93); assert.equal(r.key, 'A minor');
  assert.deepEqual(r.kick, row([0, 7, 10])); assert.equal(r.snare.length, 16); assert.equal(r.hat.filter(Boolean).length, 8);
  assert.deepEqual(r.bass, [{ s: 0, n: 33, d: 6 }, { s: 10, n: 36, d: 4 }], 'bass outside 2 bars or out of range dropped');
  assert.deepEqual(r.chords, [{ s: 0, notes: [57, 60, 64], d: 16 }], 'empty chords dropped');
  assert.deepEqual(r.fx, ['vinyl', 'riser']); assert.equal(r.note, 'Rough guess of the drum pattern');
  console.log('ok a recipe is read and cleaned (2 bars, MIDI 24-96, 16 steps per drum)');

  answer = JSON.stringify({ bpm: 400, key: 7, kick: [1, 1], snare: 'x', hat: null, bass: 'no', chords: null });
  AI._resetCooldown();
  const s = await AI.remakeRecipe('Other song');
  assert.equal(s.bpm, 180); assert.equal(s.key, ''); assert.deepEqual(s.kick, row([0, 1])); assert.deepEqual(s.snare, row([])); assert.deepEqual(s.bass, []);
  console.log('ok odd values are clamped or emptied');

  answer = JSON.stringify({ bpm: 90, kick: row([]), snare: row([]), hat: row([]), bass: [], chords: [] }); AI._resetCooldown();
  await assert.rejects(AI.remakeRecipe('Empty'), e => e.kind === 'parse');
  answer = 'not json at all'; AI._resetCooldown();
  await assert.rejects(AI.remakeRecipe('Broken'), e => e.kind === 'parse');
  console.log('ok an empty or broken answer is an error');
  console.log('remakeai ok');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
