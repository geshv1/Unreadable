// Prompt Translator — interface. Business rules live in logic.js, text in i18n.js.
import {
  MAX_IDEA, NICHES, SIZES, MODES, INTELS, DIRS, HUMAN_STYLES, HUMAN_LANGS, toolsFor, normalizeSettings, withNiche, applySettingsChange, previewAvailable,
  validateIdea, STARTER, wordId, EXAMPLES, buildUserMessage, normalizeResult, slugify, localDate,
  resultToText, matchesQuery, storyboardSVG,
} from './logic.js';
import { generate } from './engine.js';
import { humanize, HUMAN_OPS } from './human.js';
import { searchTerms, DOMAINS } from './knowledge.js';
import { translator } from './i18n.js';

const $ = id => document.getElementById(id);
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
  return e;
};
const ICON = {
  Video: '<path d="M3 7.5A1.5 1.5 0 014.5 6h10A1.5 1.5 0 0116 7.5v9a1.5 1.5 0 01-1.5 1.5h-10A1.5 1.5 0 013 16.5z"/><path d="M16 10.5l5-3v9l-5-3"/>',
  Image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  Other: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  Small: '<path d="M8 12h8"/>', Medium: '<path d="M6 9h12M6 15h12"/>', Large: '<path d="M5 6h14M5 12h14M5 18h14"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0014.5 4h-9A1.5 1.5 0 004 5.5v9A1.5 1.5 0 005.5 16H8"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', edit: '<path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5z"/>',
  redo: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
  fast: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
  smart: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>',
  prompt: '<path d="M4 7h10M4 12h7M4 17h5"/><path d="M15 14l3 3 4-6"/>',
  human: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  everyday: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 007 0M9 9.5h.01M15 9.5h.01"/>',
  slang: '<path d="M12 3c1 3 4 4.5 4 8.5a4 4 0 01-8 0c0-1.5.6-2.6 1.5-3.5.2 1.6 1 2.4 2 2.5-.5-2.5-.3-5 .5-7.5z"/>',
  thoughts: '<path d="M7 15a4 4 0 01-.5-8 5 5 0 019.6-.8A3.5 3.5 0 1117 15z"/><circle cx="8" cy="19" r="1.2"/><circle cx="5" cy="21.5" r=".7"/>',
  command: '<path d="M5 12h12M13 7l5 5-5 5"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  research: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
};
const icon = (name, cls = 'ic') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', cls); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICON[name]; return s; };
const btn = (variant, label, onclick, iconName, extra = {}) => h('button', { class: 'btn ' + variant, type: 'button', onclick, ...extra }, iconName ? icon(iconName) : null, h('span', { text: label }));

/* ================= state ================= */
const store = (() => { try { return window.localStorage; } catch { return null; } })();
const loadSettings = () => { try { return normalizeSettings(JSON.parse(store?.getItem('pt.settings') || 'null')); } catch { return normalizeSettings(null); } };
const state = {
  settings: loadSettings(),
  idea: '', mode: 'auto', view: 'create',
  turns: [],          // conversation (text only) for refinements
  current: null,      // {id, r, words, settings, created, saveState}
  lastReq: null,      // {msg, history, isFollow}
};
let t = translator(state.settings.lang);
let atts = [];        // {kind, name, blobs, thumb, count, dur, w, h, times, text}
let sample = null, sampleChecked = false, limits = null, db = null, uid = null;
let savedDocs = [], savedStatus = 'loading', myWords = [], wordsStatus = 'loading';
let busy = false, ctl = null, tick = null, detailId = null;

const persist = () => { try { store?.setItem('pt.settings', JSON.stringify(state.settings)); } catch {} };

/* ================= toast + dialog ================= */
let toastTimer;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3200); }
function ask(message, { input = null, okLabel = t('confirm'), danger = false } = {}) {
  const d = $('dlg');
  $('dlgMsg').textContent = message;
  $('dlgField').hidden = !input;
  if (input) { $('dlgLabel').textContent = input.label; $('dlgInput').value = input.value || ''; }
  $('dlgCancel').textContent = t('cancel'); $('dlgOk').textContent = okLabel;
  $('dlgOk').classList.toggle('danger', danger);
  return new Promise(res => {
    d.addEventListener('close', () => res(d.returnValue === 'ok' ? (input ? $('dlgInput').value.trim() : true) : null), { once: true });
    d.returnValue = ''; d.showModal();
    (input ? $('dlgInput') : $('dlgCancel')).focus();
  });
}

/* ================= static text + controls ================= */
function applyText() {
  document.documentElement.lang = state.settings.lang === 'BG' ? 'bg' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(e => { e.placeholder = t(e.dataset.i18nPh); });
  document.querySelector(`.lang input[value=${state.settings.lang}]`).checked = true;
  renderMic();
}

function radioCard(name, value, title, desc, checked, iconName, disabled = false) {
  return h('label', { class: 'card' + (disabled ? ' off' : '') },
    h('input', { type: 'radio', name, value, checked, disabled }),
    icon(iconName),
    h('b', { text: title }), desc ? h('small', { text: desc }) : null,
    h('span', { class: 'tick', 'aria-hidden': 'true' }, icon('check', '')));
}

function renderControls() {
  const s = state.settings;
  const human = s.dir === 'human';
  $('form').dataset.dir = s.dir;
  $('dirs').replaceChildren(...DIRS.map(d => radioCard('dir', d, t('dir_' + d), t('dirDesc_' + d), s.dir === d, d)));
  $('hstyles').replaceChildren(...HUMAN_STYLES.map(x => radioCard('hstyle', x, t('hs_' + x), t('hsDesc_' + x), s.hstyle === x, x)));
  $('hlang').replaceChildren(...HUMAN_LANGS.map(x => h('option', { value: x, text: t('hl_' + x) })));
  $('hlang').value = s.hlang;
  $('tagline').textContent = t(human ? 'taglineH' : 'tagline');
  $('ideaLabel').textContent = t(human ? 'ideaLabelH' : 'ideaLabel');
  $('createTxt').textContent = t(human ? 'createH' : 'create');
  $('cats').replaceChildren(...NICHES.map(n => radioCard('niche', n, t('cat_' + n), t('catDesc_' + n), s.niche === n, n)));
  $('sizes').replaceChildren(...SIZES.map(z => radioCard('size', z, t('size_' + z), t('sizeDesc_' + z), s.size === z, z)));
  const noSearch = limits && !limits.webSearch;
  $('intels').replaceChildren(...INTELS.map(m => radioCard('intel', m, t('intel_' + m), t('intelDesc_' + m), s.intel === m, m, m === 'research' && noSearch)));
  $('intelHelp').textContent = noSearch ? t('researchNA') : t('intelHelp_' + s.intel);
  $('otherWrap').hidden = s.niche !== 'Other';
  $('other').value = s.other;
  // tool select: only tools that fit the category
  const tools = toolsFor(s.niche);
  $('toolWrap').hidden = !tools.length;
  $('tool').replaceChildren(h('option', { value: '', text: t('toolAny') }), ...tools.map(x => h('option', { value: x.id, text: x.id + ' — ' + t('tool_' + x.id) })));
  $('tool').value = s.tool;
  $('toolHelp').textContent = tools.length ? t('toolHelp') : t('toolNA');
  const pv = previewAvailable(s);
  $('preview').checked = pv && s.preview; $('preview').disabled = !pv;
  $('previewHelp').textContent = pv ? t('previewHelp') : t('previewNA');
  $('faceless').checked = s.faceless; $('faceless').disabled = s.niche === 'Other';
  renderExamples(); renderModes(); updateCount();
}

