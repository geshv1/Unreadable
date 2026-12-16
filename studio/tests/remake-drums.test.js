// node studio/tests/remake-drums.test.js — does Remake hear the drums? Songs are made by our own engine with real kits,
// so every kick, snare and hat time is known exactly. Scored as F1 (found AND not invented).
const { chromium } = require('playwright');
const assert = require('assert');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html>' + ['audio', 'beats', 'sounds', 'analyze', 'remake'].map(s => '<script src="' + s + '.js"></script>').join('')); }
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch(); const page = await b.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://localhost:' + server.address().port + '/');
  let pass = 0; const ok = m => { pass++; console.log('  ok', m); };

  const res = await page.evaluate(async () => {
    const BE = BeatEngine, CAT = { kick: 'kick', snare: 'snare', clap: 'snare', hat: 'hat', ohat: 'hat' };
    async function song(style, seed, kit, mutes, halfTempo) {
      const S = await Sounds.load(kit, 'synth');
      const P = BE.withSounds(BE.generate({ style, mood: BE.STYLES[style].moods[0], seed, form: 'loop' }), S);
      const w = await BE.renderWav(P, mutes, 2);
      const x = w.buffer.getChannelData(0), sr = w.buffer.sampleRate, mono = new Float32Array(x);
      const a = Analyze.run(mono, sr);
      const g = Remake.grid(mono, sr, halfTempo ? P.bpm / 2 : a.bpm);
      const d = Remake.drums(mono, sr, g);
      // truth, in steps from the song start (the render starts 50 ms in; the grid should start there too)
      const truth = { kick: [], snare: [], hat: [] };
      for (let l = 0; l < 2; l++) P.events.forEach(e => { if (CAT[e.i] && !(mutes && mutes.drums)) truth[CAT[e.i]].push(e.s + l * 64); });
      // a clap and a snare (or a hat and an open hat) on the same step are one hit to hear
      Object.keys(truth).forEach(k => { truth[k] = truth[k].filter((s, i, A) => A.findIndex(t => Math.abs(t - s) < .01) === i); });
      const found = { kick: [], snare: [], hat: [] };
      d.bars.forEach((bar, bi) => {
        ['kick', 'snare', 'hat'].forEach(k => bar[k].forEach((v, st) => { if (v > 0) found[k].push(bi * 16 + st); }));
        bar.roll.forEach(r => found[r.i].push(bi * 16 + r.s));
      });
      // the bar start may be one beat off: score at the best whole-beat shift, and say which
      let best = null;
      [0, 4, 8, 12, -4, -8, -12].forEach(off => {
        const sc = {};
        ['kick', 'snare', 'hat'].forEach(k => {
          const T = truth[k].slice(), D = found[k].map(s => s + off); let tp = 0; const used = new Set();
          T.forEach(t => { let j = -1, dj = .3; D.forEach((s, i) => { if (!used.has(i) && Math.abs(s - t) < dj) { dj = Math.abs(s - t); j = i; } }); if (j >= 0) { used.add(j); tp++; } });
          const p = D.length ? tp / D.length : (T.length ? 0 : 1), r = T.length ? tp / T.length : (D.length ? 0 : 1);
          sc[k] = p + r ? 2 * p * r / (p + r) : 0;
        });
        sc.off = off; sc.sum = sc.kick + sc.snare + sc.hat;
        if (!best || sc.sum > best.sum + 1e-9) best = sc;
      });
      const rolls = P.events.filter(e => e.i === 'hat' && Math.abs(e.s - Math.round(e.s)) > .01).length;
      const rollFound = d.bars.reduce((n, bar) => n + bar.roll.filter(r => r.i === 'hat').length, 0);
      const steps = d.bars.length * 48, hits = found.kick.length + found.snare.length + found.hat.length;
      return { style, seed, bpm: P.bpm, gridBpm: Math.round(g.bpm), kick: best.kick, snare: best.snare, hat: best.hat, off: best.off,
               rolls: rolls * 2, rollFound, bars: d.bars.length, busy: hits / steps };
    }
    const out = [];
    for (const [st, sd, kit] of [['trap', 3, '808'], ['trap', 11, '808'], ['boombap', 5, '808'], ['boombap', 8, '707'], ['house', 2, '909'], ['house', 9, '909']])
      out.push(await song(st, sd, kit, { perc: true, bass: true, chords: true, melody: true }));
    const full = [];
    for (const [st, sd, kit] of [['trap', 3, '808'], ['boombap', 5, '808'], ['house', 2, '909']]) full.push(await song(st, sd, kit, { perc: true }));
    const piano = await song('boombap', 5, '808', { drums: true, perc: true, bass: true });
    const half = [await song('trap', 3, '808', { perc: true, bass: true, chords: true, melody: true }, true), await song('trap', 11, '808', { perc: true, bass: true, chords: true, melody: true }, true)];
    return { out, full, piano, half };
  });
  const f = x => x.toFixed(2);
  res.out.concat(res.full).forEach(r => console.log('   ', r.style, r.seed, r.bpm + '->' + r.gridBpm, 'kick', f(r.kick), 'snare', f(r.snare), 'hat', f(r.hat), 'shift', r.off, 'rolls', r.rollFound + '/' + r.rolls));
  const avg = (a, k) => a.reduce((s, r) => s + r[k], 0) / a.length;
  const O = res.out;
  assert(avg(O, 'kick') >= .9, 'kick F1 ' + avg(O, 'kick')); assert(avg(O, 'snare') >= .9, 'snare F1 ' + avg(O, 'snare'));
  ok('drums alone: kick F1 ' + f(avg(O, 'kick')) + ', snare F1 ' + f(avg(O, 'snare')));
  assert(avg(O, 'hat') >= .8, 'hat F1 ' + avg(O, 'hat')); ok('hi-hats F1 ' + f(avg(O, 'hat')));
  const withRolls = O.filter(r => r.rolls > 0); const rollsOk = withRolls.filter(r => r.rollFound >= r.rolls * .5).length;
  assert(withRolls.length === 0 || rollsOk >= Math.ceil(withRolls.length * 2 / 3), 'rolls found in ' + rollsOk + '/' + withRolls.length);
  ok('hi-hat rolls heard in ' + rollsOk + ' of ' + withRolls.length + ' songs that have them');
  const F = res.full; console.log('    full mix: kick ' + f(avg(F, 'kick')) + ' snare ' + f(avg(F, 'snare')) + ' hat ' + f(avg(F, 'hat')));
  assert(avg(F, 'kick') >= .75 && avg(F, 'snare') >= .75, 'full mix too low'); ok('full mix (808, chords, melody on): kick/snare F1 ≥ 0.75');
  assert(res.piano.busy <= .1, 'piano-only busy ' + res.piano.busy); ok('no drums in the song: ' + Math.round(res.piano.busy * 100) + '% of steps get a hit');
  res.half.forEach(r => { assert(Math.abs(r.gridBpm - r.bpm) <= 2, 'half tempo fixed: ' + r.gridBpm); assert(r.kick >= .8 && r.snare >= .8, 'half tempo F1'); });
  ok('told half the tempo, it still lines up at the real tempo');
  // a long song (2 minutes): the listening runs in pieces with progress, can be stopped, and the screen stays alive
  const long = await page.evaluate(async () => {
    const BE = BeatEngine, S = await Sounds.load('808', 'synth');
    const P = BE.withSounds(BE.generate({ style: 'trap', mood: BE.STYLES.trap.moods[0], seed: 3, form: 'loop' }), S);
    const w = await BE.renderWav(P, {}, 1), one = w.buffer.getChannelData(0), sr = w.buffer.sampleRate;
    const make = () => { const m = new Float32Array(sr * 120); for (let i = 0; i < m.length; i++) m[i] = one[i % one.length]; return m; };
    // stopped half way
    const ac = new AbortController(), a = make(); let stoppedAt = 0, err = null;
    try { await Remake.prepare(a, sr, p => { stoppedAt = p; if (p > .3) ac.abort(); }, ac.signal); } catch (e) { err = e.name; }
    // full run: progress goes up to 1, and timers keep firing while it works
    const m = make(), seen = []; let ticks = 0; const iv = setInterval(() => ticks++, 20);
    const t0 = performance.now(); await Remake.prepare(m, sr, p => seen.push(p)); const took = performance.now() - t0; clearInterval(iv);
    const t1 = performance.now(); const g = Remake.grid(m, sr, 69); const d = Remake.drums(m, sr, g); const after = performance.now() - t1;
    return { err, stoppedAt, seen: seen.length, last: seen[seen.length - 1], up: seen.every((v, i) => !i || v >= seen[i - 1]), ticks, took, after, bars: d.bars.length, bpm: g.bpm };
  });
  assert.equal(long.err, 'AbortError'); assert(long.stoppedAt < .9, 'stopped early ' + long.stoppedAt);
  assert(long.seen > 5 && long.last === 1 && long.up, 'progress ' + JSON.stringify(long));
  assert(long.ticks >= long.took / 20 / 4, 'screen kept alive: ' + long.ticks + ' timer ticks in ' + Math.round(long.took) + ' ms');
  assert(long.after < 1500 && Math.abs(long.bpm - 137) <= 2 && long.bars >= 60, 'after prepare ' + JSON.stringify(long));
  ok('2-minute song: progress to 100%, Stop works, screen stays alive (' + Math.round(long.took) + ' ms)');
  assert.deepEqual(errors, []);
  await b.close(); server.close();
  console.log('remake drums ok (' + pass + ' checks)');
})().catch(e => { console.error(e); process.exit(1); });
