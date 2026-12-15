/* GESH STUDIO: sample editing. Pure maths on sample arrays (trim, reverse, time-stretch, pitch-shift) plus
   the phone's own audio engine for speed, volume, tone, EQ, reverb and delay. Everything stays on the phone.
   A sound is handled as `chans`: one Float32Array per channel. */
(function () {
  "use strict";

  var DEFAULT_EDITS = { start: 0, end: 1, reverse: false, pitch: 0, speed: 1, stretch: 1, vol: 1, tone: 0, low: 0, mid: 0, high: 0, reverb: 0, delay: 0, loop: true };

  function trim(chans, sr, start, end) {
    var n = chans[0].length, a = Math.max(0, Math.min(n, Math.round(start * n))), b = Math.max(a, Math.min(n, Math.round(end * n)));
    return chans.map(function (c) { return c.slice(a, b); });
  }
  function reverse(chans) { return chans.map(function (c) { var o = new Float32Array(c.length); for (var i = 0; i < c.length; i++) o[i] = c[c.length - 1 - i]; return o; }); }
  // read the sound `ratio` times faster (shorter, higher): plain linear interpolation
  function resample(chans, ratio) {
    return chans.map(function (c) {
      var n = Math.floor(c.length / ratio), o = new Float32Array(n);
      for (var i = 0; i < n; i++) { var p = i * ratio, j = Math.floor(p), f = p - j; o[i] = j + 1 < c.length ? c[j] * (1 - f) + c[j + 1] * f : c[j] || 0; }
      return o;
    });
  }
  function mono(src) {
    var chans = Array.isArray(src) ? src : toChans(src), n = chans[0].length, o = new Float32Array(n);
    for (var c = 0; c < chans.length; c++) for (var i = 0; i < n; i++) o[i] += chans[c][i] / chans.length;
    return o;
  }

  // WSOLA: cut the sound into overlapping pieces and lay them down closer together or further apart.
  // Each piece is moved a little so its waves line up with the last one, which keeps the pitch and avoids
  // phasey clicks. factor > 1 = longer (slower), pitch unchanged.
  function stretch(chans, sr, factor) {
    if (Math.abs(factor - 1) < 1e-3) return chans.map(function (c) { return c.slice(); });
    var N = Math.round(sr * .046 / 2) * 2, Hs = N / 2, Ha = Hs / factor, tol = Math.round(N / 8);
    var len = chans[0].length, outLen = Math.round(len * factor), m = mono(chans);
    var win = new Float32Array(N); for (var i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
    var out = chans.map(function () { return new Float32Array(outLen + N); }), norm = new Float32Array(outLen + N);
    function corr(a, b, step) { var s = 0; for (var k = 0; k < N; k += step) { if (a + k >= len || b + k >= len) break; s += m[a + k] * m[b + k]; } return s; }
    var prev = 0; // where the last piece came from
    for (var k = 0, o = 0; o < outLen; k++, o += Hs) {
      var nominal = Math.round(k * Ha), pos = nominal;
      if (k > 0) {
        var want = prev + Hs, bestD = 0, best = -Infinity, d;
        for (d = -tol; d <= tol; d += 4) { var p = nominal + d; if (p < 0 || p >= len) continue; var c = corr(want, p, 4); if (c > best) { best = c; bestD = d; } }
        var coarse = bestD;
        for (d = coarse - 3; d <= coarse + 3; d++) { p = nominal + d; if (p < 0 || p >= len) continue; c = corr(want, p, 2); if (c > best) { best = c; bestD = d; } }
        pos = Math.max(0, nominal + bestD);
      }
      for (i = 0; i < N; i++) {
        var src = pos + i; if (src >= len) break;
        for (var ch = 0; ch < chans.length; ch++) out[ch][o + i] += chans[ch][src] * win[i];
        norm[o + i] += win[i];
      }
      prev = pos;
    }
    return out.map(function (c) { var r = new Float32Array(outLen); for (var j = 0; j < outLen; j++) r[j] = norm[j] > 1e-3 ? c[j] / Math.max(norm[j], .5) : 0; return r; });
  }
  // higher or lower by semitones, same length: stretch, then read faster/slower
  function pitchShift(chans, sr, semis) {
    if (!semis) return chans.map(function (c) { return c.slice(); });
    var r = Math.pow(2, semis / 12), len = chans[0].length;
    var res = resample(stretch(chans, sr, r), r);
    return res.map(function (c) { if (c.length === len) return c; var o = new Float32Array(len); o.set(c.subarray(0, Math.min(len, c.length))); return o; });
  }
  // loudest point in each of n slices, 0..1 (for drawing the waveform)
  function peaks(m, n) {
    var out = [], step = m.length / n, mx = 1e-9;
    for (var i = 0; i < n; i++) { var a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step)), v = 0; for (var j = a; j < b && j < m.length; j++) { var x = Math.abs(m[j]); if (x > v) v = x; } out.push(v); if (v > mx) mx = v; }
    return out.map(function (v) { return v / mx; });
  }

  // ---------- browser: Web Audio ----------
  function OAC() { return window.OfflineAudioContext || window.webkitOfflineAudioContext; }
  function toChans(buf) { var o = []; for (var c = 0; c < buf.numberOfChannels; c++) o.push(new Float32Array(buf.getChannelData(c))); return o; }
  function fromChans(chans, sr) {
    var n = Math.max(1, chans[0].length), b;
    try { b = new AudioBuffer({ length: n, numberOfChannels: chans.length, sampleRate: sr }); }
    catch (e) { var C = OAC(); b = new C(chans.length, n, sr).createBuffer(chans.length, n, sr); }
    chans.forEach(function (c, i) { if (b.copyToChannel) b.copyToChannel(c, i); else b.getChannelData(i).set(c); });
    return b;
  }
  // file bytes -> AudioBuffer at 44.1 kHz (old Safari only has the callback form)
  function decode(arrayBuffer) {
    var C = OAC(), ctx = new C(2, 1, 44100);
    return new Promise(function (res, rej) {
      var p = ctx.decodeAudioData(arrayBuffer, res, function (e) { rej(e || new Error("decode")); });
      if (p && p.then) p.then(res, rej);
    });
  }
  function impulse(ctx, sec) {
    var n = Math.round(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate), s = 7;
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647 * 2 - 1) * Math.pow(1 - i / n, 3); } }
    return b;
  }
  function needsGraph(e) { return e.speed !== 1 || e.vol !== 1 || e.tone || e.low || e.mid || e.high || e.reverb || e.delay; }
  // apply all edits; returns a new AudioBuffer
  function render(buffer, edits, bpm) {
    var e = {}, k; for (k in DEFAULT_EDITS) e[k] = edits && edits[k] != null ? edits[k] : DEFAULT_EDITS[k];
    var sr = buffer.sampleRate, ch = trim(toChans(buffer), sr, e.start, e.end);
    if (e.reverse) ch = reverse(ch);
    if (e.stretch !== 1) ch = stretch(ch, sr, e.stretch);
    if (e.pitch) ch = pitchShift(ch, sr, e.pitch);
    var dry = fromChans(ch, sr);
    if (!needsGraph(e)) return Promise.resolve(dry);
    var tail = e.reverb || e.delay ? 2 : 0, C = OAC();
    var ctx = new C(Math.max(2, ch.length), Math.ceil((ch[0].length / e.speed + tail * sr) || 1), sr);
    var src = ctx.createBufferSource(); src.buffer = dry; src.playbackRate.value = e.speed;
    var gain = ctx.createGain(); gain.gain.value = e.vol;
    var node = src;
    function chain(n) { node.connect(n); node = n; }
    if (e.tone < 0) { var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 18000 * Math.pow(400 / 18000, -e.tone); chain(lp); }
    if (e.tone > 0) { var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 20 * Math.pow(100, e.tone); chain(hp); }
    [["lowshelf", 200, e.low], ["peaking", 1000, e.mid], ["highshelf", 5000, e.high]].forEach(function (b) {
      if (!b[2]) return; var f = ctx.createBiquadFilter(); f.type = b[0]; f.frequency.value = b[1]; f.gain.value = b[2]; if (b[0] === "peaking") f.Q.value = .8; chain(f);
    });
    chain(gain);
    gain.connect(ctx.destination);
    if (e.reverb) { var cv = ctx.createConvolver(), rg = ctx.createGain(); cv.buffer = impulse(ctx, 1.8); rg.gain.value = e.reverb * .5; gain.connect(cv); cv.connect(rg); rg.connect(ctx.destination); }
    if (e.delay) {
      var dl = ctx.createDelay(2), fb = ctx.createGain(), dg = ctx.createGain();
      dl.delayTime.value = Math.min(1.9, 60 / (bpm || 90) * .75); fb.gain.value = .35; dg.gain.value = e.delay * .6;
      gain.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dg); dg.connect(ctx.destination);
    }
    src.start(0);
    var p = ctx.startRendering();
    if (!p || !p.then) p = new Promise(function (res) { ctx.oncomplete = function (ev) { res(ev.renderedBuffer); }; });
    return p;
  }

  var api = { DEFAULT_EDITS: DEFAULT_EDITS, trim: trim, reverse: reverse, stretch: stretch, resample: resample, pitchShift: pitchShift,
              peaks: peaks, mono: mono, toChans: toChans, fromChans: fromChans, decode: decode, render: render };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.AudioTools = api;
})();