function renderExamples() {
  const list = EXAMPLES[state.settings.dir === 'human' ? 'Human' : state.settings.niche][state.settings.lang];
  $('idea').placeholder = list[0];
  $('examples').replaceChildren(...list.map(x => h('button', { class: 'chip', type: 'button', text: x, onclick: () => { $('idea').value = x; onIdeaInput(); $('idea').focus(); } })));
  $('examplesWrap').hidden = !!$('idea').value.trim();
}

function renderModes() {
  $('modes').hidden = !atts.length;
  $('modeChips').replaceChildren(...MODES.map(m => h('label', {}, h('input', { type: 'radio', name: 'mode', value: m, checked: state.mode === m }), h('span', { text: t('mode_' + m) }))));
}

function setSettings(next) {
  const ae = document.activeElement;
  const refocus = ae?.type === 'radio' && ae.name && ae.name !== 'lang' ? `input[name="${ae.name}"][value="${CSS.escape(ae.value)}"]` : null;
  state.settings = next; persist();
  const langChanged = t !== null && translator(next.lang)('locale') !== t('locale');
  t = translator(next.lang);
  applyText(); renderControls();
  if (langChanged) { renderAll(); }
  if (refocus) document.querySelector(refocus)?.focus();
}

/* --- events on the form --- */
$('cats').addEventListener('change', e => setSettings(withNiche(state.settings, e.target.value)));
$('sizes').addEventListener('change', e => setSettings({ ...state.settings, size: e.target.value }));
$('dirs').addEventListener('change', e => { setSettings({ ...state.settings, dir: e.target.value }); setIdeaError(null); });
$('hstyles').addEventListener('change', e => setSettings({ ...state.settings, hstyle: e.target.value }));
$('hlang').addEventListener('change', e => setSettings({ ...state.settings, hlang: e.target.value }));
$('intels').addEventListener('change', e => setSettings({ ...state.settings, intel: e.target.value }));
$('tool').addEventListener('change', e => setSettings({ ...state.settings, tool: e.target.value }));
$('preview').addEventListener('change', e => setSettings({ ...state.settings, preview: e.target.checked }));
$('faceless').addEventListener('change', e => setSettings({ ...state.settings, faceless: e.target.checked }));
$('other').addEventListener('change', e => setSettings({ ...state.settings, other: e.target.value.trim().slice(0, 80) }));
$('modeChips').addEventListener('change', e => { state.mode = e.target.value; });
document.querySelectorAll('.lang input').forEach(r => r.addEventListener('change', e => setSettings({ ...state.settings, lang: e.target.value })));

function updateCount() {
  const n = $('idea').value.length;
  const c = $('ideaCount');
  c.textContent = n ? t('counter', { n, max: MAX_IDEA }) : '';
  c.classList.toggle('over', n > MAX_IDEA);
}
function autosize() { const a = $('idea'); a.style.height = 'auto'; a.style.height = Math.min(a.scrollHeight + 2, innerHeight * .55) + 'px'; }
function onIdeaInput() {
  state.idea = $('idea').value; updateCount(); autosize();
  $('examplesWrap').hidden = !!state.idea.trim();
  if ($('idea').getAttribute('aria-invalid') === 'true' && !validateIdea(state.idea, atts.length)) setIdeaError(null);
}
$('idea').addEventListener('input', onIdeaInput);
function setIdeaError(key) {
  $('ideaErr').textContent = key ? t(key, { max: MAX_IDEA }) : '';
  if (key) $('idea').setAttribute('aria-invalid', 'true'); else $('idea').removeAttribute('aria-invalid');
}

// Hide the bottom bar only while the on-screen keyboard is open, so it never sits on top of it.
const vv = window.visualViewport;
const kb = () => document.body.classList.toggle('typing', !!vv && innerHeight - vv.height > 150);
vv?.addEventListener('resize', kb);

/* ================= attachments ================= */
$('attBtn').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = '';
  if (!files.length) return;
  $('attBtn').disabled = true; toast(t('readingFiles'));
  for (const f of files) {
    const isVideo = f.type.startsWith('video/') || /\.(mov|mp4|m4v|webm)$/i.test(f.name);
    try {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) { toast(t('pdfNo')); continue; }
      if (f.type.startsWith('image/')) { const b = await shrink(f); atts.push({ kind: 'image', name: f.name, blobs: [b], thumb: URL.createObjectURL(b), count: 1 }); }
      else if (isVideo) { const v = await videoFrames(f); atts.push({ kind: 'frames', name: f.name, blobs: v.frames, thumb: URL.createObjectURL(v.frames[0]), count: v.frames.length, ...v }); }
      else { const text = (await f.text()).slice(0, 8000); atts.push({ kind: 'text', name: f.name, blobs: [], text, count: 0 }); }
    } catch { toast(isVideo ? t('videoFail', { name: f.name }) : t('imageFail', { name: f.name })); }
  }
  $('attBtn').disabled = false; renderAtts(); onIdeaInput();
});
function shrink(file, max = 1280) {
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob(b => (b ? res(b) : rej(new Error('encode'))), 'image/jpeg', .85);
    };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('decode')); };
    img.src = u;
  });
}
const once = (target, ev, ms = 8000) => new Promise((res, rej) => {
  const done = fn => x => { clearTimeout(to); target.removeEventListener(ev, ok); target.removeEventListener('error', bad); fn(x); };
  const ok = done(res), bad = done(() => rej(new Error('media')));
  const to = setTimeout(bad, ms);
  target.addEventListener(ev, ok); target.addEventListener('error', bad);
});
async function videoFrames(file) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  const u = URL.createObjectURL(file); v.src = u;
  try {
    await once(v, 'loadedmetadata');
    const dur = v.duration; if (!isFinite(dur) || dur <= 0 || !v.videoWidth) throw new Error('meta');
    try { await v.play(); v.pause(); } catch {}
    const n = dur < 4 ? 4 : 6, times = Array.from({ length: n }, (_, i) => Math.min(dur - 0.1, Math.max(0.05, dur * i / (n - 1))));
    const k = Math.min(1, 768 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    const frames = [];
    for (const x of times) {
      v.currentTime = x; await once(v, 'seeked');
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .8)); if (b) frames.push(b);
    }
    if (!frames.length) throw new Error('frames');
    return { frames, dur, w: v.videoWidth, h: v.videoHeight, times };
  } finally { URL.revokeObjectURL(u); v.removeAttribute('src'); v.load(); }
}
function renderAtts() {
  $('atts').replaceChildren(...atts.map((a, i) => h('li', { class: 'att' },
    a.thumb ? h('img', { src: a.thumb, alt: a.name }) : h('span', { text: a.name }),
    a.kind === 'frames' ? h('span', { class: 'tag', text: Math.round(a.dur) + ' s' }) : null,
    h('button', { class: 'x', type: 'button', 'aria-label': t('remove', { name: a.name }), onclick: () => { if (a.thumb) URL.revokeObjectURL(a.thumb); atts.splice(i, 1); renderAtts(); } }, icon('x', '')))));
  if (!atts.length) state.mode = 'auto';
  renderModes();
}

