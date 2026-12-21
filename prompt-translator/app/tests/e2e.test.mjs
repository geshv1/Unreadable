// End-to-end tests: the real page in Chromium, with a test double standing in for Claude (see fake-claude.js).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const FAKE = path.join(here, 'fake-claude.js');
const AXE = path.join(here, 'node_modules/axe-core/axe.min.js');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

let server, base, browser;
before(async () => {
  server = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname === '/' ? '/index.html' : new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(root) || p.includes('/tests/') || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function open({ device = 'iPhone 13', viewport, fake = true, theme } = {}) {
  const ctx = await browser.newContext(viewport ? { viewport, hasTouch: true } : { ...devices[device] });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.slice(0, -1) });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  if (fake) await page.addInitScript({ path: FAKE });
  await page.goto(base);
  if (theme) await page.evaluate(th => document.documentElement.setAttribute('data-theme', th), theme);
  await page.waitForSelector('#cats .card');
  return { page, ctx, errors };
}
const idle = (page, n) => page.waitForFunction(k => window.__fake.calls.length >= k && document.getElementById('output').getAttribute('aria-busy') === 'false', n);
const calls = page => page.evaluate(() => window.__fake.calls);
const savedDocs = page => page.evaluate(() => [...window.__fake.docs.entries()].filter(([p]) => p.split('/').length === 4).map(([p, d]) => ({ p, ...d })));
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

async function axe(page, label) {
  await page.addScriptTag({ path: AXE });
  const res = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations
    .map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, target: v.nodes[0]?.target.join(' ') })));
  const bad = res.filter(v => v.impact === 'serious' || v.impact === 'critical');
  assert.deepEqual(bad, [], `${label}: ${JSON.stringify(bad)}`);
  return res;
}

test('first open: purpose is clear, sensible defaults, nothing overflows on any screen size', async () => {
  for (const vp of [{ width: 320, height: 640 }, { width: 375, height: 667 }, { width: 430, height: 932 }, { width: 768, height: 1024 }, { width: 1280, height: 800 }, { width: 844, height: 390 }]) {
    const { page, ctx, errors } = await open({ viewport: vp });
    assert.match(await page.textContent('.tagline'), /ready-to-paste prompt/);
    assert.equal(await page.inputValue('#cats input:checked'), 'Video');
    assert.equal(await page.inputValue('#sizes input:checked'), 'Medium');
    assert.ok(await noOverflow(page), `overflow at ${vp.width}px`);
    const btnBox = await page.locator('#createBtn').boundingBox();
    assert.ok(btnBox.width >= 44 && btnBox.height >= 44);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('validation: an empty idea shows an inline error and sends nothing', async () => {
  const { page, ctx } = await open();
  await page.click('#createBtn');
  assert.match(await page.textContent('#ideaErr'), /Write an idea/);
  assert.equal(await page.getAttribute('#idea', 'aria-invalid'), 'true');
  assert.equal((await calls(page)).length, 0);
  await page.fill('#idea', 'x'.repeat(4001));
  await page.click('#createBtn');
  assert.match(await page.textContent('#ideaErr'), /under 4000/);
  assert.equal((await calls(page)).length, 0);
  await page.fill('#idea', 'garage');
  assert.equal(await page.textContent('#ideaErr'), '');
  await ctx.close();
});

test('category switch keeps the idea, swaps examples and filters tools; Other disables visual options', async () => {
  const { page, ctx } = await open();
  await page.fill('#idea', 'my own idea');
  await page.check('#cats input[value=Image]');
  assert.equal(await page.inputValue('#idea'), 'my own idea');
  const imgTools = await page.$$eval('#tool option', os => os.map(o => o.value));
  assert.deepEqual(imgTools, ['', 'Midjourney', 'Nano Banana', 'FLUX', 'Ideogram']);
  await page.selectOption('#tool', 'Midjourney');
  await page.check('#cats input[value=Video]');
  assert.equal(await page.inputValue('#tool'), '', 'image tool cleared on video');
  assert.deepEqual(await page.$$eval('#tool option', os => os.map(o => o.value)), ['', 'Veo', 'Kling', 'Runway']);
  await page.check('#cats input[value=Other]');
  assert.ok(await page.isHidden('#toolWrap'));
  assert.ok(await page.isDisabled('#preview'));
  assert.ok(await page.isVisible('#otherWrap'));
  assert.equal(await page.inputValue('#idea'), 'my own idea');
  await page.fill('#idea', '');
  assert.match(await page.getAttribute('#idea', 'placeholder'), /voiceover/);
  await ctx.close();
});

test('keyboard: arrow keys change category and focus stays on the choice', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 800 } });
  await page.focus('#cats input[value=Video]');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.inputValue('#cats input:checked'), 'Image');
  assert.equal(await page.evaluate(() => document.activeElement.value), 'Image');
  await ctx.close();
});

