import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';
import { STRINGS, translator } from '../i18n.js';

test('i18n: English and Bulgarian have the same keys and no empty strings', () => {
  const en = Object.keys(STRINGS.EN).sort(), bg = Object.keys(STRINGS.BG).sort();
  assert.deepEqual(en, bg);
  for (const lang of ['EN', 'BG']) for (const [k, v] of Object.entries(STRINGS[lang])) assert.ok(String(v).trim(), `${lang}.${k} is empty`);
});

test('i18n: Bulgarian text is actually Bulgarian (Cyrillic), apart from codes and names', () => {
  const allowLatin = new Set(['locale', 'counter', 'tool_Midjourney']);
  for (const [k, v] of Object.entries(STRINGS.BG)) {
    if (allowLatin.has(k)) continue;
    assert.match(v, /[а-яА-Я]/, `BG.${k} has no Cyrillic: ${v}`);
  }
});

test('i18n: every key used by the app and markup exists', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const used = new Set([...src.matchAll(/\bt\('([A-Za-z_]+)'\s*[,)]/g)].map(m => m[1]).concat([...src.matchAll(/data-i18n(?:-ph)?="([A-Za-z_]+)"/g)].map(m => m[1])));
  for (const k of used) assert.ok(k in STRINGS.EN, `missing string: ${k}`);
  for (const n of L.NICHES) for (const p of ['cat_', 'catDesc_']) assert.ok(p + n in STRINGS.EN);
  for (const z of L.SIZES) for (const p of ['size_', 'sizeDesc_']) assert.ok(p + z in STRINGS.EN);
  for (const m of L.MODES) assert.ok('mode_' + m in STRINGS.EN);
  for (const tl of L.TOOLS) assert.ok('tool_' + tl.id in STRINGS.EN);
});

test('i18n: translator fills variables and falls back to English', () => {
  const t = translator('BG');
  assert.equal(t('counter', { n: 5, max: 10 }), '5 / 10');
  assert.equal(translator('XX')('navCreate'), 'Create');
});

test('settings: legacy and malformed values are normalised', () => {
  assert.deepEqual(L.normalizeSettings(null), L.DEFAULT_SETTINGS);
  const old = L.normalizeSettings({ niche: 'Video', size: 'Large', preview: 'on', lang: 'BG', tool: 'Kling' });
  assert.equal(old.preview, true); assert.equal(old.faceless, true); assert.equal(old.tool, 'Kling');
  assert.equal(L.normalizeSettings({ niche: 'Video', tool: 'Midjourney' }).tool, '', 'image tool on a video is dropped');
  assert.equal(L.normalizeSettings({ niche: 'Nope', size: 'Huge', lang: 'DE' }).niche, 'Video');
});

test('settings: changing category keeps other choices and clears a tool that no longer fits', () => {
  const s = { ...L.DEFAULT_SETTINGS, size: 'Large', tool: 'Kling', other: 'x' };
  const img = L.withNiche(s, 'Image');
  assert.equal(img.tool, ''); assert.equal(img.size, 'Large'); assert.equal(img.other, 'x');
  assert.equal(L.withNiche({ ...s, tool: 'Ideogram', niche: 'Image' }, 'Image').tool, 'Ideogram');
});

test('settings: changes in passing from Claude are validated', () => {
  const s = L.DEFAULT_SETTINGS;
  assert.equal(L.applySettingsChange(s, { size: 'Large' }).size, 'Large');
  assert.equal(L.applySettingsChange(s, { size: 'XL' }).size, 'Medium');
  assert.equal(L.applySettingsChange(s, { tool: 'Midjourney' }).tool, '', 'tool must fit category');
  const sw = L.applySettingsChange({ ...s, tool: 'Veo' }, { niche: 'Image', tool: 'FLUX' });
  assert.equal(sw.niche, 'Image'); assert.equal(sw.tool, 'FLUX');
  assert.equal(L.applySettingsChange(s, { preview: 'on', lang: 'BG', faceless: false }).preview, true);
  assert.equal(L.applySettingsChange(s, null), s);
});

