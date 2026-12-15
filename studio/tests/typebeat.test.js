// node studio/tests/typebeat.test.js — "describe a beat" parser and the optional AI mapping (fake network)
const assert = require('assert');
global.window = {};
require('../beats.js');
const BE = window.BeatEngine;
const TB = require('../typebeat.js');
const AI = require('../ai.js');
const P = (t) => TB.parse(t, BE.STYLES, BE.MOODS);

let r = P('Dr. Dre type beat');
assert.equal(r.style, 'gfunk'); assert.equal(r.mood, 'classic'); assert(r.bpm >= 88 && r.bpm <= 96, r.bpm);
assert(r.why.join(' ').includes('Dr. Dre'), r.why);
assert.equal(P('доктор дре').style, 'gfunk');
assert.equal(P('DR DRE').style, 'gfunk');
assert.equal(P('DJ Premier').style, 'oldschool');
r = P('Metro Boomin dark'); assert.equal(r.style, 'trap'); assert.equal(r.mood, 'dark');
assert.equal(P('central cee').style, 'ukdrill');
r = P('90s boom bap 92 bpm sad'); assert.equal(r.style, 'boombap'); assert.equal(r.mood, 'sad'); assert.equal(r.bpm, 92);
assert.equal(P('Галена').style, 'popfolk');
r = P('asdf qwerty'); assert.equal(r.style, null); assert.equal(r.unknown, 'asdf qwerty');
// more cases from the owner's list
assert.equal(P('Snoop Dogg type beat').style, 'gfunk');
assert.equal(P('Warren G').style, 'gfunk');
assert.equal(P('Tupac type beat').style, 'gfunk');
assert.equal(P('J Dilla type beat').style, 'oldschool');
assert.equal(P('Old School Hip-Hop instrumental').style, 'oldschool');
assert.equal(P('90s West Coast G-Funk').style, 'gfunk');
assert.equal(P('1990s boom bap').style, 'boombap');
assert.equal(P('40 type beat').style, 'lofi');
assert.equal(P('uk drill').style, 'ukdrill');
assert.equal(P('drill').style, 'drill');
// a genre word beats the artist's usual style; a mood word is matched to the style's own moods
r = P('Dr Dre boom bap'); assert.equal(r.style, 'boombap');
r = P('g-funk sad'); assert.equal(r.style, 'gfunk'); assert(BE.STYLES.gfunk.moods.includes(r.mood), r.mood);
r = P('g funk'); assert.equal(r.mood, null, 'the word funk inside g-funk is not a mood');
r = P('trap 300 bpm'); assert.equal(r.bpm, 170);
r = P('fast lofi'); assert.equal(r.bpm, BE.STYLES.lofi.bpm[1]);
assert.equal(P('').style, null); assert.equal(P('').unknown, null);
assert.equal(P('тъжен бийт за нас').style, null, 'нас is the Bulgarian word "us", not Nas');
assert.equal(P('140 bpm').style, null, '"40" inside 140 is not the producer 40');

// AI mapping for names the table doesn't know
const enc = new TextEncoder();
let answer = '{"style":"gfunk","mood":"smooth","bpm":300,"why":"West Coast"}';
global.fetch = async (url) => {
  if (url.includes('/models?')) return new Response(JSON.stringify({ models: [{ name: 'models/gemini-9-flash', supportedGenerationMethods: ['generateContent'] }] }), { status: 200 });
  const body = 'data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: answer }] } }] }) + '\r\n\r\n';
  return new Response(new ReadableStream({ start(c) { c.enqueue(enc.encode(body)); c.close(); } }), { status: 200 });
};
AI.configure({ geminiKey: () => 'K', groqKey: () => '', timeoutMs: 2000, store: {} });
const moodsBy = {}; Object.keys(BE.STYLES).forEach(k => moodsBy[k] = BE.STYLES[k].moods);
(async () => {
  let h = await AI.beatHint('Some Unknown Producer', Object.keys(BE.STYLES), moodsBy);
  assert.equal(h.style, 'gfunk'); assert.equal(h.mood, 'smooth'); assert.equal(h.bpm, 170);
  answer = '{"style":"polka","mood":"sad","bpm":90,"why":"x"}'; AI._resetCooldown();
  await assert.rejects(AI.beatHint('x', Object.keys(BE.STYLES), moodsBy));
  answer = '{"style":"trap","mood":"jazzy","bpm":140,"why":"x"}'; AI._resetCooldown();
  h = await AI.beatHint('y', Object.keys(BE.STYLES), moodsBy); assert.equal(h.mood, 'sad', 'mood outside the style list falls back to the first');
  console.log('typebeat ok');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
