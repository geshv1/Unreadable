// node studio/tests/scan.test.js — offline key words and highlighting for long texts
const assert = require('assert');
const S = require('../scan.js');
let fails = 0;
function test(name, fn) { try { fn(); console.log('ok', name); } catch (e) { fails++; console.log('FAIL', name, '-', e.message); } }

const EN = "I wear these chains like a crown. The night took my brother and the chains stayed on me.\nAnd I know the chains are heavy, but the crown is heavier when the night is cold.";
const BG = "Нощта ме гледа и аз се смея на нощта. Вървя по улицата и нощ след нощ сънувам огън.";

test('English: repeated strong word first, no filler words', function () {
  const k = S.keywords(EN, 'en').map(x => x.word);
  assert.equal(k[0], 'chains'); assert(k.indexOf('crown') >= 0 && k.indexOf('night') >= 0, k.join());
  ['the', 'and', 'i', 'is', 'are', 'my', 'me', 'but', 'when', 'like', 'these', 'on'].forEach(w => assert(k.indexOf(w) < 0, 'filler ' + w));
});
test('counts are counted', function () {
  assert.equal(S.keywords(EN, 'en').find(x => x.word === 'chains').count, 3);
});
test('Bulgarian: content words in, filler words out', function () {
  const k = S.keywords(BG, 'bg').map(x => x.word);
  assert(k.indexOf('нощ') >= 0 || k.indexOf('нощта') >= 0, k.join());
  assert(k.indexOf('огън') >= 0, k.join());
  ['и', 'на', 'се', 'ме', 'аз', 'по', 'след'].forEach(w => assert(k.indexOf(w) < 0, 'filler ' + w));
});
test('only filler words gives nothing', function () { assert.deepEqual(S.keywords('and the of it is', 'en'), []); });
test('segments join back to the exact text and mark whole words in any case', function () {
  const seg = S.segments(EN, ['chains', 'Crown']);
  assert.equal(seg.map(s => s.t).join(''), EN);
  const keys = seg.filter(s => s.key).map(s => s.t);
  assert.deepEqual(keys, ['chains', 'crown', 'chains', 'chains', 'crown']);
  assert(seg.filter(s => s.key).every(s => s.key === s.t.toLowerCase()));
});
test('segments do not mark parts of words', function () {
  const seg = S.segments('crowns and a crown', ['crown']);
  assert.deepEqual(seg.filter(s => s.key).map(s => s.t), ['crown']);
});
test('segments work in Cyrillic', function () {
  const seg = S.segments(BG, ['нощ']);
  assert.equal(seg.map(s => s.t).join(''), BG);
  assert.equal(seg.filter(s => s.key).length, 2); // "нощ след нощ", not "Нощта"
});
test('language guess', function () { assert.equal(S.lang(BG), 'bg'); assert.equal(S.lang(EN), 'en'); });
test('a 5,000-character text is quick', function () {
  let t = ''; while (t.length < S.MAX) t += EN + ' ';
  t = t.slice(0, S.MAX);
  const t0 = Date.now(); const seg = S.segments(t, S.keywords(t, 'en').map(x => x.word)); const ms = Date.now() - t0;
  assert(ms < 50, ms + ' ms'); assert.equal(seg.map(s => s.t).join(''), t);
});

if (fails) { console.log(fails + ' FAILED'); process.exit(1); } else console.log('all ok');
