// node studio/tests/ui.test.js — the whole app on a simulated iPhone 15 (Chromium + Playwright).
// Google and Groq are faked: no real AI is called. Serves the studio folder on a local port.
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown' };
let dataHits = 0;
const server = http.createServer((req, res) => {
  if (/\/data\/\w+\.json/.test(req.url)) dataHits++;
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const SHOT = process.env.SHOTS || '';
const answer = { kind: 'common word', meaning: 'The time when it is dark.', translation: 'нощ', vibe: ['moody', 'quiet'], vibe_note: 'calm and dark',
  topics: ['sleep'], synonyms: ['nighttime', 'evening-ish'], words: [{ word: 'moonlight', note: 'light of the moon' }], rhymes: ['light', 'flight-x'],
  phrases: ['night owl', 'night and day'], sentences: ['The night was cold.'], how_to_use: ['Use it for mood.'] };
function sse(obj, parts) {
  const t = JSON.stringify(obj), n = Math.ceil(t.length / parts); let out = '';
  for (let i = 0; i < t.length; i += n) out += 'data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: t.slice(i, i + n) }] } }] }) + '\r\n\r\n';
  return out;
}

function shown(page, q, re) {
  return page.waitForFunction(([q, src]) => { const r = document.querySelector('#result'), h = r.querySelector('h2');
    return h && h.textContent.toLowerCase() === q.toLowerCase() && new RegExp(src).test(r.textContent); }, [q, re.source]);
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const URL0 = 'http://localhost:' + server.address().port + '/';
  const b = await chromium.launch();
  let pass = 0; const ok = (m) => { pass++; console.log('  ok', m); };

  // ---------- 1. app with Service Worker: dictionary keeps working with no internet ----------
  {
    const ctx = await b.newContext({ ...devices['iPhone 15'] });
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL0);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); // now the SW controls the page
    await page.click('#btn-settings'); await page.click('#btn-dict');
    await page.waitForFunction(() => /works offline/.test(document.querySelector('#dict-status').textContent), null, { timeout: 30000 });
    ok('dictionary saved on the phone: ' + await page.textContent('#dict-status'));
    await page.click('#btn-close-settings');
    const hits = dataHits;
    await page.reload(); await page.fill('#q', 'dream'); await page.click('#btn-go');
    await shown(page, 'dream', /Rhymes/); await page.waitForTimeout(3000);
    assert.equal(dataHits, hits, 'dictionary downloaded again');
    ok('next launch uses the saved dictionary (no new download)');
    await ctx.setOffline(true);
    await page.reload();
    assert.match(await page.textContent('#mode-note'), /No internet right now/);
    await page.fill('#q', 'night'); await page.click('#btn-go');
    await page.waitForSelector('#result .src.dict');
    await page.waitForFunction(() => /Rhymes/.test(document.querySelector('#result').textContent));
    let txt = await page.textContent('#result');
    assert.match(txt, /Meanings/); assert.match(txt, /light/); assert(!/AI ·/.test(txt), 'no AI offline');
    ok('no internet + reload: app opens, "night" gives meanings and rhymes from the phone');
    await page.fill('#q', 'любов'); await page.click('#btn-go');
    await page.waitForFunction(() => { const r = document.querySelector('#result'); return /любов/.test(r.querySelector('h2').textContent) && /Rhymes/.test(r.textContent); });
    txt = await page.textContent('#result'); assert.match(txt, /обич/); assert.match(txt, /нов/);
    ok('no internet: "любов" gives Bulgarian synonyms and rhymes');
    if (SHOT) await page.screenshot({ path: SHOT + '/offline-bg.png', fullPage: true });
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // ---------- 2. online with fake AI, migration, saving, beats ----------
  const ctx = await b.newContext({ ...devices['iPhone 15'], serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errors = []; let aiCalls = 0, failNext = false;
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route('https://generativelanguage.googleapis.com/**', async route => {
    const url = route.request().url();
    assert(!url.includes('key='), 'key must not be in the URL');
    if (url.includes('/models?')) return route.fulfill({ json: { models: ['gemini-flash-latest', 'gemini-9-flash', 'gemma-5-27b-it'].map(n => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) } });
    aiCalls++;
    if (failNext) { failNext = false; return route.abort('failed'); }
    return route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: sse(answer, 5) });
  });
  await page.route('https://api.groq.com/**', r => r.abort('failed'));
  // old Word Lab data from before the update
  await page.goto(URL0);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('wl.saved', JSON.stringify([{ id: 'a1', q: 'dream', lang: 'en', t: 1, result: { kind: '', meaning: 'old meaning', translation: 'мечта', vibe: ['soft'], vibe_note: '', topics: [], synonyms: [], words: [], rhymes: [], phrases: ['old phrase'], sentences: [], how_to_use: [] } }]));
    localStorage.setItem('wl.beats', JSON.stringify([{ id: 'b1', style: 'lofi', mood: 'sad', bpm: 80, seed: 777, mutes: {}, key: 'A minor', t: 2 }]));
  });
  await page.reload();
  assert.equal(await page.textContent('#saved-count'), '(2)');
  await page.click('.tabs button[data-tab=saved]');
  let saved = await page.textContent('#saved-list'); assert.match(saved, /dream/); assert.match(saved, /Lo-fi/);
  ok('old saved word and beat moved into the new Saved list');
  await page.click('#saved-list .saved-item:first-child .open');
  await page.waitForFunction(() => /old phrase/.test(document.querySelector('#result').textContent));
  ok('opening an old saved word shows its saved answer');

  // online, no key: dictionary + "add key"
  assert.match(await page.textContent('#mode-note'), /AI after you add a free key/);
  await page.fill('#q', 'night'); await page.click('#btn-go');
  await shown(page, 'night', /Rhymes/);
  assert.match(await page.textContent('#result'), /add your free Google key/);
  assert.equal(aiCalls, 0); ok('online without a key: dictionary only, asks for a key');

  // add key -> AI streams in
  await page.click('#btn-settings'); await page.fill('#key', 'AIzaTEST'); await page.click('#btn-save-key');
  await page.waitForSelector('#settings', { state: 'hidden' });
  await page.waitForFunction(() => /AI · gemini-flash-latest/.test(document.querySelector('#result').textContent));
  let txt = await page.textContent('#result');
  assert.match(txt, /From the dictionary/); assert.match(txt, /night owl/); assert.match(txt, /moonlight/);
  assert(!/More synonyms[^]*\bnight\b,/.test(txt));
  ok('key saved; "night" shows dictionary + AI (meaning, phrases, related ideas)');
  if (SHOT) await page.screenshot({ path: SHOT + '/online.png', fullPage: true });

  // cache: same word again -> earlier answer, labelled, no new call
  const before = aiCalls;
  await page.fill('#q', 'Night'); await page.click('#btn-go');
  await shown(page, 'Night', /Earlier AI answer/);
  assert.equal(aiCalls, before); ok('repeat search uses the earlier answer and says so');

  // AI fails -> dictionary still shown + error with Try again
  failNext = true;
  await page.fill('#q', 'stone'); await page.click('#btn-go');
  await page.waitForFunction(() => { const r = document.querySelector('#result'); return /stone/.test(r.querySelector('h2').textContent) && (r.querySelector('.status.error') || /AI · gemini/.test(r.textContent)); });
  txt = await page.textContent('#result');
  assert.match(txt, /From the dictionary/);
  ok('one failed AI call: ' + (/AI · /.test(txt) ? 'moved to the next model' : 'shows error, dictionary still there'));

  // offline mode switch: no AI calls
  await page.click('#mode-seg button[data-mode=offline]');
  assert.match(await page.textContent('#mode-note'), /Offline: dictionary only/);
  const n0 = aiCalls;
  await page.fill('#q', 'river'); await page.click('#btn-go');
  await page.waitForFunction(() => { const r = document.querySelector('#result'); return /river/.test(r.querySelector('h2').textContent) && /Meanings/.test(r.textContent); });
  assert.equal(aiCalls, n0); assert.match(await page.textContent('#result'), /Switch to Online/);
  ok('Offline mode: dictionary only, no AI call');
  await page.click('#mode-seg button[data-mode=online]');
  await shown(page, 'river', /AI · gemini/);
  ok('switching back to Online fetches the AI part');

  // more like this
  await page.click('#btn-more'); await page.waitForSelector('#toast:not([hidden])');
  ok('More like this: ' + await page.textContent('#toast'));

  // save word + a phrase, reload, still there
  await page.click('#btn-star');
  await page.click('#result .lines li:first-child .mini-star');
  await page.reload();
  assert.equal(await page.getAttribute('#mode-seg button[data-mode=online]', 'aria-checked'), 'true');
  await page.click('.tabs button[data-tab=saved]');
  saved = await page.textContent('#saved-list'); assert.match(saved, /river/); assert.match(saved, /Phrase/);
  ok('saved word and phrase survive a reload; mode remembered');

  // beats: play / pause / play / stop, parts, save, export
  await page.click('.tabs button[data-tab=beats]');
  await page.click('#btn-play'); await page.waitForTimeout(500);
  assert.equal(await page.getAttribute('#btn-play', 'aria-label'), 'Pause');
  await page.click('#btn-play'); assert.equal(await page.getAttribute('#btn-play', 'aria-label'), 'Play');
  await page.click('#btn-play'); await page.waitForTimeout(300);
  await page.click('#part-chips >> text=Perc'); await page.click('#part-chips >> text=Chords');
  await page.click('#btn-stop'); assert.equal(await page.getAttribute('#btn-play', 'aria-label'), 'Play');
  ok('beats: play, pause, resume, mute parts, stop');
  await page.click('#btn-save-beat'); assert.match(await page.textContent('#btn-save-beat'), /Saved/);
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#btn-wav')]);
  assert.match(dl.suggestedFilename(), /^gesh-.*\.wav$/); ok('beat saved; export gives ' + dl.suggestedFilename());

  // describe a beat
  await page.fill('#beat-desc', 'Dr. Dre type beat'); await page.click('#btn-desc');
  await page.waitForFunction(() => /G-Funk/.test(document.querySelector('#beat-info').textContent));
  assert.match(await page.textContent('#desc-note'), /Dr\. Dre/);
  assert.match(await page.textContent('#mood-chips'), /Classic West Coast/);
  assert.match(await page.textContent('#mood-chips .opt.on'), /Classic West Coast/);
  ok('describe "Dr. Dre type beat" → ' + (await page.textContent('#beat-info')).split(' · ').slice(0, 3).join(' · '));
  // nothing recognizable: says so, beat unchanged
  const infoBefore = await page.textContent('#beat-info');
  await page.fill('#beat-desc', 'asdf qwerty'); await page.click('#btn-desc');
  await page.waitForFunction(() => /Couldn't tell/.test(document.querySelector('#desc-note').textContent), null, { timeout: 20000 });
  assert.equal(await page.textContent('#beat-info'), infoBefore);
  ok('describe gibberish: "' + (await page.textContent('#desc-note')).trim() + '"');
  // style switch keeps a valid mood
  await page.click('#style-chips >> text=Trap'); await page.click('#mood-chips >> text=Sad');
  await page.click('#style-chips >> text=Old School');
  assert.match(await page.textContent('#mood-chips .opt.on'), /Soulful/);
  ok('switching Trap/Sad → Old School picks its first mood (Soulful)');
  // song form + section label
  await page.click('#form-seg button[data-form=song]');
  assert.equal(await page.getAttribute('#form-seg button[data-form=song]', 'aria-checked'), 'true');
  await page.click('#btn-play');
  await page.waitForFunction(() => /Intro/.test(document.querySelector('#beat-section').textContent));
  ok('Song form plays and shows the section: ' + await page.textContent('#beat-section'));
  // mixer
  await page.click('#mixer summary');
  await page.$eval('#vol-drums', e => { e.value = 30; e.dispatchEvent(new Event('input')); });
  await page.click('#btn-play'); // pause
  await page.click('#btn-save-beat');
  const savedBeat = await page.evaluate(() => JSON.parse(localStorage.getItem('gs.library')).find(x => x.type === 'beat' && x.style === 'oldschool'));
  assert.equal(savedBeat.form, 'song'); assert.equal(savedBeat.vol.drums, 0.3);
  ok('mixer volume and Song form are saved with the beat');
  const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#btn-wav')]);
  assert.match(dl2.suggestedFilename(), /^gesh-oldschool-soulful-song-\d+bpm-.*\.wav$/); ok('song export: ' + dl2.suggestedFilename());
  // an old saved beat (no form, no volumes) opens as Loop
  await page.click('.tabs button[data-tab=saved]');
  await page.click('#saved-list .saved-item:has-text("Lo-fi") .open');
  await page.waitForFunction(() => /Lo-fi/.test(document.querySelector('#beat-info').textContent));
  assert.equal(await page.getAttribute('#form-seg button[data-form=loop]', 'aria-checked'), 'true');
  await page.click('#btn-stop');
  ok('old saved Lo-fi beat opens as Loop');
  if (SHOT) await page.screenshot({ path: SHOT + '/beats.png', fullPage: true });

  assert.deepEqual(errors, []);
  console.log(pass + ' checks passed');
  await b.close(); server.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
