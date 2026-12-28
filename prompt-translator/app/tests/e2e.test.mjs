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

async function open({ device = 'iPhone 13', viewport, fake = true, theme, init } = {}) {
  const ctx = await browser.newContext(viewport ? { viewport, hasTouch: true } : { ...devices[device] });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.slice(0, -1) });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  if (init) await page.addInitScript(init);
  if (fake) await page.addInitScript({ path: FAKE });
  await page.goto(base);
  if (theme) await page.evaluate(th => document.documentElement.setAttribute('data-theme', th), theme);
  await page.waitForSelector('#cats .card');
  // a theme switch fades colours for 0.16 s: measure the settled page, not a frame in the middle of the fade
  if (theme) await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'));
  return { page, ctx, errors };
}
// counts compose calls (the ones that write the prompt); plan/research/repair calls are checked separately
const idle = (page, n) => page.waitForFunction(k => window.__fake.calls.filter(c => c.kind === 'compose').length >= k && document.getElementById('output').getAttribute('aria-busy') === 'false', n);
const calls = page => page.evaluate(() => window.__fake.calls.filter(c => c.kind === 'compose'));
const allCalls = page => page.evaluate(() => window.__fake.calls);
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
  // the status names the stage: first the plan, then the writing
  await page.waitForFunction(() => /Writing the prompt/.test(document.getElementById('statusTxt').textContent));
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
  await idle(page, 2);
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

/* ================= intelligence engine 3.0 ================= */
const kinds = page => page.evaluate(() => window.__fake.calls.map(c => c.kind));
const generate = async (page, idea, n) => { await page.fill('#idea', idea); await page.click('#createBtn'); await idle(page, n); };

