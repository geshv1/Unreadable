// node studio/tests/textscan.test.js — Words tab, Text mode: paste a long text, pick a sense, get key words.
// Google is faked: no real AI is called. Runs on a simulated iPhone 15 (Chromium + Playwright).
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const SHOT = process.env.SHOTS || '';
function sse(obj, parts) {
  const t = JSON.stringify(obj), n = Math.ceil(t.length / parts); let out = '';
  for (let i = 0; i < t.length; i += n) out += 'data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: t.slice(i, i + n) }] } }] }) + '\r\n\r\n';
  return out;
}
const TEXT = 'Chains on my wrists, a crown made of night.\nThe night keeps the chains warm while the city sleeps.\nI carry the crown through smoke and rain, <b>no</b> tags here.';
const scanAnswer = { mood: 'Heavy, proud and cold.', themes: ['power', 'captivity', 'darkness'],
  keywords: [{ word: 'Chains', why: 'being held down by the past' }, { word: 'crown,', why: 'pride you carry anyway' },
             { word: 'dragon', why: 'not in the text' }, { word: 'night', why: 'the dark you live in' }] };
const wordAnswer = { kind: 'noun', meaning: 'Linked metal rings.', translation: 'вериги', vibe: ['heavy'], vibe_note: '', topics: [], synonyms: ['shackles'],
  words: [], rhymes: ['pains'], phrases: ['break the chains'], sentences: [], how_to_use: [] };

