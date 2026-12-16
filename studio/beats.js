/* GESH STUDIO beat maker. Everything is made in the phone with the Web Audio API: no samples, no AI service,
   no internet, no limits. A beat is fully described by { style, mood, bpm, seed }, so saving one costs a
   few bytes and it plays back exactly the same.

   BeatEngine.generate(opts) -> pattern (4 bars of 16 steps, a list of note events)
   new BeatEngine.Player()   -> play / pause / stop / mute parts live
   BeatEngine.renderWav(...) -> a WAV file of the beat (two loops) */
(function () {
  "use strict";

  // ---------- seeded random ----------
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function chance(r, p) { return r() < p; }
  function between(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }

  // ---------- music ----------
  var SCALES = {
    minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    harmonic: [0, 2, 3, 5, 7, 8, 11],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    hijaz: [0, 1, 4, 5, 7, 8, 10],
    major: [0, 2, 4, 5, 7, 9, 11]
  };
  var NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  var SCALE_NAMES = { minor: "minor", dorian: "dorian", harmonic: "harmonic minor", phrygian: "phrygian", hijaz: "hijaz", major: "major" };

  var MODERN = ["sad", "dark", "happy", "aggressive"];
  var STYLES = {
    trap:      { label: "Trap",       bpm: [136, 156], swing: 0,   moods: MODERN, find: "trap type beat" },
    drill:     { label: "Drill",      bpm: [140, 146], swing: 0,   moods: MODERN, find: "drill type beat" },
    ukdrill:   { label: "UK Drill",   bpm: [140, 144], swing: 0,   moods: ["dark", "sad", "aggressive"], find: "uk drill type beat" },
    boombap:   { label: "Boom bap",   bpm: [86, 94],   swing: .16, moods: MODERN.concat(["soulful", "jazzy"]), find: "boom bap type beat" },
    oldschool: { label: "Old School", bpm: [88, 100],  swing: .14, moods: ["soulful", "funky", "dark", "jazzy", "aggressive", "relaxed", "street"], find: "old school hip hop instrumental" },
    gfunk:     { label: "G-Funk",     bpm: [86, 98],   swing: .06, moods: ["classic", "smooth", "funky", "westdark", "gangsta", "cruising", "energetic"], find: "g funk instrumental" },
    lofi:      { label: "Lo-fi",      bpm: [72, 86],   swing: .22, moods: ["sad", "dark", "happy", "jazzy", "relaxed"], find: "lofi hip hop beat" },
    reggaeton: { label: "Reggaeton",  bpm: [88, 98],   swing: 0,   moods: MODERN, find: "reggaeton type beat" },
    house:     { label: "House",      bpm: [120, 126], swing: 0,   moods: MODERN, find: "house instrumental" },
    popfolk:   { label: "Pop-folk",   bpm: [100, 120], swing: 0,   moods: MODERN, find: "поп фолк инструментал кючек" }
  };
  var MOODS = {
    sad:        { label: "Sad",        scales: ["minor", "dorian"],                  progs: [[0, 5, 2, 6], [0, 3, 5, 4], [0, 5, 3, 4]], bright: .35, bpm: -6, find: "sad" },
    dark:       { label: "Dark",       scales: ["phrygian", "harmonic", "minor"],    progs: [[0, 1, 0, 5], [0, 5, 4, 0], [0, 3, 1, 0]], bright: .25, bpm: 0,  find: "dark" },
    happy:      { label: "Happy",      scales: ["major"],                            progs: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 4]], bright: .8,  bpm: 4,  find: "happy" },
    aggressive: { label: "Aggressive", scales: ["phrygian", "harmonic", "minor"],    progs: [[0, 0, 1, 0], [0, 5, 1, 4], [0, 6, 5, 4]], bright: .6,  bpm: 6,  find: "hard aggressive" },
    soulful:    { label: "Soulful",    scales: ["dorian", "minor"],  progs: [[0, 3, 6, 2], [0, 5, 1, 4], [1, 4, 0, 0]], bright: .5,  bpm: -2, find: "soulful" },
    funky:      { label: "Funky",      scales: ["dorian", "minor"],  progs: [[0, 3, 0, 3], [0, 0, 3, 4], [0, 6, 3, 0]], bright: .65, bpm: 4,  find: "funky" },
    jazzy:      { label: "Jazzy",      scales: ["dorian", "major"],  progs: [[1, 4, 0, 5], [0, 5, 1, 4], [3, 2, 1, 0]], bright: .45, bpm: -4, find: "jazzy" },
    relaxed:    { label: "Relaxed",    scales: ["major", "dorian"],  progs: [[0, 5, 3, 4], [0, 3, 0, 4], [3, 4, 0, 5]], bright: .5,  bpm: -6, find: "chill" },
    street:     { label: "Street",     scales: ["minor", "harmonic"], progs: [[0, 0, 5, 4], [0, 5, 0, 6], [0, 3, 4, 0]], bright: .4, bpm: 0,  find: "street" },
    classic:    { label: "Classic West Coast", scales: ["dorian"],   progs: [[0, 3, 0, 3], [0, 3, 4, 3], [0, 6, 3, 0]], bright: .6, bpm: 0, find: "west coast" },
    smooth:     { label: "Smooth",     scales: ["dorian", "major"],  progs: [[0, 3, 6, 2], [1, 4, 0, 5], [0, 5, 3, 4]], bright: .5,  bpm: -4, find: "smooth" },
    westdark:   { label: "Dark West Coast", scales: ["minor", "phrygian"], progs: [[0, 5, 6, 0], [0, 3, 5, 4], [0, 1, 0, 6]], bright: .3, bpm: -2, find: "dark west coast" },
    gangsta:    { label: "Gangsta",    scales: ["minor", "harmonic"], progs: [[0, 3, 4, 0], [0, 5, 4, 3], [0, 0, 5, 4]], bright: .45, bpm: 0, find: "gangsta" },
    cruising:   { label: "Cruising",   scales: ["dorian", "major"],  progs: [[0, 3, 0, 3], [0, 4, 3, 0], [0, 5, 3, 4]], bright: .6,  bpm: -4, find: "cruising" },
    energetic:  { label: "Energetic",  scales: ["dorian", "minor"],  progs: [[0, 3, 4, 3], [0, 6, 5, 6], [0, 3, 6, 4]], bright: .75, bpm: 8,  find: "bounce" }
  };

  function degNote(scale, root, deg, base) {
    var o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7;
    return base + root + scale[i] + 12 * o;
  }
  function chordNotes(scale, root, deg, seventh, ninth) {
    var degs = [deg, deg + 2, deg + 4];
    if (seventh) degs.push(deg + 6);
    if (ninth) degs.push(deg + 8);
    return degs.map(function (d) {
      var n = degNote(scale, root, d, 48);
      while (n < 52) n += 12;
      while (n > 71) n -= 12;
      return n;
    }).sort(function (a, b) { return a - b; });
  }
  function bassNote(scale, root, deg) {
    var n = degNote(scale, root, deg, 24);
    while (n < 31) n += 12;
    while (n > 42) n -= 12;
    return n;
  }
  function defaultBpm(style, mood) {
    var s = STYLES[style], m = MOODS[mood];
    var mid = Math.round((s.bpm[0] + s.bpm[1]) / 2) + m.bpm;
    return Math.max(60, Math.min(170, mid));
  }

  // ---------- pattern generation ----------
  function generate(opts) {
    var style = STYLES[opts.style] ? opts.style : "trap";
    var mood = STYLES[style].moods.indexOf(opts.mood) >= 0 ? opts.mood : STYLES[style].moods[0];
    var seed = (opts.seed >>> 0) || 1;
    var r = rng(seed * 2654435761 + style.length * 97 + mood.length);
    var S = STYLES[style], M = MOODS[mood];
    var bpm = opts.bpm || between(r, S.bpm[0], S.bpm[1]) + M.bpm;

    var scaleName = pick(r, M.scales);
    var prog = pick(r, M.progs);
    if (style === "popfolk") {
      if (mood === "happy") { scaleName = "major"; prog = [0, 3, 4, 0]; }
      else if (mood === "sad") { scaleName = "harmonic"; prog = [0, 3, 4, 0]; }
      else { scaleName = "hijaz"; prog = pick(r, [[0, 6, 1, 0], [0, 6, 0, 1], [0, 3, 6, 0]]); }
    }
    var scale = SCALES[scaleName];
    var root = between(r, 0, 11);
    // a chosen key (to match a sample); applied after the random draws so other beats stay the same
    if (opts.root != null && opts.root >= 0 && opts.root < 12) root = Math.floor(opts.root);
    if (opts.scale && SCALES[opts.scale]) { scaleName = opts.scale; scale = SCALES[scaleName]; }
    var classic = style === "oldschool" || style === "gfunk";
    var seventh = classic || style === "lofi" || style === "boombap" || style === "house" || (style === "trap" && chance(r, .3));
    var ninth = classic && (mood === "jazzy" || mood === "smooth" || mood === "soulful" || chance(r, .3));
    var chords = prog.map(function (d) { return chordNotes(scale, root, d, seventh, ninth); });
    var bassRoots = prog.map(function (d) { return bassNote(scale, root, d); });
    var hard = mood === "aggressive";

    var ev = [];
    function add(s, i, v, extra) {
      var e = { s: s, i: i, v: Math.max(.05, Math.min(1, v)) };
      for (var k in extra || {}) e[k] = extra[k];
      ev.push(e);
    }
    var fx = { lp: 0, chord: "pad", lead: "bell", bass: "808", drive: hard ? .7 : .3, bright: M.bright };
    // a second random stream for the newer layers (kit sound, percussion, fills, chord rhythm),
    // so beats saved before these existed keep their main pattern
    var r2 = rng(seed * 40503 + 977);
    fx.kit = { kf: .85 + r2() * .3, kd: .8 + r2() * .5, st: .8 + r2() * .45, hh: 6000 + Math.round(r2() * 3500), hd: .7 + r2() * .7 };

    // hi-hats on a grid with occasional rolls
    function hats(bar, rate, vel, rolls) {
      var o = bar * 16;
      for (var s = 0; s < 16; s += rate) {
        if (rolls && s > 0 && chance(r, rolls)) {
          var n = pick(r, [3, 4, 6]), span = rate === 1 ? 2 : rate;
          for (var k = 0; k < n; k++) add(o + s + k * span / n, "hat", vel * (.55 + .45 * k / n));
          s += span - rate;
        } else {
          add(o + s, "hat", vel * (s % 4 === 0 ? 1 : .7));
        }
      }
    }
    // a 2-bar melody, repeated with a small change in bars 3-4
    function melody(density, stepSize, low, sound) {
      var deg = pick(r, [0, 2, 4, 7]), motif = [];
      for (var s = 0; s < 32; s += stepSize) {
        if (!chance(r, s % 8 === 0 ? Math.min(1, density + .25) : density)) continue;
        deg += pick(r, [-2, -1, -1, 0, 1, 1, 2, 3, -3]);
        if (deg < 0) deg += 3; if (deg > 11) deg -= 4;
        motif.push({ s: s, n: degNote(scale, root, deg, low), d: stepSize * pick(r, [1, 1, 2]) });
      }
      for (var rep = 0; rep < 2; rep++) {
        motif.forEach(function (m, idx) {
          var n = m.n;
          if (rep === 1 && idx >= motif.length - 2) n = degNote(scale, root, pick(r, [0, 2, 4]), low);
          add(rep * 32 + m.s, "lead", .7, { n: n, d: m.d });
        });
      }
      fx.lead = sound;
    }
    // small human timing push/pull (in steps) for the classic styles
    function hum() { return Math.round((r() - .5) * 120) / 1000; }
    // G-Funk lead: long high notes that slide into each other
    function slideLead(low, density) {
      var deg = pick(r, [4, 2, 7]), motif = [], st = 0;
      while (st < 32) {
        var len = pick(r, [2, 3, 4, 4, 6, 8]);
        if (chance(r, density)) {
          var step = pick(r, [-2, -1, 1, 2, -3, 3]);
          deg = deg + step < 0 || deg + step > 11 ? deg - step : deg + step; // bounce off the edges, never repeat
          motif.push({ s: st, n: degNote(scale, root, deg, low), d: Math.min(len, 32 - st) });
        }
        st += len;
      }
      if (motif.length < 5) motif = [0, 6, 12, 20, 26].map(function (x, i) { return { s: x, n: degNote(scale, root, [4, 2, 3, 1, 0][i], low), d: 6 }; });
      var prevN = null;
      for (var rep = 0; rep < 2; rep++) motif.forEach(function (m) {
        add(rep * 32 + m.s, "lead", .7, { n: m.n, d: m.d, from: prevN != null && prevN !== m.n && chance(r, .88) ? prevN : null });
        prevN = m.n;
      });
      fx.lead = "whistle";
    }

    var b, o, kicks, k, splitChords = chance(r2, .35);
    if (style === "trap") {
      var kTpl = pick(r, [[0, 10], [0, 7, 10], [0, 3, 10, 14], [0, 6, 10], [0, 10, 11]]);
      var rate = pick(r, [1, 2, 2]);
      var prevBass = null;
      for (b = 0; b < 4; b++) {
        o = b * 16;
        kicks = kTpl.slice();
        if ((b === 1 || b === 3) && chance(r, .5)) kicks.push(pick(r, [13, 14, 15]));
        if (hard) kicks.push(pick(r, [5, 12]));
        kicks = uniqSort(kicks);
        kicks.forEach(function (s, idx) {
          add(o + s, "kick", .95);
          var nextS = idx + 1 < kicks.length ? kicks[idx + 1] : 16;
          var n = bassRoots[b];
          if (idx === kicks.length - 1 && b % 2 === 1 && chance(r, .5)) n += pick(r, [12, 7, -2]);
          var glide = prevBass != null && prevBass !== n && chance(r, .45) ? prevBass : null;
          add(o + s, "bass", .9, { n: n, d: Math.min(8, nextS - s), g: glide });
          prevBass = n;
        });
        add(o + 8, "clap", .9); add(o + 8, "snare", .6);
        hats(b, rate, .5, hard ? .3 : .18);
        if (b === 3 && chance(r, .6)) add(o + 14, "ohat", .45);
        if (splitChords) { add(o, "chord", .55, { n: chords[b], d: 7 }); add(o + 8, "chord", .45, { n: chords[b], d: 8 }); }
        else add(o, "chord", .55, { n: chords[b], d: 16 });
      }
      fx.chord = "pad";
      melody(.35, 2, 72, pick(r, ["bell", "bell", "pluck"]));
    } else if (style === "drill") {
      var prev = null;
      for (b = 0; b < 4; b++) {
        o = b * 16;
        kicks = pick(r, [[0], [0, 10], [0, 6], [0, 11]]);
        kicks.forEach(function (s) { add(o + s, "kick", .9); });
        add(o + 8, "snare", .85); add(o + 8, "clap", .5);
        if (b % 2 === 1) add(o + pick(r, [3, 6, 14]), "snare", .7);
        for (k = 0; k < 12; k++) if (chance(r, .62) || k % 3 === 0) add(o + k * 16 / 12, "hat", k % 3 === 0 ? .55 : .38);
        if (chance(r, .35)) { var rs = pick(r, [5, 13]); for (k = 0; k < 4; k++) add(o + rs + k * .5, "hat", .3 + k * .08); }
        var spots = uniqSort([0].concat(pick(r, [[6, 11], [3, 10], [7], [5, 12]])));
        spots.forEach(function (s, idx) {
          var n = bassRoots[b] + (idx === 0 ? 0 : pick(r, [0, 3, -2, 5, 7, 12]));
          var nextS = idx + 1 < spots.length ? spots[idx + 1] : 16;
          add(o + s, "bass", .9, { n: n, d: nextS - s, g: prev != null && prev !== n ? prev : null });
          prev = n;
        });
      }
      fx.chord = "pad"; fx.bright = Math.min(fx.bright, .3);
      for (b = 0; b < 4; b++) {
        if (splitChords) { add(b * 16, "chord", .35, { n: chords[b], d: 6 }); add(b * 16 + 6, "chord", .3, { n: chords[b], d: 10 }); }
        else add(b * 16, "chord", .35, { n: chords[b], d: 16 });
      }
      melody(.22, 2, 60, "piano");
    } else if (style === "boombap" || style === "lofi") {
      var lofi = style === "lofi";
      var bTpl = pick(r, lofi ? [[0, 7, 10], [0, 10], [0, 6, 9]] : [[0, 10], [0, 7, 10], [0, 3, 10], [0, 8, 10]]);
      for (b = 0; b < 4; b++) {
        o = b * 16;
        kicks = bTpl.slice();
        if (b === 3 && chance(r, .5)) kicks.push(15);
        kicks.forEach(function (s) { add(o + s, "kick", lofi ? .75 : .95); });
        [4, 12].forEach(function (s) { add(o + s, lofi && chance(r, .5) ? "rim" : "snare", lofi ? .55 : .85); });
        for (var h = 0; h < 16; h += 2) add(o + h, "hat", (lofi ? .28 : .42) * (h % 4 === 0 ? 1 : .75));
        if (!lofi) for (h = 1; h < 16; h += 2) if (chance(r, .2)) add(o + h, "hat", .2);
        if (!lofi && chance(r, .4)) add(o + 14, "ohat", .3);
        add(o, "bass", .8, { n: bassRoots[b], d: lofi ? 7 : 3 });
        add(o + (lofi ? 8 : bTpl[bTpl.length - 1]), "bass", .7, { n: bassRoots[b] + pick(r, [0, 7, 12]), d: lofi ? 6 : 2 });
        add(o, "chord", lofi ? .6 : .55, { n: chords[b], d: lofi ? 16 : pick(r, [6, 8]) });
        if (!lofi && chance(r, .5)) add(o + 10, "chord", .45, { n: chords[b], d: 4 });
        if (lofi) for (k = 0; k < 6; k++) add(o + r() * 16, "crackle", .3 + r() * .5);
      }
      fx.bass = "sub"; fx.chord = "keys";
      if (lofi) fx.lp = 3200;
      if (chance(r, lofi ? .7 : .5)) melody(lofi ? .3 : .25, 2, 72, "keys");
    } else if (style === "oldschool") {
      var osK = pick(r, [[0, 7, 10], [0, 3, 10, 11], [0, 6, 10], [0, 7, 9, 10], [0, 10, 13]]);
      for (b = 0; b < 4; b++) {
        o = b * 16;
        kicks = osK.slice();
        if (b === 3 && chance(r, .5)) kicks.push(pick(r, [14, 15]));
        if (b % 2 === 1 && chance(r, .4)) kicks.push(pick(r, [2, 5]));
        kicks = uniqSort(kicks);
        kicks.forEach(function (s) { add(o + s, "kick", s % 4 === 0 ? .95 : .8, { j: hum() }); });
        [4, 12].forEach(function (s) { add(o + s, "snare", hard ? .95 : .85, { j: hum() }); });
        if (chance(r, .35)) add(o + pick(r, [7, 15]), "snare", .22, { j: hum() });
        for (var oh = 0; oh < 16; oh += 2) add(o + oh, "hat", (oh % 4 === 0 ? .42 : .3) * (.85 + r() * .3), { j: hum() });
        if (chance(r, .45)) add(o + pick(r, [6, 14]), "ohat", .32);
        kicks.forEach(function (s, idx) {
          var nx = idx + 1 < kicks.length ? kicks[idx + 1] : 16;
          var n = bassRoots[b] + (idx > 0 && chance(r, .35) ? pick(r, [12, 7, 10, 5]) : 0);
          add(o + s, "bass", .85, { n: n, d: Math.max(1, Math.min(4, nx - s)), j: hum() });
        });
        if (chance(r, .5)) add(o + 15, "bass", .6, { n: bassRoots[(b + 1) % 4] - 1, d: 1 });
        for (k = 0; k < 5; k++) add(o + r() * 16, "crackle", .25 + r() * .4);
      }
      var chop = pick(r, [[[0, 16]], [[0, 6], [6, 4], [10, 6]], [[0, 3], [3, 3], [8, 4], [12, 4]], [[0, 8], [10, 6]]]);
      for (b = 0; b < 4; b++) chop.forEach(function (c) { add(b * 16 + c[0], "chord", .55, { n: chords[b], d: c[1] }); });
      var soft = mood === "jazzy" || mood === "soulful" || mood === "relaxed";
      fx.chord = soft ? pick(r, ["rhodes", "rhodes", "keys"]) : mood === "funky" ? pick(r, ["gtr", "rhodes"]) : pick(r, ["keys", "rhodes", "gtr"]);
      fx.bass = "ebass"; fx.lp = 6500 + Math.round(r() * 1500); fx.sat = .45;
      var osLead = soft ? pick(r, ["horn", "rhodes", "piano"]) : mood === "funky" ? pick(r, ["horn", "gtr"]) : pick(r, ["piano", "horn", "gtr"]);
      melody(osLead === "horn" ? .22 : .28, 2, osLead === "horn" ? 66 : 72, osLead);
    } else if (style === "gfunk") {
      var gK = pick(r, [[0, 3, 10], [0, 7, 8, 10], [0, 10, 11], [0, 3, 7, 10], [0, 6, 10, 13]]);
      var gbPat = pick(r, [[0, 3, 6, 10], [0, 6, 8, 11, 14], [0, 3, 10, 12], [0, 4, 7, 10, 13]]);
      var prevB = null;
      for (b = 0; b < 4; b++) {
        o = b * 16;
        kicks = gK.slice();
        if (b === 3 && chance(r, .5)) kicks.push(14);
        uniqSort(kicks).forEach(function (s) { add(o + s, "kick", .95, { j: hum() }); });
        [4, 12].forEach(function (s) { add(o + s, "snare", .85); add(o + s, "clap", .55); });
        for (var gx = 0; gx < 16; gx++) if (gx % 2 === 0 || chance(r, .55)) add(o + gx, "hat", gx % 4 === 2 ? .42 : gx % 2 ? .18 : .3, { j: hum() });
        if (chance(r, .6)) add(o + pick(r, [6, 14]), "ohat", .35);
        gbPat.forEach(function (s, idx) {
          var nx = idx + 1 < gbPat.length ? gbPat[idx + 1] : 16;
          var n = bassRoots[b] + (idx === 0 ? 0 : pick(r, [0, 0, 7, 12, 10, 3, 5]));
          add(o + s, "bass", .85, { n: n, d: Math.max(1, nx - s), g: prevB != null && prevB !== n && chance(r, .5) ? prevB : null });
          prevB = n;
        });
        add(o, "chord", .45, { n: chords[b], d: 16 });
        pick(r, [[2, 6, 10, 14], [3, 7, 11], [6, 14]]).forEach(function (s) { add(o + s, "chord", .4, { n: chords[b], d: 1, snd: "rhodes" }); });
      }
      fx.chord = "pad"; fx.bass = "synbass"; fx.bright = Math.max(fx.bright, .45);
      slideLead(mood === "westdark" ? 79 : 84, .85);
    } else if (style === "ukdrill") {
      var prevU = null;
      for (b = 0; b < 4; b++) {
        o = b * 16;
        pick(r, [[0, 3], [0, 10], [0, 3, 10], [0, 7], [0, 6, 11]]).forEach(function (s) { add(o + s, "kick", .9); });
        add(o + 8, "snare", .9); add(o + 8, "clap", .45);
        if (chance(r, .6)) add(o + pick(r, [13, 14]), "snare", .6);
        for (k = 0; k < 12; k++) if (chance(r, .66) || k % 3 === 0) add(o + k * 16 / 12, "hat", k % 3 === 0 ? .55 : .36);
        uniqSort([0].concat(pick(r, [[3, 10], [6, 11], [5, 12], [7, 14]]))).forEach(function (s, idx, arr) {
          var n = bassRoots[b] + (idx === 0 ? 0 : pick(r, [3, -2, 5, 7, 12, -5]));
          var nx = idx + 1 < arr.length ? arr[idx + 1] : 16;
          add(o + s, "bass", .9, { n: n, d: nx - s, g: prevU != null && prevU !== n && chance(r, .9) ? prevU : null });
          prevU = n;
        });
        add(o, "chord", .35, { n: chords[b], d: 16 });
      }
      fx.chord = "pad"; fx.bright = Math.min(fx.bright, .3); fx.drive = Math.max(fx.drive, .5);
      melody(.25, 2, 72, pick(r, ["bell", "piano"]));
    } else if (style === "reggaeton") {
      for (b = 0; b < 4; b++) {
        o = b * 16;
        [0, 4, 8, 12].forEach(function (s) { add(o + s, "kick", .9); });
        [3, 6, 11, 14].forEach(function (s) { add(o + s, "snare", .65); add(o + s, "rim", .35); });
        for (var hh = 2; hh < 16; hh += 4) add(o + hh, "hat", .4);
        [0, 6, 8, 14].forEach(function (s, idx) { add(o + s, "bass", .85, { n: bassRoots[b] + (idx === 3 && chance(r, .4) ? 12 : 0), d: 2 }); });
        pick(r, [[0, 3, 6, 10, 12], [0, 3, 8, 11], [2, 6, 10, 14]]).forEach(function (s) { add(o + s, "chord", .5, { n: chords[b], d: 1.5 }); });
      }
      fx.bass = "sub"; fx.chord = "pluck";
      melody(.3, 2, 72, "pluck");
    } else if (style === "house") {
      for (b = 0; b < 4; b++) {
        o = b * 16;
        [0, 4, 8, 12].forEach(function (s) { add(o + s, "kick", 1); });
        [4, 12].forEach(function (s) { add(o + s, "clap", .75); });
        for (var x = 0; x < 16; x++) add(o + x, "hat", x % 4 === 2 ? 0 : (x % 2 ? .22 : .32));
        [2, 6, 10, 14].forEach(function (s) { add(o + s, "ohat", .38); add(o + s, "bass", .8, { n: bassRoots[b] + (s === 14 && chance(r, .4) ? 12 : 0), d: 1.5 }); });
      }
      var stab = pick(r, [[3, 6, 10], [2, 7, 10, 14], [0, 3, 6, 9, 12]]);
      for (b = 0; b < 4; b++) stab.forEach(function (s) { add(b * 16 + s, "chord", .55, { n: chords[b], d: 1 }); });
      fx.bass = "house"; fx.chord = "stab";
      if (chance(r, .4)) melody(.3, 1, 72, "pluck");
    } else { // popfolk
      for (b = 0; b < 4; b++) {
        o = b * 16;
        [0, 6, 8].forEach(function (s) { add(o + s, "dum", .9); add(o + s, "kick", .55); });
        [3, 4, 10, 12, 14].forEach(function (s) { add(o + s, "tek", .7); });
        [1, 5, 9, 13, 15].forEach(function (s) { if (chance(r, .5)) add(o + s, "tek", .25); });
        [4, 12].forEach(function (s) { add(o + s, "clap", .55); });
        for (var t2 = 0; t2 < 16; t2 += 2) add(o + t2, "hat", .2);
        [0, 6, 8].forEach(function (s, idx) { add(o + s, "bass", .85, { n: bassRoots[b] + (idx === 1 ? 7 : 0), d: 2 }); });
        [2, 6, 10, 14].forEach(function (s) { add(o + s, "chord", .45, { n: chords[b], d: 1.5 }); });
      }
      fx.bass = "sub"; fx.chord = "stab";
      melody(.65, 1, 72, "reed");
    }

    percussion(style, r2, add, hard);
    // a short fill at the end of the 4-bar loop
    if (chance(r2, .65)) {
      var fill = pick(r2, ["roll", "toms", "stop"]), fs;
      if (fill === "roll") for (fs = 60; fs < 64; fs += .5) add(fs, "snare", .25 + (fs - 60) * .12);
      else if (fill === "toms") [60, 61, 62, 63].forEach(function (s2, idx) { add(s2, "conga", .7, { n: 3 - idx }); });
      else ev = ev.filter(function (e) { return !(e.s >= 62 && (e.i === "kick" || e.i === "bass")); });
    }
    ev.sort(function (a, z) { return a.s - z.s; });
    var out = {
      style: style, mood: mood, bpm: bpm, seed: seed, swing: S.swing, fx: fx, events: ev, len: 64,
      form: "loop", sections: [{ name: "Loop", start: 0, bars: 4 }],
      key: NOTE_NAMES[root] + " " + SCALE_NAMES[scaleName]
    };
    if (opts.form !== "song") return out;
    // a second, stronger line for the hooks (drawn after the loop, so the loop itself is unchanged)
    var loopEv = ev, leadSound = fx.lead;
    ev = [];
    if (leadSound === "whistle") slideLead(79, .7);
    else melody(.4, 2, 67, leadSound);
    fx.lead = leadSound;
    var hookLead = ev.map(function (e) { e.v *= .75; return e; });
    out.events = arrange(loopEv, hookLead, r2);
    out.len = SONG.reduce(function (n, x) { return n + x[1]; }, 0) * 16;
    out.form = "song";
    var at = 0;
    out.sections = SONG.map(function (x) { var sct = { name: x[0], start: at * 16, bars: x[1] }; at += x[1]; return sct; });
    return out;
  }

  // ---------- song form ----------
  var SONG = [["Intro", 4], ["Verse", 8], ["Hook", 8], ["Verse", 8], ["Hook", 8], ["Break", 4], ["Hook", 8], ["Outro", 4]];
  // builds the whole song from the 4-bar loop: each section keeps only some parts
  function arrange(loopEv, hookLead, r) {
    var out = [], leadIdx = 0, thinVerse = {};
    loopEv.forEach(function (e) { if (e.i === "lead") thinVerse[loopEv.indexOf(e)] = leadIdx++ % 2 === 1; });
    var breakKeepsDrums = chance(r, .4);
    function put(e, startBar) { var c = {}; for (var k in e) c[k] = e[k]; c.s = e.s + startBar * 16; out.push(c); }
    var bar = 0;
    SONG.forEach(function (sec) {
      var name = sec[0];
      for (var rep = 0; rep < sec[1] / 4; rep++, bar += 4) {
        loopEv.forEach(function (e, idx) {
          var gr = GROUP[e.i], lastBar = e.s >= 48;
          if (name === "Intro" && (gr === "bass" || (gr === "drums" && e.i !== "hat" && e.i !== "crackle"))) return;
          if ((name === "Verse" || name === "Outro") && e.i === "lead" && thinVerse[idx]) return;
          if (name === "Break" && (breakKeepsDrums ? gr !== "drums" && gr !== "perc" : gr === "drums" || gr === "melody")) return;
          if (name === "Outro" && lastBar && gr !== "chords") return;
          put(e, bar);
        });
        if (name === "Hook") {
          hookLead.forEach(function (e) { put(e, bar); });
          if (rep === 0) put({ s: 0, i: "ohat", v: .5 }, bar);
        }
      }
    });
    out.sort(function (a, z) { return a.s - z.s; });
    return out;
  }
  // the "Perc" part: shaker, tambourine, congas, cowbell (each style its own pattern)
  function percussion(style, r, add, hard) {
    var b, o, s;
    for (b = 0; b < 4; b++) {
      o = b * 16;
      if (style === "trap" || style === "drill" || style === "ukdrill") {
        if (chance(r, .5)) for (s = 2; s < 16; s += 4) add(o + s, "shk", .35);
        if (chance(r, hard ? .6 : .35)) add(o + pick(r, [3, 7, 11, 13]), "conga", .55, { n: between(r, 0, 3) });
      } else if (style === "gfunk") {
        for (s = 0; s < 16; s += 2) add(o + s, "shk", s % 4 === 2 ? .3 : .2);
        if (chance(r, .5)) [4, 12].forEach(function (x) { add(o + x, "tamb", .35); });
        if (chance(r, .3)) add(o + pick(r, [7, 15]), "conga", .45, { n: 2 });
      } else if (style === "boombap" || style === "lofi" || style === "oldschool") {
        for (s = 0; s < 16; s += 1) if (s % 2 || chance(r, .3)) add(o + s, "shk", (style === "lofi" ? .2 : .28) * (s % 4 === 2 ? 1.3 : 1));
        if (style !== "lofi" && chance(r, .5)) add(o + 12, "tamb", .4);
      } else if (style === "reggaeton") {
        [2, 7, 10, 15].forEach(function (x, i) { add(o + x, "conga", .5, { n: i % 2 ? 1 : 2 }); });
        for (s = 0; s < 16; s += 2) add(o + s + 1, "shk", .25);
      } else if (style === "house") {
        for (s = 0; s < 16; s++) add(o + s, "shk", s % 4 === 2 ? .38 : .18);
        if (chance(r, .55)) [3, 6, 11].forEach(function (x) { add(o + x, "cow", .3); });
        else [5, 13].forEach(function (x) { add(o + x, "conga", .45, { n: 1 }); });
      } else { // popfolk
        [4, 12].forEach(function (x) { add(o + x, "tamb", .5); });
        for (s = 1; s < 16; s += 2) if (chance(r, .5)) add(o + s, "shk", .22);
      }
    }
  }
  function uniqSort(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }).sort(function (p, q) { return p - q; }); }

  // ---------- sounds ----------
  var GROUP = { kick: "drums", snare: "drums", clap: "drums", hat: "drums", ohat: "drums", rim: "drums", dum: "drums", tek: "drums", crackle: "drums", crash: "drums", shk: "perc", tamb: "perc", conga: "perc", cow: "perc", bass: "bass", chord: "chords", lead: "melody", smp: "sample" };
  var noiseCache = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  function noise(ctx) {
    var b = noiseCache && noiseCache.get(ctx);
    if (b) return b;
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = b.getChannelData(0), r = rng(7);
    for (var i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    if (noiseCache) noiseCache.set(ctx, b);
    return b;
  }
  var KIT0 = { kf: 1, kd: 1, st: 1, hh: 7500, hd: 1 };
  function kit(P) { return P.fx.kit || KIT0; }
  function mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, .0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function osc(ctx, type, f, t, stop) {
    var o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    o.start(t); o.stop(stop); return o;
  }
  function noiseSrc(ctx, t, dur) {
    var s = ctx.createBufferSource(); s.buffer = noise(ctx);
    s.start(t, Math.random() * .5); s.stop(t + dur); return s;
  }
  function filt(ctx, type, f, q) { var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; }
  var curves = {};
  function shaper(ctx, amount) {
    var key = Math.round(amount * 10);
    if (!curves[key]) {
      // an odd number of points, so silence maps to exactly 0 (an even count leaves a small DC offset)
      var c = new Float32Array(1025), k = 1 + amount * 8;
      for (var i = 0; i < 1025; i++) { var x = i / 512 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
      curves[key] = c;
    }
    var w = ctx.createWaveShaper(); w.curve = curves[key]; return w;
  }

  // ---- classic instruments (used as chords and as melody) ----
  // electric piano: FM, a sine "tine" whose brightness fades as the note rings
  function rhodesNote(ctx, out, fq, t, dur, v) {
    var g = ctx.createGain(); g.connect(out);
    var mod = osc(ctx, "sine", fq, t, t + dur + .6), mg = ctx.createGain();
    mg.gain.setValueAtTime(fq * 1.8, t); mg.gain.exponentialRampToValueAtTime(fq * .12, t + .45);
    mod.connect(mg);
    var car = osc(ctx, "sine", fq, t, t + dur + .6); mg.connect(car.frequency); car.connect(g);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006);
    g.gain.exponentialRampToValueAtTime(v * .45, t + .6);
    g.gain.setValueAtTime(v * .45, t + Math.max(dur, .61)); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(dur, .61) + .35);
  }
  // brass section stab: two detuned saws, a soft swell and a filter that opens
  function hornNote(ctx, out, fq, t, dur, v) {
    var g = ctx.createGain(), lp = filt(ctx, "lowpass", 900, 1.2); lp.connect(g); g.connect(out);
    lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(2600, t + .06); lp.frequency.exponentialRampToValueAtTime(1400, t + dur + .1);
    [-6, 6].forEach(function (c) { var o = osc(ctx, "sawtooth", fq, t, t + dur + .2); o.detune.value = c; o.connect(lp); });
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .04);
    g.gain.setValueAtTime(v * .8, t + dur); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .12);
  }
  // clean electric guitar pick
  function gtrNote(ctx, out, fq, t, dur, v) {
    var g = ctx.createGain(), lp = filt(ctx, "lowpass", 3000, 1.5), hp = filt(ctx, "highpass", 180);
    lp.connect(hp); hp.connect(g); g.connect(out);
    lp.frequency.setValueAtTime(3600, t); lp.frequency.exponentialRampToValueAtTime(900, t + .3);
    osc(ctx, "sawtooth", fq, t, t + dur + .4).connect(lp); osc(ctx, "triangle", fq * 2, t, t + dur + .4).connect(lp);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .003);
    g.gain.exponentialRampToValueAtTime(v * .3, t + .25); g.gain.exponentialRampToValueAtTime(.0001, t + Math.min(dur, .9) + .3);
  }

  // play one event at time t (seconds); sd = seconds per step
  // ---------- real recorded sounds (sounds.js) ----------
  // which kit slot plays each engine sound; the first slot the kit has wins
  var SLOT = { kick: ["kick"], snare: ["snare"], clap: ["clap"], hat: ["hat"], ohat: ["ohat"], rim: ["rim"], tek: ["rim"],
               shk: ["shaker", "perc"], tamb: ["shaker", "perc"], conga: ["conga", "tom", "perc"], cow: ["cow", "perc"], dum: ["tom"], crash: ["crash"] };
  var SLOT_LEVEL = { kick: 1, snare: .8, clap: .75, hat: .42, ohat: .42, rim: .6, perc: .5, crash: .5, shaker: .4, conga: .6, tom: .7, cow: .5 };
  var INST_ENV = { piano: [.003, .3], strings: [.07, .45], brass: [.03, .18] }; // attack, release (seconds)
  function peakGain(b) { // every sample plays at the same loudness, whatever its file level
    if (b._g == null) { var d = b.getChannelData(0), m = 1e-6; for (var i = 0; i < d.length; i++) { var a = d[i] < 0 ? -d[i] : d[i]; if (a > m) m = a; } b._g = 1 / m; }
    return b._g;
  }
  function playBuf(ctx, out, buf, t, gain, rate, hold, rel) {
    var src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; src.playbackRate.value = rate || 1;
    src.connect(g); g.connect(out);
    g.gain.setValueAtTime(gain, t);
    if (hold != null) { g.gain.setValueAtTime(gain, t + hold); g.gain.setTargetAtTime(0, t + hold, rel / 3); }
    src.start(t); src.stop(t + (hold != null ? hold + rel + .05 : buf.duration / (rate || 1) + .02));
    return src;
  }
  // plays e with a real sample if one is loaded for it; returns false to let the synth play it
  function sampled(ctx, out, e, t, sd, P) {
    var S = P.sounds, v = e.v, k;
    if (SLOT[e.i]) {
      var slots = SLOT[e.i];
      for (k = 0; k < slots.length; k++) {
        var b = S.drums[slots[k]];
        if (b) { playBuf(ctx, out, b, t, v * .9 * SLOT_LEVEL[slots[k]] * peakGain(b), e.i === "conga" ? Math.pow(2, (e.n || 0) * 3 / 12) : 1); return true; }
      }
      return false;
    }
    if (e.i === "bass" && S.b808 && (P.fx.bass === "808" || P.fx.bass === "sub" || P.form === "remake")) {
      var B = S.b808, dur = Math.max(.15, e.d * sd);
      var src = playBuf(ctx, out, B.buf, t, v * .85 * peakGain(B.buf), Math.pow(2, (e.n - B.base) / 12), dur, .12);
      if (e.g != null) {
        src.playbackRate.setValueAtTime(Math.pow(2, (e.g - B.base) / 12), t);
        src.playbackRate.exponentialRampToValueAtTime(Math.pow(2, (e.n - B.base) / 12), t + .12);
      }
      return true;
    }
    if ((e.i === "chord" || e.i === "lead") && S.zones && S.zones.length) {
      var en = INST_ENV[S.inst] || INST_ENV.piano, notes = e.i === "chord" ? e.n : [e.n];
      var each = e.i === "chord" ? .32 / Math.sqrt(notes.length) : .5, hold = Math.max(.08, e.d * sd);
      notes.forEach(function (nn, idx) {
        var z = window.Sounds.zoneFor(S.zones, nn), tt = t + (e.i === "chord" && S.inst === "piano" ? idx * .01 : 0);
        var g2 = ctx.createGain(); g2.connect(out);
        g2.gain.setValueAtTime(0, tt); g2.gain.linearRampToValueAtTime(1, tt + en[0]);
        var s2 = playBuf(ctx, g2, z.buf, tt, v * each * peakGain(z.buf), Math.pow(2, (nn - z.n) / 12), hold, en[1]);
        if (e.from != null && e.i === "lead") {
          s2.playbackRate.setValueAtTime(Math.pow(2, (e.from - z.n) / 12), tt);
          s2.playbackRate.exponentialRampToValueAtTime(Math.pow(2, (nn - z.n) / 12), tt + .13);
        }
      });
      return true;
    }
    return false;
  }

  function voice(ctx, out, e, t, sd, P) {
    var v = e.v, g, o, n, f;
    if (P.sounds && sampled(ctx, out, e, t, sd, P)) return;
    switch (e.i) {
      case "kick": {
        g = ctx.createGain(); g.connect(out);
        var K = kit(P);
        o = osc(ctx, "sine", (P.style === "house" ? 140 : 160) * K.kf, t, t + .6);
        o.frequency.exponentialRampToValueAtTime(46 * K.kf, t + .11);
        o.connect(g); env(g, t, v * 1.1, .004, (P.style === "trap" || P.style === "drill" ? .35 : .45) * K.kd);
        break;
      }
      case "bass": {
        var dur = Math.max(.2, e.d * sd);
        f = mtof(e.n);
        g = ctx.createGain();
        if (P.fx.bass === "808") {
          var sh = shaper(ctx, P.fx.drive); sh.connect(g); g.connect(out);
          o = osc(ctx, "sine", e.g != null ? mtof(e.g) : f * 1.6, t, t + dur + .3);
          o.frequency.exponentialRampToValueAtTime(f, t + (e.g != null ? .09 : .04));
          o.connect(sh);
          g.gain.setValueAtTime(.0001, t);
          g.gain.exponentialRampToValueAtTime(v * .75, t + .006);
          g.gain.setValueAtTime(v * .75, t + dur * .6);
          g.gain.exponentialRampToValueAtTime(.0001, t + dur + .2);
        } else if (P.fx.bass === "ebass") { // fingered electric bass
          var lpe = filt(ctx, "lowpass", 900, 2); lpe.connect(g); g.connect(out);
          lpe.frequency.setValueAtTime(1500, t); lpe.frequency.exponentialRampToValueAtTime(360, t + .14);
          osc(ctx, "sawtooth", f, t, t + dur + .2).connect(lpe);
          osc(ctx, "sine", f, t, t + dur + .2).connect(g);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * .5, t + .005);
          g.gain.exponentialRampToValueAtTime(v * .3, t + dur * .8); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .08);
        } else if (P.fx.bass === "synbass") { // G-Funk synth bass: resonant, smooth, slides
          var lps = filt(ctx, "lowpass", 600, 7); lps.connect(g); g.connect(out);
          lps.frequency.setValueAtTime(1700, t); lps.frequency.exponentialRampToValueAtTime(480, t + .25);
          var f0 = e.g != null ? mtof(e.g) : f;
          ["sawtooth", "square"].forEach(function (type, i) {
            var ob = osc(ctx, type, f0, t, t + dur + .2); ob.detune.value = i ? -6 : 6;
            if (e.g != null) ob.frequency.exponentialRampToValueAtTime(f, t + .09);
            ob.connect(lps);
          });
          var sub = osc(ctx, "sine", f0, t, t + dur + .2); if (e.g != null) sub.frequency.exponentialRampToValueAtTime(f, t + .09);
          var sg = ctx.createGain(); sg.gain.value = .8; sub.connect(sg); sg.connect(g);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * .36, t + .012);
          g.gain.setValueAtTime(v * .36, t + dur * .9); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .1);
        } else if (P.fx.bass === "house") {
          var lp = filt(ctx, "lowpass", 300, 6); lp.connect(g); g.connect(out);
          lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(1400, t + .02); lp.frequency.exponentialRampToValueAtTime(320, t + .18);
          o = osc(ctx, "sawtooth", f * 2, t, t + dur + .1); o.connect(lp);
          env(g, t, v * .45, .004, dur);
        } else {
          var lp2 = filt(ctx, "lowpass", 500); lp2.connect(g); g.connect(out);
          o = osc(ctx, "triangle", f * 2, t, t + dur + .2); o.connect(lp2);
          var o2 = osc(ctx, "sine", f * 2, t, t + dur + .2); o2.connect(lp2);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * .5, t + .01);
          g.gain.setValueAtTime(v * .5, t + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .1);
        }
        break;
      }
      case "snare": {
        g = ctx.createGain(); g.connect(out);
        var st = kit(P).st, hp = filt(ctx, "highpass", 1300 * st); hp.connect(g);
        noiseSrc(ctx, t, .25).connect(hp); env(g, t, v * .6, .002, .18);
        var gt = ctx.createGain(); gt.connect(out);
        o = osc(ctx, "triangle", 210 * st, t, t + .15); o.frequency.exponentialRampToValueAtTime(150 * st, t + .08);
        o.connect(gt); env(gt, t, v * .35, .002, .09);
        break;
      }
      case "clap": {
        g = ctx.createGain(); g.connect(out);
        var bp = filt(ctx, "bandpass", 1400, .9); bp.connect(g);
        noiseSrc(ctx, t, .35).connect(bp);
        g.gain.setValueAtTime(.0001, t);
        [0, .011, .022].forEach(function (d) { g.gain.setValueAtTime(v * .9, t + d); g.gain.exponentialRampToValueAtTime(v * .2, t + d + .009); });
        g.gain.setValueAtTime(v * .7, t + .031); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
        break;
      }
      case "hat": case "ohat": {
        g = ctx.createGain(); g.connect(out);
        var KH = kit(P), h1 = filt(ctx, "highpass", KH.hh); h1.connect(g);
        var open = e.i === "ohat";
        noiseSrc(ctx, t, open ? .4 : .08).connect(h1); env(g, t, v * .32, .001, (open ? .28 : .04) * KH.hd);
        break;
      }
      case "shk": {
        g = ctx.createGain(); g.connect(out);
        var bs = filt(ctx, "bandpass", 6500, 1.2); bs.connect(g);
        noiseSrc(ctx, t, .07).connect(bs);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * .45, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .06);
        break;
      }
      case "tamb": {
        g = ctx.createGain(); g.connect(out);
        var bt = filt(ctx, "highpass", 5000); bt.connect(g);
        noiseSrc(ctx, t, .2).connect(bt);
        [3200, 4700].forEach(function (fj) { osc(ctx, "square", fj, t, t + .12).connect(bt); });
        env(g, t, v * .33, .001, .15);
        break;
      }
      case "conga": {
        g = ctx.createGain(); g.connect(out);
        var cf = [180, 230, 290, 360][e.n || 0];
        o = osc(ctx, "sine", cf * 1.25, t, t + .3); o.frequency.exponentialRampToValueAtTime(cf, t + .03);
        o.connect(g); env(g, t, v * .75, .002, .2);
        break;
      }
      case "cow": {
        g = ctx.createGain(); g.connect(out);
        var bc = filt(ctx, "bandpass", 1100, 2); bc.connect(g);
        osc(ctx, "square", 540, t, t + .2).connect(bc); osc(ctx, "square", 800, t, t + .2).connect(bc);
        env(g, t, v * .42, .001, .14);
        break;
      }
      case "rim": {
        g = ctx.createGain(); g.connect(out);
        var bp2 = filt(ctx, "bandpass", 1800, 4); bp2.connect(g);
        osc(ctx, "triangle", 1700, t, t + .06).connect(bp2); osc(ctx, "square", 820, t, t + .06).connect(bp2);
        env(g, t, v * .35, .001, .035);
        break;
      }
      case "dum": {
        g = ctx.createGain(); g.connect(out);
        o = osc(ctx, "sine", 120, t, t + .4); o.frequency.exponentialRampToValueAtTime(78, t + .15);
        o.connect(g); env(g, t, v * .8, .003, .3);
        break;
      }
      case "tek": {
        g = ctx.createGain(); g.connect(out);
        var bp3 = filt(ctx, "bandpass", 4200, 1.5); bp3.connect(g);
        noiseSrc(ctx, t, .08).connect(bp3);
        osc(ctx, "triangle", 950, t, t + .04).connect(bp3);
        env(g, t, v * .7, .001, .05);
        break;
      }
      case "crackle": {
        g = ctx.createGain(); g.connect(out);
        var hp2 = filt(ctx, "highpass", 2000); hp2.connect(g);
        noiseSrc(ctx, t, .01).connect(hp2); env(g, t, v * .12, .0005, .004);
        break;
      }
      case "chord": {
        var cd = Math.max(.12, e.d * sd);
        var cut = 500 + P.fx.bright * 3000;
        var csnd = e.snd || P.fx.chord;
        e.n.forEach(function (note, idx) {
          var tt = t + (csnd === "keys" || csnd === "rhodes" ? idx * .012 : csnd === "gtr" ? idx * .018 : 0);
          var fq = mtof(note);
          if (csnd === "rhodes") return rhodesNote(ctx, out, fq, tt, cd, v * .07);
          if (csnd === "horn") return hornNote(ctx, out, fq, tt, Math.min(cd, .5), v * .035);
          if (csnd === "gtr") return gtrNote(ctx, out, fq, tt, cd, v * .045);
          var gg = ctx.createGain(); gg.connect(out);
          if (csnd === "pad") {
            var lpP = filt(ctx, "lowpass", cut * .6); lpP.connect(gg);
            [-7, 7].forEach(function (c) { var oo = osc(ctx, "sawtooth", fq, tt, tt + cd + .6); oo.detune.value = c; oo.connect(lpP); });
            gg.gain.setValueAtTime(.0001, tt); gg.gain.exponentialRampToValueAtTime(v * .05, tt + .25);
            gg.gain.setValueAtTime(v * .05, tt + cd); gg.gain.exponentialRampToValueAtTime(.0001, tt + cd + .5);
          } else if (csnd === "keys") {
            var lpK = filt(ctx, "lowpass", Math.min(cut, 2400)); lpK.connect(gg);
            osc(ctx, "sine", fq, tt, tt + cd + .5).connect(lpK);
            osc(ctx, "triangle", fq, tt, tt + cd + .5).connect(lpK);
            var hi = ctx.createGain(); hi.gain.value = .25; hi.connect(lpK); osc(ctx, "sine", fq * 2, tt, tt + cd + .5).connect(hi);
            gg.gain.setValueAtTime(.0001, tt); gg.gain.exponentialRampToValueAtTime(v * .1, tt + .008);
            gg.gain.exponentialRampToValueAtTime(v * .05, tt + .5);
            gg.gain.setValueAtTime(v * .05, tt + Math.max(cd, .51)); gg.gain.exponentialRampToValueAtTime(.0001, tt + Math.max(cd, .51) + .35);
          } else if (csnd === "stab") {
            var lpS = filt(ctx, "lowpass", 900 + P.fx.bright * 2500, 2); lpS.connect(gg);
            osc(ctx, "sawtooth", fq, tt, tt + cd + .3).connect(lpS);
            osc(ctx, "square", fq * 1.003, tt, tt + cd + .3).connect(lpS);
            env(gg, tt, v * .06, .003, Math.min(.35, cd + .1));
          } else { // pluck
            var lpL = filt(ctx, "lowpass", 2500, 1); lpL.connect(gg);
            lpL.frequency.setValueAtTime(2800, tt); lpL.frequency.exponentialRampToValueAtTime(500, tt + .25);
            osc(ctx, "triangle", fq, tt, tt + .6).connect(lpL);
            osc(ctx, "sawtooth", fq, tt, tt + .6).connect(lpL);
            env(gg, tt, v * .08, .003, .3);
          }
        });
        break;
      }
      case "smp": { // the user's sample: sped up or slowed down a little so it lasts exactly its bars at this tempo
        var sb = P.sample && P.sample.buffer; if (!sb) break;
        var span = e.d * sd, src = ctx.createBufferSource(); src.buffer = sb;
        src.playbackRate.value = Math.max(.5, Math.min(2, sb.duration / span));
        g = ctx.createGain(); src.connect(g); g.connect(out);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01);
        g.gain.setValueAtTime(v, t + span - .012); g.gain.linearRampToValueAtTime(0, t + span);
        src.start(t); src.stop(t + span + .02);
        break;
      }
      case "lead": {
        f = mtof(e.n);
        var ld = Math.max(.1, e.d * sd);
        g = ctx.createGain(); g.connect(out);
        if (P.fx.lead === "whistle") { // G-Funk lead: high, smooth, slides from the last note, slow vibrato
          var lpw = filt(ctx, "lowpass", 4200); lpw.connect(g);
          var from = e.from != null ? mtof(e.from) : f;
          var ow = osc(ctx, "sine", from, t, t + ld + .25), ow2 = osc(ctx, "triangle", from, t, t + ld + .25);
          [ow, ow2].forEach(function (x) { if (e.from != null) x.frequency.exponentialRampToValueAtTime(f, t + .13); x.connect(lpw); });
          var vib = osc(ctx, "sine", 5.3, t, t + ld + .25), vg = ctx.createGain();
          vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(14, t + .35);
          vib.connect(vg); vg.connect(ow.detune); vg.connect(ow2.detune);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * .085, t + .04);
          g.gain.setValueAtTime(v * .085, t + ld); g.gain.exponentialRampToValueAtTime(.0001, t + ld + .18);
        } else if (P.fx.lead === "rhodes") { g.disconnect(); rhodesNote(ctx, out, f, t, ld, v * .12);
        } else if (P.fx.lead === "horn") { g.disconnect(); hornNote(ctx, out, f, t, Math.min(ld, .6), v * .06);
        } else if (P.fx.lead === "gtr") { g.disconnect(); gtrNote(ctx, out, f, t, ld, v * .08);
        } else if (P.fx.lead === "bell") {
          osc(ctx, "sine", f, t, t + 1.4).connect(g);
          var gb = ctx.createGain(); gb.gain.value = .35; gb.connect(g); osc(ctx, "sine", f * 2.76, t, t + .5).connect(gb);
          env(g, t, v * .14, .002, 1.1);
        } else if (P.fx.lead === "piano") {
          var lpp = filt(ctx, "lowpass", 1800); lpp.connect(g);
          osc(ctx, "triangle", f, t, t + 1).connect(lpp); osc(ctx, "sine", f * 2, t, t + 1).connect(lpp);
          env(g, t, v * .14, .003, .8);
        } else if (P.fx.lead === "reed") {
          var lpr = filt(ctx, "lowpass", 2400, 1); lpr.connect(g);
          o = osc(ctx, "square", f, t, t + ld + .1);
          var lfo = osc(ctx, "sine", 5.5, t, t + ld + .1); var lg = ctx.createGain(); lg.gain.value = 9; lfo.connect(lg); lg.connect(o.detune);
          o.connect(lpr);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * .07, t + .015);
          g.gain.setValueAtTime(v * .07, t + ld * .85); g.gain.exponentialRampToValueAtTime(.0001, t + ld + .06);
        } else if (P.fx.lead === "keys") {
          var lpk = filt(ctx, "lowpass", 2000); lpk.connect(g);
          osc(ctx, "sine", f, t, t + 1).connect(lpk); osc(ctx, "triangle", f, t, t + 1).connect(lpk);
          env(g, t, v * .1, .005, .7);
        } else { // pluck
          var lpl = filt(ctx, "lowpass", 3000, 1); lpl.connect(g);
          lpl.frequency.setValueAtTime(3500, t); lpl.frequency.exponentialRampToValueAtTime(600, t + .2);
          osc(ctx, "sawtooth", f, t, t + .5).connect(lpl);
          env(g, t, v * .09, .002, .28);
        }
        break;
      }
    }
  }

  // mixer: one gain per part (for muting) -> optional low-pass -> compressor -> out
  function buildGraph(ctx, dest, P, mutes) {
    var master = ctx.createGain(); master.gain.value = P.fx.sat ? .22 : .3; // more drive in, less level out
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .15;
    var bus = ctx.createGain(), f = fx2Of(P), head = bus, G = { master: master, groups: {} };
    if (f.tapeStop) { // tape stop: everything runs through a delay whose time speeds up, so the pitch falls
      G.tape = ctx.createDelay(2); G.tapeG = ctx.createGain(); bus.connect(G.tape); G.tape.connect(G.tapeG); head = G.tapeG;
    }
    if (P.fx.lp) { var lp = filt(ctx, "lowpass", P.fx.lp, .5); head.connect(lp); lp.connect(comp); } else head.connect(comp);
    var clip = shaper(ctx, P.fx.sat || .2); // soft limiter so loud parts round off instead of crackling
    comp.connect(master); master.connect(clip); clip.connect(dest);
    if (f.pump) { G.duck = ctx.createGain(); G.duck.connect(bus); } // sidechain: all but the drums dip on each kick
    ["drums", "perc", "bass", "chords", "melody", "sample"].forEach(function (k) {
      var g = ctx.createGain(); g.gain.value = level(mutes, null, k); g.connect(G.duck && k !== "drums" ? G.duck : bus); G.groups[k] = g;
    });
    if (f.riser || f.revCym || f.vinyl) { G.fx = ctx.createGain(); G.fx.connect(bus); }
    if (f.vinyl) {
      var v = ctx.createBufferSource(), vg = ctx.createGain(); v.buffer = vinylBuf(ctx); v.loop = true; vg.gain.value = .5;
      v.connect(vg); vg.connect(G.fx); v.start(ctx.currentTime); G.vinyl = v;
    }
    return G;
  }

  // ---------- producer effects: P.fx2 = {pump, tapeStop, riser, revCym, stutter, vinyl} ----------
  var FX2 = ["pump", "tapeStop", "riser", "revCym", "stutter", "vinyl"];
  function fx2Of(P) { var f = P.fx2 || {}, o = {}; FX2.forEach(function (k) { o[k] = !!f[k]; }); return o; }
  function fx2Key(P) { var f = fx2Of(P); return FX2.filter(function (k) { return f[k]; }).join(","); }
  // where a new part starts, and where the beat starts over
  function changes(P) {
    var L = P.len || 64, out = [];
    (P.sections || []).forEach(function (x) { if (x.start > 0 && x.start < L && out.indexOf(x.start) < 0) out.push(x.start); });
    out.push(L); return out;
  }
  // where a Hook starts (a loop with no Hook: where it starts over)
  function hookStarts(P) {
    var h = (P.sections || []).filter(function (x) { return x.name === "Hook" && x.start > 0; }).map(function (x) { return x.start; });
    return h.length ? h : [P.len || 64];
  }
  // stutter: the last half-beat before each change repeats its first 32nd four times
  function fx2Events(P) {
    if (!(P.fx2 && P.fx2.stutter)) return P.events;
    var B = changes(P).filter(function (b) { return b >= 2; }), ev = P.events, out = [];
    function inTail(s) { for (var i = 0; i < B.length; i++) if (s >= B[i] - 2 && s < B[i]) return B[i]; return 0; }
    ev.forEach(function (e) {
      var b = inTail(e.s);
      if (!b) { out.push(e); return; }
      if (e.s >= b - 1.5) return; // replaced by the repeats
      for (var k = 0; k < 4; k++) {
        var c = {}, q; for (q in e) c[q] = e[q];
        c.s = e.s + k * .5; c.j = 0; c.v = Math.round(e.v * (1 - k * .08) * 100) / 100; if (c.d) c.d = Math.min(c.d, .5);
        out.push(c);
      }
    });
    return out.sort(function (a, z) { return a.s - z.s; });
  }
  function fx2Note(G, e, t, sd) { // sidechain dip on every kick, back within the beat
    if (G.duck && e.i === "kick") { var g = G.duck.gain; g.setTargetAtTime(.25, t, .004); g.setTargetAtTime(1, t + .03, 4 * sd / 5); }
  }
  // called once per step: tape stops, risers and reverse cymbals that start on this step
  function fx2Step(ctx, G, P, st, t, sd) {
    var f = P.fx2; if (!f) return;
    try {
      if (f.tapeStop && G.tape) changes(P).forEach(function (b) { if (b >= 4 && st === b - 4) tapeStop(ctx, G, t, 4 * sd); });
      if (f.riser && G.fx) hookStarts(P).forEach(function (b) { if (b >= 16 && st === b - 16) riser(ctx, G.fx, t, 16 * sd); });
      if (f.revCym && G.fx) hookStarts(P).forEach(function (b) { if (b >= 8 && st === b - 8) revCym(ctx, G.fx, t, 8 * sd); });
    } catch (err) {}
  }
  function tapeStop(ctx, G, t, T) {
    // delay time d(x) = .9x²/2T: the speed (1 - d') falls from 1 to .1 across the beat; the level fades in its second half
    var n = 64, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = i / (n - 1) * T; c[i] = .9 * x * x / (2 * T); }
    G.tape.delayTime.setValueCurveAtTime(c, t, T * .99); G.tape.delayTime.setValueAtTime(0, t + T);
    var g = G.tapeG.gain; g.setValueAtTime(1, t + T * .5); g.linearRampToValueAtTime(0, t + T * .98); g.setValueAtTime(1, t + T);
  }
  function riser(ctx, out, t, T) { // white noise sweeping up through a band-pass, louder and louder, cut at the Hook
    var s = ctx.createBufferSource(), bp = filt(ctx, "bandpass", 400, 4), g = ctx.createGain();
    s.buffer = noise(ctx); s.loop = true;
    bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(8000, t + T);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.6, t + T * .98); g.gain.setValueAtTime(0, t + T);
    s.connect(bp); bp.connect(g); g.connect(out); s.start(t); s.stop(t + T);
  }
  function revCym(ctx, out, t, T) { // a cymbal played backwards: bright noise swelling into the Hook
    var s = ctx.createBufferSource(), hp = filt(ctx, "highpass", 6000, .7), g = ctx.createGain();
    s.buffer = noise(ctx); s.loop = true;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + T * .97); g.gain.linearRampToValueAtTime(0, t + T);
    s.connect(hp); hp.connect(g); g.connect(out); s.start(t); s.stop(t + T);
  }
  var vinylCache = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  function vinylBuf(ctx) { // 2 s of record hiss with crackles, looped
    var b = vinylCache && vinylCache.get(ctx);
    if (b) return b;
    var n = ctx.sampleRate * 2, d, r = rng(11), y = 0, i, k;
    b = ctx.createBuffer(1, n, ctx.sampleRate); d = b.getChannelData(0);
    for (i = 0; i < n; i++) { y = .85 * y + .15 * (r() * 2 - 1); d[i] = y * .06; }
    for (k = 0; k < 16; k++) {
      var at = Math.floor(r() * (n - 80)), amp = (.25 + r() * .35) * (r() < .5 ? -1 : 1);
      for (i = 0; i < 60; i++) d[at + i] += amp * Math.exp(-i / 8) * (i % 2 ? -.6 : 1);
    }
    if (vinylCache) vinylCache.set(ctx, b);
    return b;
  }
  function stopVinyl(G, t) { if (G && G.vinyl) try { G.vinyl.stop(t); } catch (e) {} }

  // part volume: mute flags (true) win, then a 0..1 volume, else full
  function level(mix, vol, k) {
    var m = mix && mix[k];
    if (m === true) return 0;
    if (typeof m === "number") return m;
    return vol && typeof vol[k] === "number" ? vol[k] : 1;
  }
  // every note gets its own little output, unplugged once the note has died away,
  // so finished notes stop costing processing time (matters over a 3-minute song)
  function note(ctx, groupOut, e, t, sd, P) {
    var n = ctx.createGain(); n.connect(groupOut);
    voice(ctx, n, e, t, sd, P);
    return { node: n, end: t + Math.max(1, e.d || 1) * sd + 2 };
  }
  function stepOffset(e, P, sd) {
    var whole = Math.abs(e.s - Math.round(e.s)) < 1e-6;
    return whole && Math.round(e.s) % 2 === 1 ? P.swing * sd : 0;
  }

  // ---------- live player ----------
  function Player() {
    this.ctx = null; this.timer = null; this.pattern = null; this.mutes = {}; this.vol = {}; this.playing = false;
  }
  Player.prototype._ensure = function () {
    if (!this.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    }
    // iPhone: play even when the ring/silent switch is on silent
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
    if (this.ctx.state !== "running") this.ctx.resume();
  };
  Player.prototype.setPattern = function (p) {
    var wasPlaying = this.playing;
    if (wasPlaying && this.graph) {
      // swap smoothly on the next step
      this.pattern = p; this._index();
      var self = this; Object.keys(this.graph.groups).forEach(function (k) { self.graph.groups[k].gain.value = level(self.mutes, self.vol, k); });
      this.step = this.step % (p.len || 64); this._section = null;
      if (p.fx.lp !== this.graphLp || fx2Key(p) !== this.graphFx) this._rebuild();
    } else { this.pattern = p; this._index(); }
  };
  Player.prototype._index = function () {
    var L = this.pattern.len || 64, by = []; for (var i = 0; i < L; i++) by.push([]);
    fx2Events(this.pattern).forEach(function (e) { by[Math.floor(e.s) % L].push(e); });
    this.byStep = by;
  };
  Player.prototype._rebuild = function () {
    var old = this.graph;
    var mix = {}, self = this; ["drums", "perc", "bass", "chords", "melody", "sample"].forEach(function (k) { mix[k] = level(self.mutes, self.vol, k); });
    this.graph = buildGraph(this.ctx, this.ctx.destination, this.pattern, mix);
    this.graphLp = this.pattern.fx.lp; this.graphFx = fx2Key(this.pattern);
    if (old) { var m = old.master, c = this.ctx; m.gain.setTargetAtTime(0, c.currentTime, .05); stopVinyl(old, c.currentTime + .5); setTimeout(function () { m.disconnect(); }, 600); }
  };
  Player.prototype.play = function (p) {
    if (p) this.setPattern(p);
    if (!this.pattern) return;
    this._ensure();
    if (this.playing) return;
    this._rebuild();
    this.playing = true; this._section = null;
    this.step = this.resumeAt || 0; this.resumeAt = 0;
    this.next = this.ctx.currentTime + .08;
    var self = this;
    this.timer = setInterval(function () { self._tick(); }, 25);
    this._tick();
  };
  Player.prototype._tick = function () {
    var ctx = this.ctx, P = this.pattern, now = ctx.currentTime;
    this._live = (this._live || []).filter(function (x) { if (x.end < now) { x.node.disconnect(); return false; } return true; });
    while (this.next < ctx.currentTime + .15) {
      var sd = 60 / P.bpm / 4, self = this, t0 = this.next, st = this.step;
      this.byStep[st].forEach(function (e) {
        var t = t0 + (e.s - st + (e.j || 0)) * sd + stepOffset(e, P, sd);
        try { fx2Note(self.graph, e, t, sd); self._live.push(note(ctx, self.graph.groups[GROUP[e.i]], e, t, sd, P)); } catch (err) {}
      });
      fx2Step(ctx, this.graph, P, st, t0, sd);
      if (this.onStep) this.onStep(st);
      var secName = sectionAt(P, st);
      if (secName !== this._section) { this._section = secName; if (this.onSection) this.onSection(secName); }
      this.next += sd;
      this.step = (st + 1) % (P.len || 64);
    }
  };
  // pause keeps the position; play() continues from there. stop() goes back to the start.
  Player.prototype.pause = function () {
    if (!this.playing) return;
    var at = this.step; this.stop(); this.resumeAt = at;
  };
  Player.prototype.stop = function () {
    this.resumeAt = 0;
    if (!this.playing) return;
    clearInterval(this.timer); this.timer = null; this.playing = false; this._live = [];
    if (this.graph) { var m = this.graph.master; m.gain.setTargetAtTime(0, this.ctx.currentTime, .03); stopVinyl(this.graph, this.ctx.currentTime + .3); this.graph = null; setTimeout(function () { m.disconnect(); }, 500); }
  };
  Player.prototype.setMute = function (part, muted) {
    this.mutes[part] = muted;
    if (this.graph && this.graph.groups[part]) this.graph.groups[part].gain.setTargetAtTime(level(this.mutes, this.vol, part), this.ctx.currentTime, .02);
  };
  Player.prototype.setVolume = function (part, v) {
    this.vol[part] = Math.max(0, Math.min(1, v));
    if (this.graph && this.graph.groups[part]) this.graph.groups[part].gain.setTargetAtTime(level(this.mutes, this.vol, part), this.ctx.currentTime, .03);
  };
  function sectionAt(P, st) {
    var secs = P.sections || [], name = secs.length ? secs[0].name : "";
    for (var i = 0; i < secs.length; i++) if (st >= secs[i].start) name = secs[i].name;
    return name;
  }
  Player.prototype.setBpm = function (bpm) { if (this.pattern) this.pattern.bpm = bpm; };

  // ---------- WAV export ----------
  function renderWav(P, mutes, loops) {
    var L = P.len || 64;
    loops = loops || (L > 64 ? 1 : 2);
    var sr = 44100, sd = 60 / P.bpm / 4, len = loops * L * sd + 1.5;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var ctx = new OAC(2, Math.ceil(len * sr), sr);
    var graph = buildGraph(ctx, ctx.destination, P, mutes);
    var todo = [], evs = fx2Events(P);
    for (var l = 0; l < loops; l++) {
      evs.forEach(function (e) { todo.push({ e: e, t: .05 + (l * L + e.s + (e.j || 0)) * sd + stepOffset(e, P, sd) }); });
      if (P.fx2) for (var st = 0; st < L; st++) fx2Step(ctx, graph, P, st, .05 + (l * L + st) * sd, sd);
    }
    todo.sort(function (a, b) { return a.t - b.t; });
    // Add the notes a few seconds ahead of the render, slice by slice. Creating every note of a 3-minute song at
    // the start keeps all their filters running for the whole song and makes exporting many times slower.
    var next = 0, SLICE = 1, live = [];
    function unplug(now) { live = live.filter(function (x) { if (x.end < now) { x.node.disconnect(); return false; } return true; }); }
    function addUntil(until) {
      while (next < todo.length && todo[next].t < until) { var x = todo[next++]; fx2Note(graph, x.e, x.t, sd); live.push(note(ctx, graph.groups[GROUP[x.e.i]], x.e, x.t, sd, P)); }
    }
    if (typeof ctx.suspend === "function" && len > SLICE * 3) {
      addUntil(SLICE * 2);
      for (var w = SLICE; w < len - SLICE; w += SLICE) (function (w) {
        ctx.suspend(w).then(function () { unplug(w); addUntil(w + SLICE * 2); ctx.resume(); });
      })(w);
    } else addUntil(Infinity);
    var p = ctx.startRendering();
    if (!p || !p.then) p = new Promise(function (res) { ctx.oncomplete = function (ev) { res(ev.renderedBuffer); }; });
    return p.then(function (buf) { return { blob: toWav(buf), buffer: buf }; });
  }
  function toWav(buf) {
    var ch = buf.numberOfChannels, n = buf.length, data = new DataView(new ArrayBuffer(44 + n * ch * 2));
    function str(o, s) { for (var i = 0; i < s.length; i++) data.setUint8(o + i, s.charCodeAt(i)); }
    str(0, "RIFF"); data.setUint32(4, 36 + n * ch * 2, true); str(8, "WAVE"); str(12, "fmt ");
    data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, ch, true);
    data.setUint32(24, buf.sampleRate, true); data.setUint32(28, buf.sampleRate * ch * 2, true);
    data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true); str(36, "data"); data.setUint32(40, n * ch * 2, true);
    var chans = []; for (var c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    var o = 44;
    for (var i = 0; i < n; i++) for (c = 0; c < ch; c++) {
      var s = Math.max(-1, Math.min(1, chans[c][i])); data.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7FFF, true); o += 2;
    }
    return new Blob([data], { type: "audio/wav" });
  }

  // a copy of the beat with the sample played every `bars` bars (left out of a song's Break, for contrast)
  function withSample(P, o) {
    var out = {}, k; for (k in P) out[k] = P[k];
    var L = P.len || 64, step = o.bars * 16, add = [];
    for (var s = 0; s < L; s += step) {
      var brk = (P.sections || []).some(function (x) { return x.name === "Break" && s >= x.start && s < x.start + x.bars * 16; });
      if (!brk) add.push({ s: s, i: "smp", v: o.gain || 1, d: step });
    }
    out.events = P.events.concat(add).sort(function (a, z) { return a.s - z.s; });
    out.sample = { buffer: o.buffer, bars: o.bars };
    return out;
  }

  // a copy of the beat that plays with real sounds (S from Sounds.load)
  function withSounds(P, S) { var out = {}, k; for (k in P) out[k] = P[k]; out.sounds = S || null; return out; }

  window.BeatEngine = {
    STYLES: STYLES, MOODS: MOODS, generate: generate, defaultBpm: defaultBpm, PARTS: ["drums", "perc", "bass", "chords", "melody"],
    Player: Player, renderWav: renderWav, withSample: withSample, withSounds: withSounds, toWav: toWav, fx2Events: fx2Events, FX2: FX2,
    FX2_LABELS: [["pump", "Pump"], ["tapeStop", "Tape stop"], ["riser", "Riser"], ["revCym", "Rev cymbal"], ["stutter", "Stutter"], ["vinyl", "Vinyl"]]
  };
})();
