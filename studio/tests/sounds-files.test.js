// node studio/tests/sounds-files.test.js — the real-sound library on disk: every listed file exists, kits are complete,
// instruments cover their range, total size stays phone-friendly, credits are there.
const fs = require('fs'), path = require('path'), assert = require('assert');
const DIR = path.join(__dirname, '..', 'sounds');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
let total = 0;
function file(f) { const p = path.join(DIR, f); assert(fs.existsSync(p), 'missing ' + f); assert(/\.mp3$/.test(f)); const n = fs.statSync(p).size; assert(n > 500, 'tiny ' + f); total += n; }

assert.deepEqual(Object.keys(idx.kits).sort(), ['707', '808', '909']);
for (const [id, k] of Object.entries(idx.kits)) {
  assert(k.label, id + ' label');
  ['kick', 'snare', 'clap', 'hat', 'ohat', 'rim', 'perc', 'crash'].forEach(s => { assert(k[s], id + ' has ' + s); file(k[s]); });
  assert(k.b808 && k.b808.file && Number.isInteger(k.b808.base), id + ' b808'); file(k.b808.file);
  assert(k.b808.base >= 24 && k.b808.base <= 40, '808 base note is low: ' + k.b808.base);
}
const want = ['piano', 'strings', 'brass'];
assert.deepEqual(Object.keys(idx.instruments).sort(), want.slice().sort());
for (const [id, ins] of Object.entries(idx.instruments)) {
  assert(ins.label && ins.zones.length >= 4, id + ' zones');
  assert(ins.lo <= 40 && ins.hi >= 76, id + ' range ' + ins.lo + '-' + ins.hi);
  ins.zones.forEach(z => { file(z.file); assert(Number.isInteger(z.n)); });
  for (let n = ins.lo; n <= ins.hi; n++) {
    const d = Math.min(...ins.zones.map(z => Math.abs(z.n - n)));
    assert(d <= 6, id + ': note ' + n + ' is ' + d + ' semitones from a sample');
  }
}
assert(total <= 6 * 1024 * 1024, 'library too big: ' + (total / 1048576).toFixed(2) + ' MB');
const cr = fs.readFileSync(path.join(DIR, 'CREDITS.md'), 'utf8');
['Michael Fischer', 'Jason Baker', 'Rob Roy', 'hyperreal', 'VSCO-2-CE', 'VCSL', 'CC0'].forEach(w => assert(cr.includes(w), 'credits name ' + w));
console.log('sounds files ok (' + (total / 1048576).toFixed(2) + ' MB)');
