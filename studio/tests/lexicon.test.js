// node studio/tests/lexicon.test.js
const assert = require('assert');
const fs = require('fs'), path = require('path');
const L = require('../lexicon.js');
const dir = path.join(__dirname, '..', 'data');
L._setData('en', JSON.parse(fs.readFileSync(path.join(dir, 'en.json'), 'utf8')));
L._setData('bg', JSON.parse(fs.readFileSync(path.join(dir, 'bg.json'), 'utf8')));
(async () => {
  let r = await L.lookup('love', 'en');
  assert(r.found && r.word === 'love');
  assert(r.meanings.length >= 2 && r.meanings[0].text);
  assert(r.rhymes.includes('dove') && r.rhymes.includes('glove') && !r.rhymes.includes('love'));
  assert(r.synonyms.length >= 3, r.synonyms);
  r = await L.lookup('Dreams', 'en'); assert.equal(r.word, 'dream', 'inflected form');
  r = await L.lookup('dark night', 'en'); assert(r.rhymes.includes('light'), 'phrase rhymes on last word');
  r = await L.lookup('нощ', 'bg');
  assert(r.found && r.synonyms.includes('мрак'), r.synonyms);
  assert(r.rhymes.includes('помощ') && r.rhymes.includes('мощ') && !r.rhymes.includes('нощ'), r.rhymes);
  r = await L.lookup('любовта', 'bg'); assert.equal(r.word, 'любов', 'article stripped'); assert(r.synonyms.includes('обич'));
  r = await L.lookup('глава', 'bg'); assert(r.rhymes.slice(0, 15).includes('слава'), r.rhymes.slice(0, 15));
  r = await L.lookup('xqzzv', 'en'); assert.equal(r.found, false); assert.deepEqual(r.rhymes, []);
  r = await L.lookup('шматка', 'bg'); assert.equal(r.found, false); assert(r.rhymes.length > 0 && r.rhymeNote, 'bg rhymes by ending even for unknown words');
  console.log('lexicon ok');
})().catch(e => { console.error(e); process.exit(1); });