test('language: switching to Bulgarian translates the interface at once and is remembered', async () => {
  const { page, ctx } = await open();
  await page.click('.lang label:nth-child(3)');
  assert.equal(await page.getAttribute('html', 'lang'), 'bg');
  assert.match(await page.textContent('.tagline'), /Кажи идеята си/);
  assert.equal((await page.textContent('.tabs a[data-tab=saved]')).trim(), 'Запазени');
  assert.match(await page.textContent('#createBtn'), /Създай промпт/);
  await page.reload(); await page.waitForSelector('#cats .card');
  assert.match(await page.textContent('.tagline'), /Кажи идеята си/);
  await ctx.close();
});

test('generation: settings reach the request, one request per tap, result shows and is saved', async () => {
  const { page, ctx, errors } = await open();
  await page.fill('#idea', 'me training alone in the garage at night');
  await page.check('#sizes input[value=Large]');
  await page.selectOption('#tool', 'Kling');
  await page.check('#preview');
  await page.click('#createBtn'); await page.click('#createBtn', { force: true }).catch(() => {});
  await page.waitForSelector('#result .result');
  const c = await calls(page);
  assert.equal(c.length, 1, 'double tap sends one request');
  assert.equal(c[0].modelTier, 'complex');
  assert.match(c[0].input[0].content, /LARGE:/); assert.match(c[0].input[0].content, /TOOL: Kling:/); assert.match(c[0].input[0].content, /PREVIEW \(on\)/);
  assert.match(c[0].input.at(-1).content, /MY WORDS: me training alone/);
  assert.equal(await page.locator('#result .blk').count(), 4, 'style guide + 2 shots + negative');
  assert.ok(await page.isVisible('#result svg.sb'));
  await page.waitForSelector('#result .savechip.ok');
  const docs = await savedDocs(page);
  assert.equal(docs.length, 1); assert.equal(docs[0].settings.tool, 'Kling'); assert.equal(docs[0].words, 'me training alone in the garage at night');
  assert.equal(await page.inputValue('#idea'), '', 'idea cleared only after success');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('result actions: copy, edit, refine (same saved record), regenerate, new prompt', async () => {
  const { page, ctx } = await open();
  await page.fill('#idea', 'garage at night, dark');
  await page.click('#createBtn');
  await page.waitForSelector('#result .savechip.ok');
  await page.click('#result .blk .btn.primary');
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^Low-angle wide shot/);
  assert.match(await page.textContent('#result .blk .btn.primary'), /Copied/);
  // edit
  await page.click('#result .blk button:has-text("Edit")');
  await page.fill('#result .blk textarea', 'Edited prompt text.');
  await page.click('#result .blk button:has-text("Save")');
  assert.equal(await page.textContent('#result .ptext'), 'Edited prompt text.');
  assert.equal((await savedDocs(page))[0].r.prompts[0].text, 'Edited prompt text.');
  // refine
  await page.fill('#result .refine input', 'make it small');
  await page.press('#result .refine input', 'Enter');
  await idle(page, 2);
  await page.waitForSelector('#result .savechip.ok');
  const c = await calls(page);
  assert.equal(c[1].input.length, 4, 'rules + previous turn pair + new message');
  assert.match(c[1].input[2].content, /Edited prompt text/, 'refinement starts from the edited prompt');
  assert.equal(await page.inputValue('#sizes input:checked'), 'Small', 'setting changed in passing');
  let docs = await savedDocs(page);
  assert.equal(docs.length, 1, 'refinement updates the same saved prompt');
  assert.equal(docs[0].words, 'garage at night, dark → make it small');
  // regenerate keeps the record and the words
  await page.click('#result button:has-text("Regenerate")');
  await idle(page, 3);
  await page.waitForSelector('#result .savechip.ok');
  docs = await savedDocs(page);
  assert.equal(docs.length, 1); assert.equal(docs[0].words, 'garage at night, dark → make it small');
  // copy all
  await page.click('#result button:has-text("Copy all")');
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /Negative prompt:\nvisible face/);
  await page.click('#result button:has-text("New prompt")');
  assert.equal(await page.locator('#result .result').count(), 0);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'idea');
  await ctx.close();
});

