/* GESH STUDIO: real recorded sounds (drum machines and instruments in sounds/, plus the user's own kit).
   Sounds.load(kitId, instId) -> Promise<{kit, inst, drums:{slot:AudioBuffer}, b808:{buf, base}, zones:[{buf, n}]}>
   kitId: "808" | "909" | "707" | "mine" | "synth";  instId: "piano" | "strings" | "brass" | "synth".
   Files are fetched once; the service worker keeps them, so they work offline afterwards. */
(function () {
  "use strict";
  var BASE = "sounds/", V = "?v=1", idx = null, bufs = {}, custom = {}, loaded = {};
  var SLOTS = ["kick", "snare", "clap", "hat", "ohat", "rim", "perc", "crash", "shaker", "conga", "tom", "cow", "b808"];

  function OAC() { return window.OfflineAudioContext || window.webkitOfflineAudioContext; }
  function decode(ab) {
    var C = OAC(), ctx = new C(1, 1, 44100);
    return new Promise(function (res, rej) {
      var p = ctx.decodeAudioData(ab, res, function (e) { rej(e || new Error("decode")); });
      if (p && p.then) p.then(res, rej);
    });
  }
  function makeBuffer(ch, len, sr) {
    try { return new AudioBuffer({ numberOfChannels: ch, length: len, sampleRate: sr }); }
    catch (e) { var C = OAC(); return new C(ch, Math.max(1, len), sr).createBuffer(ch, len, sr); }
  }
  // drop the silence in front (MP3 files start with a little padding): a drum must hit exactly on its step
  function trim(b) {
    var th = Math.pow(10, -50 / 20), start = b.length, c, i;
    for (c = 0; c < b.numberOfChannels; c++) {
      var d = b.getChannelData(c);
      for (i = 0; i < Math.min(start, d.length); i++) if (Math.abs(d[i]) > th) { start = i; break; }
    }
    if (start <= 0 || start >= b.length) return b;
    var out = makeBuffer(b.numberOfChannels, b.length - start, b.sampleRate);
    for (c = 0; c < b.numberOfChannels; c++) out.getChannelData(c).set(b.getChannelData(c).subarray(start));
    return out;
  }
  function index() {
    if (!idx) idx = fetch(BASE + "index.json" + V).then(function (r) { if (!r.ok) throw new Error("index " + r.status); return r.json(); })
      .catch(function (e) { idx = null; throw e; });
    return idx;
  }
  function file(f) {
    if (!bufs[f]) bufs[f] = fetch(BASE + f + V).then(function (r) { if (!r.ok) throw new Error(f + " " + r.status); return r.arrayBuffer(); })
      .then(decode).then(trim).catch(function (e) { delete bufs[f]; throw e; });
    return bufs[f];
  }
  // a rough low pitch (for the user's own 808): autocorrelation over the ringing part, 25..250 Hz
  function pitchOf(b) {
    var x = b.getChannelData(0), sr = b.sampleRate, a = Math.min(x.length - 1, Math.round(.08 * sr)), z = Math.min(x.length, a + Math.round(.4 * sr));
    if (z - a < sr * .1) return 36;
    var best = 0, lag = 0;
    for (var L = Math.floor(sr / 250); L <= Math.ceil(sr / 25); L++) {
      var s = 0; for (var i = a; i + L < z; i++) s += x[i] * x[i + L];
      if (s > best) { best = s; lag = L; }
    }
    return lag ? Math.round(69 + 12 * Math.log(sr / lag / 440) / Math.LN2) : 36;
  }
  function zoneFor(zones, n) {
    var best = zones[0];
    zones.forEach(function (z) { if (Math.abs(z.n - n) < Math.abs(best.n - n)) best = z; });
    return best;
  }

  function load(kitId, instId) {
    return index().then(function (I) {
      if (kitId !== "synth" && kitId !== "mine" && !I.kits[kitId]) throw new Error("No sound kit called " + kitId);
      if (instId !== "synth" && !I.instruments[instId]) throw new Error("No instrument called " + instId);
      var S = { kit: kitId, inst: instId, drums: {}, b808: null, zones: [] }, jobs = [];
      var K = kitId === "mine" ? I.kits["808"] : I.kits[kitId]; // My kit: empty slots use the 808
      if (K) SLOTS.forEach(function (slot) {
        if (slot === "b808") return;
        if (kitId === "mine" && custom[slot]) { S.drums[slot] = custom[slot]; return; }
        if (K[slot]) jobs.push(file(K[slot]).then(function (b) { S.drums[slot] = b; }));
      });
      if (K) {
        if (kitId === "mine" && custom.b808) S.b808 = custom.b808;
        else jobs.push(file(K.b808.file).then(function (b) { S.b808 = { buf: b, base: K.b808.base }; }));
      }
      if (instId !== "synth") I.instruments[instId].zones.forEach(function (z) {
        jobs.push(file(z.file).then(function (b) { S.zones.push({ buf: b, n: z.n }); }));
      });
      return Promise.all(jobs).then(function () {
        S.zones.sort(function (a, b) { return a.n - b.n; });
        loaded[kitId] = true; loaded["inst:" + instId] = true;
        return S;
      });
    });
  }

  window.Sounds = {
    load: load, trim: trim, zoneFor: zoneFor, pitchOf: pitchOf, index: index, SLOTS: SLOTS,
    ready: function (kitId, instId) { return !!loaded[kitId] && (!instId || !!loaded["inst:" + instId]); },
    // the user's own one-shots ("My kit"); b808 gets its pitch measured so it plays in tune
    custom: function (slot, buffer) {
      if (!buffer) { delete custom[slot]; return; }
      var b = trim(buffer);
      custom[slot] = slot === "b808" ? { buf: b, base: pitchOf(b) } : b;
    },
    hasCustom: function (slot) { return !!custom[slot]; }
  };
})();
