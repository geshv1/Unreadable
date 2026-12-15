// node studio/tests/accuracy.test.js — how often the analysis gets tempo and key right, measured on 30 beats
// from our own engine (their true tempo and key are known). Prints the numbers; fails below the floors.
const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');

(async () => {
  const b = await chromium.launch(), page = await b.newPage();
  await page.setContent('<html><body></body></html>');
  for (const f of ['beats.js', 'analyze.js']) await page.addScriptTag({ path: path.join(__dirname, '..', f) });
  const rows = await page.evaluate(async () => {
    const BE = window.BeatEngine, out = [], styles = Object.keys(BE.STYLES);
    const NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    for (let i = 0; i < 30; i++) {
      const style = styles[i % styles.length], moods = BE.STYLES[style].moods, mood = moods[(i * 7) % moods.length];
      const P = BE.generate({ style, mood, seed: 1000 + i * 37 });
      const buf = (await BE.renderWav(P, {}, 2)).buffer, d = buf.getChannelData(0), e = buf.getChannelData(1), m = new Float32Array(d.length);
      for (let k = 0; k < d.length; k++) m[k] = (d[k] + e[k]) / 2;
      const a = Analyze.run(m, buf.sampleRate);
      const [rn, ...sc] = P.key.split(' '), root = NOTES.indexOf(rn), scale = sc.join(' ');
      const fam = scale === 'major' ? 'major' : scale === 'hijaz' ? 'any' : 'minor';
      const SC = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], 'harmonic minor': [0, 2, 3, 5, 7, 8, 11], phrygian: [0, 1, 3, 5, 7, 8, 10], hijaz: [0, 1, 4, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11] };
      const set = (r, sc) => SC[sc].map(x => (x + r) % 12), want = set(root, scale), have = a.root == null ? [] : set(a.root, a.scale);
      const shared = want.filter(x => have.indexOf(x) >= 0).length;
      out.push({ style, mood, bpm: P.bpm, key: P.key, root, fam, shared, got: { bpm: a.bpm, alt: a.bpmAlt, conf: a.bpmConf, key: a.key, root: a.root, scale: a.scale, kc: a.keyConf, guess: a.guess.style } });
    }
    return out;
  });
  let tExact = 0, tOct = 0, kExact = 0, kRel = 0, kRoot = 0, sty = 0, kSure = 0, kSureOk = 0, kNotes = 0;
  for (const r of rows) {
    const g = r.got, ex = Math.abs(g.bpm - r.bpm) <= 2, oc = ex || Math.abs(g.alt - r.bpm) <= 2;
    const exact = g.root === r.root && (r.fam === 'any' || g.scale === r.fam);
    const rel = exact || (g.scale === 'major' && r.fam !== 'major' && g.root === (r.root + 3) % 12) || (g.scale === 'minor' && r.fam === 'major' && g.root === (r.root + 9) % 12);
    const notes = r.shared >= 6; kNotes += notes;
    if (g.kc >= .4) { kSure++; kSureOk += notes; }
    tExact += ex; tOct += oc; kExact += exact; kRel += rel; kRoot += g.root === r.root; sty += g.guess === r.style;
    console.log((r.style + '/' + r.mood).padEnd(20), String(r.bpm).padStart(3), '->', String(g.bpm).padStart(3), '(' + g.alt + ')', ex ? 'ok ' : oc ? 'oct' : 'NO ', ' key', r.key.padEnd(18), '->', (g.key || '-').padEnd(9), (exact ? 'ok' : rel ? 'rel' : 'NO') + (notes ? '' : ' notes:' + r.shared + '/7'), 'conf', g.kc, ' guess', g.guess);
  }
  const pct = (n) => Math.round(n / rows.length * 100) + '%';
  console.log('tempo exact', pct(tExact), '| tempo incl. half/double', pct(tOct), '| key exact', pct(kExact), '| key incl. relative', pct(kRel), '| key root', pct(kRoot), '| style guess = true style', pct(sty), '| key with the same notes (6-7 of 7)', pct(kNotes), '| keys marked fairly sure/sure with the same notes: ' + kSureOk + '/' + kSure);
  await b.close();
  assert(tOct / rows.length >= .8, 'tempo (incl. half/double) below 80%');
  assert(kNotes / rows.length >= .6, 'key with the same notes below 60%');
  assert(!kSure || kSureOk / kSure >= .75, 'keys marked sure are wrong too often');
  console.log('accuracy ok');
})().catch(e => { console.error('FAIL', e.message || e); process.exit(1); });
