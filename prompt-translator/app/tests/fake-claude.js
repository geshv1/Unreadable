// TEST DOUBLE ONLY. Injected by e2e.test.mjs with page.addInitScript; never loaded by the app.
// Mimics the parts of window.claude the app uses: sample (json, limits), db (collections, docs, onSnapshot), user.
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
        ? [{ label: 'Shot 1 · Hook', purpose: 'hook', text: 'Low-angle wide shot from behind of a man in a black hoodie in a concrete garage at night.' },
           { label: 'Shot 2 · Payoff', purpose: 'payoff', text: 'Close-up of taped hands hitting a heavy bag, sweat flying.' }]
        : [{ label: 'Prompt', purpose: '', text: 'Low-angle wide shot from behind of a lone man in a black hoodie in an empty concrete garage at night, face hidden in shadow. Slow push-in. 9:16 vertical, 8 seconds.' }],
      negative: 'visible face, blurry, text, watermark', smisal: bg ? 'Ти сам в гаража нощем.' : null,
      translated: ['"dark" -> crushed blacks'], from_reference: [], new_words: [{ word: 'мазно', reading: 'smooth camera move' }],
      variations: large ? ['Daylight version'] : [], notes: large ? ['Cut on the punch'] : [],
      storyboard: preview ? { shot: 'wide', figure: 'center', light: 'top', camera: 'slow push-in', caption: 'Alone in the garage' } : null,
      settings_change: /make it small/i.test(msg) ? { size: 'Small' } : null,
    };
    return r;
  };

  const sample = async () => { throw { code: 'invalid_request' }; };
  sample.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 4, maxInputBytes: 2e7, mediaTypes: ['image/jpeg', 'image/png'] } });
  sample.json = (input, opts = {}) => new Promise((resolve, reject) => {
    calls.push({ input: clone(input), modelTier: opts.modelTier, images: (opts.images || []).length, cache: opts.cache });
    const next = queue.shift();
    const delay = next?.delay ?? 150;
    const timer = setTimeout(() => {
      if (next?.error) reject({ code: next.error, message: 'test' });
      else resolve(next?.value !== undefined ? next.value : defaultAnswer(input));
    }, delay);
    opts.signal?.addEventListener('abort', () => { clearTimeout(timer); reject({ code: 'cancelled' }); });
  });
  const user = { id: async () => 'u1', isOwner: async () => true };
  window.__fake = { calls, queue, docs, db };
  window.claude = { use: async name => (name === 'sample' ? sample : name === 'db' ? db : name === 'user' ? user : null) };
})();
