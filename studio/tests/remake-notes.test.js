// Remake, part 2: hearing the notes (bass, chords, lead) of a song with Basic Pitch.
// Songs are rendered by the beat engine with real sounds (808 bass, piano/strings), so every note is known.
// Run: NODE_PATH=$(npm root -g) node tests/remake-notes.test.js
const { chromium } = require('playwright');
const assert = require('assert'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html>' + ['audio', 'beats', 'sounds', 'analyze', 'remake'].map(s => '<script src="' + s + '.js"></script>').join('')); }
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch(); const page = await b.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://localhost:' + server.address().port + '/');
  let pass = 0; const ok = m => { pass++; console.log('  ok', m); };
  const f = x => x.toFixed(2);

  const res = await page.evaluate(async () => {
    const BE = BeatEngine;
    async function song(style, seed, kit, inst, withDrums) {
      const S = await Sounds.load(kit, inst);
      const P = BE.withSounds(BE.generate({ style, mood: BE.STYLES[style].moods[0], seed, form: 'loop' }), S);
      const w = await BE.renderWav(P, withDrums ? { perc: true } : { drums: true, perc: true }, 1);
      const mono = new Float32Array(w.buffer.getChannelData(0)), sr = w.buffer.sampleRate;
      // the grid: known (the render starts 50 ms in), or heard when the drums are on
      const beatSec = 60 / P.bpm, g = withDrums ? Remake.grid(mono, sr, P.bpm) : { beats: Array.from({ length: Math.ceil(mono.length / sr / beatSec) + 1 }, (_, i) => .05 + i * beatSec), down: 0, bpm: P.bpm };
      const heard = await Remake.hear(mono, sr);
      const N = Remake.notes(heard, g, Remake.lowOnsets(mono, sr), withDrums ? Remake.drums(mono, sr, g) : null);
      const off = withDrums ? (() => { // bar 0 may be a whole number of beats off: use the shift that lines the bass up best
        let best = 0, bs = -1; for (const o of [0, 4, 8, 12, -4, -8, -12]) { let c = 0; N.bass.forEach(q => { if (P.events.some(e => e.i === 'bass' && e.n === q.n && Math.abs(e.s - q.s - o) <= 1)) c++; }); if (c > bs) { bs = c; best = o; } } return best; })() : 0;
      // line scores: a heard note counts when its pitch is right and it starts within one step
      function line(truth, found) {
        const used = new Set(); let tp = 0;
        truth.forEach(t => { const j = found.findIndex((q, k) => !used.has(k) && q.n === t.n && Math.abs(q.s + off - t.s) <= 1); if (j >= 0) { used.add(j); tp++; } });
        return { recall: truth.length ? tp / truth.length : 1, precision: found.length ? tp / found.length : (truth.length ? 0 : 1) };
      }
      const tb = P.events.filter(e => e.i === 'bass'), tl = P.events.filter(e => e.i === 'lead');
      const bass = line(tb, N.bass), lead = line(tl, N.lead);
      // glides: where the song slides into a bass note, the heard note is marked as a slide
      const gl = tb.filter(e => e.g != null), glFound = gl.filter(e => N.bass.some(q => q.g != null && Math.abs(q.s + off - e.s) <= 1)).length;
      const falseGl = N.bass.filter(q => q.g != null && !gl.some(e => Math.abs(q.s + off - e.s) <= 1)).length;
      // chords: the pitch classes of each bar
      const bars = Math.round(P.len / 16); let rc = 0, pr = 0, nb = 0;
      for (let bi = 0; bi < bars; bi++) {
        const T = new Set(), F = new Set();
        P.events.filter(e => e.i === 'chord' && Math.floor(e.s / 16) === bi).forEach(e => e.n.forEach(n => T.add(n % 12)));
        N.chords.filter(c => c.s + off < (bi + 1) * 16 && c.s + off + c.d > bi * 16).forEach(c => c.ns.forEach(n => F.add(n % 12)));
        if (!T.size) continue; nb++;
        const hit = [...T].filter(x => F.has(x)).length; rc += hit / T.size; pr += F.size ? [...F].filter(x => T.has(x)).length / F.size : 0;
      }
      return { style, seed, inst, withDrums, bass, lead, chords: { recall: nb ? rc / nb : 1, precision: nb ? pr / nb : 1 }, gl: gl.length, glFound, falseGl, nBass: N.bass.length, nLead: N.lead.length, nChords: N.chords.length };
    }
    const out = [];
    for (const [st, sd, kit, inst, dr] of [['trap', 3, '808', 'piano'], ['boombap', 5, '808', 'piano'], ['drill', 4, '808', 'strings'], ['gfunk', 7, '808', 'piano'], ['trap', 11, '808', 'piano', true]])
      out.push(await song(st, sd, kit, inst, dr));
    // stopping half way
    const S = await Sounds.load('808', 'piano'), P = BE.withSounds(BE.generate({ style: 'trap', mood: 'dark', seed: 2, form: 'loop' }), S);
    const w = await BE.renderWav(P, {}, 1), ac = new AbortController(); let err = null, last = 0;
    try { await Remake.hear(new Float32Array(w.buffer.getChannelData(0)), w.buffer.sampleRate, p => { last = p; if (p > .2) ac.abort(); }, ac.signal); } catch (e) { err = e.name; }
    return { out, err, last };
  });
  const avg = (k, s) => res.out.reduce((a, r) => a + r[k][s], 0) / res.out.length;
  res.out.forEach(r => console.log('   ', r.style, r.seed, r.inst + (r.withDrums ? ' +drums' : ''), 'bass', f(r.bass.recall) + '/' + f(r.bass.precision), 'lead', f(r.lead.recall) + '/' + f(r.lead.precision),
    'chords', f(r.chords.recall) + '/' + f(r.chords.precision), 'glides', r.glFound + '/' + r.gl, 'false', r.falseGl));
  assert(avg('bass', 'recall') >= .7 && avg('bass', 'precision') >= .6, 'bass ' + avg('bass', 'recall') + ' / ' + avg('bass', 'precision'));
  ok('bass line: ' + Math.round(avg('bass', 'recall') * 100) + '% of notes heard (right note, within a step)');
  assert(avg('lead', 'recall') >= .5 && avg('lead', 'precision') >= .5, 'lead ' + avg('lead', 'recall') + ' / ' + avg('lead', 'precision'));
  ok('melody: ' + Math.round(avg('lead', 'recall') * 100) + '% of notes heard');
  assert(avg('chords', 'recall') >= .7 && avg('chords', 'precision') >= .6, 'chords ' + avg('chords', 'recall') + ' / ' + avg('chords', 'precision'));
  ok('chords: ' + Math.round(avg('chords', 'recall') * 100) + '% of each bar\'s notes heard');
  const gl = res.out.reduce((a, r) => a + r.gl, 0), glF = res.out.reduce((a, r) => a + r.glFound, 0), fgl = res.out.reduce((a, r) => a + r.falseGl, 0);
  assert(gl === 0 || glF / gl >= .5, 'glides ' + glF + '/' + gl); assert(fgl <= Math.max(2, gl / 2), 'false glides ' + fgl);
  ok('808 slides: ' + glF + ' of ' + gl + ' marked, ' + fgl + ' marked by mistake');
  assert.equal(res.err, 'AbortError'); assert(res.last < .9, 'stopped early');
  ok('Stop works while listening');
  assert.deepEqual(errors, []);
  await b.close(); server.close();
  console.log('remake notes ok (' + pass + ' checks)');
})().catch(e => { console.error(e); process.exit(1); });
