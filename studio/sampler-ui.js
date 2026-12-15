/* GESH STUDIO: the Sample card on the Beats tab. Import a sound, cut it, change it, measure it,
   make a beat in its spirit, or loop it inside a beat. Files never leave the phone. */
(function () {
  "use strict";
  var AT = window.AudioTools, AN = window.Analyze, BE = window.BeatEngine;
  // decoded sound takes ~10x a WAV's size in memory and far more for MP3/M4A: keep phones from running out
  var MAX_WAV = 60 * 1024 * 1024, MAX_PACKED = 20 * 1024 * 1024, MAX_HEAVY_SEC = 60;
  var CANT = "This phone can't open this file. Try MP3, WAV or M4A.";
  var $ = function (s) { return document.querySelector(s); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function copy(o) { var r = {}, k; for (k in o) r[k] = o[k]; return r; }

  var st = { name: "", blob: null, orig: null, out: null, peaks: null, edits: copy(AT.DEFAULT_EDITS), analysis: null, id: null,
             busy: false, inBeat: false, wantAnalyze: false, ctx: null, src: null, playing: false, startedAt: 0, token: 0 };

  // slider <-> edit value
  var FX = {
    pitch: [function (v) { return v; }, function (e) { return e; }, function (e) { return (e > 0 ? "+" : "") + e + " st"; }],
    speed: [function (v) { return v / 100; }, function (e) { return Math.round(e * 100); }, function (e) { return Math.round(e * 100) + "%"; }],
    stretch: [function (v) { return v / 100; }, function (e) { return Math.round(e * 100); }, function (e) { return Math.round(e * 100) + "%"; }],
    vol: [function (v) { return v / 100; }, function (e) { return Math.round(e * 100); }, function (e) { return Math.round(e * 100) + "%"; }],
    tone: [function (v) { return v / 100; }, function (e) { return Math.round(e * 100); }, function (e) { return e < 0 ? "darker " + Math.round(-e * 100) : e > 0 ? "thinner " + Math.round(e * 100) : "–"; }],
    low: [function (v) { return v; }, function (e) { return e; }, function (e) { return (e > 0 ? "+" : "") + e + " dB"; }],
    mid: [function (v) { return v; }, function (e) { return e; }, function (e) { return (e > 0 ? "+" : "") + e + " dB"; }],
    high: [function (v) { return v; }, function (e) { return e; }, function (e) { return (e > 0 ? "+" : "") + e + " dB"; }],
    reverb: [function (v) { return v / 100; }, function (e) { return Math.round(e * 100); }, function (e) { return Math.round(e * 100) + "%"; }],
    delay: [function (v) { return v / 100; }, function (e) { return Math.round(e * 100); }, function (e) { return Math.round(e * 100) + "%"; }]
  };

  function msg(t) { $("#smp-msg").textContent = t || ""; }
  function isPlain(e) { var d = AT.DEFAULT_EDITS; for (var k in d) if (k !== "loop" && e[k] !== d[k]) return false; return true; }

  // ---------- files ----------
  function pick(analyze) { st.wantAnalyze = analyze; var i = $("#file-audio"); i.value = ""; i.click(); }
  function onFile(file) {
    if (!file) return;
    stopPreview();
    var wav = /\.wav$/i.test(file.name) || /wav/i.test(file.type || "");
    if (file.size > (wav ? MAX_WAV : MAX_PACKED)) { msg("This file is too big (over " + (wav ? 60 : 20) + " MB). Use a shorter file."); return; }
    st.busy = true; msg("Opening " + file.name + "…");
    var analyze = st.wantAnalyze;
    readBytes(file).then(AT.decode).then(function (buf) {
      load(buf, { name: file.name, blob: file, edits: null, analysis: null, id: null });
      return rerender().then(function () { if (analyze) return analyze_(); });
    }, function () { st.busy = false; msg(CANT); });
  }
  function readBytes(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer();
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsArrayBuffer(blob); });
  }
  function load(buf, o) {
    st.orig = buf; st.name = o.name; st.blob = o.blob; st.id = o.id; st.analysis = o.analysis || null;
    st.edits = copy(AT.DEFAULT_EDITS); if (o.edits) for (var k in o.edits) if (k in st.edits) st.edits[k] = o.edits[k];
    st.peaks = AT.peaks(buf.getChannelData(0), 300);
    if (st.inBeat && window.GeshBeat) { GeshBeat.clearSample(); st.inBeat = false; }
    $("#sample-card").hidden = false; $("#smp-name").textContent = st.name;
    renderEdits(); renderReport(); renderButtons();
    requestAnimationFrame(draw);
  }

  // ---------- edits ----------
  function rerender() {
    // pitch and stretch rework every sample: on a long sound that needs too much memory on a phone
    var cutSec = (st.edits.end - st.edits.start) * st.orig.duration;
    if ((st.edits.pitch || st.edits.stretch !== 1) && cutSec > MAX_HEAVY_SEC) {
      st.edits.pitch = 0; st.edits.stretch = 1; renderEdits();
      msg("Pitch and Stretch work on sounds under 60 seconds: drag the orange lines to cut it first.");
      return Promise.resolve();
    }
    var my = ++st.token; st.busy = true; msg("Working…");
    var job = isPlain(st.edits) ? Promise.resolve(st.orig) : AT.render(st.orig, st.edits, st.analysis && st.analysis.bpm || (window.GeshBeat && GeshBeat.bpm()) || 90);
    return job.then(function (out) {
      if (my !== st.token) return;
      st.out = out; st.busy = false; msg("");
      $("#smp-len").textContent = (Math.round(out.duration * 10) / 10) + " s";
      if (st.playing) { stopPreview(); play(); }
      draw();
    }, function () { if (my !== st.token) return; st.busy = false; msg("Couldn't apply that change on this phone."); });
  }
  function renderEdits() {
    Object.keys(FX).forEach(function (k) { $("#e-" + k).value = FX[k][1](st.edits[k]); $("#v-" + k).textContent = FX[k][2](st.edits[k]); });
    $("#e-reverse").checked = !!st.edits.reverse; $("#smp-loop").checked = st.edits.loop !== false;
  }
  function renderButtons() {
    $("#smp-save").innerHTML = st.id && window.GeshBeat && GeshBeat.inLib(st.id) ? "&#9733; Saved" : "&#9734; Save sample";
    $("#smp-use").textContent = st.inBeat && GeshBeat.usingSample() ? "Remove from beat" : "Use in beat";
  }

  // ---------- waveform ----------
  function draw() {
    var c = $("#smp-wave"); if (!c || !st.peaks || $("#sample-card").hidden) return;
    var dpr = window.devicePixelRatio || 1, w = Math.max(10, Math.round(c.clientWidth * dpr)), h = Math.round(96 * dpr);
    if (c.width !== w) c.width = w; if (c.height !== h) c.height = h;
    var g = c.getContext("2d"), n = st.peaks.length, bw = w / n, e = st.edits;
    g.clearRect(0, 0, w, h);
    for (var i = 0; i < n; i++) {
      var f = i / n, inside = f >= e.start && f <= e.end, ph = Math.max(1, st.peaks[i] * h * .86);
      g.fillStyle = inside ? "#ff6a00" : "#3a3a42";
      g.fillRect(i * bw, (h - ph) / 2, Math.max(1, bw - dpr), ph);
    }
    g.fillStyle = "#ffffff";
    [e.start, e.end].forEach(function (f) { var x = Math.min(w - 3 * dpr, Math.max(0, f * w - dpr)); g.fillRect(x, 0, 3 * dpr, h); g.fillRect(x - 5 * dpr, 0, 13 * dpr, 8 * dpr); });
    if (st.playing && st.out) {
      var span = st.out.duration, t = (st.ctx.currentTime - st.startedAt) * (st.edits.speed || 1);
      var frac = (st.edits.loop ? t % span : Math.min(t, span)) / span; if (st.edits.reverse) frac = 1 - frac;
      var x = (e.start + frac * (e.end - e.start)) * w;
      g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(x, 0, 2 * dpr, h);
      requestAnimationFrame(draw);
    }
  }
  var drag = null;
  function fracAt(ev) { var r = $("#smp-wave").getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); }
  function down(ev) {
    if (!st.orig) return;
    var f = fracAt(ev); drag = Math.abs(f - st.edits.start) <= Math.abs(f - st.edits.end) ? "start" : "end";
    try { ev.target.setPointerCapture(ev.pointerId); } catch (e) {}
    move(ev); ev.preventDefault();
  }
  function move(ev) {
    if (!drag) return;
    var f = fracAt(ev), e = st.edits, minGap = Math.min(.5, .05 / Math.max(.05, st.orig.duration)); // at least 50 ms
    if (drag === "start") e.start = Math.min(f, e.end - minGap); else e.end = Math.max(f, e.start + minGap);
    e.start = Math.max(0, e.start); e.end = Math.min(1, e.end);
    $("#smp-len").textContent = (Math.round((e.end - e.start) * st.orig.duration * 10) / 10) + " s";
    draw();
  }
  function up() { if (!drag) return; drag = null; rerender(); }

  // ---------- listening ----------
  function ensureCtx() {
    if (!st.ctx) { var AC = window.AudioContext || window.webkitAudioContext; st.ctx = new AC(); }
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
    if (st.ctx.state !== "running") st.ctx.resume();
    return st.ctx;
  }
  function play() {
    if (!st.out || st.busy) return;
    if (window.GeshBeat) GeshBeat.stopBeat();
    var ctx = ensureCtx(), s = ctx.createBufferSource();
    s.buffer = st.out; s.loop = st.edits.loop !== false; s.connect(ctx.destination);
    s.onended = function () { if (st.src === s) { st.playing = false; st.src = null; renderPlay(); draw(); } };
    s.start(); st.src = s; st.playing = true; st.startedAt = ctx.currentTime;
    renderPlay(); requestAnimationFrame(draw);
  }
  function stopPreview() {
    if (st.src) { var s = st.src; st.src = null; try { s.stop(); } catch (e) {} }
    st.playing = false; renderPlay(); draw();
  }
  function renderPlay() {
    var b = $("#smp-play"); if (!b) return;
    b.classList.toggle("on", st.playing); b.innerHTML = st.playing ? "&#10074;&#10074;" : "&#9654;"; b.setAttribute("aria-label", st.playing ? "Pause" : "Play");
  }

  // ---------- analysis ----------
  function monoMiddle(buf, maxSec) {
    var n = buf.length, keep = Math.min(n, Math.round(maxSec * buf.sampleRate)), a = Math.floor((n - keep) / 2), o = new Float32Array(keep);
    for (var c = 0; c < buf.numberOfChannels; c++) { var d = buf.getChannelData(c); for (var i = 0; i < keep; i++) o[i] += d[a + i] / buf.numberOfChannels; }
    return o;
  }
  function analyze_() {
    if (!st.out) return Promise.resolve(null);
    st.busy = true; msg("Listening… (stays on this phone)");
    return new Promise(function (res) {
      setTimeout(function () {
        var a = null;
        try { a = AN.run(monoMiddle(st.out, 100), st.out.sampleRate); } catch (e) { a = null; }
        st.analysis = a; st.busy = false; msg(a ? "" : "Couldn't measure this sound.");
        renderReport();
        if (a && st.id) Samples.get(st.id).then(function (r) { if (r) { r.analysis = a; Samples.put(r); } }).catch(function () {});
        res(a);
      }, 30);
    });
  }
  function withAnalysis() { return st.analysis ? Promise.resolve(st.analysis) : analyze_(); }
  function mmss(t) { t = Math.round(t); return Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2); }
  function renderReport() {
    var box = $("#smp-report"), a = st.analysis; box.innerHTML = "";
    if (!a) return;
    function row(label, value, conf) {
      var r = el("div", "rrow"); r.appendChild(el("span", "", label));
      var v = el("span", "", value); if (conf != null) v.appendChild(el("span", "conf", typeof conf === "string" ? conf : AN.confWord(conf)));
      r.appendChild(v); box.appendChild(r);
    }
    if (!a.bpm) { box.appendChild(el("div", "rrow", a.guess.why[0] + " Try a longer part of the song (BPM needs a few bars).")); return; }
    row("Tempo", a.bpm + " BPM" + (a.bpmAlt ? " (or " + a.bpmAlt + ")" : ""), a.bpmConf);
    row("Key", a.key || "not clear", a.key ? a.keyConf : null);
    row("Time", a.meter || "–", a.meterConf);
    row("Groove", a.swing >= .08 ? "swung (" + Math.round(a.swing * 100) + "%)" : "straight", Math.min(a.bpmConf, .8));
    var ch = a.chords.slice(0, 8).filter(function (x, i, arr) { return i === 0 || x !== arr[i - 1]; });
    row("Chords (bar by bar)", ch.length && ch.some(function (x) { return x !== "?"; }) ? ch.join(" · ") : "not clear", "rough");
    row("Energy", a.energy.level, null);
    row("Bass", a.bass, null);
    row("Sound", a.bright < .3 ? "dark / soft" : a.bright > .6 ? "bright" : "balanced", null);
    if (a.sections.length > 1) row("Changes", a.sections.map(function (s) { return mmss(s.t) + " " + s.label; }).join(" · "), null);
    if (a.drums) {
      box.appendChild(el("div", "nm", "Where the hits land in one bar (16 steps):"));
      [["Kick", "kick"], ["Snare", "snare"], ["Hats", "hat"]].forEach(function (d) {
        var g = el("div", "grid16"); g.appendChild(el("span", "", d[0]));
        a.drums[d[1]].forEach(function (v) { var c = el("i"); c.style.opacity = Math.max(.06, v * v).toFixed(2); g.appendChild(c); });
        box.appendChild(g);
      });
    }
    var S = BE.STYLES[a.guess.style];
    row("Closest style here", (S ? S.label : "–") + " (" + a.guess.why.join(", ") + ")", "guess");
    box.appendChild(el("div", "nm", "Not measured: instruments, vocals, lyrics and the names of song parts (verse, hook). Numbers are measured from the sound; check them by ear."));
  }

  // ---------- into beats ----------
  function inspire() {
    withAnalysis().then(function (a) {
      if (!a || !a.bpm) { msg("Couldn't measure this sound well enough to make a beat from it."); return; }
      stopPreview(); st.inBeat = false; GeshBeat.inspired(a); renderButtons();
      $("#maker").scrollIntoView({ behavior: "smooth" });
    });
  }
  function barsFor(dur, bpm) {
    var raw = dur / (240 / bpm), best = 1;
    [1, 2, 4, 8].forEach(function (b) { if (Math.abs(Math.log(raw / b)) < Math.abs(Math.log(raw / best))) best = b; });
    return { bars: best, raw: raw };
  }
  function use() {
    if (st.inBeat && GeshBeat.usingSample()) { GeshBeat.clearSample(); st.inBeat = false; renderButtons(); msg(""); return; }
    withAnalysis().then(function (a) {
      var bpm = a && a.bpm ? GeshBeat.tempoFor(GeshBeat.style(), a) : GeshBeat.bpm(), fit = barsFor(st.out.duration, bpm);
      if (fit.raw > 12) { msg("This is long for a loop: drag the orange lines to keep a few bars, then try again."); return; }
      var k = GeshBeat.keyOf(a);
      stopPreview(); st.inBeat = true;
      GeshBeat.useSample({ buffer: st.out, bars: fit.bars, bpm: bpm, root: k.root, scale: k.scale, id: st.id, name: st.name });
      renderButtons();
      msg("In the beat: a " + fit.bars + "-bar loop at " + bpm + " BPM. Chords and Melody are off so they don't clash; tap them to turn them on.");
    });
  }

  // ---------- keep / share ----------
  function saveCurrent() {
    if (!st.out) return Promise.reject(new Error("nothing"));
    var a = st.analysis;
    return Samples.put({ id: st.id || undefined, name: st.name, blob: st.blob, edits: copy(st.edits), analysis: a, dur: st.out.duration }).then(function (id) {
      st.id = id; if (st.inBeat) GeshBeat.setSampleId(id);
      GeshBeat.addLib({ id: id, type: "sample", name: st.name, dur: st.out.duration, bpm: a && a.bpm || null, key: a && a.keyConf >= .4 ? a.key : null, t: Date.now() });
      renderButtons(); return id;
    });
  }
  function save() {
    var again = !!(st.id && GeshBeat.inLib(st.id));
    saveCurrent().then(function () { GeshBeat.toast(again ? "Sample updated" : "Sample saved"); }, function () { GeshBeat.toast("Couldn't save on this phone (storage full?)"); });
  }
  function slug(name) { return (name.replace(/\.[a-z0-9]+$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40)) || "sound"; }
  function exportSample() { if (st.out) GeshBeat.shareFile(BE.toWav(st.out), "gesh-sample-" + slug(st.name) + ".wav"); }

  // open a saved sample; with {use:true} it also goes into the beat
  function open(id, o) {
    o = o || {};
    stopPreview(); st.busy = true; msg("Opening…");
    return Samples.get(id).then(function (rec) {
      if (!rec || !rec.blob) throw new Error("gone");
      return readBytes(rec.blob).then(AT.decode).then(function (buf) {
        load(buf, { name: rec.name, blob: rec.blob, edits: rec.edits, analysis: rec.analysis, id: rec.id });
        return rerender();
      }).then(function () {
        if (o.use) {
          var bpm = GeshBeat.bpm(), bars = o.bars || barsFor(st.out.duration, bpm).bars;
          st.inBeat = true; GeshBeat.useSample({ buffer: st.out, bars: bars, id: st.id, name: st.name, keepBeat: !!o.keepBeat }); renderButtons();
        }
      });
    }).catch(function (e) { st.busy = false; msg(e && e.message === "gone" ? "This sample is no longer on this phone." : CANT); throw e; });
  }

  function init() {
    if (!$("#sample-card")) return;
    $("#act-import").onclick = function () { pick(false); };
    $("#act-analyze").onclick = function () { pick(true); };
    $("#file-audio").addEventListener("change", function () { onFile(this.files && this.files[0]); });
    var c = $("#smp-wave");
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    $("#smp-play").onclick = function () { if (st.playing) stopPreview(); else play(); };
    $("#smp-stop").onclick = stopPreview;
    $("#smp-loop").onchange = function () { st.edits.loop = this.checked; if (st.src) st.src.loop = this.checked; };
    Object.keys(FX).forEach(function (k) {
      var i = $("#e-" + k);
      i.addEventListener("input", function () { $("#v-" + k).textContent = FX[k][2](FX[k][0](parseFloat(i.value))); });
      i.addEventListener("change", function () { st.edits[k] = FX[k][0](parseFloat(i.value)); rerender(); });
    });
    $("#e-reverse").onchange = function () { st.edits.reverse = this.checked; rerender(); };
    $("#e-reset").onclick = function () { var loop = st.edits.loop; st.edits = copy(AT.DEFAULT_EDITS); st.edits.loop = loop; renderEdits(); rerender(); };
    $("#smp-analyze").onclick = function () { analyze_(); };
    $("#smp-inspire").onclick = inspire;
    $("#smp-use").onclick = use;
    $("#smp-save").onclick = save;
    $("#smp-export").onclick = exportSample;
    $("#smp-close").onclick = function () { stopPreview(); $("#sample-card").hidden = true; };
    window.addEventListener("resize", draw);
    document.addEventListener("visibilitychange", function () { if (document.hidden) stopPreview(); });
  }

  window.Sampler = { init: init, open: open, saveCurrent: saveCurrent, stopPreview: stopPreview, _state: function () { return st; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