/* ================= generation ================= */
const ERR = { rate_limited: 'err_rate_limited', refused: 'err_refused', invalid_json: 'err_invalid', invalid: 'err_invalid', empty_completion: 'err_invalid',
  image_rejected: 'err_image_rejected', images_unavailable: 'err_image_rejected', not_granted: 'err_not_granted', sampling_disabled: 'noClaude',
  not_declared: 'noClaude', capability_disabled: 'noClaude', capability_removed: 'noClaude', session_expired: 'err_session_expired', prompt_too_large: 'err_prompt_too_large' };
const RETRYABLE = new Set(['stopped', 'rate_limited', 'invalid_json', 'invalid', 'empty_completion', 'upstream_error', 'refused', 'offline', 'generic', 'transform_error']);

$('createBtn').addEventListener('click', async () => {
  if (busy) return;
  if (voiceOn()) await stopVoice(); // keep the last words that were still arriving
  const idea = $('idea').value;
  if (state.settings.dir === 'human') {
    // AI → Human: only the pasted text counts; attachments belong to the prompt direction
    const err = validateIdea(idea, 0);
    setIdeaError(err === 'errEmpty' ? 'errEmptyH' : err);
    if (err) { $('idea').focus(); return; }
    run({ human: true, msg: idea.trim(), idea: idea.trim(), history: [], isFollow: false, words: idea.trim(), images: [] });
    return;
  }
  const err = validateIdea(idea, atts.length);
  setIdeaError(err);
  if (err) { $('idea').focus(); return; }
  const meta = atts.map(a => ({ kind: a.kind, name: a.name, count: a.count, dur: a.dur, w: a.w, h: a.h, times: a.times, text: a.text }));
  const msg = buildUserMessage(idea, meta, state.mode);
  run({ msg, idea: idea.trim(), atts: meta, mode: state.mode, history: [], isFollow: false, words: idea.trim() || atts.map(a => a.name).join(', '), images: atts.flatMap(a => a.blobs) });
});
$('stopBtn').addEventListener('click', () => ctl?.abort());

function setBusy(on) {
  busy = on;
  $('createBtn').disabled = on;
  if (on && voiceOn()) stopVoice();
  document.querySelectorAll('[data-needs-idle]').forEach(b => { b.disabled = on; });
  $('output').setAttribute('aria-busy', String(on));
  $('status').hidden = !on;
  clearInterval(tick);
  if (on) {
    const started = Date.now();
    stageKey = 'working';
    const upd = () => { $('statusTxt').textContent = t(stageKey, { s: Math.round((Date.now() - started) / 1000), n: stageN }); };
    updStatus = upd;
    upd(); tick = setInterval(upd, 1000);
  }
}
let stageKey = 'working', stageN = 0, updStatus = () => {};
function onStage(st, info) { stageKey = 'stage_' + st; stageN = info?.n || 0; updStatus(); }

// Research results are cached in his private storage so the same lookup is not repeated for days.
const cacheId = k => k.replace(/[^a-z0-9-]+/gi, '-').slice(0, 140) || 'x';
const researchCache = {
  async get(k) { if (!db || !uid) return null; const sn = await db.collection('data/users/' + uid + '/research/items').doc(cacheId(k)).get(); return sn.exists ? JSON.parse(sn.data().json) : null; },
  async set(k, v) { if (!db || !uid) return; await db.collection('data/users/' + uid + '/research/items').doc(cacheId(k)).set({ json: JSON.stringify(v), expires: v.expires }); },
};

function showAlert(code) {
  const box = $('alert'); box.replaceChildren();
  if (!code) return;
  const key = ERR[code] || (code === 'offline' ? 'offline' : code === 'stopped' ? 'stopped' : 'err_generic');
  const row = h('div', { class: 'row' });
  if (RETRYABLE.has(code) && state.lastReq) row.append(btn('primary sm', t('retry'), () => run(state.lastReq), 'redo', { 'data-needs-idle': true }));
  row.append(btn('ghost sm', t('close'), () => box.replaceChildren()));
  box.append(h('div', { class: 'alert', role: 'alert' }, h('p', { text: t(key) }), row));
}

async function getSample() {
  if (!sampleChecked && window.claude?.use) {
    sample = await window.claude.use('sample'); sampleChecked = true;
    if (sample) { limits = await sample.limits().catch(() => null); renderControls(); }
  }
  return sample;
}

// req: {msg, history, isFollow, words, images, keepId}
async function run(req) {
  if (busy) return;
  showAlert(null);
  if (navigator.onLine === false) { state.lastReq = req; showAlert('offline'); return; }
  const s = await getSample();
  if (!s) { showAlert('not_declared'); return; }
  const human = req.human ?? (req.isFollow && state.current?.settings?.dir === 'human');
  let images = human ? [] : req.images || [];
  const cap = limits?.images?.maxCount ?? 0;
  if (images.length && !cap) { showAlert('images_unavailable'); return; }
  if (images.length > cap) { toast(t('tooManyImages', { n: cap })); images = images.slice(0, cap); }
  state.lastReq = req;
  ctl = new AbortController();
  setBusy(true);
  try {
    const settings = state.settings;
    const idea = req.idea ?? (state.current?.words || '');
    const env = { sample: s, limits, cache: researchCache, now: () => Date.now(), signal: ctl.signal, onStage };
    const out = human ? await humanize({ ...env, onStage: st => onStage(st === 'write' ? 'human' : st) }, {
      settings: req.isFollow && state.current?.settings ? { ...state.current.settings, hstyle: settings.hstyle, hlang: settings.hlang } : settings,
      text: req.isFollow ? req.followText : req.msg, op: req.op, history: req.history || [], labels: { human: t('humanVersion') },
    }) : await generate(env, {
      settings, idea, atts: req.atts || [], mode: req.mode || 'auto', msg: req.msg, op: req.op, opExtra: req.opExtra, followText: req.followText,
      attsText: (req.atts || []).map(a => a.kind + ' ' + a.name).join(', '), images, words: myWords, history: req.history || [], today: localDate(),
      intel: settings.intel,
      task: req.isFollow && state.current?.meta?.task ? state.current.meta.task : undefined,
    });
    const r = out.r;
    if (r.settings_change) setSettings(applySettingsChange(state.settings, r.settings_change));
    const memo = req.msg + (images.length ? `\n[${images.length} image(s) were attached to this message]` : '');
    state.turns = [...req.history, { role: 'user', content: human && !req.isFollow ? 'TEXT TO SAY LIKE A HUMAN:\n' + memo : memo }, { role: 'assistant', content: out.memo || JSON.stringify(r) }].slice(-10);
    const keep = (req.isFollow || req.regen) && state.current;
    state.current = {
      id: keep ? state.current.id : null,
      created: keep ? state.current.created : Date.now(),
      words: req.regen && state.current ? state.current.words : req.isFollow ? (state.current?.words || '') + ' → ' + req.followText : req.words,
      r, settings: { ...state.settings, dir: human ? 'human' : 'prompt' }, saveState: 'idle', meta: out.meta,
    };
    if (!req.isFollow && !req.regen) { $('idea').value = ''; onIdeaInput(); atts.forEach(a => a.thumb && URL.revokeObjectURL(a.thumb)); atts = []; renderAtts(); }
    renderResult(true);
    if (!r.question) await saveCurrent();
  } catch (e) {
    const code = e?.code || 'generic';
    if (code === 'cancelled') showAlert('stopped');
    else showAlert(code === 'upstream_error' ? 'generic' : code);
  } finally { setBusy(false); }
}

