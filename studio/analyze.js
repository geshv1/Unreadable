/* GESH STUDIO: listens to a song on the phone and measures tempo, key, swing, drum placement, chords
   and loudness. Plain JS, no network. Every value comes with a confidence (0..1); things it can't
   measure are left out instead of guessed. Input: one channel of samples + its sample rate. */
(function (root) {
  "use strict";

  var NOTES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  // Krumhansl-Kessler key profiles
  var MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  var MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  var MAX_SEC = 90, MIN_SEC = 2;
  var TUNE = { bLo: 40, bHi: 260, bW: 2, p: 1, sq: .5, R: 12, thr: 2 }; // bass range (Hz) and how much the bass counts for the key

  // ---------- small helpers ----------
  var fftCache = {};
  function fftTables(n) {
    if (fftCache[n]) return fftCache[n];
    var rev = new Uint32Array(n), bits = Math.round(Math.log(n) / Math.LN2), cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), win = new Float64Array(n);
    for (var i = 0; i < n; i++) { var r = 0; for (var b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / n); }
    for (i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = -Math.sin(2 * Math.PI * i / n); }
    return (fftCache[n] = { rev: rev, cos: cos, sin: sin, win: win });
  }
  // in-place radix-2 FFT
  function fft(re, im) {
    var n = re.length, T = fftTables(n), i, j, t;
    for (i = 0; i < n; i++) { j = T.rev[i]; if (j > i) { t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (var size = 2; size <= n; size *= 2) {
      var half = size / 2, step = n / size;
      for (i = 0; i < n; i += size) for (j = 0; j < half; j++) {
        var k = j * step, a = i + j, b = a + half;
        var tr = re[b] * T.cos[k] - im[b] * T.sin[k], ti = re[b] * T.sin[k] + im[b] * T.cos[k];
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
  }
  // magnitude spectra of frames of size n every hop samples
  function stft(x, n, hop) {
    var T = fftTables(n), frames = [], re = new Float64Array(n), im = new Float64Array(n);
    for (var s = 0; s + n <= x.length; s += hop) {
      for (var i = 0; i < n; i++) { re[i] = x[s + i] * T.win[i]; im[i] = 0; }
      fft(re, im);
      var m = new Float32Array(n / 2 + 1);
      for (i = 0; i <= n / 2; i++) m[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
      frames.push(m);
    }
    return frames;
  }
  // to about 11 kHz: average blocks, then keep one sample per block
  function downsample(x, sr) {
    var f = Math.max(1, Math.round(sr / 11025)), out = new Float32Array(Math.floor(x.length / f));
    for (var i = 0; i < out.length; i++) { var s = 0; for (var k = 0; k < f; k++) s += x[i * f + k]; out[i] = s / f; }
    return { x: out, sr: sr / f };
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
  function interp(a, p) { var i = Math.floor(p), f = p - i; if (i < 0 || i + 1 >= a.length) return 0; return a[i] * (1 - f) + a[i + 1] * f; }
  function pearson(a, b) {
    var ma = mean(a), mb = mean(b), num = 0, da = 0, db = 0;
    for (var i = 0; i < a.length; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) * (a[i] - ma); db += (b[i] - mb) * (b[i] - mb); }
    return da && db ? num / Math.sqrt(da * db) : 0;
  }
  function confWord(c) { return c >= .7 ? "sure" : c >= .4 ? "fairly sure" : "guess"; }
  function round1(v) { return Math.round(v * 10) / 10; }

  function empty(dur, why) {
    return { dur: dur, bpm: null, bpmAlt: null, bpmConf: 0, root: null, scale: null, key: null, keyConf: 0, meter: null, meterConf: 0,
             swing: 0, drums: null, chords: [], energy: { level: "low", curve: [] }, bass: "light", bright: 0, sections: [],
             guess: { style: null, mood: null, why: [why], conf: 0 } };
  }

  function run(input, sr) {
    var dur = input.length / sr;
    var d = downsample(input, sr), x = d.x, fs = d.sr;
    if (x.length > MAX_SEC * fs) { var mid = Math.floor((x.length - MAX_SEC * fs) / 2); x = x.subarray(mid, mid + Math.floor(MAX_SEC * fs)); }
    var rmsAll = 0; for (var i = 0; i < x.length; i++) rmsAll += x[i] * x[i]; rmsAll = Math.sqrt(rmsAll / Math.max(1, x.length));
    if (x.length < MIN_SEC * fs) return empty(dur, "Too short to measure (under 2 seconds).");
    if (rmsAll < 1e-4) return empty(dur, "Too quiet to measure (silence).");

    // ---- onset strength (spectral flux), per band ----
    var N = 512, HOP = 128, fr = fs / HOP, hz = fs / N;
    var spec = stft(x, N, HOP), F = spec.length;
    var bLow = [Math.max(1, Math.round(30 / hz)), Math.round(150 / hz)], bMid = [Math.round(1500 / hz), Math.round(4000 / hz)], bHigh = [Math.round(4500 / hz), N / 2];
    var onset = new Float32Array(F), fLow = new Float32Array(F), fMid = new Float32Array(F), fHigh = new Float32Array(F);
    var eLow = 0, eAll = 0, eHigh = 0, prev = null;
    for (var t = 0; t < F; t++) {
      var m = spec[t], cur = new Float32Array(m.length);
      for (var k = 0; k < m.length; k++) {
        cur[k] = Math.log(1 + 100 * m[k]);
        var p2 = m[k] * m[k]; eAll += p2; if (k >= bLow[0] && k <= bLow[1]) eLow += p2; if (k * hz > 2000) eHigh += p2;
      }
      if (prev) {
        var all = 0, lo = 0, md = 0, hi = 0;
        for (k = 1; k < m.length; k++) {
          var dd = cur[k] - prev[k]; if (dd <= 0) continue;
          all += dd;
          if (k >= bLow[0] && k <= bLow[1]) lo += dd; else if (k >= bMid[0] && k <= bMid[1]) md += dd; else if (k >= bHigh[0]) hi += dd;
        }
        onset[t] = all; fLow[t] = lo; fMid[t] = md; fHigh[t] = hi;
      }
      prev = cur;
    }
    // remove the slow part so only the hits stay
    var W = Math.round(fr * .4), on = new Float32Array(F), acc = 0;
    for (t = 0; t < F; t++) {
      acc += onset[t]; if (t >= W) acc -= onset[t - W];
      on[t] = Math.max(0, onset[t] - acc / Math.min(t + 1, W));
    }

    // ---- tempo: autocorrelation of the hits, checked at 1-4 beat multiples ----
    // (softened a little so a beat that falls between two frames still counts fully)
    var sm = new Float32Array(F);
    for (t = 2; t < F - 2; t++) sm[t] = (on[t - 2] + 2 * on[t - 1] + 3 * on[t] + 2 * on[t + 1] + on[t + 2]) / 9;
    var maxLag = Math.ceil(fr * 60 / 60 * 4) + 2, ac = new Float32Array(Math.min(maxLag, F));
    for (var lag = 1; lag < ac.length; lag++) { var s = 0; for (t = lag; t < F; t++) s += sm[t] * sm[t - lag]; ac[lag] = s / (F - lag); }
    var ac0 = 0; for (t = 0; t < F; t++) ac0 += sm[t] * sm[t]; ac0 /= F;
    var best = 0, bestScore = -1, scores = [], raw = {};
    for (var bpm = 60; bpm <= 180; bpm += .25) {
      var L = fr * 60 / bpm, sc = 0;
      for (var mult = 1; mult <= 4; mult++) sc += interp(ac, L * mult) / mult;
      raw[bpm] = sc;
      var oct = Math.log(bpm / 100) / Math.LN2, prior = Math.exp(-.5 * (oct / .6) * (oct / .6));
      sc *= .5 + .5 * prior; scores.push(sc);
      if (sc > bestScore) { bestScore = sc; best = bpm; }
    }
    var scMean = mean(scores);
    var bpmConf = ac0 > 0 ? clamp((bestScore / Math.max(scMean, 1e-9) - 1.3) / 1.2, 0, 1) : 0;
    var regular = ac0 > 0 ? clamp(raw[best] / (ac0 * 2.08), 0, 1) : 0; // how much of the hits repeat at this tempo
    bpmConf = Math.min(bpmConf, .3 + regular);
    var Lb = fr * 60 / best;
    if (F < Lb * 6) return empty(dur, "Too short to measure the tempo.");

    // ---- beat positions ----
    var phase = 0, phBest = -1;
    for (var ph = 0; ph < Lb; ph += .5) {
      var sum = 0; for (var q = ph; q < F; q += Lb) sum += interp(sm, q);
      if (sum > phBest) { phBest = sum; phase = ph; }
    }
    var beats = [];
    for (q = phase; q < F - 1; q += Lb) {
      // let each beat settle on its own peak (tempo is never perfectly steady)
      var lo2 = Math.max(0, Math.round(q - Lb * .12)), hi2 = Math.min(F - 1, Math.round(q + Lb * .12)), pk = Math.round(q), pv = -1;
      for (var z = lo2; z <= hi2; z++) if (on[z] > pv) { pv = on[z]; pk = z; }
      beats.push(pv > 0 ? pk : q);
    }

    // band hit strength near a frame position
    function near(arr, pos, rad) { var v = 0, a = Math.max(0, Math.round(pos - rad)), b = Math.min(F - 1, Math.round(pos + rad)); for (var j = a; j <= b; j++) if (arr[j] > v) v = arr[j]; return v; }

    // ---- chroma (for key and chords) ----
    var CN = 4096, CH = 1024, cspec = stft(x, CN, CH), chz = fs / CN, cfr = fs / CH;
    var pcOf = new Int8Array(CN / 2 + 1);
    for (k = 0; k <= CN / 2; k++) { var f = k * chz; pcOf[k] = f < 80 || f > 2000 ? -1 : ((Math.round(12 * Math.log(f / 440) / Math.LN2) + 69) % 12 + 12) % 12; }
    // only peaks that stand out from the noise around them count as notes (drums are noise)
    function tonal(mm, a, b, add) {
      var R = TUNE.R, run = 0, lo = Math.max(1, a - R), hi = Math.min(mm.length - 1, b + R), pre = new Float64Array(mm.length + 1);
      for (var q = 0; q < mm.length; q++) pre[q + 1] = pre[q] + mm[q];
      for (var kk = Math.max(2, a); kk < Math.min(mm.length - 1, b); kk++) {
        if (!(mm[kk] > mm[kk - 1] && mm[kk] >= mm[kk + 1])) continue;
        var l = Math.max(0, kk - R), h = Math.min(mm.length, kk + R + 1), floor = (pre[h] - pre[l]) / (h - l);
        if (mm[kk] > floor * TUNE.thr) add(kk, Math.pow(mm[kk] - floor, TUNE.p));
      }
    }
    var cLo = Math.ceil(80 / chz), cHi = Math.floor(2000 / chz);
    var chroma = cspec.map(function (mm) {
      var c = new Float64Array(12);
      tonal(mm, cLo, cHi, function (kk, v) { c[pcOf[kk]] += v; });
      return c;
    });
    var total = new Float64Array(12);
    chroma.forEach(function (c) { var s2 = 0; for (var j = 0; j < 12; j++) s2 += c[j]; if (s2 > 0) for (j = 0; j < 12; j++) total[j] += Math.pow(c[j] / s2, TUNE.sq); });
    var keys = [];
    for (var r0 = 0; r0 < 12; r0++) {
      var rot = []; for (var j = 0; j < 12; j++) rot.push(total[(j + r0) % 12]);
      keys.push({ root: r0, scale: "major", c: pearson(rot, MAJ) }, { root: r0, scale: "minor", c: pearson(rot, MIN) });
    }
    // The note profile alone mixes up keys that share notes (C# dorian has the notes of B major). The bass
    // usually rests on the home note, so it decides the root; the third above the root decides major/minor.
    var bassC = new Float64Array(12), BN = 16384, bhz = fs / BN;
    if (x.length >= BN) stft(x, BN, 4096).forEach(function (mm) {
      tonal(mm, Math.ceil(TUNE.bLo / bhz), Math.floor(TUNE.bHi / bhz), function (kk, v) { bassC[((Math.round(12 * Math.log(kk * bhz / 440) / Math.LN2) + 69) % 12 + 12) % 12] += v; });
    });
    var bSum = 0; for (j = 0; j < 12; j++) bSum += bassC[j];
    var byRoot = [];
    for (r0 = 0; r0 < 12; r0++) {
      var ks = Math.max(keys[r0 * 2].c, keys[r0 * 2 + 1].c), bs = bSum > 0 ? bassC[r0] / bSum : 0;
      byRoot.push({ root: r0, s: ks + TUNE.bW * bs, ks: ks });
    }
    byRoot.sort(function (a, b) { return b.s - a.s; });
    var kr = byRoot[0].root, maj3 = total[(kr + 4) % 12], min3 = total[(kr + 3) % 12];
    var key = { root: kr, scale: maj3 > min3 ? "major" : "minor", c: byRoot[0].ks };
    var keyConf = clamp((key.c - .45) * 1.6, 0, 1) * clamp((byRoot[0].s - byRoot[1].s) * 8, .3, 1) * clamp(Math.abs(maj3 - min3) / Math.max(maj3, min3, 1e-9) * 3, .4, 1);

    // ---- bars: pick which beat is "1" (kick on 1, snare on 2 and 4, chord changes on 1) ----
    function beatChroma(bi) {
      var a = beats[bi] / fr * cfr, b = (bi + 1 < beats.length ? beats[bi + 1] : beats[bi] + Lb) / fr * cfr, c = new Float64Array(12);
      for (var j = Math.max(0, Math.floor(a)); j < Math.min(chroma.length, Math.ceil(b)); j++) for (var p = 0; p < 12; p++) c[p] += chroma[j][p];
      return c;
    }
    var bc = beats.map(function (b, bi) { return beatChroma(bi); });
    function change(bi) { if (bi <= 0 || bi >= bc.length) return 0; return 1 - Math.max(0, pearson(bc[bi - 1], bc[bi])); }
    var down = 0, dBest = -1e9, kickMax = 1e-9, snMax = 1e-9;
    beats.forEach(function (b) { kickMax = Math.max(kickMax, near(fLow, b, 1)); snMax = Math.max(snMax, near(fMid, b, 1)); });
    for (var b0 = 0; b0 < 4; b0++) {
      var sc2 = 0, n2 = 0;
      for (var bi = b0; bi + 3 < beats.length; bi += 4) {
        sc2 += near(fLow, beats[bi], 1) / kickMax - near(fMid, beats[bi], 1) / snMax * .5
             + (near(fMid, beats[bi + 1], 1) + near(fMid, beats[bi + 3], 1)) / snMax * .5
             + change(bi) * 1.5 - (change(bi + 1) + change(bi + 2) + change(bi + 3)) * .5;
        n2++;
      }
      sc2 = n2 ? sc2 / n2 : -1e9;
      if (sc2 > dBest + 1e-9) { dBest = sc2; down = b0; }
    }

    // ---- drums on a 16-step bar, and swing ----
    var drums = { kick: [], snare: [], hat: [] }, cnt = 0, kAcc = new Float64Array(16), sAcc = new Float64Array(16), hAcc = new Float64Array(16);
    var swNum = 0, swDen = 0, hiMax = 0;
    for (t = 0; t < F; t++) if (fHigh[t] > hiMax) hiMax = fHigh[t];
    for (bi = down; bi + 4 < beats.length; bi += 4) {
      cnt++;
      for (var bt = 0; bt < 4; bt++) {
        var p0 = beats[bi + bt], d16 = (beats[bi + bt + 1] - p0) / 4;
        for (var st = 0; st < 4; st++) {
          var pos = p0 + st * d16, idx = bt * 4 + st;
          kAcc[idx] += near(fLow, pos, d16 * .3); sAcc[idx] += near(fMid, pos, d16 * .3); hAcc[idx] += near(fHigh, pos, d16 * .3);
        }
        // swing: where do the off-beat 16ths actually land, compared with the 8ths
        [1, 3].forEach(function (odd) {
          var slot = p0 + odd * d16, a = Math.max(0, Math.round(slot - d16 * .15)), b = Math.min(F - 1, Math.round(slot + d16 * .65)), pk2 = -1, pv2 = 0;
          for (var j = a; j <= b; j++) if (fHigh[j] > pv2) { pv2 = fHigh[j]; pk2 = j; }
          var ev = p0 + (odd - 1) * d16, a2 = Math.max(0, Math.round(ev - d16 * .3)), b2 = Math.min(F - 1, Math.round(ev + d16 * .3)), pk3 = -1, pv3 = 0;
          for (j = a2; j <= b2; j++) if (fHigh[j] > pv3) { pv3 = fHigh[j]; pk3 = j; }
          if (pk2 < 0 || pk3 < 0 || pv2 < hiMax * .2 || pv3 < hiMax * .2) return;
          var w = Math.min(pv2, pv3);
          swNum += w * ((pk2 - slot) - (pk3 - ev)) / d16; swDen += w;
        });
      }
    }
    function norm16(a) { var mx = 0; for (var j = 0; j < 16; j++) mx = Math.max(mx, a[j]); var o = []; for (j = 0; j < 16; j++) o.push(mx > 0 ? Math.round(a[j] / mx * 100) / 100 : 0); return o; }
    if (cnt) { drums = { kick: norm16(kAcc), snare: norm16(sAcc), hat: norm16(hAcc) }; } else drums = null;
    var swing = swDen > 0 ? clamp(swNum / swDen, 0, .5) : 0;

    // ---- chords per bar ----
    var chords = [];
    for (bi = down; bi + 3 < beats.length && chords.length < 64; bi += 4) {
      var cb = new Float64Array(12); for (j = 0; j < 4; j++) for (var p = 0; p < 12; p++) cb[p] += bc[bi + j][p];
      var tot = 0; for (p = 0; p < 12; p++) tot += cb[p];
      if (tot <= 0) { chords.push("?"); continue; }
      var bestC = "?", bv = 0, second = 0;
      for (var rr = 0; rr < 12; rr++) [[0, 4, 7, ""], [0, 3, 7, "m"]].forEach(function (tp) {
        var v = (cb[(rr + tp[0]) % 12] * 1.2 + cb[(rr + tp[1]) % 12] + cb[(rr + tp[2]) % 12]) / tot;
        if (v > bv) { second = bv; bv = v; bestC = NOTES[rr] + tp[3]; } else if (v > second) second = v;
      });
      chords.push(bv > .45 && bv - second > .02 ? bestC : "?");
    }

    // ---- meter: does the accent pattern repeat every 4 beats or every 3 ----
    var accent = beats.map(function (b) { return near(fLow, b, 1) + .5 * near(fMid, b, 1); });
    function acAt(l) { var s3 = 0, n3 = 0; for (var j = l; j < accent.length; j++) { s3 += accent[j] * accent[j - l]; n3++; } return n3 ? s3 / n3 : 0; }
    var a3 = acAt(3), a4 = acAt(4), a2 = acAt(2);
    var meter = a3 > a4 * 1.15 && a3 > a2 ? "3/4" : "4/4";
    var meterConf = clamp(Math.abs(a4 - a3) / Math.max(a4, a3, 1e-9) * 3, 0, 1) * .9;

    // ---- loudness over time, bass, brightness, sections ----
    var barSec = Lb * 4 / fr, curve = [], sections = [{ t: 0, label: "start" }];
    for (var s0 = 0; s0 < x.length; s0 += Math.round(barSec * fs)) {
      var e = 0, e1 = Math.min(x.length, s0 + Math.round(barSec * fs));
      for (i = s0; i < e1; i++) e += x[i] * x[i];
      curve.push(Math.sqrt(e / Math.max(1, e1 - s0)));
    }
    var cmax = Math.max.apply(null, curve.concat([1e-9]));
    for (i = 2; i < curve.length && sections.length < 8; i++) {
      var before = (curve[i - 1] + curve[i - 2]) / 2;
      if (curve[i] > before * 1.4 && curve[i] > cmax * .2) sections.push({ t: round1(i * barSec), label: "gets louder" });
      else if (curve[i] < before / 1.4) sections.push({ t: round1(i * barSec), label: "gets quieter" });
    }
    var db = 20 * Math.log(rmsAll) / Math.LN10;
    var bassShare = eLow / Math.max(eAll, 1e-12), bright = clamp(eHigh / Math.max(eAll, 1e-12) * 4, 0, 1);

    var bpmR = Math.round(best), alt = best >= 115 ? Math.round(best / 2) : Math.round(best * 2);
    var out = {
      dur: dur, bpm: bpmR, bpmAlt: alt, bpmConf: round2(bpmConf),
      root: key.root, scale: key.scale, key: NOTES[key.root] + " " + key.scale, keyConf: round2(keyConf),
      meter: meter, meterConf: round2(meterConf), swing: round2(swing), drums: drums, chords: chords,
      energy: { level: db > -16 ? "high" : db > -26 ? "medium" : "low", curve: curve.map(function (v) { return Math.round(v / cmax * 100) / 100; }) },
      bass: bassShare > .45 ? "heavy" : bassShare > .2 ? "medium" : "light", bright: round2(bright), sections: sections
    };
    out.guess = guess(out);
    return out;
  }
  function round2(v) { return Math.round(v * 100) / 100; }

  // a starting point for our own beat maker: which of its styles is closest (always only a guess)
  function guess(r) {
    var why = [], B = r.bpm, A = r.bpmAlt, D = r.drums || { kick: [], snare: [], hat: [] };
    function inR(lo, hi) { return (B >= lo && B <= hi) || (A >= lo && A <= hi); }
    var four = [0, 4, 8, 12].every(function (s) { return (D.kick[s] || 0) > .6; }) && [2, 6, 10, 14].every(function (s) { return (D.kick[s] || 0) < .5; });
    var dembow = [3, 6, 11, 14].filter(function (s) { return (D.snare[s] || 0) > .5; }).length >= 3;
    var hatsOn = D.hat.filter(function (v) { return v > .4; }).length;
    var style;
    if (four && inR(115, 132)) { style = "house"; why.push("kick on every beat"); }
    else if (dembow && inR(84, 105)) { style = "reggaeton"; why.push("dembow rhythm"); }
    else if (inR(128, 165) && hatsOn >= 10) { style = "trap"; why.push("fast tempo with busy hi-hats"); }
    else if (inR(60, 88) && r.bright < .3) { style = "lofi"; why.push("slow and soft/dull sound"); }
    else if (r.swing >= .1 && inR(84, 102)) { style = r.bright > .4 ? "oldschool" : "boombap"; why.push("swung rhythm around 90 BPM"); }
    else if (inR(84, 102)) { style = "boombap"; why.push("hip-hop tempo"); }
    else if (inR(102, 127)) { style = four ? "house" : "popfolk"; why.push("mid-fast tempo"); }
    else { style = "trap"; why.push("fast tempo"); }
    var mood = r.scale === "major" ? "happy" : r.energy.level === "high" && r.bright > .5 ? "aggressive" : r.bright < .3 ? "dark" : "sad";
    why.push(r.scale ? (r.scale === "major" ? "major key (brighter)" : "minor key (darker)") : "key unclear");
    return { style: style, mood: mood, why: why, conf: Math.min(.6, r.bpmConf) };
  }

  var api = { run: run, confWord: confWord, NOTES: NOTES, _fft: fft, _downsample: downsample, _tune: TUNE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.Analyze = api;
})(this);
