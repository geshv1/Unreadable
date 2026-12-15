// node studio/tests/sounds.test.js — real samples inside the beat engine (Chromium, rendered offline).
const { chromium } = require('playwright');
const assert = require('assert');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/blank.html';
  if (p === '/blank.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><script src="audio.js"></script><script src="beats.js"></script><script src="sounds.js"></script>'); }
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

  const r = await page.evaluate(async () => {
    const BE = BeatEngine, out = {};
    // helpers
    const base = (events, extra) => Object.assign({ style: 'trap', mood: 'dark', bpm: 120, swing: 0, len: 16, form: 'loop', sections: [{ name: 'Loop', start: 0, bars: 1 }],
      fx: { bass: '808', chord: 'keys', lead: 'piano', drive: 0, bright: .5 }, events }, extra || {});
    const ch = (buf) => buf.getChannelData(0);
    function firstLoud(x, db) { const th = Math.pow(10, db / 20); for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > th) return i; return -1; }
    function corr(a, b) { let ab = 0, aa = 0, bb = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; } return ab / Math.sqrt(aa * bb + 1e-12); }
    function bestCorr(x, ref, from, n) { let best = -1; for (let lag = -220; lag <= 220; lag++) { const s = from + lag; if (s < 0) continue; best = Math.max(best, corr(x.subarray(s, s + n), ref.subarray(0, n))); } return best; }
    function freqAC(x, a, z, sr) { let best = -1, lag = 0; for (let L = Math.floor(sr / 220); L <= Math.ceil(sr / 30); L++) { let c = 0; for (let i = a; i + L < z; i++) c += x[i] * x[i + L]; if (c > best) { best = c; lag = L; } } return sr / lag; }
    function freq(x, a, z, sr) { let c = 0; for (let i = a + 1; i < z; i++) if (x[i - 1] <= 0 && x[i] > 0) c++; return c / ((z - a) / sr); }

    const S = await Sounds.load('808', 'piano');
    out.has = { kick: !!S.drums.kick, clap: !!S.drums.clap, b808: !!(S.b808 && S.b808.buf), base: S.b808.base, zones: S.zones.length, ready: Sounds.ready('808') };
    const kick = ch(S.drums.kick);
    out.kickStart = firstLoud(kick, -50);

    // 1. kick sample in the render
    let P = BE.withSounds(base([{ s: 0, i: 'kick', v: 1 }]), S);
    let w = await BE.renderWav(P, {}, 1);
    const x = ch(w.buffer), sr = w.buffer.sampleRate, at = Math.round(.05 * sr);
    out.kickCorr = bestCorr(x, kick, at, Math.round(.05 * sr));
    // 2. no sounds: synth still renders
    w = await BE.renderWav(base([{ s: 0, i: 'kick', v: 1 }]), {}, 1);
    let mx = 0; ch(w.buffer).forEach(v => { mx = Math.max(mx, Math.abs(v)); }); out.synthPeak = mx;
    // 3. 808 note pitched from its base note (G1 = 31): n=43 is an octave up
    P = BE.withSounds(base([{ s: 0, i: 'bass', v: 1, n: 43, d: 8 }]), S);
    w = await BE.renderWav(P, { drums: true }, 1);
    let y = ch(w.buffer); out.f808 = freq(y, at + Math.round(.2 * sr), at + Math.round(.7 * sr), sr);
    // 4. glide from g=31 to n=43
    P = BE.withSounds(base([{ s: 0, i: 'bass', v: 1, n: 43, g: 31, d: 8 }]), S);
    w = await BE.renderWav(P, {}, 1); y = ch(w.buffer);
    out.glideEarly = freqAC(y, at + Math.round(.01 * sr), at + Math.round(.07 * sr), sr);
    out.glideLate = freq(y, at + Math.round(.3 * sr), at + Math.round(.7 * sr), sr);
    // 5. nearest zone for chords / lead
    const z = Sounds.zoneFor(S.zones, 60); out.zone60 = z.n;
    P = BE.withSounds(base([{ s: 0, i: 'lead', v: 1, n: 69, d: 4 }]), S);
    w = await BE.renderWav(P, {}, 1); y = ch(w.buffer); out.lead = freq(y, at + Math.round(.1 * sr), at + Math.round(.4 * sr), sr);
    P = BE.withSounds(base([{ s: 0, i: 'chord', v: 1, n: [60, 64, 67], d: 8 }]), S);
    w = await BE.renderWav(P, {}, 1); mx = 0; ch(w.buffer).forEach(v => { mx = Math.max(mx, Math.abs(v)); }); out.chordPeak = mx;
    // 6. trim
    const C = window.OfflineAudioContext, c = new C(1, 4000, 44100), tb = c.createBuffer(1, 4000, 44100), d = tb.getChannelData(0);
    for (let i = 1000; i < 4000; i++) d[i] = Math.sin(i / 5) * .5;
    out.trimmed = firstLoud(Sounds.trim(tb).getChannelData(0), -50);
    out.trimLen = Sounds.trim(tb).length;
    // 7. a sound in no kit (e.g. "crackle") still renders with synth while sounds are on
    P = BE.withSounds(base([{ s: 0, i: 'crackle', v: 1 }, { s: 4, i: 'tek', v: 1 }, { s: 8, i: 'conga', v: 1, n: 1 }]), S);
    w = await BE.renderWav(P, {}, 1); mx = 0; ch(w.buffer).forEach(v => { mx = Math.max(mx, Math.abs(v)); }); out.otherPeak = mx;
    // 8. a missing kit fails clearly
    try { await Sounds.load('999', 'synth'); out.bad = 'no error'; } catch (e) { out.bad = e.message; }
    const S2 = await Sounds.load('synth', 'strings'); out.synthKit = { drums: Object.keys(S2.drums).length, zones: S2.zones.length };
    return out;
  });
  console.log(r);
  assert.deepEqual(r.has, { kick: true, clap: true, b808: true, base: 31, zones: 13, ready: true }); ok('808 kit and piano load');
  assert(r.kickStart >= 0 && r.kickStart <= 20, 'MP3 padding trimmed: ' + r.kickStart); ok('samples start right away (padding trimmed)');
  assert(r.kickCorr > .8, 'kick corr ' + r.kickCorr); ok('the rendered kick is the real 808 kick (corr ' + r.kickCorr.toFixed(2) + ')');
  assert(r.synthPeak > .05); ok('without sounds the synth kick still plays');
  assert(Math.abs(r.f808 / 98 - 1) < .03, '808 at G2 ~98 Hz: ' + r.f808); ok('808 note n=43 plays at ' + r.f808.toFixed(1) + ' Hz');
  assert(r.glideEarly < r.glideLate * .8, 'glide ' + r.glideEarly + ' -> ' + r.glideLate); ok('808 glide rises from ' + r.glideEarly.toFixed(0) + ' to ' + r.glideLate.toFixed(0) + ' Hz');
  assert.equal(r.zone60, 61); ok('nearest piano sample for C4 is 61');
  assert(Math.abs(r.lead / 440 - 1) < .04, 'lead A4: ' + r.lead); ok('piano lead A4 at ' + r.lead.toFixed(1) + ' Hz');
  assert(r.chordPeak > .05); ok('piano chord renders');
  assert(r.trimmed >= 0 && r.trimmed <= 1 && r.trimLen === 3000); ok('trim removes leading silence');
  assert(r.otherPeak > .02); ok('sounds outside the kit still play as synth');
  assert(/999/.test(r.bad)); ok('unknown kit: clear error');
  assert.deepEqual(r.synthKit, { drums: 0, zones: 16 }); ok('synth drums + real strings');
  assert.deepEqual(errors, []);
  await b.close(); server.close();
  console.log('sounds ok (' + pass + ' checks)');
})().catch(e => { console.error(e); process.exit(1); });