function refine(text) {
  const v = text.trim();
  if (!v || busy || !state.current) return;
  run({ msg: v, followText: v, history: state.turns, isFollow: true, images: [] });
}
// Targeted operations on the current result (see OPS in engine.js).
function runOp(op, label, extra = '') {
  if (busy || !state.current) return;
  run({ op, opExtra: extra, msg: label, followText: label, history: state.turns, isFollow: true, images: [] });
}
function adaptTo(tool) {
  if (!tool || busy || !state.current) return;
  setSettings({ ...state.settings, tool });
  runOp('adapt', t('adaptTo') + ' ' + tool);
}
async function useAlternative(i) {
  const cur = state.current; if (!cur) return;
  const alt = cur.r.alternatives[i]; const main = cur.r.prompts[0];
  cur.r.prompts[0] = { ...main, text: alt.text };
  cur.r.alternatives[i] = { label: t('previousVersion'), direction: cur.r.direction || '', text: main.text };
  if (alt.direction) cur.r.direction = alt.direction;
  const last = state.turns[state.turns.length - 1];
  if (last?.role === 'assistant') last.content = JSON.stringify(cur.r);
  renderResult(true);
  await saveCurrent();
}
function regenerate() {
  const last = state.lastReq;
  if (!last || busy) return;
  run({ ...last, regen: true });
}

/* ================= saving ================= */
async function saveCurrent() {
  const cur = state.current; if (!cur || cur.r.question) return;
  if (!db || !uid) { cur.saveState = 'off'; renderSaveChip(); return; }
  cur.saveState = 'saving'; renderSaveChip();
  const id = cur.id || localDate() + '-' + slugify(cur.r.slug) + '-' + Math.random().toString(36).slice(2, 6);
  try {
    await db.collection('data/users/' + uid).doc(id).set({
      title: cur.r.title || cur.r.slug, date: localDate(new Date(cur.created)), created: cur.created, updated: Date.now(),
      words: cur.words || '', settings: cur.settings, r: JSON.parse(JSON.stringify(cur.r)),
      meta: cur.meta ? JSON.parse(JSON.stringify(cur.meta)) : null,
    });
    cur.id = id; cur.saveState = 'ok';
  } catch (e) { cur.saveState = e?.code === 'quota_exceeded' ? 'full' : 'bad'; }
  renderSaveChip();
}
function renderSaveChip() {
  const el = document.querySelector('#result .savechip'); if (!el || !state.current) return;
  const st = state.current.saveState;
  el.className = 'savechip' + (st === 'ok' ? ' ok' : st === 'bad' || st === 'full' || st === 'off' ? ' bad' : '');
  el.replaceChildren();
  if (st === 'saving') el.append(t('saving'));
  else if (st === 'ok') el.append(icon('check'), t('savedOk'));
  else if (st === 'off') el.append(t('saveOff'));
  else if (st === 'full') el.append(t('storageFull'));
  else if (st === 'bad') el.append(t('saveFail'), ' ', btn('ghost sm', t('saveRetry'), saveCurrent));
}

/* ================= result view (shared by Create and Saved) ================= */
async function copyText(text, button, selectEl) {
  try {
    await navigator.clipboard.writeText(text);
    const span = button.querySelector('span'); const was = span.textContent;
    span.textContent = t('copied'); button.firstChild.replaceWith(icon('check'));
    setTimeout(() => { span.textContent = was; button.firstChild.replaceWith(icon('copy')); }, 1600);
  } catch {
    if (selectEl) { const rg = document.createRange(); rg.selectNodeContents(selectEl); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg); }
    toast(t('copyFail'));
  }
}

function tagsFor(s) {
  if (!s) return null;
  if (s.dir === 'human') return h('ul', { class: 'tags', 'aria-label': t('usedSettings') }, [t('dir_human'), t('hs_' + s.hstyle), t('hl_' + s.hlang)].map(x => h('li', { text: x })));
  const items = [t('cat_' + s.niche) + (s.niche === 'Other' && s.other ? ': ' + s.other : ''), t('size_' + s.size)];
  if (s.tool) items.push(s.tool);
  if (s.preview && s.niche !== 'Other') items.push(t('preview_on'));
  if (s.faceless && s.niche !== 'Other') items.push(t('faceless_on'));
  items.push(s.lang === 'BG' ? 'БГ' : 'EN');
  return h('ul', { class: 'tags', 'aria-label': t('usedSettings') }, items.map(x => h('li', { text: x })));
}

// rec: {r, settings, words?}; onEdit(i, newText) -> Promise<boolean>
function resultView(rec, { live = false, onEdit } = {}) {
  const r = rec.r;
  const wrap = h('article', { class: 'result', 'aria-labelledby': 'resH' + (live ? 'L' : 'S') });
  const head = h('div', { class: 'res-head' }, h('h2', { id: 'resH' + (live ? 'L' : 'S'), tabindex: '-1', text: r.question ? t('questionTitle') : (live ? t(rec.settings?.dir === 'human' ? 'resultTitleH' : 'resultTitle') : (r.title || t('resultTitle'))) }), tagsFor(rec.settings));
  wrap.append(head);
  if (r.question) {
    wrap.append(h('p', { class: 'meaning', text: r.question }));
    if (live) wrap.append(refineForm(t('answerLabel'), t('answerPh')));
    return wrap;
  }
  if (r.direction) wrap.append(h('p', { class: 'direction' }, h('b', { text: t('direction') + ': ' }), r.direction));
  if (r.style_bible.length) wrap.append(promptBlock(t('styleBible'), '', r.style_bible.join('\n'), null));
  const human = rec.settings?.dir === 'human';
  r.prompts.forEach((p, i) => wrap.append(promptBlock(human ? t('humanVersion') : r.prompts.length > 1 ? p.label : t('prompt'), p.purpose, p.text, onEdit ? txt => onEdit(i, txt) : null)));
  if (r.negative) wrap.append(promptBlock(t('negative'), t('negHelp'), r.negative, null));
  if (r.smisal) wrap.append(h('p', { class: 'meaning', lang: 'bg' }, h('b', { text: t('meaning') + ': ' }), r.smisal));
  if (r.alternatives?.length) {
    wrap.append(h('section', { class: 'sec alts' }, h('h3', { text: t('alternatives') }),
      ...r.alternatives.map((a, i) => {
        const body = h('p', { class: 'ptext', text: a.text });
        const cp = btn('secondary sm', t('copy'), () => copyText(a.text, cp, body), 'copy', { 'aria-label': t('copy') + ': ' + a.label });
        return h('div', { class: 'alt' }, h('h4', { text: a.label }), a.direction ? h('p', { class: 'purpose', text: a.direction }) : null, body,
          h('div', { class: 'blk-actions' }, cp, live ? btn('ghost sm', t('useThis'), () => useAlternative(i), 'check', { 'data-needs-idle': true, disabled: busy }) : null));
      })));
  }
  const why = whyPanel(r, rec.meta);
  if (why) wrap.append(why);
  const list = (title, items) => items.length ? h('section', { class: 'sec' }, h('h3', { text: title }), h('ul', {}, items.map(x => h('li', { text: x })))) : null;
  wrap.append(...[list(t('translated'), r.translated), list(t('fromRef'), r.from_reference)].filter(Boolean));
  if (r.new_words.length) {
    wrap.append(h('section', { class: 'sec' }, h('h3', { text: t('newWords') }), h('p', { class: 'help', text: t('newWordsHelp') }),
      h('ul', { class: 'nw' }, r.new_words.map(w => {
        const has = myWords.some(m => m.word.toLowerCase() === w.word.toLowerCase());
        const b = btn('secondary sm', has ? t('added') : t('add'), async () => {
          b.disabled = true;
          const ok = await addWord(w.word, w.reading);
          if (ok) { b.querySelector('span').textContent = t('added'); b.firstChild.replaceWith(icon('check')); } else b.disabled = false;
        }, has ? 'check' : 'plus', { disabled: has });
        return h('li', {}, h('p', {}, h('b', { text: '“' + w.word + '”' }), ' → ' + w.reading), b);
      }))));
  }
  wrap.append(...[list(t('variations'), r.variations), list(t('notes'), r.notes)].filter(Boolean));
  if (r.storyboard) {
    const fig = h('figure', { class: 'sec', style: 'margin:0' }, h('h3', { text: t('previewLabel') }));
    const holder = h('div'); holder.innerHTML = storyboardSVG(r.storyboard, t('previewLabel'), t('sketchFoot'));
    fig.append(holder, h('figcaption', { class: 'help', text: t('sketchNote') }));
    wrap.append(fig);
  }
  return wrap;
}