test('intelligence: Fast skips planning, Smart plans first, Research searches and shows dated, checked sources', async () => {
  const { page, ctx, errors } = await open();
  assert.equal(await page.inputValue('#intels input:checked'), 'smart', 'Smart is the default');
  await generate(page, 'garage at night', 1);
  assert.deepEqual(await kinds(page), ['plan', 'compose']);
  await page.click('#result button:has-text("New prompt")');
  await page.click('#intels label:has-text("Fast")');
  assert.match(await page.textContent('#intelHelp'), /Writes straight away/);
  await generate(page, 'garage at night', 2);
  assert.deepEqual((await kinds(page)).slice(2), ['compose'], 'fast: one call');
  await page.click('#result button:has-text("New prompt")');
  await page.click('#intels label:has-text("Research")');
  await generate(page, 'modern fashion video with current trends', 3);
  const all = await page.evaluate(() => window.__fake.calls);
  assert.deepEqual(all.slice(3).map(c => c.kind), ['plan', 'research', 'compose']);
  assert.equal(all[4].webSearch, true);
  await page.click('#result details.why summary');
  const why = await page.textContent('#result details.why');
  assert.match(why, /searched the web just now, 2 sources/);
  assert.match(why, /Official guide: describe motion/);
  assert.equal(await page.getAttribute('#result details.why a:has-text("Tool guide")', 'href'), 'https://help.example-tool.com/guide');
  assert.match(why, /Flash-lit night portraits/); assert.match(why, /some evidence/);
  assert.match(why, /1 claim\(s\) left out/); assert.doesNotMatch(why, /Invented claim/);
  assert.match(why, /Research · plan/);
  // the same request again is answered from the saved research
  await page.click('#result button:has-text("New prompt")');
  await generate(page, 'modern fashion video with current trends', 4);
  assert.deepEqual((await kinds(page)).slice(6), ['plan', 'compose'], 'no second web search');
  await page.click('#result details.why summary');
  assert.match(await page.textContent('#result details.why'), /from a search saved on/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('intelligence: without web search Research is switched off and the page says why', async () => {
  const { page, ctx } = await open({ init: () => { window.__noSearch = true; } });
  await page.waitForFunction(() => document.querySelector('#intels input[value=research]')?.disabled === true);
  assert.match(await page.textContent('#intelHelp'), /Web search isn.t available/);
  await ctx.close();
});

test('plan question: an unclear request gets one question, nothing is written or saved', async () => {
  const { page, ctx } = await open();
  await page.fill('#idea', 'make something for the shop'); await page.click('#createBtn');
  await page.waitForSelector('#result .result');
  assert.match(await page.textContent('#result'), /Which shop: the barber or the moto shop\?/);
  assert.deepEqual(await kinds(page), ['plan']);
  assert.equal((await savedDocs(page)).length, 0);
  await ctx.close();
});

test('quality check: a contradiction is repaired, tool syntax is fixed, and the check is reported', async () => {
  const { page, ctx } = await open();
  await page.evaluate(() => window.__fake.queue.push({ value: { title: 'Bad', prompts: [{ label: 'Prompt', text: 'Locked-off camera. The camera dollies in as he walks to the bag.' }] } }));
  await page.fill('#idea', 'boxer in a gym'); await page.click('#createBtn');
  await page.waitForFunction(() => window.__fake.calls.some(c => c.kind === 'repair') && document.getElementById('output').getAttribute('aria-busy') === 'false');
  assert.doesNotMatch(await page.textContent('#result .ptext'), /Locked-off/);
  await page.click('#result details.why summary');
  assert.match(await page.textContent('#result details.why'), /found problems and they were fixed/);
  // Midjourney: the separate negative becomes --no, and --ar is added
  await page.click('#result button:has-text("New prompt")');
  await page.click('#cats label:has-text("Image")');
  await page.selectOption('#tool', 'Midjourney');
  await generate(page, 'wallet on walnut', 2);
  const text = await page.textContent('#result .ptext');
  assert.match(text, /--no visible face, blurry, text, watermark --ar 9:16$/);
  assert.equal(await page.locator('#result .blk h3:has-text("Negative")').count(), 0);
  await ctx.close();
});

test('change it: operations, adapt to another tool and alternatives keep one saved record', async () => {
  const { page, ctx, errors } = await open();
  await generate(page, 'garage at night', 1);
  await page.waitForSelector('#result .savechip.ok');
  await page.click('#result .ops button:has-text("Shorter")');
  await idle(page, 2);
  let c = await calls(page);
  assert.match(c[1].input.at(-1).content, /^REFINE THE LAST RESULT\. Make it shorter/);
  assert.equal(c[1].input.length, 4, 'refines the existing conversation');
  assert.match(await page.textContent('#result .ptext'), /^\[Make it shorter\]/);
  assert.equal((await kinds(page)).filter(k => k === 'plan').length, 1, 'no new plan for a refinement');
  // adapt to another tool
  await page.selectOption('#adaptSel', 'Kling');
  await page.click('#result .adapt button');
  await idle(page, 3);
  c = await calls(page);
  assert.equal(await page.inputValue('#tool'), 'Kling');
  assert.match(c[2].input[0].content, /TARGET TOOL: Kling/); assert.match(c[2].input.at(-1).content, /Adapt the result/);
  // alternatives, then use one
  await page.click('#result .ops button:has-text("3 alternatives")');
  await idle(page, 4);
  assert.equal(await page.locator('#result .alts .alt').count(), 2);
  await page.click('#result .alts .alt >> nth=0 >> button:has-text("Use this")');
  await page.waitForSelector('#result .savechip.ok');
  assert.equal(await page.textContent('#result .blk .ptext'), 'Wide shot from behind as a man walks into a garage at dawn, cold daylight.');
  assert.match(await page.textContent('#result .alts'), /Previous version/);
  const docs = await savedDocs(page);
  assert.equal(docs.length, 1, 'still one saved record');
  assert.equal(docs[0].r.prompts[0].text, 'Wide shot from behind as a man walks into a garage at dawn, cold daylight.');
  assert.ok(docs[0].meta && docs[0].meta.intel === 'smart', 'the explanation is saved with the prompt');
  await page.click('#result details.why summary');
  await axe(page, 'result with ops, alternatives and explanation open');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('words: the pro vocabulary is searchable and explains confusions', async () => {
  const { page, ctx } = await open();
  await page.click('.tabs a[data-tab=words]');
  assert.ok(await page.locator('#proTerms li').count() >= 10);
  await page.fill('#wordSearch', 'dolly');
  assert.match(await page.textContent('#proTerms'), /Not a zoom/);
  await ctx.close();
});

/* ================= voice input ================= */
test('voice: Claude dictation fills the idea live, in the app language, and Create keeps the last words', async () => {
  const { page, ctx, errors } = await open();
  await page.waitForSelector('#voice:not([hidden])');
  assert.match(await page.textContent('#ideaHelp'), /tap Speak and say it/);
  assert.equal(await page.textContent('#micBtn'), 'Speak');
  await page.click('#micBtn');
  await page.waitForSelector('#micBtn[aria-pressed=true]');
  assert.equal(await page.textContent('#micBtn'), 'Stop', 'tapping again while it starts cancels');
  await page.waitForFunction(() => /Listening in English/.test(document.getElementById('micStatus').textContent));
  assert.deepEqual(await page.evaluate(() => window.__fake.dictStarts), [{ language: 'en' }]);
  await page.evaluate(() => window.__fake.say('garage at', false));
  assert.equal(await page.textContent('#micLive'), 'garage at');
  await page.evaluate(() => window.__fake.say(' garage at night'));
  assert.equal(await page.inputValue('#idea'), 'garage at night', 'leading space dropped in an empty box');
  assert.ok(await page.isHidden('#micLive'));
  await page.evaluate(() => window.__fake.say(' slow push in'));
  assert.equal(await page.inputValue('#idea'), 'garage at night slow push in');
  assert.match(await page.textContent('#ideaCount'), /28/);
  await axe(page, 'listening');
  // tapping Create while listening waits for the words still arriving, then sends them
  await page.evaluate(() => { window.__fake.dictPending = ' and rain'; });
  await page.click('#createBtn');
  await idle(page, 1);
  assert.match((await calls(page))[0].input.at(-1).content, /garage at night slow push in and rain/);
  assert.equal(await page.getAttribute('#micBtn', 'aria-pressed'), 'false');
  assert.equal(await page.textContent('#micStatus'), '');
  // Bulgarian: the button, help and listening language follow the EN/БГ switch
  await page.click('#result button:has-text("New prompt")');
  await page.click('.lang label:has-text("БГ")');
  assert.equal(await page.textContent('#micBtn'), 'Говори');
  await page.click('#micBtn');
  await page.waitForFunction(() => /Слушам на български/.test(document.getElementById('micStatus').textContent));
  assert.deepEqual((await page.evaluate(() => window.__fake.dictStarts)).at(-1), { language: 'bg' });
  await page.click('#micBtn');
  await page.waitForSelector('#micBtn[aria-pressed=false]');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('voice: a refused microphone or an unsupported language is explained, and typing still works', async () => {
  let { page, ctx } = await open({ init: () => { window.__dictDeny = true; } });
  await page.waitForSelector('#voice:not([hidden])');
  await page.click('#micBtn');
  await page.waitForFunction(() => /isn’t allowed/.test(document.getElementById('micStatus').textContent));
  assert.equal(await page.getAttribute('#micBtn', 'aria-pressed'), 'false');
  await page.fill('#idea', 'typed instead');
  assert.equal(await page.inputValue('#idea'), 'typed instead');
  await ctx.close();
  ({ page, ctx } = await open({ init: () => { window.__dictNoLang = true; } }));
  await page.waitForSelector('#voice:not([hidden])');
  await page.click('#micBtn');
  await page.waitForFunction(() => /in English isn’t available/.test(document.getElementById('micStatus').textContent));
  await page.click('#micBtn');
  await page.waitForSelector('#micBtn[aria-pressed=true]');
  assert.deepEqual(await page.evaluate(() => window.__fake.dictStarts), [{ language: 'en' }, null], 'second try uses the device language');
  await ctx.close();
});

test('voice: browser speech recognition is the fallback (Safari); the Claude apps fall back to the keyboard mic', async () => {
  let { page, ctx, errors } = await open({ init: () => { window.__noDictation = true; window.__speech = 'ok'; } });
  await page.waitForSelector('#voice:not([hidden])');
  await page.click('#micBtn');
  await page.waitForSelector('#micBtn[aria-pressed=true]');
  assert.equal(await page.evaluate(() => window.__fake.recLang), 'en-US');
  await page.evaluate(() => window.__fake.hear('boxer', false));
  assert.equal(await page.textContent('#micLive'), 'boxer');
  await page.evaluate(() => window.__fake.hear('boxer in the rain', true));
  await page.evaluate(() => window.__fake.hear('from behind', true));
  assert.equal(await page.inputValue('#idea'), 'boxer in the rain from behind');
  await page.click('#micBtn');
  await page.waitForSelector('#micBtn[aria-pressed=false]');
  assert.deepEqual(errors, []);
  await ctx.close();
  // inside the Claude apps recognition is refused: hide the button, point to the keyboard
  ({ page, ctx } = await open({ init: () => { window.__noDictation = true; window.__speech = 'denied'; } }));
  await page.waitForSelector('#voice:not([hidden])');
  await page.click('#micBtn');
  await page.waitForSelector('#voice[hidden]', { state: 'attached' });
  assert.match(await page.textContent('#toast'), /Use the mic on your keyboard/);
  assert.match(await page.textContent('#ideaHelp'), /mic on your keyboard/);
  await ctx.close();
  // nothing available at all: no button, keyboard hint
  ({ page, ctx } = await open({ init: () => { window.__noDictation = true; window.__speech = 'none'; } }));
  await page.waitForTimeout(300);
  assert.ok(await page.isHidden('#voice'));
  assert.match(await page.textContent('#ideaHelp'), /mic on your keyboard/);
  await ctx.close();
});

/* ================= AI → Human ================= */
const humanCalls = page => page.evaluate(() => window.__fake.calls.filter(c => c.kind === 'human' || c.kind === 'humanRepair'));
const humanIdle = (page, n) => page.waitForFunction(k => window.__fake.calls.filter(c => c.kind === 'human').length >= k && document.getElementById('output').getAttribute('aria-busy') === 'false', n);

test('AI → Human: switch, options, plain-words result, quick changes, saved, and back to prompts', async () => {
  const { page, ctx, errors } = await open();
  assert.equal(await page.inputValue('#dirs input:checked'), 'prompt', 'prompts stay the default');
  await page.click('#dirs label:has-text("AI → Human")');
  assert.equal(await page.getAttribute('#form', 'data-dir'), 'human');
  assert.equal(await page.textContent('#ideaLabel'), 'AI text or prompt');
  assert.equal(await page.textContent('#createTxt'), 'Make it human');
  for (const sel of ['#cats', '#attBtn', '#sizes', '#tool', '#intels']) assert.ok(await page.isHidden(sel), sel + ' hidden');
  assert.equal(await page.locator('#hstyles .card').count(), 4);
  assert.equal(await page.inputValue('#hstyles input:checked'), 'everyday');
  assert.equal(await page.inputValue('#hlang'), 'same');
  assert.match(await page.textContent('#examples'), /Elevate your morning routine/);
  // empty: a message that fits this direction
  await page.click('#createBtn');
  assert.match(await page.textContent('#ideaErr'), /Paste some AI text/);
  // pick slang + Bulgarian, paste a prompt
  await page.click('#hstyles label:has-text("Slang")');
  await page.selectOption('#hlang', 'BG');
  await page.click('#examples .chip >> nth=0');
  await page.click('#createBtn');
  await humanIdle(page, 1);
  const c = (await humanCalls(page))[0];
  assert.match(c.input[0].content, /SLANG: loose street talk/);
  assert.match(c.input[0].content, /Write the result in Bulgarian/);
  assert.match(c.input.at(-1).content, /TEXT TO SAY LIKE A HUMAN:\n"{3}\nLow-angle tracking shot/);
  assert.equal((await calls(page)).length, 0, 'no prompt-writing call');
  assert.equal(await page.textContent('#result .blk h3'), 'In human words');
  assert.equal(await page.textContent('#result h2'), 'Said like a human');
  assert.match(await page.textContent('#result .ptext'), /^There's a guy in a black hoodie/);
  assert.match(await page.textContent('#result'), /low-angle tracking shot → camera stays low/);
  assert.deepEqual(await page.$$eval('#result .tags li', l => l.map(x => x.textContent)), ['AI → Human', 'Slang', 'Bulgarian']);
  assert.equal(await page.locator('#result .adapt').count(), 0, 'no adapt-to-tool for human words');
  await page.waitForSelector('#result .savechip.ok');
  // quick change keeps the conversation
  await page.click('#result .ops button:has-text("More slang")');
  await humanIdle(page, 2);
  const c2 = (await humanCalls(page))[1];
  assert.match(c2.input.at(-1).content, /^CHANGE THE LAST VERSION\. Make it more slangy/);
  assert.match(c2.input.at(-3).content, /^TEXT TO SAY LIKE A HUMAN:/);
  assert.match(await page.textContent('#result .ptext'), /^\[more\]/);
  // free-text change
  await page.fill('#result .refine input', 'say it to my mum');
  await page.press('#result .refine input', 'Enter');
  await humanIdle(page, 3);
  assert.match((await humanCalls(page))[2].input.at(-1).content, /^CHANGE THE LAST VERSION: say it to my mum/);
  await page.waitForSelector('#result .savechip.ok');
  const docs = await savedDocs(page);
  assert.equal(docs.length, 1);
  assert.equal(docs[0].settings.dir, 'human'); assert.equal(docs[0].meta.kind, 'human');
  await page.click('#result details.why summary');
  assert.match(await page.textContent('#result details.why'), /AI → Human ·/);
  await axe(page, 'AI → Human result');
  // Saved shows it with its tags
  await page.click('.tabs a[data-tab=saved]');
  await page.click('#savedList .item');
  assert.match(await page.textContent('#savedDetail .tags'), /AI → Human/);
  // back to prompts: the usual form returns
  await page.click('.tabs a[data-tab=create]');
  await page.click('#result button:has-text("New text")');
  await page.click('#dirs label:has-text("Idea → Prompt")');
  assert.ok(await page.isVisible('#cats')); assert.ok(await page.isHidden('#hstyles'));
  assert.equal(await page.textContent('#createTxt'), 'Create prompt');
  await generate(page, 'garage at night', 1);
  assert.equal(await page.textContent('#result .blk h3'), 'Prompt');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('AI → Human: leftover AI words are repaired once; Bulgarian interface', async () => {
  const { page, ctx } = await open();
  await page.click('.lang label:has-text("БГ")');
  await page.click('#dirs label:has-text("AI → Човешки")');
  assert.equal(await page.textContent('#createTxt'), 'Направи го човешко');
  assert.match(await page.textContent('#examples'), /Издигнете сутрешния си ритуал/);
  await page.evaluate(() => window.__fake.queue.push({ kind: 'human', value: { title: 'x', text: 'A stunning, cinematic alley with shallow depth of field.' } }));
  await page.fill('#idea', 'Cinematic low-angle shot, shallow depth of field');
  await page.click('#createBtn');
  await page.waitForFunction(() => window.__fake.calls.some(c => c.kind === 'humanRepair') && document.getElementById('output').getAttribute('aria-busy') === 'false');
  const rep = (await humanCalls(page)).find(c => c.kind === 'humanRepair');
  assert.match(rep.input.at(-1).content, /stunning/);
  assert.doesNotMatch(await page.textContent('#result .ptext'), /stunning/);
  assert.equal(await page.textContent('#result .blk h3'), 'С човешки думи');
  await ctx.close();
});
