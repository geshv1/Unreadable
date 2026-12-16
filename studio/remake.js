/* GESH STUDIO: hearing a song so it can be rebuilt with real sounds ("Remake a song").
   Everything runs on the phone; nothing is uploaded.
   Remake.prepare(mono, sr, onProgress, signal) -> Promise   the heavy part, in small pieces, with progress and cancel
   Remake.grid(mono, sr, bpm)   -> {beats:[sec], down, bpm}   beat times over the whole song; beats[down] is a "1".
                                   bpm is a first guess (e.g. from Analyze); half, double, 2/3 and 3/2 misreadings are fixed here
   Remake.hear(mono, sr, onProgress, signal) -> Promise<[{s, d, n, a, bend}]>   notes heard (seconds, MIDI)
   Remake.notes(heard, grid, lowOnsets?, drums?) -> {bass:[{s, d, n, g?}], chords:[{s, d, ns}], lead:[{s, d, n}]}   in steps from bar 0
   Remake.sections(mono, sr, grid, bars) -> [{name, start, bars}]   loud/quiet parts
   Remake.build({grid, bpm, key, drums, notes, sections, style}) -> engine pattern, form "remake"
   Remake.hits(mono, sr, grid, drums) -> {kick?, snare?, hat?: AudioBuffer, at}   clean hits cut from the song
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
    hits.forEach(function (h) {
      h.s = stepOf(h.f);
      var w = Math.round(h.s); if (((w % 2) + 2) % 2 === 0 && Math.abs(h.s - w) < .1) even.push(h.s - w);
      var k = Math.round(h.s - .15); if (((k % 2) + 2) % 2 === 1 && h.s - k > -.1 && h.s - k < .45) odd.push(h.s - k);
    });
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

  // ---- notes (Spotify's Basic Pitch model, loaded only when needed; runs on the phone) ----
  var BP_SRC = "vendor/basic-pitch.js", BP_MODEL = "vendor/basic-pitch-model/model.json", bpLoad = null, bpModel = null;
  function loadBP() {
    if (bpLoad) return bpLoad;
    bpLoad = new Promise(function (resolve, reject) {
      if (window.BasicPitchLib) return resolve(window.BasicPitchLib);
      var sc = document.createElement("script"); sc.src = BP_SRC; sc.async = true;
      sc.onload = function () { window.BasicPitchLib ? resolve(window.BasicPitchLib) : reject(new Error("The note listener didn't start")); };
      sc.onerror = function () { reject(new Error("Couldn't load the note listener (it needs one download with internet, about 1.7 MB)")); };
      document.head.appendChild(sc);
    }).then(function (L) {
      // the phone's graphics chip when it can, else the normal processor
      return L.tf.setBackend("webgl").catch(function () { return false; }).then(function (ok) {
        if (!ok) return L.tf.setBackend("cpu");
      }).then(function () { return L.tf.ready(); }).then(function () { return L; });
    });
    bpLoad.catch(function () { bpLoad = null; });
    return bpLoad;
  }
  // the model wants 22050 Hz mono at full level. cut > 0 turns the lows down first (for chords and melody:
  // a loud bass otherwise drowns them out)
  function to22k(mono, sr, cut) {
    var len = Math.ceil(mono.length * 22050 / sr), OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var ctx = new OAC(1, len, 22050), buf = ctx.createBuffer(1, mono.length, sr), node;
    buf.getChannelData(0).set(mono);
    var src = ctx.createBufferSource(); src.buffer = buf; node = src;
    if (cut) { var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = cut; hp.Q.value = .5; src.connect(hp); node = hp; }
    node.connect(ctx.destination); src.start();
    return ctx.startRendering().then(function (r) {
      var x = r.getChannelData(0), pk = 0, i;
      for (i = 0; i < x.length; i++) { var a = x[i] < 0 ? -x[i] : x[i]; if (a > pk) pk = a; }
      if (pk > 1e-4) { var gn = .9 / pk; for (i = 0; i < x.length; i++) x[i] *= gn; }
      return x;
    });
  }
  function aborted() { var e = new Error("Stopped"); e.name = "AbortError"; return e; }
  // Remake.hear(mono, sr, onProgress(0..1), signal) -> Promise<[{s: sec, d: sec, n: midi, a: 0..1, bend: [semitones per frame]}]>
  function hear(mono, sr, onProgress, signal) {
    if (signal && signal.aborted) return Promise.reject(aborted());
    return loadBP().then(function (L) {
      if (!bpModel) bpModel = new L.BasicPitch(BP_MODEL);
      // one listen to the whole song (for the bass), one with the lows cut (for chords and melody)
      function listen(x, p0) {
        var frames = [], onsets = [], contours = [];
        return bpModel.evaluateModel(x, function (f, o, c) {
          for (var i = 0; i < f.length; i++) { frames.push(Float32Array.from(f[i])); onsets.push(Float32Array.from(o[i])); contours.push(Float32Array.from(c[i])); }
        }, function (p) {
          if (signal && signal.aborted) throw aborted();
          if (onProgress) onProgress(Math.min(.99, p0 + p / 2));
        }).then(function () {
          if (signal && signal.aborted) throw aborted();
          var ns = L.outputToNotesPoly(frames, onsets, NT.onset, NT.frame, NT.minLen, true, null, null, true, 11);
          return L.noteFramesToTime(L.addPitchBendsToNoteEvents(contours, ns));
        });
      }
      var low;
      return to22k(mono, sr, 0).then(function (x) { return listen(x, 0); }).then(function (a) {
        low = a.filter(function (q) { return q.pitchMidi < NT.bassTop; });
        return to22k(mono, sr, NT.lowCut);
      }).then(function (x) { return listen(x, .5); }).then(function (b) {
        if (onProgress) onProgress(1);
        return low.concat(b.filter(function (q) { return q.pitchMidi >= NT.bassTop; })).map(function (q) {
          return { s: q.startTimeSeconds, d: q.durationSeconds, n: q.pitchMidi, a: Math.round(q.amplitude * 100) / 100,
                   bend: (q.pitchBends || []).map(function (v) { return v / 3; }) };
        }).sort(function (p, q) { return p.s - q.s || p.n - q.n; });
      });
    });
  }
  var NT = { onset: .5, frame: .3, minLen: 5, lowCut: 300, bassTop: 52, bassLow: 24, fragment: 1.2, glideGap: 2, glideFrom: .35, glideTo: .9, together: .6, leadGap: 5, leadAlone: 5, leadOver: 3, regQ: .35, ghostLen: 2.5, chordShare: .2, chordMin: .5, lowBack: 1.2, lowRel: .05, withKick: .6, kickNext: 6 };

  // time (sec) -> step, counted from bar 0 of a grid (same bars as drums())
  function stepper(g) {
    var b = g.beats, nb = b.length, first = g.down > 0 ? g.down - 4 : 0, Lb = nb > 1 ? (b[nb - 1] - b[0]) / (nb - 1) : 60 / (g.bpm || 120);
    return function (t) {
      if (!nb) return t / Lb * 4;
      var i = 0; while (i + 1 < nb && b[i + 1] <= t) i++;
      var b0 = b[i], b1 = i + 1 < nb ? b[i + 1] : b0 + Lb;
      return (i - first) * 4 + (t - b0) / (b1 - b0) * 4;
    };
  }

  // Remake.notes(heard, grid) -> {bass:[{s, d, n, g?}], chords:[{s, d, ns:[midi]}], lead:[{s, d, n}]}  (s, d in steps from bar 0)
  // bass = the lowest line (below E3); lead = the top line that moves on its own; chords = what sounds in between,
  // summed per half bar into its main notes
  // low (optional): Remake.lowOnsets(...) times, to put each bass note where it really starts;
  // drums (optional): Remake.drums(...), for an 808 that plays with the kick
  function notes(heard, g, low, drums) {
    var st = stepper(g), out = { bass: [], chords: [], lead: [] };
    var lowS = (low || []).map(st);
    var N = heard.map(function (q) {
      var s0 = st(q.s), s1 = st(q.s + q.d);
      return { s: s0, e: Math.max(s1, s0 + .5), n: q.n, a: q.a, bend: q.bend || [] };
    }).filter(function (q) { return q.e > -.5; });
    // bass: below E3, one note at a time (the lowest wins when two start together)
    var B = N.filter(function (q) { return q.n < NT.bassTop && q.n >= NT.bassLow; }).sort(function (p, q) { return p.s - q.s || p.n - q.n; }), lastB = null;
    B.forEach(function (q) {
      // an 808 slide: the new pitch only "arrives" part way into the step where the slide starts
      var fr = q.s - Math.floor(q.s), slide = lastB && lastB.n !== q.n && fr >= NT.glideFrom && fr <= NT.glideTo && q.s - lastB.e < NT.glideGap;
      if (!slide && lowS.length) { // a plain note heard late: move it back to the low hit just before it
        var best = null;
        for (var k = 0; k < lowS.length; k++) { var dd = q.s - lowS[k]; if (dd >= -.25 && dd <= NT.lowBack && (best === null || dd < q.s - best)) best = lowS[k]; }
        if (best !== null) q.s = best;
      }
      var s0 = Math.max(0, slide ? Math.floor(q.s) : Math.round(q.s)), d = Math.max(1, Math.round(q.e - s0));
      if (lastB && q.n === lastB.n && lastB.e - lastB.r < NT.fragment && q.s - lastB.r < NT.fragment + .3) { // a short piece, then the same note: one note
        lastB.e = q.e; lastB.d = Math.max(1, Math.round(q.e - lastB.s)); return;
      }
      if (lastB && s0 <= lastB.s) { // starts with the note before: one note (the lowest; a slide mark stays)
        if (q.n < lastB.n && !lastB.g) lastB.n = q.n;
        lastB.e = Math.max(lastB.e, q.e); lastB.d = Math.max(lastB.d, Math.round(lastB.e - lastB.s)); return;
      }
      if (lastB && lastB.s + lastB.d > s0) lastB.d = Math.max(1, s0 - lastB.s);
      var ev = { s: s0, d: d, n: q.n };
      if (slide) ev.g = lastB.n;
      out.bass.push(ev);
      lastB = ev; Object.defineProperty(ev, "e", { value: q.e, writable: true, enumerable: false }); Object.defineProperty(ev, "r", { value: q.s });
    });
    // an 808 that plays with the kick (most of the heard bass notes sit on kicks): a kick with no bass note gets one,
    // with the pitch of the next bass note heard soon after (the model often hears a repeated 808 late or not at all)
    if (drums && drums.bars && out.bass.length >= 4) {
      var kicks = [];
      drums.bars.forEach(function (bar, bi) { bar.kick.forEach(function (v, k2) { if (v) kicks.push(bi * 16 + k2); }); });
      var onKick = out.bass.filter(function (e) { return kicks.some(function (k2) { return Math.abs(k2 - e.s) <= 1; }); }).length;
      if (kicks.length && onKick / out.bass.length >= NT.withKick) {
        var raw = B.slice().sort(function (p, q) { return p.s - q.s; }), add = [];
        kicks.forEach(function (k2) {
          if (out.bass.some(function (e) { return Math.abs(e.s - k2) <= 1; })) return;
          var next = raw.filter(function (q) { return q.s > k2 && q.s - k2 <= NT.kickNext; })[0];
          var prevE = out.bass.concat(add).filter(function (e) { return e.s < k2; }).sort(function (p, q) { return q.s - p.s; })[0];
          var n = next ? next.n : prevE && k2 - (prevE.s + prevE.d) <= 4 ? prevE.n : null;
          if (n != null) add.push({ s: k2, d: 1, n: n });
        });
        out.bass = out.bass.concat(add).sort(function (p, q) { return p.s - q.s; });
        // each note lasts until the next one (an 808 rings on)
        out.bass.forEach(function (e, i2) { var nx = out.bass[i2 + 1]; if (nx && e.s + e.d > nx.s) e.d = Math.max(1, nx.s - e.s); else if (nx && e.d < 2 && nx.s - e.s <= 4) e.d = nx.s - e.s; });
      }
    }
    // the rest: groups of notes that start together are chord hits; a lone note above the chords is the lead
    var R = N.filter(function (q) { return q.n >= NT.bassTop; });
    // a short, quieter note an octave (or octave + fifth) above a note that is sounding is its overtone, not a note
    R = R.filter(function (q) {
      if (q.e - q.s > NT.ghostLen) return true;
      return !R.some(function (p) { var dn = q.n - p.n; return p !== q && (dn === 12 || dn === 19 || dn === 24) && p.a >= q.a && p.s <= q.s + .5 && p.e >= q.e - .5; });
    }).sort(function (p, q) { return p.s - q.s || q.n - p.n; });
    var groups = [], i, j;
    for (i = 0; i < R.length; i = j) {
      j = i + 1; while (j < R.length && R[j].s - R[i].s < NT.together) j++;
      groups.push(R.slice(i, j).sort(function (p, q) { return q.n - p.n; })); // highest first
    }
    // the chord register: a low-middle point of what sounds (longer notes count more; the lead often holds long notes too)
    var wsum = 0, byN = R.slice().sort(function (p, q) { return p.n - q.n; }), tot = 0, regMid = 60;
    R.forEach(function (q) { tot += q.e - q.s; });
    for (i = 0; i < byN.length; i++) { wsum += byN[i].e - byN[i].s; if (wsum >= tot * NT.regQ) { regMid = byN[i].n; break; } }
    var L = [], C = [];
    groups.forEach(function (gr) {
      var top = gr[0], rest = gr.slice(1), lead = false, at = top.s + .25;
      // what else is sounding when it starts
      var under = R.filter(function (q) { return q !== top && gr.indexOf(q) < 0 && q.s <= at && q.e > at; }).map(function (q) { return q.n; });
      var hiUnder = Math.max.apply(null, under.concat(rest.map(function (q) { return q.n; })).concat([-1]));
      if (top.n > hiUnder) {
        if (rest.length >= 2) lead = top.n - rest[0].n >= NT.leadGap;          // on top of a chord hit: only when it stands clear
        else if (hiUnder < 0) lead = top.n >= regMid + NT.leadAlone;          // alone: only above the chords' register
        else lead = top.n - hiUnder >= NT.leadOver;                          // over held notes
      }
      if (lead) { L.push(top); C = C.concat(rest); } else C = C.concat(gr);
    });
    // lead: one note at a time
    var lastL = null;
    L.sort(function (p, q) { return p.s - q.s; }).forEach(function (q) {
      var s0 = Math.max(0, Math.round(q.s)), d = Math.max(1, Math.round(q.e - q.s));
      if (lastL && s0 <= lastL.s) { if (q.n > lastL.n) lastL.n = q.n; return; }
      if (lastL && lastL.s + lastL.d > s0) lastL.d = Math.max(1, s0 - lastL.s);
      lastL = { s: s0, d: d, n: q.n }; out.lead.push(lastL);
    });
    // chords: per half bar, the pitch classes that sound longest (and loudest) make the chord
    var end = 0; N.forEach(function (q) { if (q.e > end) end = q.e; });
    var prev = null;
    for (var w = 0; w < end; w += 8) {
      var wt = {}, pick = {};
      C.forEach(function (q) {
        var ov = Math.min(q.e, w + 8) - Math.max(q.s, w); if (ov <= 0) return;
        var pc = q.n % 12, v = ov * (.3 + q.a);
        wt[pc] = (wt[pc] || 0) + v;
        if (!pick[pc] || v > pick[pc].v) pick[pc] = { v: v, n: q.n };
      });
      var pcs = Object.keys(wt).map(Number).sort(function (p, q) { return wt[q] - wt[p]; });
      var top1 = pcs.length ? wt[pcs[0]] : 0;
      pcs = pcs.filter(function (pc) { return wt[pc] >= top1 * NT.chordShare && wt[pc] >= NT.chordMin; }).slice(0, 4);
      if (pcs.length < 2) { prev = null; continue; }
      var ns = pcs.map(function (pc) { return pick[pc].n; }).sort(function (p, q) { return p - q; });
      var key = ns.join(".");
      if (prev && prev.key === key && prev.ev.s + prev.ev.d === w) { prev.ev.d += 8; continue; }
      var ev = { s: w, d: 8, ns: ns }; out.chords.push(ev); prev = { key: key, ev: ev };
    }
    return out;
  }

  // times (sec) where something low starts (kicks, 808 and bass notes): the note model hears low notes a little late
  function lowOnsets(mono, sr) {
    var B = bands(mono, sr);
    return peaks(B.low, B.fr, NT.lowRel).map(function (p) { return p.f / B.fr + B.lag; });
  }

  // step (from bar 0) -> time (sec): the reverse of stepper()
  function timeOf(g) {
    var b = g.beats, nb = b.length, first = g.down > 0 ? g.down - 4 : 0, Lb = nb > 1 ? (b[nb - 1] - b[0]) / (nb - 1) : 60 / (g.bpm || 120);
    return function (st) {
      var beat = st / 4 + first, i = Math.floor(beat), f = beat - i;
      if (!nb) return beat * Lb;
      if (i < 0) return b[0] + beat * Lb;
      if (i >= nb - 1) return b[nb - 1] + (beat - (nb - 1)) * Lb;
      return b[i] + f * (b[i + 1] - b[i]);
    };
  }

  // Remake.sections(mono, sr, grid, bars) -> [{name, start (step), bars}], in 4-bar blocks. A song's level is often
  // squashed flat, so the parts are told apart by how full the mids are (a hook adds lines) and by the lows and level
  // (an intro, break or outro drops the drums or bass): the fuller blocks are "Hook", the others "Verse"
  function sections(mono, sr, g, bars) {
    var B = bands(mono, sr), tOf = timeOf(g), blocks = [], i;
    for (i = 0; i < bars; i += 4) {
      var a = Math.max(0, Math.floor((tOf(i * 16) - B.lag) * B.fr)), z = Math.min(B.F, Math.floor((tOf(Math.min(bars, i + 4) * 16) - B.lag) * B.fr));
      var m = function (k) { var e = 0; for (var f = a; f < z; f++) e += B[k][f]; return z > a ? 10 * Math.log10(e / (z - a) + 1e-12) : -120; };
      blocks.push({ tot: m("tot"), lo: m("eLow"), mid: m("eMid"), bars: Math.min(4, bars - i) });
    }
    if (!blocks.length) return [];
    function med(k) { var v = blocks.map(function (x) { return x[k]; }).sort(function (p, q) { return p - q; }); return v[Math.floor(v.length / 2)]; }
    var mTot = med("tot"), mLo = med("lo");
    blocks.forEach(function (x) { x.low = x.tot < mTot - SEC.drop || x.lo < mLo - SEC.drop; });
    // the full blocks split in two by mid level (largest gap), if the gap is clear; each side at least 8 bars,
    // so one odd block (a thinner last bar, a fill) doesn't become the split
    var full = blocks.filter(function (x) { return !x.low; }).map(function (x) { return x.mid; }).sort(function (p, q) { return p - q; }), cut = null, gap = 0;
    for (i = 2; i <= full.length - 2; i++) if (full[i] - full[i - 1] > gap) { gap = full[i] - full[i - 1]; cut = (full[i] + full[i - 1]) / 2; }
    if (gap < SEC.gap) cut = null;
    var out = [];
    blocks.forEach(function (x, j) {
      var name = x.low ? (j === 0 ? "Intro" : j === blocks.length - 1 ? "Outro" : "Break") : cut !== null && x.mid > cut ? "Hook" : "Verse";
      var last = out[out.length - 1];
      if (last && last.name === name) last.bars += x.bars; else out.push({ name: name, start: j * 64, bars: x.bars });
    });
    return out;
  }
  var SEC = { drop: 3, gap: .3 };

  // Remake.build({grid, bpm, key, drums, notes, sections, style}) -> a pattern for the beat engine (form "remake"):
  // every bar of the song, the heard drums, bass, chords and melody, to be played with real sounds
  function build(o) {
    var d = o.drums || { bars: [] }, nt = o.notes || {}, ev = [];
    var bars = Math.max(1, d.bars.length, Math.ceil(Math.max.apply(null, [0].concat(
      (nt.bass || []).concat(nt.lead || []).concat(nt.chords || []).map(function (q) { return q.s + 1; }))) / 16));
    d.bars.forEach(function (bar, bi) {
      ["kick", "snare", "hat"].forEach(function (k) { bar[k].forEach(function (v, st) { if (v > 0) ev.push({ s: bi * 16 + st, i: k, v: Math.round(clamp(v, .25, 1) * 100) / 100 }); }); });
      bar.roll.forEach(function (r) { ev.push({ s: bi * 16 + r.s, i: r.i, v: Math.round(clamp(r.v, .2, 1) * 90) / 100 }); });
    });
    (nt.bass || []).forEach(function (q) { var e = { s: q.s, i: "bass", v: .85, n: q.n, d: q.d }; if (q.g != null) e.g = q.g; ev.push(e); });
    (nt.chords || []).forEach(function (q) { ev.push({ s: q.s, i: "chord", v: .5, n: q.ns.slice(), d: q.d }); });
    (nt.lead || []).forEach(function (q) { ev.push({ s: q.s, i: "lead", v: .65, n: q.n, d: q.d }); });
    ev = ev.filter(function (e) { return e.s >= 0 && e.s < bars * 16; }).sort(function (p, q) { return p.s - q.s; });
    var bpm = Math.round((o.bpm || (o.grid && o.grid.bpm) || 120) * 10) / 10;
    var style = o.style || (bpm >= 125 ? "trap" : bpm >= 112 ? "house" : "boombap");
    var base = window.BeatEngine ? window.BeatEngine.generate({ style: style, mood: window.BeatEngine.STYLES[style].moods[0], seed: 1, form: "loop" }) : { fx: {} };
    var secs = o.sections && o.sections.length ? o.sections.map(function (x) { return { name: x.name, start: x.start, bars: x.bars }; }) : [{ name: "Song", start: 0, bars: bars }];
    var covered = secs.reduce(function (n, x) { return n + x.bars; }, 0);
    if (covered < bars) secs[secs.length - 1].bars += bars - covered; // notes that ring on after the last drum bar
    return {
      style: style, mood: base.mood, bpm: bpm, seed: 1, swing: d.swing || 0, fx: base.fx, events: ev, len: bars * 16,
      form: "remake", sections: secs, key: o.key || base.key, t0: d.t0 || 0
    };
  }

  // Remake.hits(mono, sr, grid, drums) -> {kick?, snare?, hat?: AudioBuffer, at: {kick: sec, ...}}: one clean hit of each
  // drum, cut out of the song (at = where it was taken)
  // (one where nothing else plays at the same step; it starts exactly at its attack and fades out)
  function hits(mono, sr, g, d) {
    var tOf = timeOf(g), out = { at: {} }, LEN = { kick: .4, snare: .3, hat: .12 }, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var W = Math.max(1, Math.round(sr * .001)); // 1 ms envelope steps
    function envAt(i) { var e = 0; for (var k = i; k < i + W && k < mono.length; k++) e = Math.max(e, Math.abs(mono[k])); return e; }
    ["kick", "snare", "hat"].forEach(function (k) {
      var cands = [];
      d.bars.forEach(function (bar, bi) {
        bar[k].forEach(function (v, st) {
          if (!v) return;
          var others = ["kick", "snare", "hat"].filter(function (o2) { return o2 !== k && bar[o2][st]; }).length;
          var next = 0; for (var q = st + 1; q < Math.min(16, st + 1 + LEN[k] / (60 / (g.bpm || 120) / 4)); q++) if (bar.kick[q] || bar.snare[q]) next++;
          var same = d.bars.filter(function (b2) { return b2[k][st]; }).length / d.bars.length; // the kick of the pattern, not a stray one
          cands.push({ st: bi * 16 + st, score: v - others * .6 - next * .3 + same * .5 - (bi === d.bars.length - 1 ? .5 : 0) });
        });
      });
      if (!cands.length) return;
      cands.sort(function (p, q) { return q.score - p.score; });
      var c = cands[0], sd = 60 / (g.bpm || 120) / 4, t = tOf(c.st) + (c.st % 2 ? (d.swing || 0) * sd : 0);
      var i0 = Math.max(0, Math.floor((t - .03) * sr)), i1 = Math.min(mono.length - 1, Math.floor((t + .03) * sr));
      // the attack: the biggest jump of the 1 ms envelope near the step
      var best = i0, bj = -1, prev = envAt(Math.max(0, i0 - 3 * W));
      for (var i = i0; i < i1; i += W) { var e = envAt(i), j = (e - prev) * (1 - .5 * Math.abs(i / sr - t) / .03); if (j > bj) { bj = j; best = i; } prev = Math.max(prev * .7, e * .6); }
      var start = Math.max(0, best - W), n = Math.min(mono.length - start, Math.floor(LEN[k] * sr));
      if (n < sr * .02) return;
      var buf = new OAC(1, n, sr).createBuffer(1, n, sr), ch = buf.getChannelData(0), fade = Math.floor(n * .3);
      for (i = 0; i < n; i++) ch[i] = mono[start + i] * (i > n - fade ? (n - i) / fade : 1);
      out[k] = buf; out.at[k] = start / sr;
    });
    return out;
  }

  var api = { prepare: prepare, hear: hear, notes: notes, lowOnsets: lowOnsets, sections: sections, build: build, hits: hits, grid: grid, drums: drums, _bands: bands, _kt: KT };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.Remake = api;
})();
