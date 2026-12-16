// node studio/tests/remake-ui.test.js — the Remake card: song file -> progress -> what was heard -> play, fixes, sounds from
// the song, export, save + reopen; remake by name with a fake AI ("AI guess"); bad AI answer; offline
// (simulated iPhone 15 in Chromium; the test song is made by our own beat engine with the real 808 kit)
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const enc = s => 'data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: s }] } }] }) + '\r\n\r\n';
const row = on => Array.from({ length: 16 }, (_, i) => on.includes(i) ? 1 : 0);

(async () => {
  await new Promise(r => server.listen(0, r));
  const URL0 = 'http://localhost:' + server.address().port + '/';
  const b = await chromium.launch();
  let pass = 0; const ok = (m) => { pass++; console.log('  ok', m); };
  const ctx = await b.newContext({ ...devices['iPhone 15'], acceptDownloads: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  let answer = '';
  await page.route('https://generativelanguage.googleapis.com/**', route => {
    const url = route.request().url();
    if (url.includes('/models?')) return route.fulfill({ json: { models: [{ name: 'models/gemini-9-flash', supportedGenerationMethods: ['generateContent'] }] } });
    return route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: enc(answer) });
  });
  await page.route('https://api.groq.com/**', r => r.abort('failed'));
  await page.goto(URL0);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('wl.key', JSON.stringify('TESTKEY')); localStorage.setItem('gs.mode', JSON.stringify('online')); });
  await page.reload();
  await page.click('.tabs button[data-tab="beats"]');
  assert(await page.isVisible('#act-remake'));
  ok('Beats has "Remake a song"');

  // the test song: 8 bars of our own trap with the real 808 kit and piano
  const b64 = await page.evaluate(async () => {
    const S = await Sounds.load('808', 'piano');
    const P = BeatEngine.withSounds(BeatEngine.generate({ style: 'trap', mood: BeatEngine.STYLES.trap.moods[0], seed: 3, form: 'loop' }), S);
    window.__truth = { bpm: P.bpm, bars: P.len / 16 };
    const blob = (await BeatEngine.renderWav(P, { perc: true }, 1)).blob, u = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s);
  });
  const wav = { name: 'my song.wav', mimeType: 'audio/wav', buffer: Buffer.from(b64, 'base64') };
  const truth = await page.evaluate(() => window.__truth);

  // Cancel while listening
  await page.setInputFiles('#file-remake', wav);
  await page.waitForSelector('#rm-progress:not([hidden])');
  await page.waitForFunction(() => /Listening/.test(document.querySelector('#rm-step').textContent));
  await page.click('#rm-cancel');
  await page.waitForFunction(() => /Stopped/.test(document.querySelector('#rm-msg').textContent), null, { timeout: 60000 });
  assert(await page.isHidden('#rm-body')); assert(await page.isHidden('#rm-progress'));
  ok('Cancel stops the listening and says so');

  // the whole thing
  const t0 = Date.now();
  await page.setInputFiles('#file-remake', wav);
  await page.waitForSelector('#rm-progress:not([hidden])');
  let sawMid = false;
  for (let i = 0; i < 600; i++) {
    const s = await page.evaluate(() => ({ v: +document.querySelector('#rm-bar').value, body: !document.querySelector('#rm-body').hidden, msg: document.querySelector('#rm-msg').textContent }));
    if (s.v > .3 && s.v < .95) sawMid = true;
    if (s.body || s.msg) break;
    await page.waitForTimeout(500);
  }
  assert.equal(await page.textContent('#rm-msg'), '', 'no error');
  assert(sawMid, 'progress moved');
  const heard = await page.textContent('#rm-heard');
  const hb = +(heard.match(/Tempo\s*([\d.]+) BPM/) || [])[1]; assert(Math.abs(hb - truth.bpm) <= 1, 'tempo ' + hb + ' vs ' + truth.bpm);
  assert.match(heard, /Key/); assert.match(heard, new RegExp(truth.bars + ' bars'));
  assert.match(heard, /not an exact copy/);
  assert(!/1:1/.test(await page.textContent('#remake-card')));
  ok('song file -> progress -> heard: ' + heard.replace(/\s+/g, ' ').slice(0, 160) + '… (' + Math.round((Date.now() - t0) / 1000) + ' s)');

  // play, parts
  await page.click('#rm-play');
  assert(await page.evaluate(() => RemakeUI._state().playing), 'plays');
  await page.click('#rm-parts button:first-child');
  assert.match(await page.getAttribute('#rm-parts button:first-child', 'class'), /off/);
  await page.click('#rm-parts button:first-child');
  ok('Play works; parts turn on and off');

  // starting the main beat stops the remake
  await page.click('#btn-play');
  assert(!(await page.evaluate(() => RemakeUI._state().playing)), 'remake stopped when the beat plays');
  await page.click('#btn-play');
  ok('only one thing plays at a time');

  // fixes
  const bpm0 = await page.evaluate(() => RemakeUI._state().bpm);
  await page.click('#rm-d2'); assert.equal(await page.evaluate(() => RemakeUI._state().bpm), Math.round(bpm0 / 2 * 10) / 10);
  await page.click('#rm-x2'); assert.equal(await page.evaluate(() => RemakeUI._state().bpm), bpm0);
  await page.click('#rm-x2'); assert.equal(await page.evaluate(() => RemakeUI._state().bpm), bpm0, 'over 200 BPM is refused');
  await page.click('#rm-half'); assert.equal(await page.evaluate(() => RemakeUI._state().bpm), bpm0);
  await page.click('#rm-half');
  ok('fixes: tempo ×2, ÷2, move beat by half');

  // producer effects: in the remake card and in the beat maker (kept after a reload)
  await page.click('#rm-fx2 button[data-fx="pump"]');
  assert(await page.evaluate(() => RemakeUI._state().pattern.fx2.pump === true));
  assert.equal(await page.getAttribute('#rm-fx2 button[data-fx="pump"]', 'aria-pressed'), 'true');
  await page.click('#fx2-chips button[data-fx="vinyl"]');
  assert(await page.evaluate(() => GeshBeat.pattern().fx2.vinyl === true && !GeshBeat.pattern().fx2.pump));
  ok('effects: Pump on the remake, Vinyl on the beat maker, each on its own');

  // sounds from the song
  assert(await page.isVisible('#rm-own-row'));
  await page.check('#rm-own');
  const own = await page.evaluate(() => { const s = RemakeUI._state(); return { kick: s.pattern.sounds.drums.kick === s.hits.kick, snare: s.pattern.sounds.drums.snare === s.hits.snare, kit: s.pattern.sounds.kit }; });
  assert(own.kick && own.snare && own.kit === 'song', JSON.stringify(own));
  ok('"Sounds from the song" plays the kick and snare cut from the file');

  // export
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.click('#rm-wav')]);
  assert.match(dl.suggestedFilename(), /^gesh-remake-my-song-\d+bpm\.wav$/);
  ok('Export audio downloads ' + dl.suggestedFilename());

  // save -> reload -> open from Saved
  await page.click('#rm-save');
  await page.waitForFunction(() => /Saved/.test(document.querySelector('#rm-save').textContent));
  await page.reload();
  await page.click('.tabs button[data-tab="saved"]');
  const item = page.locator('#saved-list .saved-item', { hasText: 'my song' });
  assert.match(await item.textContent(), /Remake/);
  await page.click('.tabs button[data-tab="beats"]');
  assert.equal(await page.getAttribute('#fx2-chips button[data-fx="vinyl"]', 'aria-pressed'), 'true', 'beat maker effect kept after reload');
  await page.click('.tabs button[data-tab="saved"]');
  await item.locator('.open').click();
  await page.waitForFunction(() => window.RemakeUI && RemakeUI._state().playing, null, { timeout: 30000 });
  const re = await page.evaluate(() => { const s = RemakeUI._state(); return { own: s.own, kit: s.pattern.sounds && s.pattern.sounds.kit, fixes: document.querySelector('#rm-fixes').hidden, pump: !!s.pattern.fx2.pump }; });
  assert(re.own && re.kit === 'song' && re.fixes && re.pump, JSON.stringify(re));
  await page.click('#rm-stop');
  ok('saved remake opens after a reload and plays (with its cut sounds and effects)');

  // by name, fake AI
  answer = JSON.stringify({ bpm: 95, key: 'A minor', kick: row([0, 7, 10]), snare: row([4, 12]), hat: row([0, 2, 4, 6, 8, 10, 12, 14]),
    bass: [{ s: 0, n: 33, d: 6 }, { s: 16, n: 36, d: 8 }], chords: [{ s: 0, notes: [57, 60, 64], d: 16 }], fx: ['vinyl'], note: 'From the artist\'s usual sound' });
  await page.click('.tabs button[data-tab="beats"]');
  await page.fill('#rm-name', 'Some Artist - Some Song'); await page.click('#btn-rm-name');
  await page.waitForFunction(() => /AI guess/.test(document.querySelector('#rm-heard').textContent));
  const ai = await page.evaluate(() => { const s = RemakeUI._state(); return { len: s.pattern.len, ai: s.ai, bpm: s.bpm, kicks: s.pattern.events.filter(e => e.i === 'kick').length, bass: s.pattern.events.filter(e => e.i === 'bass').length, fixes: document.querySelector('#rm-fixes').hidden }; });
  assert.deepEqual(ai, { len: 128, ai: true, bpm: 95, kicks: 24, bass: 8, fixes: true });
  assert.match(await page.textContent('#rm-heard'), /Not heard from the song/);
  await page.click('#rm-stop');
  ok('by name: 8-bar loop labelled "AI guess", not heard from the song');

  answer = 'sorry, I cannot help with that';
  await page.evaluate(() => AI._resetCooldown && AI._resetCooldown());
  await page.fill('#rm-name', 'Another Song'); await page.click('#btn-rm-name');
  await page.waitForFunction(() => /couldn't make a beat recipe/.test(document.querySelector('#rm-name-note').textContent));
  ok('a broken AI answer gives a friendly note');

  // offline: by name is off and says why
  await ctx.setOffline(true);
  await page.waitForFunction(() => document.querySelector('#btn-rm-name').disabled);
  assert.match(await page.textContent('#rm-name-note'), /needs internet/);
  await ctx.setOffline(false);
  await page.waitForFunction(() => !document.querySelector('#btn-rm-name').disabled);
  ok('offline: remake by name is turned off with a note');

  assert.deepEqual(errors, []);
  await b.close(); server.close();
  console.log('remake ui ok (' + pass + ' checks)');
})().catch(e => { console.error(e); process.exit(1); });
