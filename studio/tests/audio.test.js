// node studio/tests/audio.test.js — sample editing maths (length and pitch) on a test tone
const assert = require('assert');
const T = require('../audio.js');
const SR = 44100;
let fails = 0;
function test(name, fn) { try { fn(); console.log('ok', name); } catch (e) { fails++; console.log('FAIL', name, '-', e.message); } }

function sine(f, sec) { const x = new Float32Array(Math.round(sec * SR)); for (let i = 0; i < x.length; i++) x[i] = 0.5 * Math.sin(2 * Math.PI * f * i / SR); return x; }
// pitch from upward zero crossings in the middle half (ends fade)
function freq(x) {
  const a = Math.floor(x.length * .25), b = Math.floor(x.length * .75); let n = 0, first = -1, last = -1;
  for (let i = a + 1; i < b; i++) if (x[i - 1] < 0 && x[i] >= 0) { if (first < 0) first = i; last = i; n++; }
  return (n - 1) / ((last - first) / SR);
}

test('stretch 1.5x makes it longer and keeps the pitch', function () {
  const y = T.stretch([sine(440, 1)], SR, 1.5)[0];
  assert(Math.abs(y.length / SR - 1.5) < .03, 'len ' + y.length / SR);
  assert(Math.abs(freq(y) - 440) < 5, 'freq ' + freq(y));
});
test('stretch 0.7x makes it shorter and keeps the pitch', function () {
  const y = T.stretch([sine(330, 2)], SR, .7)[0];
  assert(Math.abs(y.length / SR - 1.4) < .03, 'len ' + y.length / SR);
  assert(Math.abs(freq(y) - 330) < 5, 'freq ' + freq(y));
});
test('pitch +12 doubles the pitch and keeps the length', function () {
  const y = T.pitchShift([sine(440, 1)], SR, 12)[0];
  assert(Math.abs(y.length / SR - 1) < .02, 'len ' + y.length / SR);
  assert(Math.abs(freq(y) - 880) < 10, 'freq ' + freq(y));
});
test('pitch -5 lowers by 5 semitones', function () {
  const y = T.pitchShift([sine(440, 1)], SR, -5)[0];
  assert(Math.abs(freq(y) - 440 * Math.pow(2, -5 / 12)) < 5, 'freq ' + freq(y));
});
test('reverse twice gives the original back', function () {
  const x = sine(220, .2), y = T.reverse(T.reverse([x]))[0];
  assert.deepEqual(Array.from(y), Array.from(x));
  assert.equal(T.reverse([Float32Array.from([1, 2, 3])])[0].join(), '3,2,1');
});
test('trim keeps the chosen part', function () {
  const y = T.trim([sine(220, 1), sine(220, 1)], SR, .25, .75);
  assert.equal(y.length, 2); assert(Math.abs(y[0].length / SR - .5) < .001);
});
test('resample by 2 halves the length', function () {
  assert.equal(T.resample([sine(220, 1)], 2)[0].length, SR / 2);
});
test('peaks are n numbers between 0 and 1', function () {
  const p = T.peaks(sine(220, 1), 100);
  assert.equal(p.length, 100); assert(Math.max.apply(null, p) <= 1 && Math.min.apply(null, p) >= 0); assert(p[50] > .9);
});
test('default edits are the identity', function () {
  assert.deepEqual(T.DEFAULT_EDITS, { start: 0, end: 1, reverse: false, pitch: 0, speed: 1, stretch: 1, vol: 1, tone: 0, low: 0, mid: 0, high: 0, reverb: 0, delay: 0, loop: true });
});

if (fails) { console.log(fails + ' FAILED'); process.exit(1); } else console.log('all ok');
