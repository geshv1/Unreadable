/* GESH STUDIO: hearing a song so it can be rebuilt with real sounds ("Remake a song").
   Everything runs on the phone; nothing is uploaded.
   Remake.prepare(mono, sr, onProgress, signal) -> Promise   the heavy part, in small pieces, with progress and cancel
   Remake.grid(mono, sr, bpm)   -> {beats:[sec], down, bpm}   beat times over the whole song; beats[down] is a "1".
                                   bpm is a first guess (e.g. from Analyze); half, double, 2/3 and 3/2 misreadings are fixed here
   Remake.drums(mono, sr, grid) -> {bars:[{kick:[16], snare:[16], hat:[16], roll:[{s, i, v}]}], swing, t0, bpm}
                                   values are velocities 0..1 (0 = no hit); roll = hits between the 16th steps (s in steps,
                                   i = "kick" | "snare" | "hat"); swing = how late the odd 16ths come, in steps;
                                   t0 = time (sec) where bar 0 starts (can be before 0: a song that starts mid-bar) */
(function () {
  "use strict";
  var SR = 22050, N = 1024, HOP = 256;
  var BANDS = { low: [30, 150], mid: [1000, 4500], high: [7000, 11000] };       // flux bands (beat finding)
  var EBANDS = { eLow: [30, 160], eMid: [300, 3000], eHigh: [6000, 11000], eUp: [2500, 5500] };      // energy bands (what kind of drum)
  // hits (all) or hi-hats between the 16th steps, compared with those on them, that mean the real tempo is double
  var DOUBLE = { all: .14, hat: .1 };
  var KT = { kick: .3, kickVsSnare: .4, snare: .45, snareVsKick: 1.6, snareUp: .6, snareVsHiss: 1.6, snareSoft: .25, snareVsHat: 1.2, hat: .1, hatOnKick: .1, hatOnSnare: .8, snareOnKick: .3, tempoFit: .1, tempoPoor: .8, floorLow: .3, floorHigh: .03 }; // thresholds (tuned on engine songs)
  var cache = typeof WeakMap !== "undefined" ? new WeakMap() : null, single = null;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function resample(x, sr) { // simple average-down to ~22 kHz (good enough for onsets)
    var f = Math.max(1, Math.round(sr / SR)), out = new Float32Array(Math.floor(x.length / f));
    for (var i = 0; i < out.length; i++) { var s = 0; for (var j = 0; j < f; j++) s += x[i * f + j]; out[i] = s / f; }
    return { x: out, sr: sr / f };
  }
  function fft(re, im) {
    var n = re.length, i, j = 0, k, m, t;
    for (i = 1; i < n; i++) { m = n >> 1; while (j & m) { j ^= m; m >>= 1; } j |= m; if (i < j) { t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (k = 0; k < len / 2; k++) {
          var a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
          t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }
  // band onset strength (positive log-spectral flux), one value per frame
  function bands(mono, sr) {
    if (cache && cache.has(mono)) return cache.get(mono);
    if (single && single.mono === mono) return single.out;
    var job = bandsJob(mono, sr); job.run(Infinity); return job.out;
  }
  // the band analysis as a job that can run a little at a time (job.run(ms) -> true when done)
  function bandsJob(mono, sr) {
    var d = resample(mono, sr), x = d.x, fs = d.sr, hz = fs / N, F = Math.max(0, Math.floor((x.length - N) / HOP) + 1);
    var win = new Float32Array(N); for (var i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
    var lim = {}, all = Object.assign({}, BANDS, EBANDS);
    Object.keys(all).forEach(function (k) { lim[k] = [Math.max(1, Math.round(all[k][0] / hz)), Math.min(N / 2 - 1, Math.round(all[k][1] / hz))]; });
    var out = { fr: fs / HOP, lag: N / 2 / fs, F: F, all: new Float32Array(F), low: new Float32Array(F), mid: new Float32Array(F), high: new Float32Array(F), eLow: new Float32Array(F), eMid: new Float32Array(F), eHigh: new Float32Array(F), eUp: new Float32Array(F), tot: new Float32Array(F) };
    var prev = new Float32Array(N / 2), cur = new Float32Array(N / 2), re = new Float32Array(N), im = new Float32Array(N);
    // hits vs held notes: a sound that stays at one pitch across time (chords, 808 tails, leads) is a held
    // note; one spread across frequency for a moment is a hit. Each frame keeps only its "hit" part
    // (median filtering, harmonic/percussive split), worked out over a sliding window of RING frames.
    var H2 = N / 2, RING = 17, MID = (RING - 1) / 2, ring = [], col = new Float32Array(RING), fk = 17, row = new Float32Array(fk);
    for (var r0 = 0; r0 < RING; r0++) ring.push(new Float32Array(H2));
    var perc = new Float32Array(H2);
    function med(a, n) { // median of the first n values (n is small): insertion sort
      for (var i = 1; i < n; i++) { var v = a[i], j = i - 1; while (j >= 0 && a[j] > v) { a[j + 1] = a[j]; j--; } a[j + 1] = v; }
      return a[n >> 1];
    }
    function frame(t) { // spectrum magnitudes of frame t into ring slot
      var slot = ring[t % RING];
      for (var i = 0; i < N; i++) { re[i] = x[t * HOP + i] * win[i]; im[i] = 0; }
      fft(re, im);
      for (var k = 1; k < H2; k++) slot[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
    }
    function analyse(t) { // frame t, with frames t-MID .. t+MID already in the ring
      var me = ring[t % RING], lo0 = Math.max(0, t - MID), hi0 = Math.min(F - 1, t + MID), n = hi0 - lo0 + 1, k, q;
      for (k = 1; k < H2; k++) {
        for (q = 0; q < n; q++) col[q] = ring[(lo0 + q) % RING][k];
        var h = med(col, n), m = 0, kl = Math.max(1, k - 8), kh = Math.min(H2 - 1, k + 8);
        for (q = kl; q <= kh; q++) row[m++] = me[q];
        var pp = med(row, m), w = pp * pp + h * h;
        perc[k] = w > 0 ? me[k] * pp * pp / w : 0;
      }
      var eL = 0, eM = 0, eH = 0, eU = 0, eT = 0;
      for (k = 1; k < H2; k++) {
        eT += me[k] * me[k];
        var p2 = perc[k] * perc[k]; cur[k] = Math.log(1 + 100 * perc[k]);
        if (k >= lim.eUp[0] && k <= lim.eUp[1]) eU += p2;
        if (k >= lim.eLow[0] && k <= lim.eLow[1]) eL += p2; else if (k >= lim.eMid[0] && k <= lim.eMid[1]) eM += p2; else if (k >= lim.eHigh[0] && k <= lim.eHigh[1]) eH += p2;
      }
      out.eLow[t] = eL; out.eMid[t] = eM; out.eHigh[t] = eH; out.eUp[t] = eU; out.tot[t] = eT;
      if (t > 0) {
        var a = 0, lo = 0, md = 0, hi = 0;
        for (k = 1; k < H2; k++) {
          var dd = cur[k] - prev[k]; if (dd <= 0) continue;
          a += dd;
          if (k >= lim.low[0] && k <= lim.low[1]) lo += dd;
          if (k >= lim.mid[0] && k <= lim.mid[1]) md += dd;
          if (k >= lim.high[0] && k <= lim.high[1]) hi += dd;
        }
        out.all[t] = a; out.low[t] = lo / (lim.low[1] - lim.low[0] + 1); out.mid[t] = md / (lim.mid[1] - lim.mid[0] + 1); out.high[t] = hi / (lim.high[1] - lim.high[0] + 1);
      }
      var sw = prev; prev = cur; cur = sw;
    }
    var t = 0, job = { out: out, done: false, part: 0 };
    job.run = function (ms) {
      var until = Date.now() + ms;
      while (t < F + MID) {
        if (t < F) frame(t);
        if (t - MID >= 0) analyse(t - MID);
        t++;
        if ((t & 63) === 0 && Date.now() > until) { job.part = t / (F + MID); return false; }
      }
      if (!job.done) { out.hats = hatOnsets(x, fs); if (cache) cache.set(mono, out); job.done = true; job.part = 1; }
      return true;
    };
    return job;
  }
  // Remake.prepare(mono, sr, onProgress(0..1), signal) -> Promise: does the heavy listening in small pieces
  // so the screen stays alive (a 4-minute song takes a few seconds); grid() and drums() are then instant.
  // signal (AbortSignal) cancels: the promise rejects with an Error named "AbortError".
  function prepare(mono, sr, onProgress, signal) {
    return new Promise(function (resolve, reject) {
      if (cache && cache.has(mono)) { if (onProgress) onProgress(1); return resolve(); }
      var job = bandsJob(mono, sr);
      (function step() {
        if (signal && signal.aborted) { var e = new Error("Stopped"); e.name = "AbortError"; return reject(e); }
        var done;
        try { done = job.run(40); } catch (err) { return reject(err); }
        if (onProgress) onProgress(job.part);
        if (done) { if (!cache) single = { mono: mono, out: job.out }; resolve(); } else setTimeout(step, 0);
      })();
    });
  }
  function interp(a, p) { var i = Math.floor(p), f = p - i; if (i < 0 || i + 1 >= a.length) return 0; return a[i] * (1 - f) + a[i + 1] * f; }
  function maxNear(a, p, r) { var v = 0, lo = Math.max(0, Math.round(p - r)), hi = Math.min(a.length - 1, Math.round(p + r)); for (var i = lo; i <= hi; i++) if (a[i] > v) v = a[i]; return v; }
  function pct(a, q) { var s = Array.prototype.slice.call(a).sort(function (x, y) { return x - y; }); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; }

  // beats over the whole song at this tempo (each beat settles on its own nearby hit), then the faster tempo
  // when the hits keep landing between the 16th steps (a song felt at half time)
  function grid(mono, sr, bpm) {
    var B = bands(mono, sr), fr = B.fr, F = B.F, on = new Float32Array(F);
    // beats sit on snares and on the hits as a whole; the lows count half (bass lines often push the off-beats)
    var tl = pct(B.low, .99) || 1e-9, tm = pct(B.mid, .99) || 1e-9, ta = pct(B.all, .99) || 1e-9;
    for (var f0 = 0; f0 < F; f0++) on[f0] = .5 * B.low[f0] / tl + B.mid[f0] / tm + .6 * B.all[f0] / ta;
    function track(tempo) {
      var Lb = fr * 60 / tempo, best = -1, phase = 0, ph, q;
      for (ph = 0; ph < Lb; ph += .5) { var s = 0; for (q = ph; q < F; q += Lb) s += interp(on, q); if (s > best) { best = s; phase = ph; } }
      var beats = [], pos = phase;
      while (pos < F - 1) {
        var lo = Math.max(0, Math.round(pos - Lb * .08)), hi = Math.min(F - 1, Math.round(pos + Lb * .08)), pk = pos, pv = 0;
        for (var z = lo; z <= hi; z++) if (on[z] > pv) { pv = on[z]; pk = z; }
        var at = pv > 0 ? pos * .5 + pk * .5 : pos; // follow drift gently
        beats.push(at); pos = at + Lb;
      }
      return { beats: beats, Lb: Lb };
    }
    // how well the hits sit on the 16th steps of a tempo (1 = all on them, .5 = no better than between them)
    function fit(T) {
      var on1 = 0, off1 = 0;
      for (var i = 0; i + 1 < T.beats.length; i++) {
        var d = (T.beats[i + 1] - T.beats[i]) / 4;
        for (var k = 0; k < 4; k++) { on1 += maxNear(B.all, T.beats[i] + k * d, 1); off1 += maxNear(B.all, T.beats[i] + (k + .5) * d, 1); }
      }
      return on1 / (on1 + off1 || 1);
    }
    var T = track(bpm);
    // energy on the 16th steps vs halfway between them
    var onStep = 0, offStep = 0;
    for (var i = 0; i + 1 < T.beats.length; i++) {
      var d = (T.beats[i + 1] - T.beats[i]) / 4;
      for (var k = 0; k < 4; k++) { onStep += maxNear(B.all, T.beats[i] + k * d, 1); offStep += maxNear(B.all, T.beats[i] + (k + .5) * d, 1); }
    }
    var hOn = 0, hOff = 0;
    for (i = 0; i + 1 < T.beats.length; i++) { var d2 = (T.beats[i + 1] - T.beats[i]) / 4; for (k = 0; k < 4; k++) { hOn += maxNear(B.high, T.beats[i] + k * d2, 1); hOff += maxNear(B.high, T.beats[i] + (k + .5) * d2, 1); } }
    // a slow reading (under 80) with hits or hats between the 16ths is a fast song heard at half speed
    if (bpm < 80 && (offStep > onStep * DOUBLE.all || hOff > hOn * DOUBLE.hat)) { bpm *= 2; T = track(bpm); }
    // a 3-against-2 misreading (a fast song read at 2/3 speed, or the reverse): when the hits sit badly
    // on the 16ths, try 3/2 and 2/3 of the tempo and keep one that fits clearly better
    var fit0 = fit(T);
    if (fit0 < KT.tempoPoor) [1.5, 2 / 3].forEach(function (m) {
      var b2 = bpm * m; if (b2 < 60 || b2 > 180) return;
      var T2 = track(b2), f2 = fit(T2);
      if (f2 > fit0 + KT.tempoFit) { bpm = b2; T = T2; fit0 = f2; }
    });
    // which beat is "1": kick (low) on 1, snare (mid) on 2 and 4
    var down = 0, dBest = -1e9;
    for (var b0 = 0; b0 < 4; b0++) {
      var sc = 0, n = 0;
      for (var bi = b0; bi + 3 < T.beats.length; bi += 4) {
        sc += maxNear(B.low, T.beats[bi], 1.5) - .5 * maxNear(B.mid, T.beats[bi], 1.5) + .5 * (maxNear(B.mid, T.beats[bi + 1], 1.5) + maxNear(B.mid, T.beats[bi + 3], 1.5));
        n++;
      }
      sc = n ? sc / n : -1e9;
      if (sc > dBest) { dBest = sc; down = b0; }
    }
    // a frame's flux belongs to the middle of its window: add that delay to get the time of the hit
    return { beats: T.beats.map(function (f) { return f / fr + B.lag; }), down: down, bpm: bpm };
  }

  // hi-hat hits at a fine time step (about 3 ms), so fast rolls (6 hits in 2 steps) come apart:
  // highs above 6.5 kHz, squared, smoothed; a hit is a jump in that level
  function hatOnsets(x, fs) {
    var w = Math.tan(Math.PI * Math.min(6500, fs * .45) / fs), q = Math.SQRT1_2, nrm = 1 / (1 + w / q + w * w);
    var b0 = nrm, b1 = -2 * nrm, a1 = 2 * (w * w - 1) * nrm, a2 = (1 - w / q + w * w) * nrm;
    var H = 64, M = Math.floor(x.length / H), env = new Float32Array(M), sm = 0, k = 1 - Math.exp(-1 / (fs * .004));
    var x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, u1 = 0, u2 = 0;
    for (var i = 0, m = 0; m < M; m++) {
      var top = 0;
      for (var j = 0; j < H; j++, i++) {
        var v = x[i], y = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y;
        var z = b0 * y + b1 * u1 + b0 * u2 - a1 * z1 - a2 * z2; u2 = u1; u1 = y; z2 = z1; z1 = z;
        sm += (z * z - sm) * k; if (sm > top) top = sm;
      }
      env[m] = Math.sqrt(top);
    }
    var fl = new Float32Array(M);
    for (m = 2; m < M; m++) fl[m] = Math.max(0, env[m] - Math.max(env[m - 1], env[m - 2]) * 1.02);
    var top99 = pct(fl, .998) || 1e-9, out = [], D = Math.round(.012 * fs / H), W = Math.round(.75 * fs / H), sum = new Float64Array(M + 1);
    for (m = 0; m < M; m++) sum[m + 1] = sum[m] + fl[m];
    for (m = 2; m < M - 2; m++) {
      var f = fl[m]; if (f < top99 * .06) continue;
      var lo = Math.max(0, m - W), hi = Math.min(M, m + W);
      if (f < (sum[hi] - sum[lo]) / (hi - lo) * 3) continue;
      var isMax = true; for (j = Math.max(0, m - D); j <= Math.min(M - 1, m + D); j++) if (fl[j] > f || (fl[j] === f && j < m)) { isMax = false; break; }
      if (isMax) out.push({ t: (m * H - H / 2) / fs, v: clamp(f / top99, 0, 1) });
    }
    return out;
  }

  // peaks of a band: local maxima above an adaptive threshold
  function peaks(a, fr, rel) {
    var F = a.length, top = pct(a, .995) || 1e-9, out = [], W = Math.round(fr * 1.5), acc = 0, sum = new Float64Array(F + 1);
    for (var i = 0; i < F; i++) sum[i + 1] = sum[i] + a[i];
    for (i = 2; i < F - 2; i++) {
      var v = a[i];
      if (!(v >= a[i - 1] && v >= a[i + 1] && v >= a[i - 2] && v >= a[i + 2])) continue;
      var lo = Math.max(0, i - W), hi = Math.min(F, i + W), local = (sum[hi] - sum[lo]) / (hi - lo);
      if (v > top * rel && v > local * 2) out.push({ f: i, v: clamp(v / top, 0, 1) });
    }
    return out;
  }

  function drums(mono, sr, g) {
    var B = bands(mono, sr), fr = B.fr;
    var beats = g.beats.map(function (s) { return (s - B.lag) * fr; }), nb = beats.length;
    if (nb < 5) return { bars: [] };
    var Lb = (beats[nb - 1] - beats[0]) / (nb - 1);
    // bar 0 starts on a "1"; a song that starts mid-bar gets a pickup bar before it
    var first = g.down > 0 ? g.down - 4 : 0;
    // frame -> step position (in steps from bar 0's start)
    function stepOf(f) {
      var i = 0; while (i + 1 < nb && beats[i + 1] <= f) i++;
      var b0 = beats[i], b1 = i + 1 < nb ? beats[i + 1] : b0 + Lb;
      return (i - first) * 4 + (f - b0) / (b1 - b0) * 4;
    }
    var nBars = Math.max(1, Math.ceil((nb - first) / 4));
    var bars = []; for (var b = 0; b < nBars; b++) bars.push({ kick: zeros(), snare: zeros(), hat: zeros(), roll: [] });
    function zeros() { var z = []; for (var i = 0; i < 16; i++) z.push(0); return z; }
    var sw = 0; // swing, in steps: how late the odd 16ths come
    function put(i, s, v, subs) {
      if (s < -.4) return;
      var bar, st, whole = Math.round(s - sw);
      if (!(whole % 2 && Math.abs(s - sw - whole) <= .2)) whole = Math.round(s);
      if (Math.abs(s - whole - (whole % 2 ? sw : 0)) <= .2 || !subs) {
        bar = Math.floor(whole / 16); st = whole - bar * 16;
        if (bar >= 0 && bar < nBars && v > bars[bar][i][st]) bars[bar][i][st] = Math.round(v * 100) / 100;
        return;
      }
      // between steps: snap to a half or a third of a step (rolls)
      var frac = s - Math.floor(s), cands = [.5, 1 / 3, 2 / 3], bestC = cands[0];
      cands.forEach(function (c) { if (Math.abs(frac - c) < Math.abs(frac - bestC)) bestC = c; });
      var pos = Math.floor(s) + bestC; bar = Math.floor(pos / 16);
      if (bar >= 0 && bar < nBars) bars[bar].roll.push({ s: Math.round((pos - bar * 16) * 1000) / 1000, i: i, v: Math.round(v * 100) / 100 });
    }
    // what each hit adds in the lows, mids and highs says what it is
    // every hit once (all bands)
    var hits = peaks(B.all, fr, .1).map(function (p) {
      function rise(E) {
        var pre = 0, n = 0, post = 0;
        for (var i = Math.max(0, p.f - 5); i < p.f - 1; i++) { pre += E[i]; n++; }
        pre = n ? pre / n : 0;
        for (i = p.f - 1; i <= Math.min(E.length - 1, p.f + 3); i++) if (E[i] > post) post = E[i];
        return Math.max(0, Math.sqrt(post) - Math.sqrt(pre));
      }
      function tail(E) { var pre = 0, n = 0, t = 0, m = 0; for (var i = Math.max(0, p.f - 5); i < p.f - 1; i++) { pre += E[i]; n++; } pre = n ? pre / n : 0; for (i = p.f + 2; i <= Math.min(E.length - 1, p.f + 4); i++) { t += E[i]; m++; } return Math.max(0, Math.sqrt(m ? t / m : 0) - Math.sqrt(pre)); }
      return { f: p.f, v: p.v, lo: rise(B.eLow), md: rise(B.eMid), hi: rise(B.eHigh), up: rise(B.eUp), hs: tail(B.eHigh), ms: tail(B.eMid) };
    });
    function scale(k, q) { var a = hits.map(function (h) { return h[k]; }).filter(function (v) { return v > 0; }); return pct(a, q || .9) || 1e-9; }
    // the snare's crack and ring are scaled by the loudest few, so a clicky kick doesn't count as one
    var sL = scale("lo"), sM = scale("md"), sH = scale("hi"), sU = scale("up", .98), sR = scale("ms", .98);
    // a song without drums: its hits are tiny next to how loud the song is, so they must not be scaled up
    var ref = Math.sqrt(pct(B.tot, .9)) || 1e-9;
    sL = Math.max(sL, ref * KT.floorLow); sH = Math.max(sH, ref * KT.floorHigh);
    // swing: how far the odd 16ths sit after their place, compared with the even ones
    var odd = [], even = [];
    hits.forEach(function (h) { h.s = stepOf(h.f); var w = Math.round(h.s), d = h.s - w; if (Math.abs(d) < .1) even.push(d); var o = h.s - (Math.floor(h.s) % 2 ? Math.floor(h.s) : Math.floor(h.s) - 1); if (o >= 1 - .05 && o < 1.4 && Math.floor(h.s) % 2) odd.push(o - 1); });
    if (odd.length >= 8) sw = clamp(pct(odd, .5) - (even.length ? pct(even, .5) : 0), 0, .35);
    if (sw < .04) sw = 0;
    // how much a plain kick rings in the mids in this song: a snare on a kick must ring clearly more
    var kickRing = pct(hits.filter(function (h) { return h.lo / sL > .6; }).map(function (h) { return h.ms / sR; }), .3) || 0;
    hits.forEach(function (h) {
      var lo = h.lo / sL, md = h.md / sM, hi = h.hi / sH, hs = h.hs / sH, ms = h.ms / sR;
      // a snare/clap has a bright crack (2.5-5.5 kHz) or more mids than hiss, and keeps ringing in the mids, or is mostly mids;
      // a kick's mid click dies at once, and a bass or chord note has little crack
      var up = h.up / sU, snare = (md > KT.snare && (up > KT.snareUp || md > hs * KT.snareVsHiss) && (ms > KT.snare || md > lo * KT.snareVsKick)) || (md > KT.snareSoft && md > lo * KT.snareVsKick && md > hi * KT.snareVsHat);
      var kick = lo - KT.kickVsSnare * ms > KT.kick;
      if (kick && snare && ms < kickRing + KT.snareOnKick) snare = false;
      // a hat keeps hissing in the highs; on a kick only that hiss counts, on a snare it must outlast the snare's own
      var hat = snare ? hs > ms * KT.hatOnSnare : kick ? hs > KT.hatOnKick : hi > KT.hat && hi > md;
      if (kick) put("kick", h.s, clamp(lo, .3, 1), false);
      if (snare) put("snare", h.s, clamp(md, .3, 1), true);
      if (hat) put("hat", h.s, clamp(snare || kick ? hs : hi, .2, 1), true);
    });
    // quiet hi-hats and fast rolls the coarse hits miss (only in a song that has hi-hats), from the fine hat track (not on top of another hit)
    var nHat = 0; bars.forEach(function (bar) { bar.hat.forEach(function (v) { if (v) nHat++; }); });
    if (nHat >= nBars * 2) B.hats.forEach(function (o) {
      var f = (o.t - B.lag) * fr, near = false;
      for (var i = 0; i < hits.length; i++) if (Math.abs(hits[i].f - f) < 1.6) { near = true; break; }
      if (!near) put("hat", stepOf(f), clamp(o.v, .2, 1), true);
    });
    // an empty bar after the last hit is past the song's end
    while (bars.length > 1 && isEmpty(bars[bars.length - 1])) bars.pop();
    function isEmpty(bar) { return !bar.roll.length && ["kick", "snare", "hat"].every(function (k) { return bar[k].every(function (v) { return !v; }); }); }
    return { bars: bars, swing: Math.round(sw * 100) / 100, t0: (beats[0] + first * Lb) / fr + B.lag, bpm: g.bpm };

  }

  var api = { prepare: prepare, grid: grid, drums: drums, _bands: bands, _kt: KT };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.Remake = api;
})();