const safeLink = (url, text) => (/^https:\/\//.test(url) ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: text || url }) : h('span', { text: text || url }));
const fmtDate = iso => { const d = new Date(iso); return isNaN(d) ? String(iso || '') : new Intl.DateTimeFormat(t('locale'), { day: 'numeric', month: 'short', year: 'numeric' }).format(d); };

// "Why this works": compact explanation of the decisions, the tool facts, the research and the check.
function whyPanel(r, meta) {
  if (!meta && !r.decisions?.length) return null;
  const parts = [];
  if (r.decisions?.length) parts.push(h('div', {}, h('h4', { text: t('whyDecisions') }), h('ul', {}, r.decisions.map(x => h('li', { text: x })))));
  if (meta?.plan?.objective) parts.push(h('p', {}, h('b', { text: t('whyObjective') + ': ' }), meta.plan.objective));
  if (meta?.tool) parts.push(h('p', {}, h('b', { text: t('whyTool') + ': ' }), meta.tool.current + ' · ' + t('checkedOn', { d: fmtDate(meta.tool.verified) }) + ' · ',
    ...meta.tool.sources.flatMap((x, i) => [i ? ', ' : '', safeLink(x.url, x.title)])));
  const rs = meta?.research;
  if (rs && rs.status !== 'none') {
    const head = h('p', {}, h('b', { text: t('whyResearch') + ': ' }), t('research_' + rs.status, { n: rs.sources?.length || 0, d: rs.topics?.[0]?.retrievedAt ? fmtDate(rs.topics[0].retrievedAt) : '' }));
    const box = h('div', { class: 'research' }, head);
    if (rs.findings?.length) box.append(h('ul', {}, rs.findings.map(f => h('li', {}, h('span', { class: 'kind k-' + f.kind, text: t('kind_' + f.kind) }), ' ', f.point, ' ',
      h('span', { class: 'src' }, '(', safeLink(f.url, f.title || new URL(f.url).hostname), f.date ? ', ' + f.date : '', ')')))));
    if (rs.trends?.length) box.append(h('h4', { text: t('whyTrends') }), h('ul', {}, rs.trends.map(x => h('li', {}, h('b', { text: x.name }), ': ' + x.description + ' ',
      h('span', { class: 'src' }, '(' + t('conf_' + x.confidence) + ', ' + t('seenOn', { d: fmtDate(x.verified) }) + ', ', safeLink(x.url, x.title || new URL(x.url).hostname), ')')))));
    if (rs.conflicts?.length) box.append(h('p', { class: 'help' }, h('b', { text: t('whyConflicts') + ': ' }), rs.conflicts.join(' · ')));
    if (rs.dropped) box.append(h('p', { class: 'help', text: t('droppedClaims', { n: rs.dropped }) }));
    parts.push(box);
  }
  if (meta?.checks) {
    const left = meta.checks.filter(x => x.sev !== 'info');
    const info = meta.checks.filter(x => x.sev === 'info');
    parts.push(h('div', {}, h('h4', { text: t('whyCheck') }),
      h('p', { class: 'help', text: (meta.repaired ? t('checkRepaired') + ' ' : '') + (left.length ? t('checkLeft', { n: left.length }) : t('checkClean')) }),
      left.length || info.length ? h('ul', {}, [...left, ...info].map(x => h('li', { text: x.msg }))) : null));
  }
  if (meta?.timings) {
    const tm = meta.timings; const sec = ms => (ms / 1000).toFixed(1) + ' s';
    parts.push(h('p', { class: 'help timing', text: (meta.kind === 'human' ? t('dir_human') : t('intel_' + meta.intel)) + ' · ' + ['plan', 'research', 'write', 'repair'].filter(k => tm[k] != null).map(k => t('t_' + k) + ' ' + sec(tm[k])).join(' · ') + ' · ' + t('t_total') + ' ' + sec(tm.total) }));
  }
  if (!parts.length) return null;
  return h('details', { class: 'sec why' }, h('summary', { text: t('whyTitle') }), ...parts);
}

function promptBlock(label, purpose, text, onSave) {
  const body = h('p', { class: 'ptext', text });
  const head = h('div', { class: 'blk-head' }, h('h3', { text: label }), purpose ? h('p', { class: 'purpose', text: purpose }) : null);
  const blk = h('section', { class: 'blk' }, head, body);
  let current = text;
  const copyB = btn('primary sm', t('copy'), () => copyText(current, copyB, body), 'copy', { 'aria-label': t('copy') + ': ' + label });
  const actions = h('div', { class: 'blk-actions' }, copyB);
  if (onSave) {
    const editB = btn('ghost sm', t('edit'), () => {
      const ta = h('textarea', { 'aria-label': t('editLabel', { label }) }); ta.value = current;
      const saveB = btn('primary sm', t('save'), async () => {
        const v = ta.value.trim(); if (!v) { ta.focus(); return; }
        saveB.disabled = true;
        const ok = await onSave(v);
        if (ok === false) { saveB.disabled = false; toast(t('editFail')); return; }
        current = v; body.textContent = v; ta.replaceWith(body); edRow.replaceWith(actions); toast(t('editedSaved')); editB.focus();
      }, 'check');
      const cancelB = btn('ghost sm', t('cancel'), () => { ta.replaceWith(body); edRow.replaceWith(actions); editB.focus(); });
      const edRow = h('div', { class: 'blk-actions' }, saveB, cancelB);
      body.replaceWith(ta); actions.replaceWith(edRow); ta.focus();
    }, 'edit', { 'aria-label': t('edit') + ': ' + label });
    actions.append(editB);
  }
  blk.append(actions);
  return blk;
}

function refineForm(labelText, ph) {
  const id = 'refine' + Math.random().toString(36).slice(2, 6);
  const inp = h('input', { type: 'text', id, placeholder: ph, autocomplete: 'off', enterkeyhint: 'send' });
  const send = h('button', { class: 'btn primary', type: 'submit', 'data-needs-idle': true, disabled: busy }, icon('send'), h('span', { text: t('send') }));
  return h('form', { class: 'refine', onsubmit: e => { e.preventDefault(); const v = inp.value; if (!v.trim() || busy) return; inp.value = ''; refine(v); } },
    h('label', { for: id, class: 'h4', text: labelText }), h('div', { class: 'row' }, inp, send));
}

async function editLivePrompt(i, text) {
  const cur = state.current; if (!cur) return false;
  cur.r.prompts[i].text = text;
  // keep the conversation in step, so a refinement starts from the edited prompt
  const last = state.turns[state.turns.length - 1];
  if (last?.role === 'assistant') last.content = JSON.stringify(cur.r);
  if (cur.id && db && uid) {
    try { await db.collection('data/users/' + uid).doc(cur.id).update({ r: JSON.parse(JSON.stringify(cur.r)), updated: Date.now() }); }
    catch { return false; }
  }
  return true;
}

function renderResult(focus) {
  const box = $('result'); box.replaceChildren();
  const cur = state.current;
  if (!cur) {
    if (matchMedia('(min-width: 960px)').matches) box.append(h('p', { class: 'empty-out', text: t('emptyOut') }));
    return;
  }
  const view = resultView(cur, { live: true, onEdit: cur.r.question ? null : editLivePrompt });
  if (!cur.r.question) {
    const copyAll = btn('secondary sm', t('copyAll'), () => copyText(resultToText(cur.r, { styleBible: t('styleBible'), negative: t('negative') }), copyAll, null), 'copy');
    const tools = toolsFor(cur.settings?.niche || state.settings.niche).filter(x => x.id !== (cur.settings?.tool || ''));
    const adaptSel = h('select', { id: 'adaptSel', 'aria-label': t('adaptTo') }, h('option', { value: '', text: t('adaptPick') }), ...tools.map(x => h('option', { value: x.id, text: x.id })));
    const isHuman = cur.settings?.dir === 'human';
    if (isHuman) tools.length = 0; // no "adapt to a tool" for human words
    const ops = isHuman ? HUMAN_OPS.map(o => 'h_' + o) : ['shorter', 'longer', 'realistic', 'natural', 'creative', 'cinematic', 'premium', 'viral', 'direction', 'alternatives'];
    view.append(
      h('section', { class: 'ops', 'aria-labelledby': 'opsH' }, h('h3', { id: 'opsH', class: 'h4', text: t('opsTitle') }),
        h('div', { class: 'chips' }, ops.map(op => h('button', { class: 'chip', type: 'button', 'data-needs-idle': true, disabled: busy, text: t('op_' + op), onclick: () => runOp(op.replace(/^h_/, ''), t('op_' + op)) }))),
        tools.length ? h('div', { class: 'row adapt' }, adaptSel, btn('secondary sm', t('adaptGo'), () => adaptTo(adaptSel.value), 'redo', { 'data-needs-idle': true, disabled: busy })) : null),
      refineForm(t('refineLabel'), t('refinePh')),
      h('div', { class: 'res-actions' },
        copyAll,
        btn('ghost sm', t('regenerate'), regenerate, 'redo', { 'data-needs-idle': true, disabled: busy }),
        btn('ghost sm', t(isHuman ? 'newH' : 'newPrompt'), newPrompt, 'plus'),
        h('span', { class: 'savechip', role: 'status' })));
  }
  box.append(view);
  renderSaveChip();
  if (focus) view.querySelector('h2').focus();
}

function newPrompt() {
  ctl?.abort();
  state.current = null; state.turns = []; state.lastReq = null;
  showAlert(null); renderResult(false);
  scrollTo({ top: 0 }); $('idea').focus();
}

/* ================= Saved ================= */
function savedRecords() { return savedDocs.map(d => ({ id: d.id, ...d.data() })); }
function renderSaved() {
  const q = $('savedSearch').value;
  const st = $('savedState'), list = $('savedList');
  list.replaceChildren(); st.className = 'state';
  if (!db || !uid) { st.textContent = savedStatus === 'loading' ? t('loading') : t('noStore'); st.classList.add('block'); $('savedCount').textContent = ''; return; }
  if (savedStatus === 'loading') { st.textContent = t('loading'); return; }
  if (savedStatus === 'slow' && !savedDocs.length) { st.textContent = t('loadSlow'); return; }
  if (savedStatus === 'error') { st.textContent = t('loadFail'); st.classList.add('block'); return; }
  const recs = savedRecords();
  $('savedCount').textContent = recs.length ? t('savedCount', { n: recs.length }) : '';
  if (!recs.length) { st.textContent = t('savedEmpty'); st.classList.add('block'); return; }
  const hits = recs.filter(d => matchesQuery(d, q));
  if (!hits.length) { st.textContent = t('savedNoMatch', { q: q.trim() }); return; }
  st.textContent = '';
  const fmt = new Intl.DateTimeFormat(t('locale'), { day: 'numeric', month: 'short', year: 'numeric' });
  list.append(...hits.map(d => {
    const r = normalizeResult(d.r);
    const meta = [fmt.format(new Date(d.created || Date.now())), d.settings ? t('cat_' + d.settings.niche) + ' · ' + t('size_' + d.settings.size) : ''].filter(Boolean).join(' · ');
    return h('li', {}, h('button', { class: 'item', type: 'button', onclick: () => openSaved(d.id) },
      h('b', { text: d.title || 'Prompt' }), h('span', { class: 'meta', text: meta }),
      h('span', { class: 'snip', text: r?.prompts[0]?.text || '' })));
  }));
}
$('savedSearch').addEventListener('input', renderSaved);

function openSaved(id) {
  const d = savedRecords().find(x => x.id === id); if (!d) return closeSaved();
  const r = normalizeResult(d.r); if (!r) return closeSaved();
  detailId = id;
  $('savedListView').hidden = true; const box = $('savedDetail'); box.hidden = false;
  const ref = db.collection('data/users/' + uid).doc(id);
  const onEdit = async (i, text) => {
    r.prompts[i].text = text;
    try { await ref.update({ r: JSON.parse(JSON.stringify(r)), updated: Date.now() }); return true; } catch { return false; }
  };
  const fresh = () => savedRecords().find(x => x.id === id) || d;
  const rename = async () => {
    const name = await ask(t('rename'), { input: { label: t('nameLabel'), value: fresh().title }, okLabel: t('save') });
    if (!name) return;
    try { await ref.update({ title: name.slice(0, 80), updated: Date.now() }); box.querySelector('h2').textContent = name.slice(0, 80); }
    catch { toast(t('editFail')); }
  };
  const del = async () => {
    const ok = await ask(t('confirmDelete', { name: fresh().title }), { okLabel: t('delete'), danger: true });
    if (!ok) return;
    try { await ref.delete(); toast(t('deleted')); closeSaved(); } catch { toast(t('deleteFail')); }
  };
  const toCreate = () => {
    state.current = { id, created: d.created, words: d.words, r, settings: d.settings ? { ...d.settings } : { ...state.settings }, saveState: 'ok', meta: d.meta || null };
    state.turns = [{ role: 'user', content: 'MY WORDS: ' + (d.words || '') }, { role: 'assistant', content: JSON.stringify(r) }];
    state.lastReq = { msg: 'MY WORDS: ' + (d.words || ''), idea: d.words || '', history: [], isFollow: false, words: d.words, images: [] };
    if (d.settings) setSettings(normalizeSettings({ ...d.settings, lang: state.settings.lang }));
    location.hash = 'create'; route(); renderResult(true);
  };
  const bar = h('div', { class: 'detail-bar' },
    btn('ghost sm', t('back'), closeSaved, 'back'),
    h('div', {}, btn('ghost sm', t('rename'), rename, 'edit'), btn('ghost sm danger', t('delete'), del, 'trash')));
  box.replaceChildren(h('div', { class: 'detail' },
    bar,
    d.words ? h('p', { class: 'quote' }, h('b', { text: t('yourWords') + ': ' }), '“' + d.words + '”') : null,
    resultView({ r, settings: d.settings, meta: d.meta }, { onEdit }),
    btn('secondary', t('refineInCreate'), toCreate, 'redo')));
  box.querySelector('h2').focus();
}
function closeSaved() {
  detailId = null; $('savedDetail').hidden = true; $('savedDetail').replaceChildren(); $('savedListView').hidden = false; renderSaved();
}

/* ================= Words ================= */
async function addWord(word, reading) {
  word = word.trim(); reading = reading.trim();
  if (!word || !reading) return false;
  if (!db || !uid) { myWords.push({ id: wordId(word), word, reading }); renderWords(); toast(t('addedSession')); return true; }
  try { await db.doc('data/users/' + uid + '/words').collection('items').doc(wordId(word)).set({ word, reading, created: Date.now() }); return true; }
  catch { toast(t('addFail')); return false; }
}
$('wordForm').addEventListener('submit', async e => {
  e.preventDefault();
  const w = $('wWord').value.trim(), rd = $('wRead').value.trim();
  const err = !w || !rd ? 'wordErr' : myWords.some(m => m.word.toLowerCase() === w.toLowerCase()) ? 'wordExists' : '';
  $('wordErr').textContent = err ? t(err) : '';
  if (err) { (!w ? $('wWord') : !rd ? $('wRead') : $('wWord')).focus(); return; }
  if (await addWord(w, rd)) { $('wWord').value = ''; $('wRead').value = ''; $('wWord').focus(); }
});
$('wordSearch').addEventListener('input', renderWords);

function renderWords() {
  const q = $('wordSearch').value.trim().toLowerCase();
  const hit = (...xs) => !q || xs.join(' ').toLowerCase().includes(q);
  const st = $('wordsState'); st.className = 'state';
  const mine = myWords.filter(w => hit(w.word, w.reading));
  if (wordsStatus === 'loading' && db && uid) st.textContent = t('loading');
  else if (!myWords.length) st.textContent = t('myWordsEmpty');
  else if (!mine.length) st.textContent = t('noMatchWords', { q });
  else st.textContent = '';
  $('myWords').replaceChildren(...mine.map(w => h('li', {},
    h('span', { class: 'w', text: w.word }), h('span', { class: 't', lang: 'en', text: w.reading }),
    h('span', { class: 'acts' },
      h('button', { class: 'btn ghost sm', type: 'button', 'aria-label': t('edit') + ': ' + w.word, onclick: () => editWord(w) }, icon('edit')),
      h('button', { class: 'btn ghost sm danger', type: 'button', 'aria-label': t('delete') + ': ' + w.word, onclick: () => deleteWord(w) }, icon('trash'))))));
  const lang = state.settings.lang;
  const built = STARTER.filter(w => hit(w.say, w.terms, w.EN, w.BG));
  $('builtWords').replaceChildren(...built.map(w => h('li', {},
    h('span', { class: 'w', text: w.say }), h('span', { class: 't', lang: 'en', text: w.terms }), h('span', { class: 'p', text: t('plain') + ': ' + w[lang] }))));
  const pro = searchTerms(q).slice(0, q ? 40 : 12);
  $('proTerms').replaceChildren(...pro.map(x => h('li', { lang: 'en' },
    h('span', { class: 'w', text: x.t }), h('span', { class: 'd', text: DOMAINS[x.d] }), h('span', { class: 't', text: x.def }),
    h('span', { class: 'p', text: x.use + (x.not ? ' ' + x.not : '') }))));
  if (!q) $('proTerms').append(h('li', { class: 'more', lang: state.settings.lang === 'BG' ? 'bg' : 'en', text: t('proMore') }));
  else if (!pro.length) $('proTerms').append(h('li', { class: 'more', text: t('noMatchWords', { q }) }));
}
async function editWord(w) {
  const v = await ask(w.word, { input: { label: t('means'), value: w.reading }, okLabel: t('save') });
  if (!v) return;
  if (!db || !uid) { w.reading = v; renderWords(); return; }
  try { await db.doc('data/users/' + uid + '/words').collection('items').doc(w.id).update({ reading: v }); } catch { toast(t('editFail')); }
}
async function deleteWord(w) {
  if (!(await ask(t('wordDelConfirm', { w: w.word }), { okLabel: t('delete'), danger: true }))) return;
  if (!db || !uid) { myWords = myWords.filter(m => m !== w); renderWords(); return; }
  try { await db.doc('data/users/' + uid + '/words').collection('items').doc(w.id).delete(); } catch { toast(t('deleteFail')); }
}

/* ================= voice input ================= */
// Claude's own dictation where the platform offers it (Chromium browsers, the desktop app); otherwise the browser's
// speech recognition (Safari on iPhone). Neither runs inside the Claude mobile apps: there the button stays hidden and
// the help text points to the keyboard's microphone. Only words reach the page, and only into the idea box.
let dict = null, voiceMode = null, voiceState = 'idle', rec = null, langFallback = false;
const voiceOn = () => voiceState !== 'idle';
const voiceLang = () => (state.settings.lang === 'BG' ? 'bg' : 'en');
const voiceLangName = () => t(state.settings.lang === 'BG' ? 'voiceLangBG' : 'voiceLangEN');
function insertSpoken(text, fromDictation) {
  const a = $('idea'); let add = String(text || '');
  if (!add.trim()) return;
  if (!a.value.trim()) add = add.trimStart();
  else if (!fromDictation && !/\s$/.test(a.value) && !/^\s/.test(add)) add = ' ' + add;
  a.value += add; onIdeaInput();
}
function showPartial(text) { const p = $('micLive'); p.textContent = text || ''; p.hidden = !text; }
function voiceMsg(key) { $('micStatus').textContent = key ? t(key, { lang: voiceLangName() }) : ''; }
function renderMic() {
  const b = $('micBtn');
  $('voice').hidden = !voiceMode;
  const hk = state.settings.dir === 'human' ? 'ideaHelpH' : 'ideaHelp';
  $('ideaHelp').textContent = t(voiceMode ? hk + 'Voice' : hk);
  if (!voiceMode) return;
  const on = voiceOn();
  b.replaceChildren(icon(on ? 'stop' : 'mic'), h('span', { text: t(on ? 'voiceStop' : 'voiceBtn') }));
  b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on);
  b.disabled = busy;
}
function setVoiceState(s, reason) {
  voiceState = s;
  if (s === 'idle') {
    showPartial('');
    // a normal stop says nothing; a refusal or failure says what happened, and typing always still works
    const quiet = ['stopped', 'viewer_stopped', 'hidden', 'time_limit', 'dismissed'];
    const keys = { not_granted: 'voiceDenied', rate_limited: 'voiceBusy', no_speech: 'voiceNoSpeech' };
    voiceMsg(!reason || quiet.includes(reason) ? null : keys[reason] || 'voiceError');
  } else voiceMsg(s === 'starting' ? 'voiceStarting' : s === 'finishing' ? null : 'voiceListening');
  renderMic();
}
function noVoiceHere() { voiceMode = null; voiceState = 'idle'; showPartial(''); renderMic(); toast(t('voiceNA')); }