test('errors: rate limit shows a message with Try again and keeps the idea; bad answers are not saved', async () => {
  const { page, ctx } = await open();
  await page.evaluate(() => window.__fake.queue.push({ error: 'rate_limited' }));
  await page.fill('#idea', 'night ride');
  await page.click('#createBtn');
  await page.waitForSelector('#alert .alert');
  assert.match(await page.textContent('#alert'), /Too many requests/);
  assert.equal(await page.inputValue('#idea'), 'night ride');
  await page.click('#alert button:has-text("Try again")');
  await page.waitForSelector('#result .savechip.ok');
  assert.equal(await page.locator('#alert .alert').count(), 0);
  // invalid JSON shape
  await page.click('#result button:has-text("New prompt")');
  await page.evaluate(() => window.__fake.queue.push({ value: { prompts: [] } }));
  await page.fill('#idea', 'another');
  await page.click('#createBtn');
  await page.waitForSelector('#alert .alert');
  assert.match(await page.textContent('#alert'), /incomplete/);
  assert.equal((await savedDocs(page)).length, 1);
  // save failure is reported honestly
  await page.evaluate(() => { window.__failWrites = true; });
  await page.click('#alert button:has-text("Try again")');
  await page.waitForSelector('#result .savechip.bad');
  assert.match(await page.textContent('#result .savechip'), /Not saved/);
  await page.evaluate(() => { window.__failWrites = false; });
  await page.click('#result .savechip button:has-text("Save again")');
  await page.waitForSelector('#result .savechip.ok');
  assert.equal((await savedDocs(page)).length, 2);
  await ctx.close();
});

test('stop and offline: nothing is lost', async () => {
  const { page, ctx } = await open();
  await page.evaluate(() => window.__fake.queue.push({ delay: 5000 }));
  await page.fill('#idea', 'slow one');
  await page.click('#createBtn');
  await page.waitForSelector('#status:not([hidden])');
  assert.match(await page.textContent('#statusTxt'), /Writing your prompt/);
  await page.click('#stopBtn');
  await page.waitForSelector('#alert .alert');
  assert.match(await page.textContent('#alert'), /Stopped/);
  assert.equal(await page.inputValue('#idea'), 'slow one');
  await ctx.setOffline(true);
  await page.click('#createBtn');
  assert.match(await page.textContent('#alert'), /offline/);
  assert.equal((await calls(page)).length, 1);
  await ctx.close();
});

test('without Claude the page explains what is needed instead of pretending', async () => {
  const { page, ctx } = await open({ fake: false });
  await page.fill('#idea', 'garage');
  await page.click('#createBtn');
  await page.waitForSelector('#alert .alert');
  assert.match(await page.textContent('#alert'), /needs the Claude app/);
  await page.click('.tabs a[data-tab=saved]');
  assert.match(await page.textContent('#savedState'), /need the Claude app/);
  await ctx.close();
});

test('saved: list, search, open, edit, rename, delete with confirmation, refine in Create', async () => {
  const { page, ctx } = await open();
  for (const idea of ['garage at night', 'sunrise pull ups']) {
    await page.fill('#idea', idea); await page.click('#createBtn'); await page.waitForSelector('#result .savechip.ok');
    await page.click('#result button:has-text("New prompt")');
  }
  await page.click('.tabs a[data-tab=saved]');
  await page.waitForSelector('.tabs a[data-tab=saved][aria-current=page]');
  assert.ok(await page.isHidden('#v-create'));
  await page.waitForSelector('#savedList .item');
  assert.equal(await page.locator('#savedList .item').count(), 2);
  await page.fill('#savedSearch', 'beach');
  assert.match(await page.textContent('#savedState'), /Nothing matches/);
  await page.fill('#savedSearch', 'low-angle');
  assert.equal(await page.locator('#savedList .item').count(), 2);
  await page.fill('#savedSearch', '');
  await page.click('#savedList .item >> nth=0');
  assert.ok(await page.isVisible('#savedDetail .result'));
  assert.match(await page.textContent('#savedDetail .quote'), /sunrise pull ups/);
  // rename
  await page.click('#savedDetail button:has-text("Rename")');
  await page.fill('#dlgInput', 'Sunrise set');
  await page.click('#dlgOk');
  await page.waitForFunction(() => [...window.__fake.docs.values()].some(d => d.title === 'Sunrise set'));
  // edit
  await page.click('#savedDetail .blk button:has-text("Edit")');
  await page.fill('#savedDetail .blk textarea', 'Saved edit.');
  await page.click('#savedDetail .blk button:has-text("Save")');
  await page.waitForFunction(() => [...window.__fake.docs.values()].some(d => d.r.prompts[0].text === 'Saved edit.'));
  // delete: cancel first, then confirm
  await page.click('#savedDetail button:has-text("Delete")');
  await page.click('#dlgCancel');
  assert.equal((await savedDocs(page)).length, 2);
  await page.click('#savedDetail button:has-text("Delete")');
  assert.match(await page.textContent('#dlgMsg'), /Delete “Sunrise set”/);
  await page.click('#dlgOk');
  await page.waitForSelector('#savedListView:not([hidden])');
  assert.equal(await page.locator('#savedList .item').count(), 1);
  // refine in Create
  await page.click('#savedList .item');
  await page.click('#savedDetail button:has-text("Refine in Create")');
  assert.ok(await page.isVisible('#v-create'));
  assert.ok(await page.isVisible('#result .result'));
  await page.fill('#result .refine input', 'add rain');
  await page.press('#result .refine input', 'Enter');
  await page.waitForSelector('#result .savechip.ok');
  assert.equal((await savedDocs(page)).length, 1, 'refining a saved prompt updates it');
  await ctx.close();
});

