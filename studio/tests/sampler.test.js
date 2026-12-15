// node studio/tests/sampler.test.js — import audio, edit, analyze, inspired beat, sample in a beat, saved samples
// (simulated iPhone 15 in Chromium; test sounds are made by our own beat engine, MP3/M4A copies by ffmpeg)
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const CANT = "This phone can't open this file. Try MP3, WAV or M4A.";

(async () => {
  await new Promise(r => server.listen(0, r));
  const URL0 = 'http://localhost:' + server.address().port + '/';
  const b = await chromium.launch();
  let pass = 0; const ok = (m) => { pass++; console.log('  ok', m); };
  const ctx = await b.newContext({ ...devices['iPhone 15'], acceptDownloads: true });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/googleapis|groq/, r => r.abort());
  await page.goto(URL0);
  await page.click('.tabs button[data-tab="beats"]');

  // the four big actions and the note about files
  for (const id of ['#act-new', '#act-find', '#act-import', '#act-analyze']) assert(await page.isVisible(id), id);
  assert.match(await page.textContent('#import-note'), /Use audio you own or may use\. Files stay on this phone\./);
  ok('Beats has New beat · Find beats · Import audio · Analyze song');

  // a test sound: 8 bars of our own boom bap, 92 BPM, A minor
  const b64 = await page.evaluate(async () => {
    const P = BeatEngine.generate({ style: 'boombap', mood: 'sad', seed: 77, bpm: 92, root: 9, scale: 'minor' });
    const blob = (await BeatEngine.renderWav(P, {}, 2)).blob, u = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s);
  });
  const wav = Buffer.from(b64, 'base64');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gesh-')); fs.writeFileSync(path.join(tmp, 'loop92.wav'), wav);
  async function choose(button, file) {
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click(button)]);
    await fc.setFiles(file);
  }
  const idle = () => page.waitForFunction(() => !window.Sampler._state().busy, null, { timeout: 60000 });
  const lenOf = async () => parseFloat((await page.textContent('#smp-len')).replace(',', '.'));

  // ---- import ----
  await choose('#act-import', { name: 'loop92.wav', mimeType: 'audio/wav', buffer: wav });
  await page.waitForSelector('#sample-card:not([hidden])'); await idle();
  assert.equal(await page.textContent('#smp-name'), 'loop92.wav');
  const full = await lenOf(); assert(full > 20 && full < 24, 'length ' + full);
  const inked = await page.evaluate(() => { const c = document.querySelector('#smp-wave'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  assert(inked > 500, 'waveform pixels ' + inked);
  ok('WAV imported: name, length ' + full + ' s, waveform drawn');

  await page.click('#smp-play'); assert.equal(await page.getAttribute('#smp-play', 'aria-label'), 'Pause');
  await page.waitForTimeout(300); await page.click('#smp-stop'); assert.equal(await page.getAttribute('#smp-play', 'aria-label'), 'Play');
  ok('sample plays and stops');

  // ---- trim by dragging the start handle to the middle ----
  const box = await page.locator('#smp-wave').boundingBox();
  await page.mouse.move(box.x + 2, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 }); await page.mouse.up();
  await idle();
  const half = await lenOf(); assert(half > full * .4 && half < full * .6, 'trimmed ' + half);
  ok('dragging the start handle trims (' + full + ' → ' + half + ' s)');

  // ---- edits ----
  await page.click('#smp-edit summary');
  const setRange = (id, v) => page.evaluate(([id, v]) => { const i = document.querySelector(id); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);
  await page.check('#e-reverse'); await idle();
  await setRange('#e-pitch', 3); await idle();
  let st = await page.evaluate(() => { const s = Sampler._state(); return { dur: s.out.duration, pitch: s.edits.pitch, rev: s.edits.reverse }; });
  assert.equal(st.pitch, 3); assert(st.rev); assert(Math.abs(st.dur - half) < .3, 'dur ' + st.dur);
  await setRange('#e-reverb', 40); await idle();
  st = await page.evaluate(() => Sampler._state().out.duration); assert(st > half + 1.5, 'with reverb tail ' + st);
  for (const id of ['#e-speed', '#e-stretch', '#e-vol', '#e-tone', '#e-low', '#e-mid', '#e-high', '#e-delay']) assert(await page.isVisible(id), id);
  assert(!/Couldn/.test(await page.textContent('#smp-msg')), await page.textContent('#smp-msg'));
  await page.click('#e-reset'); await idle();
  st = await page.evaluate(() => Sampler._state().edits); assert.equal(st.pitch, 0); assert.equal(st.reverse, false); assert.equal(st.start, 0);
  assert(Math.abs(await lenOf() - full) < .2);
  ok('reverse, pitch, reverb change the sound; Reset brings the original back');

  // ---- analyze ----
  await page.click('#smp-analyze');
  await page.waitForFunction(() => /BPM/.test(document.querySelector('#smp-report').textContent), null, { timeout: 30000 });
  const rep = await page.textContent('#smp-report');
  assert.match(rep, /sure|fairly sure|guess/); assert.match(rep, /Not measured/);
  const a = await page.evaluate(() => Sampler._state().analysis);
  assert(Math.abs(a.bpm - 92) <= 3 || Math.abs(a.bpmAlt - 92) <= 3, 'bpm ' + a.bpm + '/' + a.bpmAlt);
  ok('analysis: ' + a.bpm + ' BPM (' + a.bpmConf + '), key ' + a.key + ' (' + a.keyConf + '), guess ' + a.guess.style + '/' + a.guess.mood);

  // ---- inspired beat ----
  await page.click('#smp-inspire');
  await page.waitForFunction(() => /nothing is copied/.test(document.querySelector('#desc-note').textContent));
  const bpm = parseInt((await page.textContent('#beat-info')).match(/(\d+) BPM/)[1], 10);
  assert(Math.abs(bpm - 92) <= 3 || Math.abs(bpm - 184) <= 4, 'beat bpm ' + bpm);
  assert.equal(await page.getAttribute('#btn-play', 'aria-label'), 'Pause');
  if (a.keyConf >= .4) assert.match(await page.textContent('#beat-info'), new RegExp('key ' + a.key.split(' ')[0]));
  ok('"Make a beat like this": ' + (await page.textContent('#beat-info')));

  // ---- sample in a beat ----
  await page.click('#smp-use');
  await page.waitForFunction(() => GeshBeat.pattern().events.some(e => e.i === 'smp'));
  const chips = await page.$$eval('#part-chips button', bs => bs.map(x => x.textContent + ':' + x.className));
  assert(chips.some(c => /^Sample:.*on/.test(c)), chips.join());
  assert(chips.some(c => /^Chords:.*off/.test(c)) && chips.some(c => /^Melody:.*off/.test(c)), chips.join());
  assert(await page.isVisible('#vol-sample') || (await page.click('#mixer summary'), await page.isVisible('#vol-sample')));
  assert.equal(await page.getAttribute('#btn-play', 'aria-label'), 'Pause');
  assert.match(await page.textContent('#smp-use'), /Remove/);
  ok('"Use in beat": sample loop + our drums and bass; Sample has its own mixer slider');

  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#btn-wav')]);
  assert.match(dl.suggestedFilename(), /^gesh-.*-sample\.wav$/);
  const dlPath = await dl.path(); assert(fs.statSync(dlPath).size > 500000);
  ok('beat with sample exports: ' + dl.suggestedFilename());

  // ---- save beat (saves the sample too), reload, open ----
  await page.click('#btn-save-beat');
  await page.click('.tabs button[data-tab="saved"]');
  const badges = await page.$$eval('#saved-list .badge', bs => bs.map(x => x.textContent));
  assert(badges.includes('Beat') && badges.includes('Sample'), badges.join());
  ok('saving the beat also keeps its sample: Saved shows ' + badges.join(', '));
  await page.reload(); await page.click('.tabs button[data-tab="saved"]');
  await page.click('#saved-list .saved-item:has(.badge.beat) .open');
  await page.waitForFunction(() => GeshBeat.pattern() && GeshBeat.pattern().events.some(e => e.i === 'smp'), null, { timeout: 30000 });
  assert(await page.isVisible('#sample-card')); assert.equal(await page.textContent('#smp-name'), 'loop92.wav');
  ok('after reload the saved beat opens with its sample');

  await page.click('#btn-stop');
  await page.click('.tabs button[data-tab="saved"]');
  await page.click('#saved-list .saved-item:has(.badge.sample) .open');
  await page.waitForSelector('#sample-card:not([hidden])'); await idle();
  assert.equal(await page.textContent('#smp-name'), 'loop92.wav');
  ok('saved sample opens from Saved');

  const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#smp-export')]);
  assert.equal(dl2.suggestedFilename(), 'gesh-sample-loop92.wav');
  ok('sample exports as ' + dl2.suggestedFilename());

  // delete the sample: the file goes, and the beat says so when opened
  await page.click('.tabs button[data-tab="saved"]');
  await page.click('#saved-list .saved-item:has(.badge.sample) .del');
  assert.equal(await page.evaluate(() => Samples.list().then(l => l.length)), 0);
  await page.click('#saved-list .saved-item:has(.badge.beat) .open');
  await page.waitForFunction(() => /sample.*(deleted|gone)/i.test(document.querySelector('#desc-note').textContent), null, { timeout: 15000 });
  assert(!(await page.evaluate(() => GeshBeat.pattern().events.some(e => e.i === 'smp'))));
  ok('deleting a sample removes the file; its beat opens without it and says so');
  await page.click('#btn-stop');

  // ---- other file types ----
  let ff = true; try { cp.execSync('ffmpeg -version', { stdio: 'ignore' }); } catch (e) { ff = false; }
  if (ff) {
    for (const [ext, mime, args] of [['mp3', 'audio/mpeg', '-b:a 128k'], ['m4a', 'audio/mp4', '-c:a aac -b:a 128k'], ['ogg', 'audio/ogg', '-c:a libvorbis']]) {
      const out = path.join(tmp, 'loop92.' + ext);
      try { cp.execSync(`ffmpeg -y -loglevel error -i ${path.join(tmp, 'loop92.wav')} ${args} ${out}`); } catch (e) { console.log('  (ffmpeg could not make ' + ext + ')'); continue; }
      await choose('#act-import', { name: 'loop92.' + ext, mimeType: mime, buffer: fs.readFileSync(out) });
      await idle();
      const msg = await page.textContent('#smp-msg'), name = await page.textContent('#smp-name');
      if (name === 'loop92.' + ext && !msg.includes(CANT)) ok(ext.toUpperCase() + ' imports (' + (await lenOf()) + ' s)');
      else { assert(msg.includes(CANT), ext + ': ' + msg); if (ext === 'mp3') assert.fail('MP3 must decode'); ok(ext.toUpperCase() + ': this Chromium build cannot decode it; the app says: ' + CANT); }
    }
  } else console.log('  (no ffmpeg: MP3/M4A not tried)');

  await choose('#act-import', { name: 'junk.wav', mimeType: 'audio/wav', buffer: Buffer.from('not audio at all') });
  await idle(); assert.match(await page.textContent('#smp-msg'), new RegExp(CANT.replace(/\./g, '\\.')));
  ok('a broken file gets: ' + CANT);
  const big = path.join(tmp, 'big.wav'); fs.writeFileSync(big, Buffer.alloc(61 * 1024 * 1024));
  await choose('#act-import', big);
  await idle(); assert.match(await page.textContent('#smp-msg'), /too big/);
  ok('a 61 MB file is refused: ' + (await page.textContent('#smp-msg')));

  // compressed files decode to many times their size: over 20 MB is refused before decoding
  const bigMp3 = path.join(tmp, 'long-mix.mp3'); fs.writeFileSync(bigMp3, Buffer.alloc(21 * 1024 * 1024));
  await choose('#act-import', bigMp3);
  await idle(); assert.match(await page.textContent('#smp-msg'), /too big/);
  ok('a 21 MB MP3 is refused before decoding: ' + (await page.textContent('#smp-msg')));

  // pitch/stretch on a long sound would need too much memory: asks to cut first
  const sr = 44100, secs = 70, n = sr * secs, w = Buffer.alloc(44 + n * 2);
  w.write('RIFF', 0); w.writeUInt32LE(36 + n * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22);
  w.writeUInt32LE(sr, 24); w.writeUInt32LE(sr * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) w.writeInt16LE(Math.round(8000 * Math.sin(2 * Math.PI * 220 * i / sr)), 44 + i * 2);
  await choose('#act-import', { name: 'long.wav', mimeType: 'audio/wav', buffer: w });
  await page.waitForSelector('#sample-card:not([hidden])'); await idle();
  if (!(await page.isVisible('#e-pitch'))) await page.click('#smp-edit summary');
  await setRange('#e-pitch', 4); await idle();
  assert.match(await page.textContent('#smp-msg'), /under 60 seconds/);
  assert.equal(await page.evaluate(() => Sampler._state().edits.pitch), 0); assert.equal(await page.inputValue('#e-pitch'), '0');
  ok('pitch on a 70 s sound asks to cut it first: ' + (await page.textContent('#smp-msg')));

  // ---- Analyze song: opens the file and analyzes straight away ----
  await choose('#act-analyze', { name: 'ref.wav', mimeType: 'audio/wav', buffer: wav });
  await page.waitForFunction(() => /BPM/.test(document.querySelector('#smp-report').textContent), null, { timeout: 30000 });
  assert.equal(await page.textContent('#smp-name'), 'ref.wav');
  ok('"Analyze song" opens and analyzes in one go');

  assert.deepEqual(errors, []); ok('no page errors');
  await b.close(); server.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(pass + ' checks passed');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