async function initVoice() {
  if (window.claude?.use) { try { dict = await window.claude.use('dictation'); } catch { dict = null; } }
  if (dict) {
    voiceMode = 'dictation';
    dict.onPartial(({ text }) => showPartial(text));
    dict.onFinal(({ text }) => { showPartial(''); insertSpoken(text, true); });
    dict.onState(({ state: s, reason }) => {
      if (s === 'idle' && reason === 'unavailable') { if (!langFallback) { langFallback = true; setVoiceState('idle'); voiceMsg('voiceLangNA'); } else { dict = null; voiceMode = speechCtor() ? 'speech' : null; setVoiceState('idle'); if (!voiceMode) toast(t('voiceNA')); } return; }
      setVoiceState(s, reason);
    });
  } else voiceMode = speechCtor() ? 'speech' : null;
  renderMic();
}
const speechCtor = () => window.SpeechRecognition || window.webkitSpeechRecognition || null;

function startSpeech() {
  const R = speechCtor(); if (!R) return noVoiceHere();
  rec = new R();
  rec.lang = voiceLang() === 'bg' ? 'bg-BG' : 'en-US';
  rec.interimResults = true; rec.continuous = true;
  let failed = null;
  rec.onstart = () => setVoiceState('listening');
  rec.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) insertSpoken(r[0].transcript, false); else interim += r[0].transcript;
    }
    showPartial(interim);
  };
  rec.onerror = e => { failed = e.error; };
  rec.onend = () => {
    rec = null;
    if (failed === 'not-allowed' || failed === 'service-not-allowed' || failed === 'audio-capture') {
      // the Claude apps and blocked microphones end here: say so once and fall back to typing
      if (failed === 'audio-capture' || voiceState === 'starting') return noVoiceHere();
      return setVoiceState('idle', 'not_granted');
    }
    setVoiceState('idle', failed === 'no-speech' ? 'no_speech' : failed && failed !== 'aborted' ? 'upstream_error' : 'stopped');
  };
  setVoiceState('starting');
  try { rec.start(); } catch { rec = null; noVoiceHere(); }
}
function stopVoice() {
  if (voiceMode === 'dictation' && dict) return dict.stop().catch(() => {});
  if (rec) return new Promise(res => { const r = rec; const done = r.onend; r.onend = ev => { done?.(ev); res(); }; try { r.stop(); } catch { res(); } });
  return Promise.resolve();
}
$('micBtn').addEventListener('click', () => {
  if (voiceOn()) { stopVoice(); return; }
  voiceMsg(null);
  if (voiceMode === 'dictation' && dict) {
    // start() must run straight from the tap, before anything is awaited
    dict.start(langFallback ? undefined : { language: voiceLang() }).catch(e => {
      if (e?.code === 'unavailable' || e?.code === 'stopped') return; // handled by onState
      if (e?.code === 'no_gesture') return voiceMsg('voiceError');
      setVoiceState('idle', e?.code || 'upstream_error');
    });
  } else startSpeech();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && rec) stopVoice(); });

