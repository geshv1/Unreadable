// node studio/tests/samplelayer.test.js — beats in a chosen key, a sample layer in beats, and the sample store (Chromium)
const { chromium } = require('playwright');
const assert = require('assert');
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');

const ROOT = path.join(__dirname, '..');
const server = http.createServer((req, res) => {
  if (req.url === '/blank') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<html><body></body></html>'); }
  if (req.url === '/old-beats.js') { // the engine as it was before this change, to prove old beats are unchanged
    res.writeHead(200, { 'content-type': 'text/javascript' });
    return res.end(cp.execSync('git show 8cc8140:studio/beats.js', { cwd: ROOT }).toString().replace('window.BeatEngine =', 'window.OldEngine ='));
  }
  const f = path.join(ROOT, decodeURIComponent(req.url));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(f).pipe(res);
});
let fails = 0;
function check(name, fn) { try { fn(); console.log('ok', name); } catch (e) { fails++; console.log('FAIL', name, '-', e.message); } }

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = 'http://localhost:' + server.address().port;
  const b = await chromium.launch(), page = await b.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/blank');
  await page.addScriptTag({ url: base + '/old-beats.js' });
  await page.addScriptTag({ url: base + '/beats.js' });
  await page.addScriptTag({ url: base + '/samples.js' });
  const r = await page.evaluate(async () => {
    const BE = window.BeatEngine, OLD = window.OldEngine, out = {};
    // 1. saved beats sound the same
    out.same = true;
    for (const style of Object.keys(OLD.STYLES)) for (const form of ['loop', 'song']) for (const seed of [1, 777, 4242]) {
      const o = { style, mood: OLD.STYLES[style].moods[1], seed, form };
      if (JSON.stringify(OLD.generate(o)) !== JSON.stringify(BE.generate(o))) out.same = false;
    }
    // 2. a chosen key
    out.keys = ['trap', 'boombap', 'lofi'].map(style => BE.generate({ style, seed: 5, root: 9, scale: 'minor' }).key)
      .concat([BE.generate({ style: 'house', seed: 5, root: 0, scale: 'major' }).key]);
    const aMinor = BE.generate({ style: 'boombap', mood: 'happy', seed: 5, root: 9, scale: 'minor' });
    const pcs = [9, 11, 0, 2, 4, 5, 7];
    out.inKey = aMinor.events.filter(e => e.i === 'bass').every(e => pcs.indexOf(((e.n % 12) + 12) % 12) >= 0);
    // 3. sample layer
    const sr = 44100, P = BE.generate({ style: 'boombap', seed: 9, form: 'song', bpm: 90 }), sd = 60 / 90 / 4;
    const make = (sec) => { const buf = new AudioBuffer({ length: Math.round(sec * sr), numberOfChannels: 2, sampleRate: sr });
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = .5 * Math.sin(2 * Math.PI * 220 * i / sr); } return buf; };
    const before = JSON.stringify(P);
    const S = BE.withSample(P, { buffer: make(4 * 16 * sd), bars: 4 });
    const smp = S.events.filter(e => e.i === 'smp'), brk = S.sections.find(s => s.name === 'Break');
    out.smpCount = smp.length; out.inBreak = smp.filter(e => e.s >= brk.start && e.s < brk.start + brk.bars * 16).length;
    out.untouched = JSON.stringify(P) === before; out.smpLen = smp[0] && smp[0].d;
    const L = BE.generate({ style: 'lofi', seed: 3, bpm: 90 }), LS = BE.withSample(L, { buffer: make(2 * 16 * sd), bars: 2 });
    const rms = (buf) => { const d = buf.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); };
    out.rmsOnly = rms((await BE.renderWav(LS, { drums: true, perc: true, bass: true, chords: true, melody: true }, 1)).buffer);
    out.rmsMuted = rms((await BE.renderWav(LS, { drums: true, perc: true, bass: true, chords: true, melody: true, sample: true }, 1)).buffer);
    // 4. wav from any AudioBuffer
    const w = BE.toWav(make(.5)); out.wav = { type: w.type, size: w.size, want: 44 + Math.round(.5 * sr) * 2 * 2 };
    // 5. sample store
    const id = await Samples.put({ name: 'test.wav', blob: w, edits: { pitch: 2 }, analysis: null, dur: .5 });
    const got = await Samples.get(id), list = await Samples.list();
    await Samples.del(id);
    out.store = { name: got.name, size: got.blob.size, pitch: got.edits.pitch, listed: list.some(x => x.id === id), gone: (await Samples.get(id)) === null };
    return out;
  });
  check('old beats generate exactly as before', () => assert(r.same));
  check('beat in a chosen key', () => assert.deepEqual(r.keys, ['A minor', 'A minor', 'A minor', 'C major']));
  check('bass notes stay in the chosen key', () => assert(r.inKey));
  check('sample every 4 bars of a song, none in the Break', () => { assert.equal(r.smpCount, 12); assert.equal(r.inBreak, 0); assert.equal(r.smpLen, 64); });
  check('withSample leaves the original beat alone', () => assert(r.untouched));
  check('sample layer is heard and can be muted', () => { assert(r.rmsOnly > .02, 'rms ' + r.rmsOnly); assert(r.rmsMuted < r.rmsOnly / 10, 'muted ' + r.rmsMuted); });
  check('toWav makes a 16-bit WAV', () => { assert.equal(r.wav.type, 'audio/wav'); assert.equal(r.wav.size, r.wav.want); });
  check('sample store keeps file, name and edits, and deletes', () => { assert.equal(r.store.name, 'test.wav'); assert.equal(r.store.size, r.wav.size); assert.equal(r.store.pitch, 2); assert(r.store.listed); assert(r.store.gone); });
  check('no page errors', () => assert.deepEqual(errors, []));
  await b.close(); server.close();
  if (fails) { console.log(fails + ' FAILED'); process.exit(1); } else console.log('all ok');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
