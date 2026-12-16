// node studio/tests/fx.test.js — producer effects (P.fx2): pump, tape stop, riser, reverse cymbal, stutter, vinyl
// measured on rendered audio; all off = the same render as before; the live player runs them without errors
const { chromium } = require('playwright');
const assert = require('assert');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const server = http.createServer((req, res) => {
  const p = req.url.split('?')[0];
  if (p === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><script src="beats.js"></script>'); }
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch(); const page = await b.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://localhost:' + server.address().port + '/');
  let pass = 0; const ok = m => { pass++; console.log('  ok', m); };
  const r = await page.evaluate(async () => {
    const BE = window.BeatEngine, out = {};
    // the same random numbers for every render, so two renders can be compared sample by sample
    const seeded = () => { let s = 12345; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); };
    const render = async (P, mutes) => { seeded(); return (await BE.renderWav(P, mutes || {}, 1)).buffer.getChannelData(0); };
    const rms = (x, a, z, sr) => { let e = 0, n = 0; for (let i = Math.max(0, Math.floor(a * sr)); i < Math.min(x.length, Math.floor(z * sr)); i++) { e += x[i] * x[i]; n++; } return Math.sqrt(e / (n || 1)); };
    const db = (a, b2) => 20 * Math.log10((a + 1e-9) / (b2 + 1e-9));
    const zcr = (x, a, z, sr) => { let c = 0; for (let i = Math.floor(a * sr) + 1; i < Math.floor(z * sr); i++) if ((x[i - 1] < 0) !== (x[i] < 0)) c++; return c / (z - a); };
    const SR = 44100, ALL_OFF = { pump: false, tapeStop: false, riser: false, revCym: false, stutter: false, vinyl: false };

    // a short house beat: Verse 2 bars, Hook 2 bars
    const H = BE.generate({ style: 'house', mood: BE.STYLES.house.moods[0], seed: 4, form: 'loop' });
    const base = Object.assign({}, H, { len: 64, events: H.events.filter(e => e.s < 64), sections: [{ name: 'Verse', start: 0, bars: 2 }, { name: 'Hook', start: 32, bars: 2 }] });
    const sd = 60 / base.bpm / 4, beat = 4 * sd, T = s => .05 + s * sd;

    // all off = the same as no effects (two renders of one beat already differ by a hair in the browser: allow that much)
    const diff = (x, y) => { if (x.length !== y.length) return 1; let e = 0, s = 0; for (let i = 0; i < x.length; i++) { e += (x[i] - y[i]) ** 2; s += x[i] ** 2; } return Math.sqrt(e / s); };
    const a0 = await render(base), a0b = await render(base), a1 = await render(Object.assign({}, base, { fx2: ALL_OFF }));
    out.twice = diff(a0, a0b); out.off = diff(a0, a1);
    out.allOff = out.off <= Math.max(out.twice * 2, 1e-4);

    // pump: with the drums muted, everything else dips after each kick and is back before the next one
    const mute = { drums: true, perc: true };
    const np = await render(base, mute), pp = await render(Object.assign({}, base, { fx2: { pump: true } }), mute);
    const kicks0 = base.events.filter(e => e.i === 'kick' && e.s >= 4 && e.s < 60).map(e => T(e.s + (e.j || 0)));
    const lv = t => rms(np, t + .02, t + .07, SR), top = Math.max(...kicks0.map(lv));
    const kicks = kicks0.filter(t => lv(t) > top * .3); // kicks with other sound under them (nothing to dip otherwise)
    out.dips = kicks.map(t => db(rms(pp, t + .02, t + .07, SR), rms(np, t + .02, t + .07, SR)).toFixed(1)).join(" ");
    out.pumpDip = Math.max(...kicks.map(t => db(rms(pp, t + .02, t + .07, SR), rms(np, t + .02, t + .07, SR))));
    out.pumpBack = Math.min(...kicks.map(t => db(rms(pp, t + beat * .8, t + beat * .95, SR), rms(np, t + beat * .8, t + beat * .95, SR))));
    out.kicks = kicks.length;

    // tape stop: one long sine bass note per section; its pitch falls in the last beat before the change, then is back
    const fxSub = Object.assign({}, base.fx, { bass: 'sub', lp: 0, sat: 0 });
    const tone = { bpm: 120, swing: 0, len: 64, fx: fxSub, sections: base.sections, events: [{ s: 0, i: 'bass', v: .9, n: 45, d: 32 }, { s: 32, i: 'bass', v: .9, n: 45, d: 32 }] };
    const s2 = 60 / 120 / 4, T2 = s => .05 + s * s2;
    const ts = await render(Object.assign({}, tone, { fx2: { tapeStop: true } }));
    out.tapeSteady = zcr(ts, T2(16), T2(24), SR); out.tapeEnd = zcr(ts, T2(30), T2(31.6), SR); out.tapeAfter = zcr(ts, T2(34), T2(40), SR);
    out.tapeLevelEnd = db(rms(ts, T2(31.5), T2(31.95), SR), rms(ts, T2(16), T2(24), SR));

    // riser and reverse cymbal: with every part muted, sound rises through the bar before the Hook
    const muteAll = { drums: true, perc: true, bass: true, chords: true, melody: true };
    for (const k of ['riser', 'revCym']) {
      const x = await render(Object.assign({}, base, { fx2: { [k]: true } }), muteAll);
      out[k] = { before: rms(x, T(2), T(12), SR), early: rms(x, T(16), T(22), SR), late: rms(x, T(28), T(31.8), SR), after: rms(x, T(36), T(60), SR) };
    }

    // stutter: the last half-beat before each change repeats its first 32nd
    const st = BE.fx2Events(Object.assign({}, base, { fx2: { stutter: true } }));
    const at = (evs, a, z) => evs.filter(e => e.s >= a && e.s < z).map(e => e.i + '@' + e.s).sort();
    const first = at(base.events, 30, 30.5).map(x => x.split('@')[0]);
    out.stutter = { orig: at(base.events, 30, 32), now: at(st, 30, 32), first, mid: at(base.events, 8, 16).join() === at(st, 8, 16).join(), loopEnd: at(st, 62, 64) };
    out.noStutter = BE.fx2Events(base) === base.events;

    // vinyl: crackle and hiss even with every part muted
    const v = await render(Object.assign({}, base, { fx2: { vinyl: true } }), muteAll), silent = await render(base, muteAll);
    let peak = 0; for (let i = SR; i < v.length - SR; i++) peak = Math.max(peak, Math.abs(v[i]));
    out.vinyl = { rms: rms(v, 1, 4, SR), peak, silent: rms(silent, 1, 4, SR) };

    // the live player with everything on
    const pl = new BE.Player(); pl.play(Object.assign({}, base, { fx2: { pump: true, tapeStop: true, riser: true, revCym: true, stutter: true, vinyl: true } }));
    await new Promise(res => setTimeout(res, 1500));
    pl.setPattern(Object.assign({}, base, { fx2: { vinyl: false } }));
    await new Promise(res => setTimeout(res, 300)); out.livePlaying = pl.playing; pl.stop();
    return out;
  });

  assert(r.allOff, 'all effects off renders as before ' + r.off + ' vs ' + r.twice);
  ok('all off: the render matches a beat without effects (difference ' + r.off.toExponential(1) + ', same beat twice: ' + r.twice.toExponential(1) + ')');
  assert(r.kicks >= 4, 'kicks to measure'); assert(r.pumpDip <= -6, 'pump dips ≥ 6 dB after every kick: ' + r.dips);
  assert(r.pumpBack >= -2, 'pump recovers within one beat: ' + r.pumpBack.toFixed(1));
  ok('pump: dips ' + (-r.pumpDip).toFixed(1) + '+ dB after each of ' + r.kicks + ' kicks, back to ' + r.pumpBack.toFixed(1) + ' dB before the next beat');
  assert(r.tapeEnd < r.tapeSteady * .7, 'tape stop: pitch falls ' + JSON.stringify(r));
  assert(Math.abs(r.tapeAfter / r.tapeSteady - 1) < .1, 'tape stop: pitch back after the change');
  assert(r.tapeLevelEnd < -6, 'tape stop fades out');
  ok('tape stop: pitch falls to ' + Math.round(r.tapeEnd / r.tapeSteady * 100) + '% and fades in the last beat, back to normal after');
  for (const k of ['riser', 'revCym']) {
    const x = r[k];
    assert(x.before < 1e-4 && x.after < 1e-4, k + ' only in the bar before the Hook ' + JSON.stringify(x));
    assert(x.late > x.early * 2 && x.late > .003, k + ' rises ' + JSON.stringify(x));
  }
  ok('riser and reverse cymbal rise through the bar before the Hook (×' + (r.riser.late / r.riser.early).toFixed(1) + ', ×' + (r.revCym.late / r.revCym.early).toFixed(1) + ')');
  const S = r.stutter, want = [];
  [30, 30.5, 31, 31.5].forEach(s => S.first.forEach(i => want.push(i + '@' + s)));
  assert.deepEqual(S.now, want.sort(), 'stutter ' + JSON.stringify(S));
  assert(S.mid, 'rest of the beat unchanged'); assert(S.loopEnd.length > 0, 'also before the loop starts over'); assert(r.noStutter, 'no stutter: same events');
  ok('stutter: the last half-beat repeats its first 32nd (' + S.first.join('+') + ')');
  assert(r.vinyl.rms > .002 && r.vinyl.peak > r.vinyl.rms * 4 && r.vinyl.silent < 1e-4, 'vinyl ' + JSON.stringify(r.vinyl));
  ok('vinyl: hiss and crackle under the beat');
  assert(r.livePlaying); assert.deepEqual(errors, []);
  ok('live player plays with every effect on and switches without errors');
  await b.close(); server.close();
  console.log('fx ok (' + pass + ' checks)');
})().catch(e => { console.error(e); process.exit(1); });