/* ================= navigation ================= */
const VIEWS = ['create', 'saved', 'words'];
function route() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'create';
  state.view = v;
  VIEWS.forEach(k => { $('v-' + k).hidden = k !== v; });
  document.querySelectorAll('.tabs a').forEach(a => { if (a.dataset.tab === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (v === 'saved') { if (detailId) openSaved(detailId); else renderSaved(); }
  if (v === 'words') renderWords();
  if (v !== 'create' && voiceOn()) stopVoice();
}
addEventListener('hashchange', () => { if (location.hash === '#saved') detailId = null; route(); if (state.view !== 'create') scrollTo({ top: 0 }); });

function renderAll() {
  renderAtts(); renderResult(false);
  const alertShown = $('alert').firstChild; if (alertShown) $('alert').replaceChildren();
  if (state.view === 'saved') { if (detailId) openSaved(detailId); else renderSaved(); }
  renderWords();
}

/* ================= boot ================= */
function start(data) {
  if (data && typeof data === 'object') {
    if (data.settings) state.settings = normalizeSettings(data.settings);
    if (typeof data.idea === 'string') state.idea = data.idea;
    if (MODES.includes(data.mode)) state.mode = data.mode;
    if (Array.isArray(data.turns)) state.turns = data.turns;
    if (data.current?.r) { const r = normalizeResult(data.current.r); if (r) state.current = { ...data.current, r }; }
  }
  t = translator(state.settings.lang);
  applyText(); renderControls();
  $('idea').value = state.idea; onIdeaInput();
  route(); renderAll();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ settings: state.settings, idea: $('idea').value, mode: state.mode, turns: state.turns,
  current: state.current ? { ...state.current, saveState: state.current.saveState === 'saving' ? 'idle' : state.current.saveState } : null }));
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});

