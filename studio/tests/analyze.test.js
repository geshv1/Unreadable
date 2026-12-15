// node studio/tests/analyze.test.js — reference analysis on made-up signals whose tempo/key we know
const assert = require('assert');
const A = require('../analyze.js');
const SR = 22050;
let fails = 0;
function test(name, fn) { try { fn(); console.log('ok', name); } catch (e) { fails++; console.log('FAIL', name, '-', e.message); } }

function buf(sec) { return new Float32Array(Math.round(sec * SR)); }
function kick(x, at, v) { // decaying 60 Hz thump with a click
  const i0 = Math.round(at * SR);
  for (let i = 0; i < SR * 0.25 && i0 + i < x.length; i++) {
    const t = i / SR; x[i0 + i] += v * Math.exp(-t * 18) * Math.sin(2 * Math.PI * (60 + 90 * Math.exp(-t * 40)) * t);
  }
}
function hat(x, at, v) {
  const i0 = Math.round(at * SR); let s = 12345;
  for (let i = 0; i < SR * 0.04 && i0 + i < x.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = (s / 0x7fffffff) * 2 - 1; x[i0 + i] += v * Math.exp(-i / SR * 120) * (n - (i ? 0 : 0)); }
}
function tone(x, from, dur, midi, v) {
  const f = 440 * Math.pow(2, (midi - 69) / 12), i0 = Math.round(from * SR), n = Math.round(dur * SR);
  for (let i = 0; i < n && i0 + i < x.length; i++) { const env = Math.min(1, i / 200, (n - i) / 400); x[i0 + i] += v * env * Math.sin(2 * Math.PI * f * i / SR); }
}
function clickTrack(bpm, sec) {
  const x = buf(sec), b = 60 / bpm;
  for (let t = 0.1; t < sec - 0.3; t += b) kick(x, t, 0.8);
  return x;
}
function near(bpm, r) { return Math.abs(r.bpm - bpm) <= 2 || (r.bpmAlt && Math.abs(r.bpmAlt - bpm) <= 2); }

[90, 120, 140].forEach(function (bpm) {
  test('tempo of a ' + bpm + ' bpm click track', function () {
    const r = A.run(clickTrack(bpm, 20), SR);
    assert(near(bpm, r), 'got ' + r.bpm + ' / ' + r.bpmAlt);
    assert(r.bpmConf >= 0.5, 'conf ' + r.bpmConf);
  });
});

function chords(rootMidi, prog, minor) { // 4 bars at 90 bpm, each chord a triad with its bass note, repeated twice
  const x = buf(22), bar = 4 * 60 / 90;
  for (let rep = 0; rep < 2; rep++) prog.forEach(function (deg, i) {
    const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    const at = 0.1 + (rep * prog.length + i) * bar;
    [0, 2, 4].forEach(function (k) { const d = deg + k; tone(x, at, bar * 0.95, rootMidi + 12 + scale[d % 7] + 12 * Math.floor(d / 7), 0.15); });
    tone(x, at, bar * 0.95, rootMidi - 12 + scale[deg], 0.25);
    for (let b = 0; b < 4; b++) kick(x, at + b * 60 / 90, 0.5);
  });
  return x;
}
test('key of C major I-IV-V-I', function () {
  const r = A.run(chords(48, [0, 3, 4, 0], false), SR);
  assert.equal(r.key, 'C major'); assert.equal(r.root, 0); assert.equal(r.scale, 'major');
});
test('key of A minor i-iv-v-i', function () {
  const r = A.run(chords(57, [0, 3, 4, 0], true), SR);
  assert.equal(r.key, 'A minor'); assert.equal(r.root, 9); assert.equal(r.scale, 'minor');
});
test('chords per bar are named for a clear progression', function () {
  const r = A.run(chords(48, [0, 3, 4, 0], false), SR);
  assert(r.chords.length >= 4, r.chords);
  assert.deepEqual(r.chords.slice(0, 4), ['C', 'F', 'G', 'C']);
});

test('silence gives no tempo and no key, without crashing', function () {
  const r = A.run(buf(1), SR);
  assert.strictEqual(r.bpm, null); assert.strictEqual(r.key, null); assert(r.bpmConf < 0.4);
});
test('a very short sound is handled', function () {
  const x = buf(0.3); kick(x, 0, 0.8);
  const r = A.run(x, SR);
  assert.strictEqual(r.bpm, null);
});

function hats(swing) {
  const bpm = 92, x = buf(20), s16 = 60 / bpm / 4;
  for (let i = 0; i * s16 < 19.5; i++) {
    const t = 0.1 + i * s16 * 1 + (i % 2 ? swing * s16 : 0);
    hat(x, t, 0.4);
    if (i % 4 === 0) kick(x, 0.1 + i * s16, 0.8);
  }
  return x;
}
test('swung 16th hats are measured as swing', function () { const r = A.run(hats(0.33), SR); assert(r.swing > 0.1, 'swing ' + r.swing); });
test('straight hats have little swing', function () { const r = A.run(hats(0), SR); assert(r.swing < 0.06, 'swing ' + r.swing); });

test('report has the promised shape', function () {
  const r = A.run(clickTrack(100, 12), SR);
  ['dur', 'bpm', 'bpmAlt', 'bpmConf', 'key', 'keyConf', 'meter', 'meterConf', 'swing', 'drums', 'chords', 'energy', 'bass', 'bright', 'sections', 'guess'].forEach(function (k) { assert(k in r, 'missing ' + k); });
  assert.equal(r.drums.kick.length, 16);
  assert(['low', 'medium', 'high'].indexOf(r.energy.level) >= 0);
  assert(r.guess.style && r.guess.mood && Array.isArray(r.guess.why));
});
test('confidence words', function () {
  assert.equal(A.confWord(0.8), 'sure'); assert.equal(A.confWord(0.5), 'fairly sure'); assert.equal(A.confWord(0.1), 'guess');
});

if (fails) { console.log(fails + ' FAILED'); process.exit(1); } else console.log('all ok');
