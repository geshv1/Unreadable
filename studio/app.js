/* GESH STUDIO: Words (offline dictionary + optional online AI), Beats (made in the phone), Saved.
   Everything is stored on the phone (localStorage). The only outside services are Google's Gemini and,
   if the user adds a key, Groq; the app stays useful without them. */
(function () {
  "use strict";

  var LS = { key: "wl.key", groq: "wl.groq", lang: "wl.lang", recent: "wl.recent", beat: "wl.beat",
             mode: "gs.mode", lib: "gs.library", cache: "gs.cache", migrated: "gs.migrated", draft: "gs.textDraft", kind: "gs.kind" };
  var MAX_RECENT = 12, MAX_CACHE = 40;

  // ---------- helpers ----------
  function load(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast("Phone storage is full"); } }
  var $ = function (s) { return document.querySelector(s); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function isCyrillic(s) { return /[Ѐ-ӿ]/.test(s); }
  function norm(s) { return String(s || "").trim().toLowerCase(); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function when(t) { var d = new Date(t); return d.toLocaleDateString(undefined, { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }); }
  var toastTimer;
  function toast(msg) { var t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 1700); }
  function copy(text, what) {
    var done = function () { toast(what || "Copied"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta);
  }
  function uniqueAgainst(list, against) {
    var seen = {}; (against || []).forEach(function (x) { seen[norm(x)] = 1; });
    return list.filter(function (x) { var k = norm(x); if (seen[k]) return false; seen[k] = 1; return true; });
  }

  var state = {
    key: load(LS.key, ""), groqKey: load(LS.groq, ""), lang: load(LS.lang, "auto"), mode: load(LS.mode, "online"),
    recent: load(LS.recent, []), lib: load(LS.lib, []), current: null, reqId: 0,
    kind: load(LS.kind, "word"), scan: null // kind: "word" (one word) or "text" (scan a long text)
  };
  AI.configure({ geminiKey: function () { return state.key; }, groqKey: function () { return state.groqKey; }, timeoutMs: 30000 });

  function migrate() {
    if (load(LS.migrated, false)) return;
    var old = [];
    load("wl.saved", []).forEach(function (s) { old.push({ id: s.id || uid(), type: "word", q: s.q, lang: s.lang, dictLang: isCyrillic(s.q) ? "bg" : "en", local: null, ai: s.result, t: s.t || Date.now() }); });
    load("wl.beats", []).forEach(function (b) { old.push({ id: b.id || uid(), type: "beat", style: b.style, mood: b.mood, bpm: b.bpm, seed: b.seed, mutes: b.mutes || {}, key: b.key, t: b.t || Date.now() }); });
    state.lib = state.lib.concat(old);
    store(LS.lib, state.lib); store(LS.migrated, true);
  }
  function saveLib() { store(LS.lib, state.lib); renderSavedCount(); }

  // ---------- online / offline ----------
  function netUp() { return navigator.onLine !== false; }
  function aiWanted() { return state.mode === "online" && netUp(); }
  function renderModeNote() {
    document.querySelectorAll("#mode-seg button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.mode === state.mode ? "true" : "false"); });
    var n = $("#mode-note"); n.innerHTML = "";
    if (state.mode === "offline") n.textContent = "Offline: dictionary only (meanings, synonyms, related words, rhymes). No internet needed.";
    else if (!netUp()) n.textContent = "No internet right now: showing offline dictionary results.";
    else if (!state.key && !state.groqKey) {
      n.appendChild(document.createTextNode("Online: dictionary now, AI after you add a free key. "));
      var a = el("button", "linkish", "Add key"); a.onclick = function () { openSettings(); }; n.appendChild(a);
    } else n.textContent = "Online: dictionary + AI.";
  }

  // ---------- AI answer cache (never shown as new) ----------
  function cacheKey(q, lang) { return lang + "|" + norm(q); }
  function cacheGet(q, lang) { var c = load(LS.cache, {}); return c[cacheKey(q, lang)] || null; }
  function cachePut(q, lang, result) {
    var c = load(LS.cache, {}); c[cacheKey(q, lang)] = { result: result, t: Date.now() };
    Object.keys(c).sort(function (a, b) { return c[b].t - c[a].t; }).slice(MAX_CACHE).forEach(function (k) { delete c[k]; });
    store(LS.cache, c);
  }

  // ---------- words ----------
  function resolveLang(q) { return state.lang === "auto" ? (isCyrillic(q) ? "bg" : "en") : state.lang; }

  function search(q) {
    q = String(q || "").trim();
    if (!q) return;
    $("#q").value = q; autosize(); $("#q").blur();
    showTab("words"); setKind("word");
    var cur = { id: uid(), q: q, lang: resolveLang(q), dictLang: isCyrillic(q) ? "bg" : "en", local: null, localErr: "",
                ai: null, aiState: "off", aiErr: null, max: 20, cachedAt: 0, savedAt: 0,
                fromScan: !!(state.current && state.current.fromScan) }; // exploring on from a scan keeps "Back to your text"
    state.current = cur;
    addRecent(q);
    Lexicon.lookup(q, cur.dictLang, cur.max).then(function (r) { cur.local = r; draw(); }, function () {
      cur.localErr = netUp() ? "Couldn't load the offline dictionary. Try again." : "The offline dictionary isn't on this phone yet. Connect to the internet once and it will be saved.";
      draw();
    });
    if (aiWanted() && (state.key || state.groqKey)) {
      var hit = cacheGet(q, cur.lang);
      if (hit) { cur.ai = hit.result; cur.cachedAt = hit.t; cur.aiState = "done"; }
      else askAI(cur);
    }
    draw();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function askAI(cur, avoid) {
    var more = !!(avoid && avoid.length);
    cur.aiState = more ? "more" : "loading"; cur.aiErr = null;
    if (!more) cur.cachedAt = 0;
    draw();
    return AI.generate({
      q: cur.q, lang: cur.lang, avoid: avoid,
      onPartial: more ? null : function (p) { if (state.current === cur && cur.aiState === "loading") { cur.ai = p; draw(); } }
    }).then(function (r) {
      var added = 0;
      if (more && cur.ai) added = mergeMore(cur.ai, r); else cur.ai = r;
      cur.aiState = "done";
      cachePut(cur.q, cur.lang, cur.ai);
      syncSavedWord(cur);
      draw();
      return added;
    }, function (e) {
      if (!more) cur.ai = null;
      cur.aiState = more && cur.ai ? "done" : "error"; cur.aiErr = e;
      if (more) toast(e.message || "AI didn't answer");
      draw();
      return -1;
    });
  }

  function mergeMore(base, more) {
    var count = function () { return base.synonyms.length + base.words.length + base.rhymes.length + base.phrases.length + base.sentences.length; };
    var before = count();
    function add(a, b, keyFn) { var seen = {}; a.forEach(function (x) { seen[keyFn(x)] = 1; }); b.forEach(function (x) { var k = keyFn(x); if (!seen[k]) { seen[k] = 1; a.push(x); } }); }
    add(base.synonyms, more.synonyms, norm); add(base.rhymes, more.rhymes, norm); add(base.phrases, more.phrases, norm);
    add(base.sentences, more.sentences, norm); add(base.how_to_use, more.how_to_use, norm); add(base.topics, more.topics, norm);
    add(base.words, more.words, function (w) { return norm(w.word); });
    return count() - before;
  }

  function moreLikeThis() {
    var cur = state.current; if (!cur) return;
    var jobs = [];
    var before = cur.local ? cur.local.synonyms.length + cur.local.related.length + cur.local.rhymes.length : 0;
    cur.max += 20;
    jobs.push(Lexicon.lookup(cur.q, cur.dictLang, cur.max).then(function (r) {
      cur.local = r; return r.synonyms.length + r.related.length + r.rhymes.length - before;
    }, function () { return 0; }));
    if (aiWanted() && (state.key || state.groqKey)) {
      if (cur.ai) {
        var a = cur.ai;
        jobs.push(askAI(cur, a.synonyms.concat(a.rhymes, a.words.map(function (w) { return w.word; }), a.phrases).slice(0, 80)));
      } else if (cur.aiState === "error") jobs.push(askAI(cur));
    }
    Promise.all(jobs).then(function (n) {
      var total = n.reduce(function (s, x) { return s + Math.max(0, x); }, 0);
      draw(); toast(total ? "Added " + total + " more" : "Nothing new this time");
    });
  }

  // ---------- saving ----------
  function findSavedWord(cur) {
    for (var i = 0; i < state.lib.length; i++) { var s = state.lib[i]; if (s.type === "word" && norm(s.q) === norm(cur.q) && s.lang === cur.lang) return s; }
    return null;
  }
  function syncSavedWord(cur) { var s = findSavedWord(cur); if (s) { s.local = cur.local; s.ai = cur.ai; saveLib(); } }
  function toggleSaveWord() {
    var cur = state.current; if (!cur) return;
    var s = findSavedWord(cur);
    if (s) { state.lib = state.lib.filter(function (x) { return x !== s; }); toast("Removed from Saved"); }
    else { state.lib.unshift({ id: uid(), type: "word", q: cur.q, lang: cur.lang, dictLang: cur.dictLang, local: cur.local, ai: cur.ai, t: Date.now() }); toast("Saved"); }
    saveLib(); draw();
  }
  function findItem(text) { for (var i = 0; i < state.lib.length; i++) if (state.lib[i].type === "item" && state.lib[i].text === text) return state.lib[i]; return null; }
  function toggleSaveItem(text, kind) {
    var s = findItem(text);
    if (s) { state.lib = state.lib.filter(function (x) { return x !== s; }); toast("Removed"); }
    else { state.lib.unshift({ id: uid(), type: "item", kind: kind, text: text, from: state.current ? state.current.q : "", t: Date.now() }); toast("Saved"); }
    saveLib(); draw();
  }

  // ---------- drawing the result ----------
  var drawQueued = false;
  function draw() { if (drawQueued) return; drawQueued = true; requestAnimationFrame(function () { drawQueued = false; renderResult(); }); }

  function card(title, hint) {
    var c = el("section", "card"), h = el("h3", "", title);
    if (hint) h.appendChild(el("span", "hint", hint));
    c.appendChild(h); return c;
  }
  function chips(items, cls, onTap) {
    var box = el("div", "chips");
    items.forEach(function (x) {
      var label = typeof x === "string" ? x : x.word, note = typeof x === "string" ? "" : x.note;
      var b = el(onTap ? "button" : "span", "chip " + (cls || ""));
      b.appendChild(el("span", "", label));
      if (note) b.appendChild(el("span", "note", note));
      if (onTap) { b.type = "button"; b.onclick = function () { onTap(label); }; }
      box.appendChild(b);
    });
    return box;
  }
  function lines(title, items, kind) {
    var s = card(title, "tap to copy · ☆ to save"), ul = el("ul", "lines");
    items.forEach(function (x) {
      var li = el("li"), b = el("button", "line", x), on = !!findItem(x);
      b.type = "button"; b.onclick = function () { copy(x); };
      var st = el("button", "mini-star" + (on ? " on" : ""), on ? "★" : "☆");
      st.type = "button"; st.setAttribute("aria-label", "Save"); st.onclick = function () { toggleSaveItem(x, kind); };
      li.appendChild(b); li.appendChild(st); ul.appendChild(li);
    });
    s.appendChild(ul); return s;
  }
  function spinner(text) { var d = el("div", "status loading"); d.appendChild(el("div", "spinner")); d.appendChild(el("span", "", text)); return d; }

  function renderResult() {
    var box = $("#result"); box.innerHTML = "";
    var cur = state.current; if (!cur) return;
    var L = cur.local, A = cur.ai;
    if (cur.fromScan && state.scan) {
      var bk = el("button", "back-text", "← Back to your text"); bk.id = "back-text"; bk.type = "button"; bk.onclick = backToText;
      box.appendChild(bk);
    }

    var head = el("div", "query-head"), left = el("div");
    left.appendChild(el("h2", "", cur.q));
    var sub = [];
    if (A && A.kind) sub.push(A.kind);
    if (A && A.translation) sub.push((cur.lang === "bg" ? "EN: " : "БГ: ") + A.translation);
    if (sub.length) left.appendChild(el("div", "translation", sub.join(" · ")));
    head.appendChild(left);
    var saved = !!findSavedWord(cur), star = el("button", "star" + (saved ? " on" : ""), saved ? "★ Saved" : "☆ Save");
    star.id = "btn-star"; star.onclick = toggleSaveWord; head.appendChild(star);
    box.appendChild(head);
    if (cur.savedAt) box.appendChild(el("div", "mode-note", "Saved " + when(cur.savedAt)));

    // --- dictionary (offline) ---
    var dict = el("div", "block");
    dict.appendChild(el("div", "src dict", "From the dictionary · works offline"));
    if (cur.localErr) dict.appendChild(el("div", "status", cur.localErr));
    else if (!L) dict.appendChild(spinner("Looking up…"));
    else {
      if (!L.found) dict.appendChild(el("div", "status", "“" + L.word + "” isn't in the offline dictionary" + (L.rhymes.length ? ", but here are rhymes." : ".")));
      if (L.meanings.length) {
        var m = card(L.lang === "bg" ? "Senses" : "Meanings"), ul = el("ul", "tips");
        L.meanings.forEach(function (x) { var li = el("li"); li.appendChild(el("span", "pos", x.pos)); li.appendChild(document.createTextNode(" " + x.text)); ul.appendChild(li); });
        m.appendChild(ul); dict.appendChild(m);
      }
      if (L.synonyms.length) { var s1 = card("Synonyms", "tap to explore"); s1.appendChild(chips(L.synonyms, "", search)); dict.appendChild(s1); }
      if (L.related.length) { var s2 = card("Related words", "tap to explore"); s2.appendChild(chips(L.related, "", search)); dict.appendChild(s2); }
      if (L.rhymes.length) {
        var s3 = card("Rhymes", L.rhymeNote); s3.appendChild(chips(L.rhymes, "rhyme", search));
        if (L.nearRhymes.length) { s3.appendChild(el("div", "sub", "Near rhymes")); s3.appendChild(chips(L.nearRhymes, "", search)); }
        dict.appendChild(s3);
      }
    }
    box.appendChild(dict);

    // --- AI (online) ---
    var ai = el("div", "block");
    if (state.mode === "offline" && !A) {
      ai.appendChild(el("div", "mode-note", "Switch to Online for vibe, examples, phrases and translation."));
    } else if (!A && cur.aiState === "off") {
      if (!netUp()) ai.appendChild(el("div", "mode-note", "No internet: AI part skipped. Dictionary results above work offline."));
      else if (!state.key && !state.groqKey) {
        var nk = el("div", "status"); nk.appendChild(document.createTextNode("For vibe, examples, phrases and translation, add your free Google key. "));
        var kb = el("button", "linkish", "Open Settings"); kb.onclick = function () { openSettings(); }; nk.appendChild(kb); ai.appendChild(nk);
      }
    } else {
      ai.appendChild(el("div", "src ai", cur.aiState === "loading" ? "AI · writing…" : (A && A._ai ? "AI · " + A._ai : "AI")));
      if (cur.cachedAt) {
        var cn = el("div", "mode-note"); cn.appendChild(document.createTextNode("Earlier AI answer from " + when(cur.cachedAt) + ". "));
        var again = el("button", "linkish", "Ask AI again"); again.onclick = function () { cur.ai = null; askAI(cur); }; cn.appendChild(again); ai.appendChild(cn);
      }
      if (cur.aiState === "error" && cur.aiErr) {
        var er = el("div", "status error"); er.appendChild(el("div", "", cur.aiErr.message || "AI didn't answer."));
        if (cur.aiErr.detail) er.appendChild(el("div", "detail", "Details: " + cur.aiErr.detail));
        er.appendChild(el("div", "detail", "The dictionary results above still work."));
        var act = el("div", "err-actions");
        if (cur.aiErr.kind === "key" || cur.aiErr.kind === "groqkey") { var o = el("button", "ghost small-btn", "Open Settings"); o.onclick = function () { openSettings(); }; act.appendChild(o); }
        else { var t = el("button", "ghost small-btn", "Try again"); t.onclick = function () { askAI(cur); }; act.appendChild(t); }
        er.appendChild(act); ai.appendChild(er);
      }
      if (!A && cur.aiState === "loading") ai.appendChild(spinner("AI is writing…"));
      if (A) {
        var lw = L ? L.synonyms.concat(L.related, L.rhymes, L.nearRhymes) : [];
        if (A.meaning) { var c1 = card("Meaning"); c1.appendChild(el("p", "", A.meaning)); ai.appendChild(c1); }
        if (A.vibe.length || A.vibe_note) { var c2 = card("Vibe"); c2.appendChild(chips(A.vibe, "vibe")); if (A.vibe_note) c2.appendChild(el("p", "sub", A.vibe_note)); ai.appendChild(c2); }
        if (A.topics.length) { var c3 = card("Topics", "tap to explore"); c3.appendChild(chips(A.topics, "", search)); ai.appendChild(c3); }
        var syn = uniqueAgainst(A.synonyms, lw);
        if (syn.length) { var c4 = card(L && L.synonyms.length ? "More synonyms" : "Synonyms", "tap to explore"); c4.appendChild(chips(syn, "", search)); ai.appendChild(c4); }
        var lwn = lw.concat(syn).map(norm);
        var words = A.words.filter(function (w) { return lwn.indexOf(norm(w.word)) < 0; });
        if (words.length) { var c5 = card("Related ideas", "tap to explore"); c5.appendChild(chips(words, "word", search)); ai.appendChild(c5); }
        var rh = uniqueAgainst(A.rhymes, lw);
        if (rh.length) { var c6 = card(L && L.rhymes.length ? "More rhymes" : "Rhymes", "tap to explore"); c6.appendChild(chips(rh, "rhyme", search)); ai.appendChild(c6); }
        if (A.phrases.length) ai.appendChild(lines("Phrases", A.phrases, "phrase"));
        if (A.sentences.length) ai.appendChild(lines("Examples", A.sentences, "line"));
        if (A.how_to_use.length) { var c7 = card("How to use it"), tl = el("ul", "tips"); A.how_to_use.forEach(function (x) { tl.appendChild(el("li", "", x)); }); c7.appendChild(tl); ai.appendChild(c7); }
      }
    }
    box.appendChild(ai);

    var acts = el("div", "actions");
    var mb = el("button", "primary", cur.aiState === "more" ? "Loading…" : "More like this"); mb.id = "btn-more"; mb.disabled = cur.aiState === "more"; mb.onclick = moreLikeThis;
    var cb = el("button", "ghost", "Copy all"); cb.onclick = function () { copy(asText(cur), "Copied all"); };
    acts.appendChild(mb); acts.appendChild(cb); box.appendChild(acts);
  }

  function asText(cur) {
    var L = cur.local, A = cur.ai, out = [cur.q];
    if (A && A.translation) out.push("(" + A.translation + ")");
    if (L && L.meanings.length) out.push("", "Dictionary:", L.meanings.map(function (m) { return "- " + m.pos + ": " + m.text; }).join("\n"));
    if (L && L.synonyms.length) out.push("Synonyms: " + L.synonyms.join(", "));
    if (L && L.related.length) out.push("Related: " + L.related.join(", "));
    if (L && L.rhymes.length) out.push("Rhymes: " + L.rhymes.join(", "));
    if (A) {
      out.push("", "AI:");
      if (A.meaning) out.push("Meaning: " + A.meaning);
      if (A.vibe.length) out.push("Vibe: " + A.vibe.join(", ") + (A.vibe_note ? " - " + A.vibe_note : ""));
      if (A.topics.length) out.push("Topics: " + A.topics.join(", "));
      if (A.synonyms.length) out.push("Synonyms: " + A.synonyms.join(", "));
      if (A.words.length) out.push("Related: " + A.words.map(function (w) { return w.word; }).join(", "));
      if (A.rhymes.length) out.push("Rhymes: " + A.rhymes.join(", "));
      if (A.phrases.length) out.push("", "Phrases:", A.phrases.map(function (x) { return "- " + x; }).join("\n"));
      if (A.sentences.length) out.push("", "Examples:", A.sentences.map(function (x) { return "- " + x; }).join("\n"));
      if (A.how_to_use.length) out.push("", "How to use it:", A.how_to_use.map(function (x) { return "- " + x; }).join("\n"));
    }
    return out.join("\n");
  }

  function addRecent(q) {
    var n = norm(q);
    state.recent = [q].concat(state.recent.filter(function (x) { return norm(x) !== n; })).slice(0, MAX_RECENT);
    store(LS.recent, state.recent); renderRecent();
  }
  function renderRecent() {
    var box = $("#recent"); box.innerHTML = "";
    state.recent.forEach(function (q) { var b = el("button", "chip", q); b.onclick = function () { search(q); }; box.appendChild(b); });
  }

  // ---------- long text: scan it for key words ----------
  var SENSES = [
    ["Dark & symbolic", "dark, symbolic words with a deeper meaning behind them"],
    ["Love / pain", "love, longing, heartbreak and pain"],
    ["Street / raw", "street life, raw and real, hustle and survival"],
    ["Spiritual", "faith, the soul, the sacred and the unseen"],
    ["Hope / rise", "hope, rising up, strength and winning"],
    ["Anger", "anger, rage, conflict and defiance"],
    ["Poetic images", "strong images and metaphors you can see"]
  ];
  function setKind(k) {
    k = k === "text" ? "text" : "word";
    if (state.kind !== k) { state.kind = k; store(LS.kind, k); }
    document.querySelectorAll("#kind-seg button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.kind === k ? "true" : "false"); });
    $("#search-form").hidden = k !== "word"; $("#word-pane").hidden = k !== "word"; $("#text-pane").hidden = k !== "text";
  }
  function aiReady() { return aiWanted() && !!(state.key || state.groqKey); }
  function countLong() { $("#long-count").textContent = $("#long").value.length + " / " + Scan.MAX; }
  function findLib(id) { for (var i = 0; i < state.lib.length; i++) if (state.lib[i].id === id) return state.lib[i]; return null; }
  function offlineResult(s) {
    return { source: "offline", mood: "", themes: [], keywords: Scan.keywords(s.text, s.lang, 15).map(function (k) {
      return { word: k.word, why: k.count > 1 ? "used " + k.count + " times" : "a strong word here" };
    }) };
  }
  function startScan() {
    var text = $("#long").value.trim();
    if (!text) { toast("Type or paste some text first"); $("#long").focus(); return; }
    state.scan = { id: uid(), text: text, lang: state.lang === "auto" ? Scan.lang(text) : state.lang, sense: "", own: false, ownOpen: false, ownText: "",
                   result: null, err: "", busy: false, req: 0, y: 0 };
    $("#long").blur();
    renderScan();
    var out = $("#scan-out"); if (out.scrollIntoView) out.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function chooseSense(label, full, own) {
    var s = state.scan; if (!s || !aiReady()) return;
    var id = ++s.req;
    s.sense = label; s.own = !!own; s.busy = true; s.err = ""; s.result = null;
    renderScan();
    AI.scanText(s.text, s.lang, full).then(function (r) {
      if (state.scan !== s || s.req !== id) return;
      s.busy = false; s.result = { source: "ai", mood: r.mood, themes: r.themes, keywords: r.keywords };
      syncSavedScan(s); renderScan();
    }, function (e) {
      if (state.scan !== s || s.req !== id) return;
      s.busy = false; s.err = (e && e.message) || "No answer"; s.result = offlineResult(s);
      renderScan();
    });
  }
  function openKeyword(w) {
    var s = state.scan; if (s) s.y = window.scrollY;
    search(String(w).toLowerCase());
    if (state.current) state.current.fromScan = true;
    draw();
  }
  function backToText() {
    showTab("words"); setKind("text"); renderScan();
    var y = state.scan ? state.scan.y : 0; window.scrollTo(0, y || 0);
  }
  function toggleSaveScan() {
    var s = state.scan; if (!s) return;
    var have = findLib(s.id);
    if (have) { state.lib = state.lib.filter(function (x) { return x !== have; }); toast("Removed from Saved"); }
    else { state.lib.unshift(scanEntry(s)); toast("Saved"); }
    saveLib(); renderScan();
  }
  function scanEntry(s) {
    var r = s.result || offlineResult(s);
    return { id: s.id, type: "text", text: s.text, lang: s.lang, sense: r.source === "ai" ? s.sense : "", result: r, err: s.err, t: Date.now() };
  }
  function syncSavedScan(s) {
    var have = findLib(s.id); if (!have) return;
    var e = scanEntry(s); have.sense = e.sense; have.result = e.result; have.err = e.err; saveLib();
  }
  function renderScan() {
    var out = $("#scan-out"); out.innerHTML = "";
    var s = state.scan; if (!s) return;
    var ai = aiReady();
    if (ai) {
      var c = card("What sense are you looking for?", "tap one"), box = el("div", "chips");
      SENSES.forEach(function (x) {
        var b = el("button", "chip sense" + (!s.own && s.sense === x[0] ? " on" : ""), x[0]); b.type = "button";
        b.onclick = function () { chooseSense(x[0], x[0] + " (" + x[1] + ")"); };
        box.appendChild(b);
      });
      var own = el("button", "chip sense" + (s.own ? " on" : ""), s.own ? "Your own: " + s.sense : "Your own…"); own.type = "button";
      box.appendChild(own); c.appendChild(box);
      var row = el("div", "own-row"); row.hidden = !s.ownOpen;
      var inp = el("input"); inp.id = "sense-own"; inp.type = "text"; inp.maxLength = 100; inp.value = s.ownText;
      inp.placeholder = "e.g. cold winter, lost love…"; inp.setAttribute("enterkeyhint", "go");
      var go = el("button", "", "Go"); go.id = "btn-sense"; go.type = "button";
      function goOwn() { var v = inp.value.trim(); if (!v) { inp.focus(); return; } s.ownText = v; chooseSense(v, v, true); }
      inp.oninput = function () { s.ownText = inp.value; };
      inp.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); goOwn(); } };
      go.onclick = goOwn;
      own.onclick = function () { s.ownOpen = !s.ownOpen; row.hidden = !s.ownOpen; if (s.ownOpen) inp.focus(); };
      row.appendChild(inp); row.appendChild(go); c.appendChild(row);
      out.appendChild(c);
    }
    if (s.busy) { out.appendChild(spinner("Reading your text…")); return; }
    var r = s.result || (ai ? null : offlineResult(s));
    if (!r) return;

    var rc = el("section", "card"), head = el("div", "scan-head");
    head.appendChild(el("h3", "", r.source === "ai" ? "Key words · " + s.sense : "Strongest words"));
    var on = !!findLib(s.id), star = el("button", "star" + (on ? " on" : ""), on ? "★ Saved" : "☆ Save");
    star.id = "btn-save-scan"; star.type = "button"; star.onclick = toggleSaveScan;
    head.appendChild(star); rc.appendChild(head);
    var note = "";
    if (r.source !== "ai") {
      if (s.err) note = "The AI didn't answer (" + s.err + "). These are the strongest words in your text instead.";
      else if (!ai) note = "Offline: these are the strongest words by how often and how long they are. Picking words by sense needs Online mode and a free key.";
      else note = "The strongest words by how often and how long they are. Pick a sense above to let the AI choose.";
    }
    if (note) rc.appendChild(el("p", "scan-note", note));
    if (!r.keywords.length) { rc.appendChild(el("p", "", "No strong words found. Try a longer text.")); out.appendChild(rc); return; }
    if (r.mood || (r.themes && r.themes.length)) {
      var md = el("div"); md.id = "scan-mood";
      if (r.mood) md.appendChild(el("p", "mood", r.mood));
      if (r.themes && r.themes.length) md.appendChild(chips(r.themes, "vibe"));
      rc.appendChild(md);
    }
    var list = el("div"); list.id = "scan-list";
    r.keywords.forEach(function (k) {
      var row = el("div", "kw-row"), b = el("button", "", k.word); b.type = "button";
      b.onclick = function () { openKeyword(k.word); };
      row.appendChild(b); if (k.why) row.appendChild(el("span", "why", k.why)); list.appendChild(row);
    });
    rc.appendChild(list); out.appendChild(rc);

    var tc = card("Your text", "tap a marked word"), tx = el("div"), frag = document.createDocumentFragment();
    tx.id = "scan-text";
    Scan.segments(s.text, r.keywords.map(function (k) { return k.word; })).forEach(function (g) {
      if (g.key) frag.appendChild(el("mark", "kw", g.t)); else frag.appendChild(document.createTextNode(g.t));
    });
    tx.appendChild(frag);
    tx.onclick = function (e) { var m = e.target.closest && e.target.closest("mark.kw"); if (m) openKeyword(m.textContent); };
    tc.appendChild(tx); out.appendChild(tc);
  }
  function openScan(e) {
    showTab("words"); setKind("text");
    $("#long").value = e.text; store(LS.draft, e.text); countLong();
    state.scan = { id: e.id, text: e.text, lang: e.lang, sense: e.sense || "", own: !!e.sense && !SENSES.some(function (x) { return x[0] === e.sense; }),
                   ownOpen: false, ownText: "", result: e.result, err: e.err || "", busy: false, req: 0, y: 0 };
    renderScan(); window.scrollTo(0, 0);
  }

  // ---------- saved library ----------
  function renderSavedCount() { $("#saved-count").textContent = state.lib.length ? "(" + state.lib.length + ")" : ""; }
  var BADGE = { word: "Word", item: "Phrase", beat: "Beat", sample: "Sample", text: "Text", remake: "Remake" };
  function renderSaved() {
    var box = $("#saved-list"); box.innerHTML = "";
    if (!state.lib.length) { box.appendChild(el("div", "empty", "Nothing saved yet. Tap ☆ on a word, a phrase, an example or a beat. Saved things work without internet.")); return; }
    state.lib.forEach(function (s) {
      var row = el("div", "saved-item"), open = el("button", "open");
      var top = el("div", "q"); top.appendChild(el("span", "badge " + s.type, s.type === "item" && s.kind === "line" ? "Line" : BADGE[s.type]));
      var title = s.type === "word" ? s.q : s.type === "item" ? s.text : s.type === "sample" || s.type === "remake" ? s.name
        : s.type === "text" ? (s.text.length > 60 ? s.text.slice(0, 60).trim() + "…" : s.text) : (BE.STYLES[s.style] || { label: s.style }).label + " · " + (BE.MOODS[s.mood] || { label: s.mood }).label;
      top.appendChild(document.createTextNode(" " + title)); open.appendChild(top);
      var meta = s.type === "word" ? ((s.lang === "bg" ? "БГ" : "EN") + (s.ai && s.ai.vibe && s.ai.vibe.length ? " · " + s.ai.vibe.slice(0, 3).join(" · ") : ""))
        : s.type === "item" ? (s.from ? "from “" + s.from + "”" : "")
        : s.type === "text" ? (s.sense || "Strongest words") + " · " + s.result.keywords.length + " key words"
        : s.type === "remake" ? (s.ai ? "AI guess · " : "") + Math.round(s.bpm) + " BPM · " + s.bars + " bars" + (s.key ? " · " + s.key : "")
        : s.type === "sample" ? (Math.round(s.dur * 10) / 10) + " s" + (s.bpm ? " · " + s.bpm + " BPM" : "") + (s.key ? " · " + s.key : "")
        : (s.form === "song" ? "Song" : "Loop") + " · " + s.bpm + " BPM · " + (s.key || "");
      open.appendChild(el("div", "meta", meta + " · " + when(s.t)));
      open.onclick = function () { openSaved(s); };
      var cp = el("button", "act", "Copy"); cp.onclick = function () { copy(savedText(s)); };
      var del = el("button", "del", "✕"); del.setAttribute("aria-label", "Delete");
      del.onclick = function () {
        state.lib = state.lib.filter(function (x) { return x !== s; }); saveLib(); renderSaved();
        if (s.type === "sample" && window.Samples) Samples.del(s.id).catch(function () {});
        if (s.type === "remake" && window.Samples) Samples.del("remake:" + s.id).catch(function () {});
      };
      row.appendChild(open); row.appendChild(cp); row.appendChild(del); box.appendChild(row);
    });
  }
  function savedText(s) {
    if (s.type === "item") return s.text;
    if (s.type === "text") return s.text + "\n\nKey words" + (s.sense ? " (" + s.sense + ")" : "") + ": " + s.result.keywords.map(function (k) { return k.word; }).join(", ")
      + (s.result.mood ? "\nMood: " + s.result.mood : "");
    if (s.type === "remake") return "GESH STUDIO remake: " + s.name + ", " + Math.round(s.bpm) + " BPM" + (s.key ? ", key " + s.key : "") + (s.ai ? " (AI guess)" : "");
    if (s.type === "sample") return "GESH STUDIO sample: " + s.name + (s.bpm ? ", " + s.bpm + " BPM" : "") + (s.key ? ", key " + s.key : "");
    if (s.type === "beat") return "GESH STUDIO beat: " + s.style + ", " + s.mood + ", " + s.bpm + " BPM, key " + (s.key || "") + " (#" + s.seed.toString(36).toUpperCase() + ")";
    return asText({ q: s.q, lang: s.lang, local: s.local, ai: s.ai });
  }
  function openSaved(s) {
    if (s.type === "word") {
      var cur = { id: s.id, q: s.q, lang: s.lang, dictLang: s.dictLang || (isCyrillic(s.q) ? "bg" : "en"), local: s.local, localErr: "",
                  ai: s.ai, aiState: s.ai ? "done" : "off", aiErr: null, max: 20, cachedAt: 0, savedAt: s.t };
      state.current = cur;
      if (!s.local) Lexicon.lookup(s.q, cur.dictLang, 20).then(function (r) { cur.local = r; draw(); }, function () {});
      $("#q").value = s.q; autosize(); showTab("words"); setKind("word"); draw(); window.scrollTo(0, 0);
    } else if (s.type === "item") {
      if (s.from) search(s.from); else copy(s.text);
    } else if (s.type === "text") openScan(s);
    else if (s.type === "sample") { showTab("beats"); Sampler.open(s.id).catch(function () {}); window.scrollTo(0, 0); }
    else if (s.type === "remake") { showTab("beats"); RemakeUI.open(s.id).catch(function () { toast("Couldn't open this remake"); }); window.scrollTo(0, 0); }
    else openBeat(s);
  }

  // ---------- tabs ----------
  function showTab(name) {
    ["words", "beats", "saved"].forEach(function (t) { $("#view-" + t).hidden = t !== name; });
    document.querySelectorAll(".tabs button").forEach(function (b) { b.classList.toggle("active", b.dataset.tab === name); });
    if (name === "saved") renderSaved();
    if (name === "beats" && window.RemakeUI) RemakeUI.renderName();
  }

  // ---------- beats ----------
  var BE = window.BeatEngine;
  var PARTS = [["drums", "Drums"], ["perc", "Perc"], ["bass", "Bass"], ["chords", "Chords"], ["melody", "Melody"]];
  var beat = Object.assign({ style: "trap", mood: "dark", bpm: 0, seed: 0, mutes: {}, vol: {}, form: "song", root: null, scale: null, kit: null, inst: "synth", fx2: {} }, load(LS.beat, {}));
  var player = null, pattern = null, layer = null; // layer: the user's sample in the beat {buffer, bars, id, name}
  function parts() { return layer ? PARTS.concat([["sample", "Sample"]]) : PARTS; }
  function newSeed() { return (Math.random() * 4294967295) >>> 0 || 1; }
  function makePattern() {
    pattern = BE.generate({ style: beat.style, mood: beat.mood, bpm: beat.bpm, seed: beat.seed, form: beat.form, root: beat.root, scale: beat.scale });
    if (layer) pattern = BE.withSample(pattern, layer);
    if (soundsKey === soundKey()) pattern = BE.withSounds(pattern, sounds);
    pattern.fx2 = Object.assign({}, beat.fx2);
    beat.mood = pattern.mood; // the engine keeps the mood inside the style's own list
    store(LS.beat, beat); renderBeatInfo();
    if (player && player.playing) player.setPattern(pattern);
  }

  // ---------- real sounds: kit + instrument (sounds.js) ----------
  var DEFAULT_KIT = { trap: "808", drill: "808", ukdrill: "808", boombap: "808", gfunk: "808", lofi: "808", reggaeton: "808", house: "909", oldschool: "707", popfolk: "707" };
  var KIT_SLOTS = [["kick", "Kick"], ["snare", "Snare"], ["clap", "Clap"], ["hat", "Hi-hat"], ["ohat", "Open hat"], ["perc", "Perc"], ["b808", "808"]];
  var sounds = null, soundsKey = "", wantKey = "", myKit = null, kitNames = {}, previewCtx = null;
  function kitNow() { return beat.kit || DEFAULT_KIT[beat.style] || "808"; }
  function instNow() { return beat.inst || "synth"; }
  function soundKey() { return kitNow() + "|" + instNow(); }
  function applySounds() {
    if (!pattern) return;
    pattern = BE.withSounds(pattern, soundsKey === soundKey() ? sounds : null);
    if (player && player.playing) player.setPattern(pattern);
  }
  function loadMyKit() {
    if (!myKit) myKit = Promise.all(KIT_SLOTS.map(function (sl) {
      return Samples.get("kit:" + sl[0]).then(function (rec) {
        if (!rec || !rec.blob) return;
        return readBytes(rec.blob).then(AudioTools.decode).then(function (buf) { Sounds.custom(sl[0], buf); kitNames[sl[0]] = rec.name; });
      }).catch(function () {});
    })).then(renderKitCard);
    return myKit;
  }
  function loadSounds() {
    var k = kitNow(), ins = instNow(), key = k + "|" + ins;
    renderSoundControls();
    if (soundsKey === key) return applySounds();
    wantKey = key;
    if (k === "synth" && ins === "synth") { sounds = null; soundsKey = key; $("#sound-note").textContent = ""; return applySounds(); }
    (k === "mine" ? loadMyKit() : Promise.resolve()).then(function () { return Sounds.load(k, ins); }).then(function (S) {
      if (wantKey !== key) return;
      sounds = S; soundsKey = key; $("#sound-note").textContent = ""; applySounds();
    }, function () {
      if (wantKey !== key) return;
      sounds = null; soundsKey = "";
      $("#sound-note").textContent = netUp() ? "Couldn't load the real sounds. Tap the kit to try again; playing the made-in-phone sounds for now."
        : "Real sounds need one download with internet (about 2.5 MB). Playing the made-in-phone sounds for now.";
      applySounds();
    });
  }
  function setKit(k) { beat.kit = k; store(LS.beat, beat); loadSounds(); }
  function renderSoundControls() {
    var k = kitNow();
    document.querySelectorAll("#sound-seg button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.kit === k ? "true" : "false"); });
    $("#inst-sel").value = instNow();
    $("#kit-card").hidden = k !== "mine";
    if (k === "mine") renderKitCard();
  }
  function renderKitCard() {
    var box = $("#kit-slots"); box.innerHTML = "";
    KIT_SLOTS.forEach(function (sl) {
      var row = el("div", "kit-slot"); row.dataset.slot = sl[0];
      row.appendChild(el("span", "slot-name", sl[1]));
      row.appendChild(el("span", "slot-file", kitNames[sl[0]] || "808 kit"));
      var inp = el("input"); inp.type = "file"; inp.accept = "audio/*,.wav,.mp3,.m4a,.aif,.aiff";
      inp.onchange = function () { kitFile(sl[0], inp.files && inp.files[0]); inp.value = ""; };
      var pick = el("button", "kit-pick", "Choose"); pick.type = "button"; pick.onclick = function () { inp.click(); };
      row.appendChild(inp); row.appendChild(pick);
      if (kitNames[sl[0]]) {
        var pl = el("button", "kit-play", "▶"); pl.type = "button"; pl.setAttribute("aria-label", "Play " + sl[1]);
        pl.onclick = function () { previewKit(sl[0]); };
        var cl = el("button", "kit-clear", "✕"); cl.type = "button"; cl.setAttribute("aria-label", "Remove " + sl[1]);
        cl.onclick = function () {
          Samples.del("kit:" + sl[0]).catch(function () {}); Sounds.custom(sl[0], null); delete kitNames[sl[0]];
          soundsKey = ""; loadSounds(); renderKitCard();
        };
        row.appendChild(pl); row.appendChild(cl);
      }
      box.appendChild(row);
    });
  }
  function kitFile(slot, file) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast("That file is too big for a kit sound"); return; }
    readBytes(file).then(AudioTools.decode).then(function (buf) {
      if (buf.duration > 10) { toast("Use a short sound (under 10 seconds)"); return; }
      Sounds.custom(slot, buf); kitNames[slot] = file.name;
      return Samples.put({ id: "kit:" + slot, name: file.name, blob: file, kit: true }).catch(function () { toast("Couldn't keep it on this phone; it works until you close the app"); });
    }).then(function () { soundsKey = ""; loadSounds(); renderKitCard(); }, function () { toast("Couldn't open that sound file"); });
  }
  function previewKit(slot) {
    var S = sounds && sounds.kit === "mine" ? sounds : null, b = S && (slot === "b808" ? S.b808 && S.b808.buf : S.drums[slot]);
    if (!b) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!previewCtx) previewCtx = new AC();
    if (previewCtx.state !== "running") previewCtx.resume();
    var src = previewCtx.createBufferSource(); src.buffer = b; src.connect(previewCtx.destination); src.start();
  }
  function readBytes(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer();
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; r.readAsArrayBuffer(blob); });
  }
  function getPlayer() {
    if (!player) {
      player = new BE.Player();
      player.onStep = function (st) { setTimeout(function () { markStep(st); }, 100); };
      player.onSection = function (name) { setTimeout(function () { $("#beat-section").textContent = beat.form === "song" && player.playing ? name : ""; }, 100); };
    }
    parts().forEach(function (p) { player.mutes[p[0]] = !!beat.mutes[p[0]]; player.vol[p[0]] = vol(p[0]); });
    return player;
  }
  function markStep(st) {
    var cells = document.querySelectorAll("#beat-steps span");
    cells.forEach(function (c) { c.classList.remove("now"); });
    if (player && player.playing && st >= 0) cells[st % 16].classList.add("now");
  }
  function playPause() {
    var p = getPlayer();
    if (p.playing) p.pause(); else { if (window.Sampler) Sampler.stopPreview(); if (window.RemakeUI) RemakeUI.stop(); if (!pattern) makePattern(); p.play(pattern); }
    renderPlay();
  }
  function stopBeat() { if (player) { player.stop(); markStep(-1); } $("#beat-section").textContent = ""; renderPlay(); }
  function vol(k) { return typeof beat.vol[k] === "number" ? beat.vol[k] : 1; }
  function mixFor() { var m = {}; parts().forEach(function (p) { m[p[0]] = beat.mutes[p[0]] ? true : vol(p[0]); }); return m; }
  function pickStyle(k) {
    beat.style = k; if (!layer) beat.root = beat.scale = null; // a sample keeps its key
    if (BE.STYLES[k].moods.indexOf(beat.mood) < 0) beat.mood = BE.STYLES[k].moods[0];
    if (!layer) beat.bpm = BE.defaultBpm(beat.style, beat.mood); // with a sample the tempo stays the sample's
    beat.seed = newSeed(); makePattern(); renderBeatControls(); loadSounds();
  }
  function renderPlay() {
    var on = !!(player && player.playing), b = $("#btn-play");
    b.classList.toggle("on", on); b.innerHTML = on ? "&#10074;&#10074;" : "&#9654;"; b.setAttribute("aria-label", on ? "Pause" : "Play");
  }
  function chipRow(box, items, isOn, onTap) {
    box.innerHTML = "";
    items.forEach(function (it) { var b = el("button", "opt" + (isOn(it[0]) ? " on" : ""), it[1]); b.type = "button"; b.onclick = function () { onTap(it[0]); }; box.appendChild(b); });
  }
  function renderBeatControls() {
    chipRow($("#style-chips"), Object.keys(BE.STYLES).map(function (k) { return [k, BE.STYLES[k].label]; }), function (k) { return k === beat.style; },
      pickStyle);
    chipRow($("#mood-chips"), BE.STYLES[beat.style].moods.map(function (k) { return [k, BE.MOODS[k].label]; }), function (k) { return k === beat.mood; },
      function (k) { beat.mood = k; if (!layer) { beat.root = beat.scale = null; beat.bpm = BE.defaultBpm(beat.style, beat.mood); } beat.seed = newSeed(); makePattern(); renderBeatControls(); });
    var pc = $("#part-chips"); pc.innerHTML = "";
    parts().forEach(function (p) {
      var b = el("button", "opt " + (beat.mutes[p[0]] ? "off" : "on"), p[1]); b.type = "button";
      b.onclick = function () { beat.mutes[p[0]] = !beat.mutes[p[0]]; store(LS.beat, beat); if (player) player.setMute(p[0], beat.mutes[p[0]]); renderBeatControls(); };
      pc.appendChild(b);
    });
    var fc = $("#fx2-chips"); fc.innerHTML = "";
    BE.FX2_LABELS.forEach(function (f) {
      var b = el("button", "opt" + (beat.fx2[f[0]] ? " on" : ""), f[1]); b.type = "button"; b.dataset.fx = f[0];
      b.setAttribute("aria-pressed", beat.fx2[f[0]] ? "true" : "false");
      b.onclick = function () {
        beat.fx2[f[0]] = !beat.fx2[f[0]]; store(LS.beat, beat);
        if (pattern) { pattern = Object.assign({}, pattern, { fx2: Object.assign({}, beat.fx2) }); if (player && player.playing) player.setPattern(pattern); }
        renderBeatControls();
      };
      fc.appendChild(b);
    });
    $("#bpm").value = beat.bpm; $("#bpm-val").textContent = beat.bpm;
    document.querySelectorAll("#form-seg button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.form === beat.form ? "true" : "false"); });
    $("#form-hint").textContent = beat.form === "song" ? "Intro · Verse · Hook · Break · Outro" : "4 bars, round and round";
    parts().forEach(function (p) { var i = $("#vol-" + p[0]); if (i) i.value = Math.round(vol(p[0]) * 100); });
    $("#mix-sample").hidden = !layer;
    renderFind();
  }
  function findBeat() {
    for (var i = 0; i < state.lib.length; i++) { var b = state.lib[i]; if (b.type === "beat" && b.style === beat.style && b.mood === beat.mood && b.seed === beat.seed && (b.form || "loop") === beat.form && (b.sampleId || null) === (layer && layer.id || null)) return b; }
    return null;
  }
  function renderBeatInfo() {
    if (!pattern) return;
    $("#beat-info").textContent = BE.STYLES[beat.style].label + " · " + BE.MOODS[beat.mood].label + " · " + pattern.bpm + " BPM · key " + pattern.key + " · #" + beat.seed.toString(36).slice(-4).toUpperCase();
    if (!(player && player.playing)) $("#beat-section").textContent = "";
    $("#btn-save-beat").innerHTML = findBeat() ? "&#9733; Saved" : "&#9734; Save beat";
  }
  function renderFind() {
    var S = BE.STYLES[beat.style], M = BE.MOODS[beat.mood];
    $("#find-for").textContent = "for " + S.label + " · " + M.label;
    $("#find-yt").href = "https://www.youtube.com/results?search_query=" + encodeURIComponent(beat.style === "popfolk" ? S.find : M.find + " " + S.find + " free for profit");
    $("#find-sc").href = "https://soundcloud.com/search/sounds?q=" + encodeURIComponent(beat.style === "popfolk" ? S.find : M.find + " " + S.find);
    $("#find-px").href = "https://pixabay.com/music/search/" + encodeURIComponent(beat.style === "popfolk" ? "balkan" : M.find + " " + S.label.toLowerCase()) + "/";
  }
  function saveBeat() {
    if (!pattern) makePattern();
    var hit = findBeat();
    if (hit) { state.lib = state.lib.filter(function (b) { return b !== hit; }); toast("Removed"); saveLib(); renderBeatInfo(); return; }
    // a beat with a sample keeps the sample too, so it can be opened again later
    var withSmp = layer && !layer.id ? Sampler.saveCurrent() : Promise.resolve(layer && layer.id);
    withSmp.then(function (sid) {
      state.lib.unshift({ id: uid(), type: "beat", style: beat.style, mood: beat.mood, bpm: beat.bpm, seed: beat.seed, form: beat.form,
        mutes: Object.assign({}, beat.mutes), vol: Object.assign({}, beat.vol), key: pattern.key, root: beat.root, scale: beat.scale,
        sampleId: sid || null, sampleBars: layer ? layer.bars : null, kit: beat.kit || null, inst: instNow(), fx2: Object.assign({}, beat.fx2), t: Date.now() });
      toast("Beat saved"); saveLib(); renderBeatInfo();
    }, function () { toast("Couldn't save the sample on this phone"); });
  }
  function openBeat(s) {
    beat = { style: BE.STYLES[s.style] ? s.style : "trap", mood: s.mood, bpm: s.bpm, seed: s.seed, form: s.form === "song" ? "song" : "loop",
             mutes: Object.assign({}, s.mutes || {}), vol: Object.assign({}, s.vol || {}), root: s.root != null ? s.root : null, scale: s.scale || null,
             kit: s.kit || null, inst: s.inst || "synth", fx2: Object.assign({}, s.fx2 || {}) };
    layer = null; $("#desc-note").textContent = "";
    makePattern(); renderBeatControls(); loadSounds(); showTab("beats");
    if (s.sampleId) Sampler.open(s.sampleId, { use: true, bars: s.sampleBars, keepBeat: true }).catch(function () {
      $("#desc-note").textContent = "This beat's sample was deleted, so it plays without it.";
    });
    var p = getPlayer(); PARTS.forEach(function (x) { p.setMute(x[0], !!beat.mutes[x[0]]); p.setVolume(x[0], vol(x[0])); });
    if (window.RemakeUI) RemakeUI.stop();
    if (!p.playing) p.play(pattern);
    renderPlay(); window.scrollTo(0, 0);
  }
  function exportBeat() {
    if (!pattern) makePattern();
    var btn = $("#btn-wav"); btn.disabled = true; btn.textContent = "Making file…";
    var name = "gesh-" + beat.style + "-" + beat.mood + "-" + beat.form + "-" + pattern.bpm + "bpm-" + beat.seed.toString(36).slice(-4) + (layer ? "-sample" : "") + ".wav";
    BE.renderWav(pattern, mixFor()).then(function (res) {
      btn.disabled = false; btn.textContent = "Export audio";
      shareFile(res.blob, name);
    }).catch(function () { btn.disabled = false; btn.textContent = "Export audio"; toast("Couldn't make the file"); });
  }
  // share sheet on the phone, download elsewhere
  function shareFile(blob, name) {
    var file = null; try { file = new File([blob], name, { type: blob.type || "audio/wav" }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: name }).catch(function () {});
    else { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000); }
  }
  // ---------- the sample in a beat, and beats made from an analysis ----------
  var MOODMAP = { sad: ["sad", "soulful", "smooth", "relaxed"], dark: ["dark", "westdark", "street"], happy: ["happy", "relaxed", "funky", "cruising", "classic"], aggressive: ["aggressive", "gangsta", "energetic", "dark"] };
  function moodFor(style, m) { var list = BE.STYLES[style].moods, want = MOODMAP[m] || [m]; for (var i = 0; i < want.length; i++) if (list.indexOf(want[i]) >= 0) return want[i]; return list[0]; }
  // the measured tempo or its half/double, whichever suits the style
  function tempoFor(style, a) {
    var R = BE.STYLES[style].bpm, c = [a.bpm, a.bpmAlt].filter(Boolean);
    for (var i = 0; i < c.length; i++) if (c[i] >= R[0] - 8 && c[i] <= R[1] + 8) return Math.max(60, Math.min(170, c[i]));
    return c.length ? Math.max(60, Math.min(170, c[0])) : 0;
  }
  function keyOf(a) { return a && a.key && a.keyConf >= .4 ? { root: a.root, scale: a.scale } : { root: null, scale: null }; }
  function startBeat() {
    var p = getPlayer(); parts().forEach(function (x) { p.setMute(x[0], !!beat.mutes[x[0]]); p.setVolume(x[0], vol(x[0])); });
    if (window.RemakeUI) RemakeUI.stop();
    if (!p.playing) p.play(pattern); renderPlay();
  }
  function inspired(a) {
    var style = a.guess && a.guess.style && BE.STYLES[a.guess.style] ? a.guess.style : "boombap", k = keyOf(a);
    layer = null;
    beat.style = style; beat.mood = moodFor(style, a.guess && a.guess.mood); beat.bpm = tempoFor(style, a) || BE.defaultBpm(style, beat.mood);
    beat.root = k.root; beat.scale = k.scale; beat.form = "song"; beat.seed = newSeed();
    makePattern(); renderBeatControls();
    $("#desc-note").textContent = "Made: " + BE.STYLES[style].label + " · " + BE.MOODS[beat.mood].label + " · " + pattern.bpm + " BPM · " + pattern.key +
      ", from the song's measured tempo" + (k.scale ? ", key" : "") + " and feel. New notes and sounds; nothing is copied from the song.";
    startBeat();
  }
  // o: {buffer, bars, bpm, root, scale, id, name, keepBeat}
  function useSample(o) {
    layer = { buffer: o.buffer, bars: o.bars, id: o.id || null, name: o.name };
    if (!o.keepBeat) {
      if (o.bpm) beat.bpm = o.bpm;
      beat.root = o.root != null ? o.root : null; beat.scale = o.scale || null;
      beat.mutes.chords = true; beat.mutes.melody = true; // the sample brings the harmony; turn them back on if you like
      beat.mutes.sample = false; beat.seed = newSeed();
    }
    makePattern(); renderBeatControls(); startBeat();
  }
  function clearSample() { layer = null; makePattern(); renderBeatControls(); }
  window.GeshBeat = {
    useSample: useSample, clearSample: clearSample, inspired: inspired, tempoFor: tempoFor, keyOf: keyOf,
    pattern: function () { return pattern; }, bpm: function () { return beat.bpm; }, style: function () { return beat.style; },
    usingSample: function () { return !!layer; }, setSampleId: function (id) { if (layer) layer.id = id; },
    stopBeat: function () { stopBeat(); }, toast: function (m) { toast(m); }, showTab: function (n) { showTab(n); }, shareFile: shareFile,
    addLib: function (entry) { state.lib = state.lib.filter(function (x) { return x.id !== entry.id; }); state.lib.unshift(entry); saveLib(); },
    inLib: function (id) { return state.lib.some(function (x) { return x.id === id; }); },
    // real sounds: what is chosen, whether it is loaded, what the player is using right now
    sounds: function () { var k = kitNow(), i = instNow(); return { kit: k, inst: i, loaded: soundsKey === k + "|" + i && (!!sounds || (k === "synth" && i === "synth")) }; },
    soundsNow: function () { return soundsKey === soundKey() ? sounds : null; },
    playerSounds: function () { var P = player && player.pattern; return P && P.sounds ? P.sounds.kit : "synth"; },
    kitSound: function (slot) { return sounds && sounds.drums[slot] || null; },
    playing: function () { return !!(player && player.playing); },
    // the AI is asked only in Online mode, with internet and a free key; aiWhyNot says what is missing
    aiReady: function () { return aiWanted() && !!(state.key || state.groqKey); },
    aiWhyNot: function () { return state.mode !== "online" ? "switch to Online mode (Words tab)." : !netUp() ? "needs internet." : !(state.key || state.groqKey) ? "needs a free AI key (Settings)." : ""; }
  };
  // "Dr. Dre type beat", "90s boom bap 92 bpm sad" -> style, mood, tempo; unknown names go to the AI when online
  function describe(text) {
    var note = $("#desc-note"), r = TypeBeat.parse(text, BE.STYLES, BE.MOODS);
    if (r.style) return applyHint(r.style, r.mood, r.bpm, r.why.join(" · "));
    if (!r.unknown) return;
    var nope = "Couldn't tell the style from \u201C" + r.unknown + "\u201D. Pick a style below, or add a genre word (g-funk, old school, boom bap, trap, drill…).";
    if (!aiWanted() || (!state.key && !state.groqKey)) {
      note.textContent = nope + (aiWanted() ? " With a free AI key (Settings) any artist can be matched." : "");
      return;
    }
    note.textContent = "Asking the AI about \u201C" + r.unknown + "\u201D\u2026";
    var moods = {}; Object.keys(BE.STYLES).forEach(function (k) { moods[k] = BE.STYLES[k].moods; });
    AI.beatHint(text, Object.keys(BE.STYLES), moods).then(function (h) {
      applyHint(h.style, h.mood, h.bpm, BE.STYLES[h.style].label + " · " + BE.MOODS[h.mood].label + (h.bpm ? " · " + h.bpm + " BPM" : "") + (h.why ? " (AI: " + h.why + ")" : ""));
    }, function () { note.textContent = nope; });
  }
  function applyHint(style, mood, bpm, label) {
    beat.style = style; if (!layer) beat.root = beat.scale = null; // a sample keeps its key
    beat.mood = mood && BE.STYLES[style].moods.indexOf(mood) >= 0 ? mood : BE.STYLES[style].moods[0];
    beat.bpm = bpm || BE.defaultBpm(style, beat.mood); beat.seed = newSeed();
    makePattern(); renderBeatControls();
    $("#desc-note").textContent = "Made: " + label + ". A new beat in that direction; nothing is copied from real songs.";
    var p = getPlayer(); if (!p.playing) { p.play(pattern); renderPlay(); }
  }
  function initBeats() {
    if (!beat.fx2 || typeof beat.fx2 !== "object") beat.fx2 = {};
    if (!BE.STYLES[beat.style]) beat.style = "trap";
    if (!BE.MOODS[beat.mood] || BE.STYLES[beat.style].moods.indexOf(beat.mood) < 0) beat.mood = BE.STYLES[beat.style].moods[0];
    if (beat.form !== "loop") beat.form = "song";
    beat.vol = beat.vol || {};
    var rows = $("#mix-rows");
    PARTS.concat([["sample", "Sample"]]).forEach(function (p) {
      var row = el("div", "mix-row"); row.id = "mix-" + p[0]; var lab = el("label", "", p[1]), inp = el("input");
      inp.type = "range"; inp.min = 0; inp.max = 100; inp.id = "vol-" + p[0]; lab.htmlFor = inp.id;
      inp.addEventListener("input", function () {
        beat.vol[p[0]] = parseInt(this.value, 10) / 100; store(LS.beat, beat);
        if (player) player.setVolume(p[0], beat.vol[p[0]]);
      });
      row.appendChild(lab); row.appendChild(inp); rows.appendChild(row);
    });
    $("#desc-form").addEventListener("submit", function (e) { e.preventDefault(); $("#beat-desc").blur(); describe($("#beat-desc").value); });
    document.querySelectorAll("#form-seg button").forEach(function (b) {
      b.onclick = function () { beat.form = b.dataset.form; makePattern(); renderBeatControls(); };
    });
    if (!beat.bpm) beat.bpm = BE.defaultBpm(beat.style, beat.mood);
    if (!beat.seed) beat.seed = newSeed();
    beat.mutes = beat.mutes || {};
    var steps = $("#beat-steps"); for (var i = 0; i < 16; i++) steps.appendChild(el("span", i % 4 === 0 ? "beat" : ""));
    makePattern(); renderBeatControls(); renderPlay(); loadSounds();
    document.querySelectorAll("#sound-seg button").forEach(function (b) { b.onclick = function () { setKit(b.dataset.kit); }; });
    $("#inst-sel").onchange = function () { beat.inst = this.value; store(LS.beat, beat); loadSounds(); };
    $("#btn-play").onclick = playPause;
    $("#btn-stop").onclick = stopBeat;
    $("#act-new").onclick = function () { $("#maker").scrollIntoView({ behavior: "smooth" }); $("#btn-gen").click(); };
    $("#act-find").onclick = function () { $("#find-card").scrollIntoView({ behavior: "smooth" }); };
    $("#btn-gen").onclick = function () { beat.seed = newSeed(); makePattern(); if (!player || !player.playing) { getPlayer().play(pattern); renderPlay(); } };
    $("#bpm").addEventListener("input", function () {
      beat.bpm = parseInt(this.value, 10); $("#bpm-val").textContent = beat.bpm;
      if (pattern) pattern.bpm = beat.bpm; store(LS.beat, beat); renderBeatInfo();
    });
    $("#btn-save-beat").onclick = saveBeat;
    $("#btn-wav").onclick = exportBeat;
    document.addEventListener("visibilitychange", function () { if (document.hidden && player && player.playing) { player.pause(); renderPlay(); } });
  }

  // ---------- settings ----------
  function openSettings() {
    $("#key").value = state.key; $("#groq-key").value = state.groqKey;
    $("#key-status").className = "key-status"; $("#key-status").textContent = state.key ? "A Google key is saved on this phone." : "";
    $("#groq-status").className = "key-status"; $("#groq-status").textContent = state.groqKey ? "A Groq key is saved." : "";
    if (state.groqKey) $("#backup").open = true;
    $("#settings").hidden = false; dictStatus();
  }
  function closeSettings() { $("#settings").hidden = true; renderModeNote(); }
  function dictStatus() {
    var st = $("#dict-status");
    if (!("caches" in window)) { st.textContent = ""; return; }
    Promise.all(["en", "bg"].map(function (l) { return caches.match("data/" + l + ".json", { ignoreSearch: true }); })).then(function (r) {
      var ok = r.every(Boolean);
      st.className = "key-status" + (ok ? " ok" : ""); st.textContent = ok ? "✓ Saved on this phone: works offline." : "Not fully saved yet (about 4 MB).";
    }, function () {});
  }
  function downloadDict() {
    var st = $("#dict-status"); st.className = "key-status"; st.textContent = "Downloading…";
    Promise.all([Lexicon.warm("en"), Lexicon.warm("bg")]).then(function (r) {
      if (r.every(Boolean)) setTimeout(dictStatus, 600);
      else { st.className = "key-status bad"; st.textContent = "Couldn't download. Check the internet and try again."; }
    });
  }
  function errText(e) { return (e && e.message || "Something went wrong.") + (e && e.detail ? " (" + e.detail + ")" : ""); }
  function saveKey() {
    var k = $("#key").value.trim().replace(/\s+/g, ""), ks = $("#key-status");
    if (!k) { ks.className = "key-status bad"; ks.textContent = "Paste your key first."; return; }
    var old = state.key; state.key = k;
    ks.className = "key-status"; ks.textContent = "Checking the key with Google…";
    AI.checkGemini().then(function () {
      store(LS.key, k); AI.resetLimits();
      ks.className = "key-status ok"; ks.textContent = "✓ Key works.";
      if (state.mode !== "online") { state.mode = "online"; store(LS.mode, "online"); }
      setTimeout(function () { closeSettings(); renderScan(); var cur = state.current; if (cur && !cur.ai && state.kind === "word") search(cur.q); }, 800);
    }, function (e) {
      if (e.kind === "network") { store(LS.key, k); ks.className = "key-status"; ks.textContent = "Saved, but couldn't reach Google to check it: " + errText(e); return; }
      state.key = old; ks.className = "key-status bad"; ks.textContent = e.kind === "key" ? "That key doesn't work. Check you copied all of it, or make a new one." : errText(e);
    });
  }
  function saveGroq() {
    var k = $("#groq-key").value.trim().replace(/\s+/g, ""), st = $("#groq-status");
    if (!k) { st.className = "key-status bad"; st.textContent = "Paste your Groq key first."; return; }
    var old = state.groqKey; state.groqKey = k;
    st.className = "key-status"; st.textContent = "Checking the key with Groq…";
    AI.checkGroq().then(function (m) { store(LS.groq, k); st.className = "key-status ok"; st.textContent = "✓ Groq key works (" + m + ")."; },
      function (e) {
        if (e.kind === "network") { store(LS.groq, k); st.className = "key-status"; st.textContent = "Saved, but couldn't reach Groq to check it."; return; }
        state.groqKey = old; st.className = "key-status bad"; st.textContent = "That Groq key doesn't work. Check you copied all of it.";
      });
  }

  function autosize() { var ta = $("#q"); ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 140) + "px"; }
  function renderLang() { document.querySelectorAll("#lang-seg button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.lang === state.lang ? "true" : "false"); }); }

  function init() {
    migrate();
    $("#search-form").addEventListener("submit", function (e) { e.preventDefault(); search($("#q").value); });
    $("#q").addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); search($("#q").value); } });
    $("#q").addEventListener("input", autosize);
    document.querySelectorAll("#lang-seg button").forEach(function (b) { b.onclick = function () { state.lang = b.dataset.lang; store(LS.lang, state.lang); renderLang(); }; });
    document.querySelectorAll("#mode-seg button").forEach(function (b) {
      b.onclick = function () {
        state.mode = b.dataset.mode; store(LS.mode, state.mode); renderModeNote(); renderScan();
        if (state.mode === "offline" && netUp()) { Lexicon.warm("en"); Lexicon.warm("bg"); }
        var cur = state.current;
        if (cur && state.kind === "word" && state.mode === "online" && !cur.ai && cur.aiState !== "loading" && !cur.savedAt) search(cur.q); else draw();
      };
    });
    document.querySelectorAll(".tabs button").forEach(function (b) { b.onclick = function () { showTab(b.dataset.tab); }; });
    document.querySelectorAll("#kind-seg button").forEach(function (b) { b.onclick = function () { setKind(b.dataset.kind); }; });
    $("#long").value = load(LS.draft, ""); countLong();
    var draftTimer = 0;
    $("#long").addEventListener("input", function () { countLong(); clearTimeout(draftTimer); draftTimer = setTimeout(function () { store(LS.draft, $("#long").value); }, 400); });
    $("#btn-scan").onclick = startScan;
    $("#btn-settings").onclick = function () { openSettings(); };
    $("#btn-close-settings").onclick = closeSettings;
    $("#settings").addEventListener("click", function (e) { if (e.target.id === "settings") closeSettings(); });
    $("#btn-save-key").onclick = saveKey;
    $("#btn-show-key").onclick = function () { var i = $("#key"), show = i.type === "password"; i.type = show ? "text" : "password"; this.textContent = show ? "Hide" : "Show"; };
    $("#btn-delete-key").onclick = function () { state.key = ""; localStorage.removeItem(LS.key); $("#key").value = ""; $("#key-status").className = "key-status"; $("#key-status").textContent = "Google key deleted from this phone."; };
    $("#btn-save-groq").onclick = saveGroq;
    $("#btn-delete-groq").onclick = function () { state.groqKey = ""; localStorage.removeItem(LS.groq); $("#groq-key").value = ""; $("#groq-status").textContent = "Groq key deleted."; };
    $("#btn-clear-recent").onclick = function () { state.recent = []; store(LS.recent, []); renderRecent(); toast("Recent cleared"); };
    $("#btn-dict").onclick = downloadDict;
    window.addEventListener("online", function () { renderModeNote(); draw(); renderScan(); });
    window.addEventListener("offline", function () { renderModeNote(); draw(); renderScan(); });

    setKind(state.kind); renderLang(); renderModeNote(); renderRecent(); renderSavedCount(); initBeats();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function () {});
    // put the dictionary on the phone early so it works offline later
    if (netUp()) setTimeout(function () { Lexicon.warm("bg").then(function () { return Lexicon.warm("en"); }); }, 2500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
