// Remake, part 3: building the remake (engine pattern) from what was heard, the song's parts, and drum hits cut
// from the song. Songs are rendered by the beat engine, so the answers are known.
// Run: NODE_PATH=$(npm root -g) node tests/remake-build.test.js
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

  const res = await page.evaluate(async () => {
    const BE = BeatEngine;
    function env(x, sr) { const W = Math.round(sr * .023), out = []; for (let i = 0; i + W <= x.length; i += W) { let e = 0; for (let k = i; k < i + W; k++) e += x[k] * x[k]; out.push(Math.sqrt(e / W)); } return out; }
    function corr(a, b) { const n = Math.min(a.length, b.length); let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sab / Math.sqrt(sa * sb || 1); }
    async function remake(style, seed) {
      const S = await Sounds.load('808', 'piano');
      const P = BE.withSounds(BE.generate({ style, mood: BE.STYLES[style].moods[0], seed, form: 'loop' }), S);
      const w = await BE.renderWav(P, { perc: true }, 1);
      const mono = new Float32Array(w.buffer.getChannelData(0)), sr = w.buffer.sampleRate;
      await Remake.prepare(mono, sr);
      const a = Analyze.run(mono, sr), g = Remake.grid(mono, sr, a.bpm), d = Remake.drums(mono, sr, g);
      const heard = await Remake.hear(mono, sr), notes = Remake.notes(heard, g, Remake.lowOnsets(mono, sr), d);
      const R = Remake.build({ grid: g, bpm: g.bpm, key: a.key, drums: d, notes, sections: Remake.sections(mono, sr, g, d.bars.length) });
      const w2 = await BE.renderWav(BE.withSounds(R, S), { perc: true }, 1);
      // line the two up: the remake's bar 0 starts at t0 in the song
      const e1 = env(mono, sr), shift = Math.round((R.t0 - .05) / .023), e2 = env(w2.buffer.getChannelData(0), sr);
      let best = -1; for (let l = -4; l <= 4; l++) { const s = shift + l; const c = s >= 0 ? corr(e1.slice(s), e2) : corr(e1, e2.slice(-s)); if (c > best) best = c; }
      const secBars = R.sections.reduce((n, x) => n + x.bars, 0);
      return { style, seed, corr: best, len: R.len, bars: d.bars.length, secBars, secStartsOk: R.sections.every(x => x.start % 16 === 0), form: R.form, bpm: R.bpm, real: P.bpm, events: R.events.length,
               kinds: [...new Set(R.events.map(e => e.i))].sort().join(',') };
    }
    const out = [await remake('trap', 3), await remake('boombap', 5)];

    // an empty drum part (a song without drums) still builds and plays
    const g0 = { beats: Array.from({ length: 20 }, (_, i) => .05 + i * .5), down: 0, bpm: 120 };
    const E = Remake.build({ grid: g0, bpm: 120, drums: { bars: [] }, notes: { bass: [{ s: 0, d: 4, n: 36 }, { s: 16, d: 4, n: 38 }], chords: [], lead: [] } });
    const S = await Sounds.load('808', 'piano'), we = await BE.renderWav(BE.withSounds(E, S), {}, 1);
    let pk = 0; we.buffer.getChannelData(0).forEach(v => { if (Math.abs(v) > pk) pk = Math.abs(v); });
    const empty = { len: E.len, events: E.events.length, peak: pk, form: E.form };

    // the parts of a whole engine song (Intro, Verse, Hook, ...): the loud 4-bar blocks should be the Hooks
    const Ps = BE.withSounds(BE.generate({ style: 'trap', mood: 'dark', seed: 8, form: 'song' }), S);
    const ws = await BE.renderWav(Ps, {}, 1), ms = new Float32Array(ws.buffer.getChannelData(0)), srs = ws.buffer.sampleRate;
    await Remake.prepare(ms, srs);
    const gs = Remake.grid(ms, srs, Ps.bpm), ds = Remake.drums(ms, srs, gs), secs = Remake.sections(ms, srs, gs, ds.bars.length);
    const isHook = (list, bar) => list.some(x => x.name === 'Hook' && bar >= x.start / 16 && bar < x.start / 16 + x.bars);
    const off = Math.round(ds.t0 / (60 / Ps.bpm * 4)); let same = 0, blocks = 0;
    for (let bar = 0; bar < Ps.len / 16; bar += 4) { blocks++; if (isHook(Ps.sections, bar) === isHook(secs, bar - off)) same++; }
    const sectionsRes = { same, blocks, names: secs.map(x => x.name + ':' + x.bars).join(' '), truth: Ps.sections.map(x => x.name + ':' + x.bars).join(' ') };

    // hits cut from the song: each starts at its attack, and kick < snare < hat in brightness
    const Ph = BE.withSounds(BE.generate({ style: 'boombap', mood: BE.STYLES.boombap.moods[0], seed: 5, form: 'loop' }), S);
    const wh = await BE.renderWav(Ph, { perc: true, chords: true, melody: true }, 2), mh = new Float32Array(wh.buffer.getChannelData(0)), srh = wh.buffer.sampleRate;
    const gh = Remake.grid(mh, srh, Ph.bpm), dh = Remake.drums(mh, srh, gh), H = Remake.hits(mh, srh, gh, dh);
    const info = {}, sdh = 60 / Ph.bpm / 4, CAT = { kick: ['kick'], snare: ['snare', 'clap'], hat: ['hat', 'ohat'] };
    // a recorded hit sounds a few ms after its scheduled time (the decoded file's own lead-in): measure it once, for this kit
    const lat = {}; for (const k of ['kick', 'snare', 'hat']) { const w1 = await BE.renderWav(BE.withSounds({ bpm: 120, swing: 0, len: 16, events: [{ s: 0, i: k, v: 1 }], fx: {}, style: 'boombap' }, S), {}, 1); const y = w1.buffer.getChannelData(0); let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); let q = 0; while (Math.abs(y[q]) < m * .05) q++; lat[k] = q / w1.buffer.sampleRate - .05; }
    const truthT = k => { const L = Ph.len; const ts = []; for (let l = 0; l < 2; l++) Ph.events.forEach(e => { if (CAT[k].includes(e.i)) ts.push(lat[k] + .05 + (l * L + e.s + (e.j || 0)) * sdh + (Number.isInteger(e.s) && e.s % 2 ? Ph.swing * sdh : 0)); }); return ts; };
    ['kick', 'snare', 'hat'].filter(k => H[k]).forEach(k => {
      const x = H[k].getChannelData(0); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v));
      let on = 0; while (on < x.length && Math.abs(x[on]) < p * .25) on++;
      let zc = 0; for (let i = 1; i < Math.min(x.length, srh * .05); i++) if ((x[i] > 0) !== (x[i - 1] > 0)) zc++;
      const near = Math.min(...truthT(k).map(t => Math.abs(t - H.at[k])));
      info[k] = { fromTruthMs: near * 1000, onsetMs: on / srh * 1000, ms: x.length / srh * 1000, zc, endQuiet: Math.abs(x[x.length - 1]) < p * .05 };
    });
    return { out, empty, sectionsRes, info };
  });

  res.out.forEach(r => console.log('   ', r.style, r.seed, 'bpm', r.real + '->' + r.bpm, 'bars', r.bars, 'events', r.events, r.kinds, 'envelope corr', r.corr.toFixed(2)));
  res.out.forEach(r => {
    assert.equal(r.form, 'remake'); assert(r.len >= r.bars * 16 && r.len <= (r.bars + 1) * 16, 'every bar'); assert.equal(r.secBars * 16, r.len, 'sections cover the song'); assert(r.secStartsOk);
    assert(r.corr > .7, r.style + ' remake follows the song: corr ' + r.corr);
  });
  ok('remake of an engine song follows the original (loudness envelope corr > 0.7), every bar, valid parts');
  assert.equal(res.empty.form, 'remake'); assert(res.empty.len >= 32 && res.empty.events === 2 && res.empty.peak > .01, JSON.stringify(res.empty));
  ok('a song without drums still builds and plays');
  console.log('    parts:', res.sectionsRes.names, '| original:', res.sectionsRes.truth);
  assert(res.sectionsRes.same / res.sectionsRes.blocks >= .7, 'hook blocks ' + res.sectionsRes.same + '/' + res.sectionsRes.blocks);
  ok('song parts: ' + res.sectionsRes.same + ' of ' + res.sectionsRes.blocks + ' blocks right (Hook or not)');
  console.log('    hits:', JSON.stringify(res.info));
  ['kick', 'snare', 'hat'].forEach(k => { assert(res.info[k], 'a ' + k + ' was cut'); assert(res.info[k].fromTruthMs <= 5, k + ' starts at its attack: ' + res.info[k].fromTruthMs); assert(res.info[k].endQuiet, k + ' fades out'); });
  assert(res.info.kick.zc < res.info.snare.zc && res.info.snare.zc < res.info.hat.zc, 'kick darker than snare darker than hat');
  ok('drum hits cut from the song start at the attack (≤ 5 ms), fade out, and sound like kick/snare/hat');
  assert.deepEqual(errors, []);
  await b.close(); server.close();
  console.log('remake build ok (' + pass + ' checks)');
})().catch(e => { console.error(e); process.exit(1); });
