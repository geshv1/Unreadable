// node studio/tests/kit.test.js — choosing real sounds in the beat maker, My kit, offline behaviour (iPhone 15, Chromium).
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown' };
let soundHits = 0;
const server = http.createServer((req, res) => {
  if (/\/sounds\//.test(req.url)) soundHits++;
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
// a short decaying 60 Hz "kick" as a WAV file: My kit's kick
function wav(file, sec, f0) {
  const sr = 44100, n = Math.round(sec * sr), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(2 * Math.PI * f0 * i / sr) * Math.exp(-i / sr * 6) * 30000), 44 + i * 2);
  fs.writeFileSync(file, b);
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const URL0 = 'http://localhost:' + server.address().port + '/';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-')); const KICK = path.join(tmp, 'my-kick.wav'); wav(KICK, .7, 60);
  const b = await chromium.launch();
  let pass = 0; const ok = m => { pass++; console.log('  ok', m); };
  const snd = page => page.evaluate(() => GeshBeat.sounds());
  const loaded = (page, kit) => page.waitForFunction(k => { const s = GeshBeat.sounds(); return s.kit === k && s.loaded; }, kit, { timeout: 20000 });

  // ---------- A. online, no service worker ----------
  {
    const ctx = await b.newContext({ ...devices['iPhone 15'], serviceWorkers: 'block' });
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL0); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.click('.tabs button[data-tab=beats]');
    await page.click('#style-chips .opt:has-text("Trap")');
    assert.equal(await page.getAttribute('#sound-seg button[data-kit="808"]', 'aria-checked'), 'true');
    await loaded(page, '808');
    ok('Trap uses the real 808 kit by default');
    await page.click('#style-chips .opt:has-text("House")');
    await loaded(page, '909'); ok('House uses the 909 kit by default');
    await page.click('#style-chips .opt:has-text("Trap")'); await loaded(page, '808');

    await page.click('#btn-play');
    await page.waitForFunction(() => GeshBeat.playing());
    await page.click('#sound-seg button[data-kit="909"]');
    await loaded(page, '909');
    assert(await page.evaluate(() => GeshBeat.playing()), 'still playing after switching kit');
    assert.equal(await page.evaluate(() => GeshBeat.playerSounds()), '909');
    ok('switching kit while playing: keeps playing, next notes use the 909');
    // a style change keeps a kit the user picked
    await page.click('#style-chips .opt:has-text("Boom bap")');
    assert.equal((await snd(page)).kit, '909'); ok('a kit you picked stays when you change style');

    await page.selectOption('#inst-sel', 'strings');
    await page.waitForFunction(() => { const s = GeshBeat.sounds(); return s.inst === 'strings' && s.loaded; });
    ok('instrument: real strings for chords and melody');

    await page.click('#sound-seg button[data-kit="synth"]');
    await page.waitForFunction(() => GeshBeat.sounds().kit === 'synth' && GeshBeat.playerSounds() === 'synth');
    ok('Synth: back to the made-in-phone sounds');

    // My kit
    await page.click('#sound-seg button[data-kit="mine"]');
    assert(await page.isVisible('#kit-card'));
    await page.setInputFiles('#kit-card .kit-slot[data-slot="kick"] input[type=file]', KICK);
    await page.waitForFunction(() => /my-kick/.test(document.querySelector('#kit-card .kit-slot[data-slot="kick"]').textContent));
    await loaded(page, 'mine');
    const kd = await page.evaluate(() => GeshBeat.kitSound('kick').duration);
    assert(kd > .6 && kd < .75, 'my kick in the beat: ' + kd);
    ok('My kit: your kick file plays in the beat');
    await page.click('#btn-save-beat');
    await page.reload(); await page.click('.tabs button[data-tab=beats]');
    assert.equal(await page.getAttribute('#sound-seg button[data-kit="mine"]', 'aria-checked'), 'true');
    await page.waitForFunction(() => /my-kick/.test(document.querySelector('#kit-card .kit-slot[data-slot="kick"]').textContent));
    await loaded(page, 'mine');
    assert(Math.abs(await page.evaluate(() => GeshBeat.kitSound('kick').duration) - kd) < .01);
    ok('My kit is still there after closing the app');
    // saved beat keeps its kit and instrument
    await page.click('#sound-seg button[data-kit="707"]'); await loaded(page, '707');
    await page.click('.tabs button[data-tab=saved]');
    await page.click('#saved-list .saved-item:first-child .open');
    await loaded(page, 'mine');
    assert.equal((await snd(page)).inst, 'strings');
    ok('a saved beat opens with its own kit and instrument');
    await page.click('#kit-card .kit-slot[data-slot="kick"] .kit-clear');
    await page.waitForFunction(() => !/my-kick/.test(document.querySelector('#kit-card .kit-slot[data-slot="kick"]').textContent));
    ok('My kit: a sound can be removed');
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // ---------- B. no internet before the sounds were ever downloaded ----------
  {
    const ctx = await b.newContext({ ...devices['iPhone 15'], serviceWorkers: 'block' });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route('**/sounds/**', r => r.abort('internetdisconnected'));
    await page.goto(URL0); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.click('.tabs button[data-tab=beats]');
    await ctx.setOffline(true);
    await page.click('#sound-seg button[data-kit="808"]');
    await page.click('#btn-play');
    await page.waitForFunction(() => /one download/.test(document.querySelector('#sound-note').textContent));
    assert(await page.evaluate(() => GeshBeat.playing())); assert.equal((await snd(page)).loaded, false);
    ok('no internet, sounds never downloaded: plays synth and says so');
    await page.unroute('**/sounds/**'); await ctx.setOffline(false);
    await page.click('#sound-seg button[data-kit="808"]');
    await loaded(page, '808'); assert.equal(await page.textContent('#sound-note'), '');
    ok('back online: tapping the kit downloads it');
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // ---------- C. with the service worker: sounds work offline after the first time ----------
  {
    const ctx = await b.newContext({ ...devices['iPhone 15'] });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL0); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload();
    await page.click('.tabs button[data-tab=beats]'); await page.click('#style-chips .opt:has-text("Trap")');
    await loaded(page, '808');
    const hits = soundHits;
    await ctx.setOffline(true); await page.reload();
    await page.click('.tabs button[data-tab=beats]');
    await loaded(page, '808');
    assert.equal(soundHits, hits, 'no new downloads');
    ok('offline: the 808 kit loads from the phone');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  await b.close(); server.close();
  console.log('kit ok (' + pass + ' checks)');
})().catch(e => { console.error(e); process.exit(1); });
