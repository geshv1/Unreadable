// TEST DOUBLE ONLY. Injected by e2e.test.mjs with page.addInitScript; never loaded by the app.
// Mimics the parts of window.claude the app uses: sample (text with webSearch, json, limits), db (collections, docs,
// onSnapshot), user. Every call is logged in window.__fake.calls with its kind: plan | compose | repair | research.
// window.__fake.queue items {kind?, error?, value?, delay?} apply to the next call of that kind (default compose).
(() => {
  const calls = []; const queue = [];
  const docs = new Map(); const listeners = new Set();
  const clone = v => JSON.parse(JSON.stringify(v));
  const notify = () => listeners.forEach(fn => fn());
  const snap = (path, data) => ({ id: path.split('/').pop(), exists: !!data, data: () => (data ? Object.freeze(clone(data)) : undefined), metadata: { fromCache: false, hasPendingWrites: false } });
  const docRef = path => ({
    id: path.split('/').pop(), path,
    get: async () => snap(path, docs.get(path)),
    set: async d => { if (window.__failWrites) throw { code: 'unavailable' }; docs.set(path, clone(d)); notify(); },
    update: async d => { if (window.__failWrites) throw { code: 'unavailable' }; if (!docs.has(path)) throw { code: 'invalid_argument' }; docs.set(path, { ...docs.get(path), ...clone(d) }); notify(); },
    delete: async () => { docs.delete(path); notify(); },
    collection: sub => colRef(path + '/' + sub),
  });
  const colRef = (path, order = null, lim = 1000) => ({
    path,
    doc: id => docRef(path + '/' + (id || Math.random().toString(36).slice(2))),
    orderBy: (f, dir = 'asc') => colRef(path, [f, dir], lim),
    limit: n => colRef(path, order, n),
    onSnapshot(next) {
      const run = () => {
        let rows = [...docs.entries()].filter(([p]) => p.startsWith(path + '/') && p.split('/').length === path.split('/').length + 1);
        if (order) rows.sort((a, b) => ((a[1][order[0]] > b[1][order[0]]) - (a[1][order[0]] < b[1][order[0]])) * (order[1] === 'desc' ? -1 : 1));
        rows = rows.slice(0, lim).map(([p, d]) => snap(p, d));
        next({ docs: rows, size: rows.length, empty: !rows.length, metadata: { fromCache: false } });
      };
      listeners.add(run); setTimeout(run, 30);
      return () => listeners.delete(run);
    },
  });
  const db = { doc: docRef, collection: p => colRef(p) };

  const defaultAnswer = (input) => {
    const rules = input[0].content, msg = input[input.length - 1].content;
    const large = /LARGE:/.test(rules), preview = /PREVIEW \(on\)/.test(rules), bg = /reply language=Bulgarian/.test(rules);
    const r = {
      question: null, title: 'Garage night', slug: 'garage-night', style_bible: large ? ['Figure: man in a black hoodie, face never visible.'] : [],
      prompts: large
        ? [{ label: 'Shot 1 · Hook', purpose: 'hook', text: 'Low-angle wide shot from behind as a man in a black hoodie walks into a concrete garage at night.' },
           { label: 'Shot 2 · Payoff', purpose: 'payoff', text: 'Close-up of taped hands as they punch a heavy bag, sweat flying.' }]
        : [{ label: 'Prompt', purpose: '', text: 'Low-angle wide shot from behind of a lone man in a black hoodie in an empty concrete garage at night, face hidden in shadow. Slow push-in. 9:16 vertical, 8 seconds.' }],
      negative: 'visible face, blurry, text, watermark', smisal: bg ? 'Ти сам в гаража нощем.' : null,
      translated: ['"dark" -> crushed blacks'], from_reference: [], new_words: [{ word: 'мазно', reading: 'smooth camera move' }],
      variations: large ? ['Daylight version'] : [], notes: large ? ['Cut on the punch'] : [],
      storyboard: preview ? { shot: 'wide', figure: 'center', light: 'top', camera: 'slow push-in', caption: 'Alone in the garage' } : null,
      settings_change: /make it small/i.test(msg) ? { size: 'Small' } : null,
      direction: 'Lonely, heavy, real', decisions: ['Shot from behind to keep the face hidden.'],
    };
    if (/^REFINE THE LAST RESULT/.test(msg)) {
      const op = msg.match(/Make it (\w+)|Adapt the result|Keep the current prompts|different creative direction/)?.[0] || 'op';
      if (/Keep the current prompts/.test(msg)) r.alternatives = [{ label: 'Daylight', direction: 'Same scene at dawn', text: 'Wide shot from behind as a man walks into a garage at dawn, cold daylight.' }, { label: 'Rain', direction: 'Rain outside', text: 'Man walks into a garage as rain hammers the door.' }];
      else r.prompts[0].text = '[' + op + '] ' + r.prompts[0].text;
    }
    return r;
  };
  const planAnswer = full => { const prompt = (full.match(/"""([\s\S]*?)"""/) || [])[1] || ''; return {
    objective: 'Turn the idea into a short vertical clip', subject: 'him', result: '8 s clip', context: 'TikTok', audience: '', atmosphere: 'moody',
    explicit: [], implicit: [], constraints: [], missing: [], disciplines: ['cinematography'], priorities: ['figure from behind', 'night light'], skip: [], lookup: [],
    research: /trend/i.test(prompt) ? { needed: true, reason: 'current trends', topics: [{ type: 'trend', query: 'current vertical fashion video trends' }] } : { needed: false, reason: '', topics: [] },
    question: /make something/i.test(prompt) ? 'Which shop: the barber or the moto shop?' : null,
    direction: 'Dark and quiet',
  }; };
  const researchAnswer = () => ({
    text: JSON.stringify({
      findings: [
        { point: 'Official guide: describe motion for image-to-video.', kind: 'official', source: 'https://help.example-tool.com/guide', date: '2026-11-02', confidence: 'high' },
        { point: 'Invented claim with a made-up link.', kind: 'community', source: 'https://not-returned.example.com/x', date: null, confidence: 'low' },
      ],
      trends: [{ name: 'Flash-lit night portraits', description: 'Direct on-camera flash at night', evidence: 'many posts', source: 'https://mag.example.com/trends', first_seen: '2026-10', confidence: 'medium' }],
      conflicts: [], summary: 'ok',
    }),
    sources: [{ url: 'https://help.example-tool.com/guide', title: 'Tool guide' }, { url: 'https://mag.example.com/trends', title: 'Trends piece' }],
  });
  const kindOf = input => typeof input === 'string'
    ? (input.startsWith('You are the planning stage') ? 'plan' : 'research')
    : (/A check of your previous answer/.test(input[0].content) ? 'repair' : 'compose');
  const take = kind => { const i = queue.findIndex(q => (q.kind || 'compose') === kind); return i < 0 ? null : queue.splice(i, 1)[0]; };
  const call = (input, opts, make) => new Promise((resolve, reject) => {
    const kind = kindOf(input);
    calls.push({ kind, input: clone(input), modelTier: opts.modelTier, images: (opts.images || []).length, cache: opts.cache, webSearch: !!opts.webSearch });
    const next = take(kind);
    const timer = setTimeout(() => {
      if (next?.error) reject({ code: next.error, message: 'test' });
      else resolve(next?.value !== undefined ? next.value : make(kind));
    }, next?.delay ?? 120);
    opts.signal?.addEventListener('abort', () => { clearTimeout(timer); reject({ code: 'cancelled' }); });
  });

  const sample = (input, opts = {}) => {
    if (!opts.webSearch) return Promise.reject({ code: 'invalid_request' });
    return call(input, opts, () => researchAnswer());
  };
  sample.limits = async () => ({ maxPromptBytes: 262144, webSearch: !window.__noSearch, images: { maxCount: 4, maxInputBytes: 2e7, mediaTypes: ['image/jpeg', 'image/png'] } });
  sample.json = (input, opts = {}) => call(input, opts, kind => (kind === 'plan' ? planAnswer(input) : defaultAnswer(input)));
  const user = { id: async () => 'u1', isOwner: async () => true };
  window.__fake = { calls, queue, docs, db };
  window.claude = { use: async name => (name === 'sample' ? sample : name === 'db' ? db : name === 'user' ? user : null) };
})();