test('validation: empty, attachment-only and too-long ideas', () => {
  assert.equal(L.validateIdea('   ', 0), 'errEmpty');
  assert.equal(L.validateIdea('', 1), null);
  assert.equal(L.validateIdea('x'.repeat(L.MAX_IDEA + 1), 0), 'errLong');
  assert.equal(L.validateIdea('garage at night', 0), null);
});

test('rules: only the chosen size, category and tool are described', () => {
  const r = L.buildRules({ ...L.DEFAULT_SETTINGS, size: 'Small', tool: 'Runway' });
  assert.match(r, /SMALL: 1 to 2 sentences/);
  assert.doesNotMatch(r, /LARGE:/); assert.doesNotMatch(r, /MEDIUM:/);
  assert.match(r, /VIDEO prompt order/); assert.doesNotMatch(r, /IMAGE prompt order/);
  assert.match(r, /TOOL: Runway:/); assert.doesNotMatch(r, /Kling:/);
  assert.match(r, /FACELESS \(on\)/); assert.match(r, /PREVIEW \(off\)/);
});

test('rules: image, large, preview on, Bulgarian, faces shown', () => {
  const r = L.buildRules({ ...L.DEFAULT_SETTINGS, niche: 'Image', size: 'Large', preview: true, lang: 'BG', faceless: false, tool: 'Ideogram' }, [{ word: 'мазно', reading: 'smooth camera' }], '2026-12-21');
  assert.match(r, /IMAGE prompt order/); assert.match(r, /LARGE: "style_bible"/);
  assert.match(r, /PREVIEW \(on\)/); assert.match(r, /reply language=Bulgarian/); assert.match(r, /fill "smisal"/);
  assert.match(r, /FACELESS \(off\)/); assert.match(r, /Ideogram:/); assert.match(r, /- мазно => smooth camera/);
  assert.match(r, /today=2026-12-21/);
});

test('rules: Other tasks get no camera, faceless or preview instructions', () => {
  const r = L.buildRules({ ...L.DEFAULT_SETTINGS, niche: 'Other', other: 'voiceover', preview: true, tool: 'Veo' });
  assert.match(r, /category=Other \(voiceover\)/);
  assert.match(r, /Use camera and lighting terms ONLY when the task is visual/);
  assert.doesNotMatch(r, /FACELESS/); assert.match(r, /PREVIEW \(off\)/); assert.match(r, /tool=not named/);
});

