/* GESH STUDIO offline dictionary: meanings, synonyms, related words and rhymes from the files in data/.
   No internet after the first load, no key, no limit. See data/CREDITS.md for the sources.

   Lexicon.lookup(text, lang, max) -> Promise<{ lang, word, found, meanings: [{pos, text}], synonyms: [],
                                           related: [], rhymes: [], nearRhymes: [], rhymeNote }>
   lang is "en" or "bg". For several words, rhymes use the last word. */
(function (root) {
  "use strict";
  var data = {}, loading = {};
  var BASE = "data/";

  function load(lang) {
    if (data[lang]) return Promise.resolve(data[lang]);
    if (!loading[lang]) {
      loading[lang] = fetch(BASE + lang + ".json?v=1")
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { data[lang] = d; return d; })
        .catch(function (e) { loading[lang] = null; throw e; });
    }
    return loading[lang];
  }

  function uniq(list, skip, max) {
    var seen = {}, out = [];
    (skip || []).forEach(function (w) { seen[w] = 1; });
    for (var i = 0; i < list.length && out.length < max; i++) {
      var w = list[i];
      if (w && !seen[w]) { seen[w] = 1; out.push(w); }
    }
    return out;
  }
  function words(text) {
    return String(text || "").toLowerCase().replace(/[^a-zа-яѝ'\- ]+/g, " ").trim().split(/\s+/).filter(Boolean);
  }

  // ---------- English ----------
  function enForms(w) {
    var f = [w];
    if (/ies$/.test(w)) f.push(w.slice(0, -3) + "y");
    if (/(s|x|z|ch|sh)es$/.test(w)) f.push(w.slice(0, -2));
    if (/s$/.test(w) && !/ss$/.test(w)) f.push(w.slice(0, -1));
    if (/ied$/.test(w)) f.push(w.slice(0, -3) + "y");
    if (/ed$/.test(w)) { f.push(w.slice(0, -2), w.slice(0, -1)); if (/(.)\1ed$/.test(w)) f.push(w.slice(0, -3)); }
    if (/ing$/.test(w)) { f.push(w.slice(0, -3), w.slice(0, -3) + "e"); if (/(.)\1ing$/.test(w)) f.push(w.slice(0, -4)); }
    if (/(er|est)$/.test(w)) { var b = w.replace(/(er|est)$/, ""); f.push(b, b + "e"); if (/(.)\1$/.test(b)) f.push(b.slice(0, -1)); if (/i$/.test(b)) f.push(b.slice(0, -1) + "y"); }
    if (/'s$/.test(w)) f.push(w.slice(0, -2));
    return f;
  }
  function enBase(d, w) {
    var f = enForms(w);
    for (var i = 0; i < f.length; i++) if (d.w[f[i]]) return f[i];
    for (i = 0; i < f.length; i++) if (d.ri[f[i]] != null) return f[i];
    return null;
  }
  function enLookup(d, text, max) {
    var ws = words(text), phrase = ws.join(" "), last = ws[ws.length - 1] || "";
    var head = d.w[phrase] ? phrase : (ws.length === 1 ? enBase(d, last) : (enBase(d, last) || null));
    var res = { lang: "en", word: head || phrase, found: !!(head && d.w[head]), meanings: [], synonyms: [], related: [], rhymes: [], nearRhymes: [], rhymeNote: "" };
    if (res.found) {
      var syn = [], rel = [];
      d.w[head].forEach(function (i) {
        var s = d.ss[i];
        res.meanings.push({ pos: s[0], text: s[1] });
        syn = syn.concat(s[2]);
        s[3].forEach(function (j) { rel = rel.concat(d.ss[j][2]); });
      });
      res.synonyms = uniq(syn, [head], max);
      res.related = uniq(rel, [head].concat(res.synonyms), max);
    }
    // rhymes on the last word
    var rw = d.ri[last] != null ? last : enBase(d, last);
    if (rw && d.ri[rw] != null) {
      var g = d.ri[rw];
      res.rhymes = uniq(d.rg[g], [rw, last], max + 10);
      var key = d.rk[g].split(" "), vowel = key[0], end = key[key.length - 1], near = [];
      for (var k = 0; k < d.rk.length && near.length < max * 2; k++) {
        if (k === g) continue;
        var o = d.rk[k].split(" ");
        if (o[0] === vowel && o[o.length - 1] === end) near = near.concat(d.rg[k].slice(0, 4));
      }
      res.nearRhymes = uniq(near, [rw, last].concat(res.rhymes), max);
      res.rhymeNote = "by sound";
    } else if (last.length > 2) {
      res.rhymes = byEnding(Object.keys(d.ri), last, /[aeiouy]/, max + 5);
      res.rhymeNote = res.rhymes.length ? "by spelling (word not in the sound dictionary)" : "";
    }
    return res;
  }

  // ---------- Bulgarian ----------
  var BG_V = /[аъоуеиюяѝ]/;
  function bgForms(w) {
    var f = [w];
    [["ът", ""], ["ят", ""], ["та", ""], ["то", ""], ["те", ""], ["ия", "ия"], ["ия", "и"], ["а", ""], ["я", ""], ["ове", ""], ["еве", ""], ["и", ""], ["и", "а"], ["и", "я"], ["ища", "ище"], ["ета", "е"], ["ена", "е"], ["ия", "ие"]].forEach(function (p) {
      if (w.length > p[0].length + 2 && w.slice(-p[0].length) === p[0]) f.push(w.slice(0, -p[0].length) + p[1]);
    });
    return f;
  }
  function bgLookup(d, text, max) {
    var ws = words(text), phrase = ws.join(" "), last = ws[ws.length - 1] || "";
    var head = null, f = ws.length === 1 ? bgForms(last) : [phrase].concat(bgForms(last));
    for (var i = 0; i < f.length; i++) if (d.th[f[i]]) { head = f[i]; break; }
    var res = { lang: "bg", word: head || phrase, found: !!head, meanings: [], synonyms: [], related: [], rhymes: [], nearRhymes: [], rhymeNote: "" };
    if (head) {
      var syn = [], second = [];
      d.th[head].forEach(function (sense) {
        res.meanings.push({ pos: sense[0], text: sense[1].slice(0, 6).join(", ") });
        syn = syn.concat(sense[1]);
      });
      res.synonyms = uniq(syn, [head], max);
      res.synonyms.slice(0, 8).forEach(function (s) {
        (d.th[s] || []).forEach(function (sense) { second = second.concat(sense[1]); });
      });
      res.related = uniq(second, [head].concat(res.synonyms), max);
    }
    if (last.length > 1) {
      res.rhymes = byEnding(d.words, last, BG_V, max + 10, head);
      res.rhymeNote = "by ending";
    }
    return res;
  }

  // Rhymes by spelling, best first: words sharing the ending from the second-last vowel, then from the
  // consonant before the last vowel, then (closed last syllable) from the last vowel. Lists are in
  // frequency order. Compounds that just contain the word ("полунощ" for "нощ") go last.
  function byEnding(list, w, vowelRe, max, also) {
    var vow = [];
    for (var i = 0; i < w.length; i++) if (vowelRe.test(w[i])) vow.push(i);
    if (!vow.length) return [];
    var lastV = vow[vow.length - 1];
    var ends = [w.slice(vow.length > 1 ? vow[vow.length - 2] : lastV)];
    if (lastV > 0 && !vowelRe.test(w[lastV - 1])) ends.push(w.slice(lastV - 1));
    if (lastV < w.length - 1) ends.push(w.slice(lastV));
    ends = ends.filter(function (e, k) { return e.length >= 2 && ends.indexOf(e) === k; });
    if (!ends.length) return [];
    var tiers = ends.map(function () { return []; }), compounds = [];
    for (i = 0; i < list.length; i++) {
      var x = list[i];
      if (x === w || x === also || x.length < 2 || x.indexOf("-") >= 0) continue;
      for (var t = 0; t < ends.length; t++) {
        if (x.slice(-ends[t].length) === ends[t]) {
          if (x.slice(-w.length) === w) { if (compounds.length < 5) compounds.push(x); }
          else if (tiers[t].length < max) tiers[t].push(x);
          break;
        }
      }
      if (tiers[0].length >= max) break;
    }
    return [].concat.apply([], tiers).concat(compounds).slice(0, max);
  }

  // max: how many items per list (default 20); "More" asks again with a bigger max
  function lookup(text, lang, max) {
    lang = lang === "bg" ? "bg" : "en";
    max = max || 20;
    return load(lang).then(function (d) { return lang === "bg" ? bgLookup(d, text, max) : enLookup(d, text, max); });
  }

  var api = {
    lookup: lookup,
    // make sure the file is saved on the phone (through the service worker) without loading it into memory
    warm: function (lang) {
      if (data[lang]) return Promise.resolve(true);
      return fetch(BASE + lang + ".json?v=1").then(function (r) { return r.ok ? r.blob().then(function () { return true; }) : false; }, function () { return false; });
    },
    preload: function (lang) { return load(lang).then(function () { return true; }, function () { return false; }); },
    _setData: function (lang, d) { data[lang] = d; }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Lexicon = api;
})(typeof window !== "undefined" ? window : this);