test('words: add with validation, duplicate check, search, delete; new words feed the next request', async () => {
  const { page, ctx } = await open();
  await page.click('.tabs a[data-tab=words]');
  assert.match(await page.textContent('#wordsState'), /No words yet/);
  await page.click('#wordForm button[type=submit]');
  assert.match(await page.textContent('#wordErr'), /Fill in both/);
  await page.fill('#wWord', 'locked in tight'); await page.fill('#wRead', 'static camera, razor-sharp subject');
  await page.click('#wordForm button[type=submit]');
  await page.waitForSelector('#myWords li');
  await page.fill('#wWord', 'Locked In Tight'); await page.fill('#wRead', 'x');
  await page.click('#wordForm button[type=submit]');
  assert.match(await page.textContent('#wordErr'), /already/);
  await page.fill('#wordSearch', 'garage');
  assert.equal(await page.locator('#myWords li').count(), 0);
  assert.equal(await page.locator('#builtWords li').count(), 1);
  await page.fill('#wordSearch', '');
  // new word from a result
  await page.click('.tabs a[data-tab=create]');
  await page.fill('#idea', 'smooth garage shot'); await page.click('#createBtn');
  await page.waitForSelector('#result .nw li');
  await page.click('#result .nw li button');
  await page.waitForSelector('#result .nw li button:disabled');
  await page.click('#result button:has-text("New prompt")');
  await page.fill('#idea', 'again'); await page.click('#createBtn');
  await page.waitForFunction(() => window.__fake.calls.length === 2);
  const c = await calls(page);
  assert.match(c[1].input[0].content, /- мазно => smooth camera move/);
  assert.match(c[1].input[0].content, /- locked in tight => static camera/);
  // delete
  await page.click('.tabs a[data-tab=words]');
  await page.click('#myWords li >> nth=0 >> [aria-label^="Delete"]');
  await page.click('#dlgOk');
  await page.waitForFunction(() => document.querySelectorAll('#myWords li').length === 1);
  await ctx.close();
});

test('Bulgarian journey: replies requested in Bulgarian, Смисъл shown, dates and labels localised', async () => {
  const { page, ctx } = await open();
  await page.click('.lang label:nth-child(3)');
  await page.fill('#idea', 'аз сам в гаража нощем, тъмно, яко');
  await page.click('#createBtn');
  await page.waitForSelector('#result .savechip.ok');
  assert.match((await calls(page))[0].input[0].content, /reply language=Bulgarian/);
  assert.match(await page.textContent('#result .meaning'), /Смисъл: Ти сам в гаража/);
  assert.match(await page.textContent('#result .savechip'), /Запазено/);
  await page.click('.tabs a[data-tab=saved]');
  await page.waitForSelector('#savedList .item');
  assert.match(await page.textContent('#savedList .meta'), /г\.|дек/);
  await ctx.close();
});

test('long unbroken prompt text never widens the page', async () => {
  const { page, ctx } = await open({ viewport: { width: 320, height: 640 } });
  await page.evaluate(() => window.__fake.queue.push({ value: { title: 'x', prompts: [{ label: 'Prompt', text: 'A'.repeat(900) + ' ' + 'https://example.com/' + 'b'.repeat(400) }], negative: 'n' } }));
  await page.fill('#idea', 'long'); await page.click('#createBtn');
  await page.waitForSelector('#result .result');
  assert.ok(await noOverflow(page));
  await ctx.close();
});

test('accessibility (axe, WCAG 2.2 AA): no serious issues on every screen, light and dark', async () => {
  for (const theme of ['light', 'dark']) {
    const { page, ctx } = await open({ viewport: { width: 390, height: 844 }, theme });
    await axe(page, theme + ' create');
    await page.check('#preview');
    await page.fill('#idea', 'garage'); await page.click('#createBtn'); await page.waitForSelector('#result .savechip.ok');
    await axe(page, theme + ' result');
    await page.click('.tabs a[data-tab=saved]'); await page.waitForSelector('#savedList .item');
    await axe(page, theme + ' saved list');
    await page.click('#savedList .item'); await axe(page, theme + ' saved detail');
    await page.click('.tabs a[data-tab=words]'); await axe(page, theme + ' words');
    await ctx.close();
  }
});