test('user message: numbering of images, video frames, modes and text files', () => {
  const m = L.buildUserMessage(' garage ', [
    { kind: 'image', name: 'a.jpg' },
    { kind: 'frames', name: 'clip.mov', count: 3, dur: 6, w: 1080, h: 1920, times: [0.05, 3, 5.9] },
    { kind: 'text', name: 'brief.txt', text: 'Barber brief' },
  ], 'animate');
  assert.match(m, /^MY WORDS: garage/);
  assert.match(m, /UPLOAD MODE: Animate it/);
  assert.match(m, /ATTACHED IMAGE #1: a\.jpg/);
  assert.match(m, /images #2-#4 are frames at 0\.1s, 3\.0s, 5\.9s/);
  assert.match(m, /ATTACHED FILE brief\.txt \(context\):\n"""\nBarber brief/);
  assert.doesNotMatch(L.buildUserMessage('x', [{ kind: 'image', name: 'a' }], 'auto'), /UPLOAD MODE/);
});

test('result: invalid answers are rejected, valid ones are cleaned', () => {
  assert.equal(L.normalizeResult(null), null);
  assert.equal(L.normalizeResult([]), null);
  assert.equal(L.normalizeResult({ prompts: [{ text: '  ' }] }), null);
  assert.equal(L.normalizeResult({ question: 'Day or night?' }).question, 'Day or night?');
  const r = L.normalizeResult({
    question: 'ignored', title: 'T', slug: 'Garage Night!', prompts: [{ label: 'Prompt', text: ' A shot. ' }, { text: 7 }, null],
    translated: ['a', 5, null, ''], new_words: [{ word: 'x', reading: 'y' }, { word: '', reading: 'z' }],
    storyboard: { shot: 'giant', figure: 'left', light: 'nope', caption: 'c' }, negative: '', settings_change: { size: 'Large' },
  });
  assert.equal(r.question, '', 'question dropped when there is a prompt');
  assert.equal(r.prompts.length, 1); assert.equal(r.prompts[0].text, 'A shot.');
  assert.deepEqual(r.translated, ['a', '5']);
  assert.deepEqual(r.new_words, [{ word: 'x', reading: 'y' }]);
  assert.deepEqual(r.storyboard, { shot: 'medium', figure: 'left', light: 'back', camera: '', caption: 'c' });
  assert.equal(r.negative, null); assert.equal(r.slug, 'garage-night');
  assert.deepEqual(r.style_bible, []);
});

test('storyboard: caption and camera are escaped', () => {
  const svg = L.storyboardSVG({ shot: 'wide', figure: 'right', light: 'left', camera: '"><x>', caption: '<script>alert(1)</script>' });
  assert.doesNotMatch(svg, /<script>/); assert.doesNotMatch(svg, /"><x>/);
  assert.match(svg, /&lt;script&gt;/);
  for (const shot of ['wide', 'medium', 'close']) for (const light of ['left', 'right', 'top', 'back', 'front'])
    assert.doesNotMatch(L.storyboardSVG({ shot, figure: 'center', light, camera: '', caption: '' }), /NaN|undefined/);
});

test('word ids are valid database path segments and stable', () => {
  for (const w of ['locked in', 'мазно', 'яко!', '.', '..', '  ', 'a/b', 'x'.repeat(300)]) {
    const id = L.wordId(w);
    assert.match(id, /^[A-Za-z0-9_\-.~:@+]+$/, w); assert.ok(id !== '.' && id !== '..'); assert.ok(id.length <= 120);
  }
  assert.equal(L.wordId('Locked In'), L.wordId('locked in'));
  assert.notEqual(L.wordId('мазно'), L.wordId('яко'));
});

test('search, copy-all text, slugs and dates', () => {
  const doc = { title: 'Garage night', words: 'аз сам', r: { prompts: [{ text: 'Low-angle wide shot' }] } };
  assert.ok(L.matchesQuery(doc, 'garage')); assert.ok(L.matchesQuery(doc, 'САМ')); assert.ok(L.matchesQuery(doc, 'low wide'));
  assert.ok(!L.matchesQuery(doc, 'beach')); assert.ok(L.matchesQuery(doc, ''));
  const r = L.normalizeResult({ style_bible: ['A'], prompts: [{ label: 'Shot 1', purpose: 'Hook', text: 'P1' }, { label: 'Shot 2', text: 'P2' }], negative: 'N' });
  assert.equal(L.resultToText(r, { styleBible: 'Style', negative: 'Neg' }), 'Style:\nA\n\nShot 1 — Hook:\nP1\n\nShot 2:\nP2\n\nNeg:\nN');
  assert.equal(L.slugify('Сам в гаража'), 'prompt');
  assert.equal(L.localDate(new Date(2026, 0, 5)), '2026-01-05');
});

test('tools: every tool belongs to one visual category and examples exist for each language', () => {
  for (const tl of L.TOOLS) assert.ok(['Video', 'Image'].includes(tl.niche));
  assert.equal(L.toolsFor('Other').length, 0);
  for (const n of L.NICHES) for (const lang of L.LANGS) assert.ok(L.EXAMPLES[n][lang].length >= 3);
});