(async () => {
  await new Promise(r => server.listen(0, r));
  const URL0 = 'http://localhost:' + server.address().port + '/';
  const b = await chromium.launch();
  let pass = 0; const ok = (m) => { pass++; console.log('  ok', m); };
  const ctx = await b.newContext({ ...devices['iPhone 15'], serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  let scanBodies = [], failScan = false;
  await page.route('https://generativelanguage.googleapis.com/**', async route => {
    const url = route.request().url();
    if (url.includes('/models?')) return route.fulfill({ json: { models: ['gemini-flash-latest'].map(n => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) } });
    const body = route.request().postData() || '';
    if (body.includes('Sense they are looking for')) {
      scanBodies.push(body);
      if (failScan) return route.fulfill({ status: 429, json: { error: { code: 429, message: 'Quota exceeded', status: 'RESOURCE_EXHAUSTED' } } });
      return route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: sse(scanAnswer, 4) });
    }
    return route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: sse(wordAnswer, 3) });
  });
  await page.route('https://api.groq.com/**', r => r.abort('failed'));

  await page.goto(URL0);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('wl.key', JSON.stringify('AIzaTEST')); });
  await page.reload();

  // switch to Text, paste, Scan -> sense chips
  await page.click('#kind-seg button[data-kind=text]');
  assert(await page.isHidden('#search-form'), 'word box hidden in Text mode');
  assert(await page.isVisible('#text-pane'));
  assert.equal(await page.getAttribute('#long', 'maxlength'), '5000');
  await page.fill('#long', TEXT);
  assert.match(await page.textContent('#long-count'), new RegExp(TEXT.length + ' / 5000'));
  await page.click('#btn-scan');
  await page.waitForSelector('#scan-out .sense');
  assert.equal(await page.locator('#scan-out .sense').count(), 8);
  assert.equal(scanBodies.length, 0, 'no AI call before a sense is chosen');
  ok('Text mode: paste, Scan -> 8 sense chips, nothing sent yet');

  // pick Dark & symbolic
  await page.click('#scan-out .sense:has-text("Dark & symbolic")');
  await page.waitForSelector('#scan-text mark.kw');
  assert.equal(scanBodies.length, 1); assert(scanBodies[0].includes('Dark & symbolic'), 'sense sent');
  const marks = await page.$$eval('#scan-text mark.kw', ms => ms.map(m => m.textContent));
  assert.deepEqual(marks, ['Chains', 'crown', 'night', 'night', 'chains', 'crown']);
  assert.equal(await page.textContent('#scan-text'), TEXT, 'whole text shown as written');
  assert.equal(await page.locator('#scan-text b').count(), 0, 'text never rendered as HTML');
  const list = await page.textContent('#scan-list');
  assert.match(list, /chains/); assert.match(list, /pride you carry anyway/); assert(!/dragon/.test(list + await page.textContent('#scan-out')), 'invented word not shown');
  assert.match(await page.textContent('#scan-mood'), /Heavy, proud and cold/); assert.match(await page.textContent('#scan-mood'), /captivity/);
  ok('Dark & symbolic: key words marked in the text, list with why, mood; invented word dropped');
  if (SHOT) await page.screenshot({ path: SHOT + '/scan.png', fullPage: true });

  // tap a key word -> word card; Back -> the text with marks
  await page.click('#scan-list .kw-row:first-child button');
  await page.waitForFunction(() => { const r = document.querySelector('#result'); return r && r.offsetParent && /chains/i.test((r.querySelector('h2') || {}).textContent || '') && /break the chains/.test(r.textContent); });
  assert(await page.isVisible('#back-text')); assert(await page.isHidden('#text-pane'));
  ok('tap a key word -> the normal word card with AI');
  await page.click('#result button.chip:has-text("shackles")');
  await page.waitForFunction(() => /shackles/.test((document.querySelector('#result h2') || {}).textContent || ''));
  assert(await page.isVisible('#back-text'), 'Back stays while exploring');
  ok('tap a synonym in the card: Back to your text is still there');
  await page.click('#back-text');
  await page.waitForSelector('#scan-text mark.kw', { state: 'visible' });
  assert.equal(await page.inputValue('#long'), TEXT);
  assert.equal(await page.locator('#scan-text mark.kw').count(), 6);
  ok('Back to your text: text and marks still there');

  // Word <-> Text keeps each side
  await page.click('#kind-seg button[data-kind=word]');
  assert.equal(await page.inputValue('#q'), 'shackles');
  await page.click('#kind-seg button[data-kind=text]');
  assert.equal(await page.locator('#scan-text mark.kw').count(), 6);
  ok('switching Word / Text keeps both');

  // Your own sense
  await page.click('#scan-out .sense:has-text("Your own")');
  await page.fill('#sense-own', 'cold winter'); await page.click('#btn-sense');
  await page.waitForFunction(() => document.querySelectorAll('#scan-text mark.kw').length > 0 && !document.querySelector('#scan-out .spinner'));
  assert.equal(scanBodies.length, 2); assert(scanBodies[1].includes('cold winter'));
  ok('Your own… "cold winter" is sent as the sense');

  // save -> Saved "Text" -> reload -> open
  await page.click('#btn-save-scan');
  assert.match(await page.textContent('#btn-save-scan'), /★/);
  await page.reload();
  await page.click('.tabs button[data-tab=saved]');
  const saved = await page.textContent('#saved-list');
  assert.match(saved, /Text/); assert.match(saved, /Chains on my wrists/);
  await page.click('#saved-list .saved-item:first-child .open');
  await page.waitForSelector('#scan-text mark.kw', { state: 'visible' });
  assert.equal(await page.locator('#scan-text mark.kw').count(), 6);
  assert.equal(await page.inputValue('#long'), TEXT);
  assert.equal(scanBodies.length, 2, 'opening a saved scan needs no AI');
  ok('saved as "Text"; after reload it opens with the marks, no new AI call');

  // AI error -> offline list + reason
  failScan = true;
  await page.click('#scan-out .sense:has-text("Love / pain")');
  await page.waitForFunction(() => /didn't answer/.test(document.querySelector('#scan-out').textContent) && document.querySelectorAll('#scan-list .kw-row').length > 0);
  const out = await page.textContent('#scan-out');
  assert.match(out, /limit/i, 'reason shown'); assert.match(await page.textContent('#scan-list'), /chains/);
  ok('AI error: strongest words shown with the reason');
  failScan = false;

  // Offline mode: no request, keywords + note
  await page.click('#mode-seg button[data-mode=offline]');
  const n0 = scanBodies.length;
  await page.fill('#long', 'Shadows fall on the river. Shadows and silence. The river remembers.');
  await page.click('#btn-scan');
  await page.waitForSelector('#scan-list .kw-row');
  assert.equal(await page.locator('#scan-out .sense').count(), 0, 'no sense chips offline');
  const off = await page.textContent('#scan-out');
  assert.match(off, /Online/); assert.match(await page.textContent('#scan-list'), /shadows/);
  assert.equal(await page.locator('#scan-text mark.kw').count() > 0, true);
  await page.waitForTimeout(500); assert.equal(scanBodies.length, n0, 'no AI call offline');
  ok('Offline: strongest words with the note, no AI call');
  await page.click('#mode-seg button[data-mode=online]');
  assert(await page.isVisible('#text-pane'), 'going Online keeps you on your text');
  assert.equal(await page.locator('#scan-out .sense').count(), 8);
  ok('back to Online: stays on the text, sense chips come back');
  await page.click('#mode-seg button[data-mode=offline]');

  // only filler words -> friendly message
  await page.fill('#long', 'and the of it is to'); await page.click('#btn-scan');
  await page.waitForFunction(() => /No strong words found/.test(document.querySelector('#scan-out').textContent));
  ok('only filler words: "No strong words found", no crash');

  // empty -> asks for text
  await page.fill('#long', '   '); await page.click('#btn-scan');
  await page.waitForFunction(() => /Type or paste/.test(document.body.textContent));
  ok('empty text: asks for text');

  // 5000 characters stay fast
  const long = ('Iron rivers burn beneath a silent crown of ashes and forgotten names. ').repeat(80).slice(0, 5000);
  await page.fill('#long', long);
  const t0 = Date.now(); await page.click('#btn-scan'); await page.waitForSelector('#scan-text mark.kw');
  const ms = Date.now() - t0; assert(ms < 1500, 'slow: ' + ms + ' ms');
  ok('5,000 characters scanned and marked in ' + ms + ' ms');

  assert.deepEqual(errors, []);
  await b.close(); server.close();
  console.log('textscan ok (' + pass + ' checks)');
})().catch(e => { console.error(e); process.exit(1); });