(async () => {
  if (!window.claude?.use) { savedStatus = 'none'; wordsStatus = 'none'; renderSaved(); renderWords(); return; }
  getSample(); initVoice();
  const [user, d] = await Promise.all([window.claude.use('user'), window.claude.use('db')]);
  db = d; uid = user ? await user.id().catch(() => null) : null;
  if (!db || !uid) { db = null; savedStatus = 'none'; wordsStatus = 'none'; renderSaved(); renderWords(); return; }
  const slow = setTimeout(() => { if (savedStatus === 'loading') { savedStatus = 'slow'; renderSaved(); } }, 10000);
  db.collection('data/users/' + uid).orderBy('created', 'desc').limit(300).onSnapshot(q => {
    savedDocs = q.docs.filter(x => x.data()?.r); if (!q.metadata.fromCache) { savedStatus = 'ready'; clearTimeout(slow); } else if (savedStatus === 'loading') savedStatus = 'ready';
    if (state.view === 'saved') { if (detailId && !$('savedDetail').hidden) { if (!savedDocs.some(x => x.id === detailId)) closeSaved(); } else renderSaved(); }
  }, () => { clearTimeout(slow); savedStatus = 'error'; renderSaved(); });
  db.doc('data/users/' + uid + '/words').collection('items').orderBy('created', 'asc').onSnapshot(q => {
    myWords = q.docs.map(x => ({ id: x.id, word: String(x.data().word || ''), reading: String(x.data().reading || '') }));
    wordsStatus = 'ready'; renderWords();
  }, () => { wordsStatus = 'error'; renderWords(); });
})();
