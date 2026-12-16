/* GESH STUDIO: the Remake card on the Beats tab. Hears a song file the user has (drums, 808/bass, chords, melody,
   song parts) and rebuilds its beat with real sounds; or, with no file, builds an 8-bar loop from an AI guess of the
   song's recipe. The song never leaves the phone. Never called an exact copy: the card says what was heard. */
(function () {
  "use strict";
  var BE = window.BeatEngine, RM = window.Remake, AN = window.Analyze, AT = window.AudioTools;
  var MAX_WAV = 60 * 1024 * 1024, MAX_PACKED = 20 * 1024 * 1024, SR = 22050;
  var PARTS = [["drums", "Drums"], ["bass", "808 / Bass"], ["chords", "Chords"], ["melody", "Melody"]];
  var $ = function (s) { return document.querySelector(s); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function toast(m) { if (window.GeshBeat) GeshBeat.toast(m); }

  var st = { name: "", mono: null, sr: SR, a: null, g: null, d: null, heard: null, low: null, notesErr: false,
             R: null, P: null, hits: null, ai: false, recipe: null, own: false, kit: null, inst: "piano", sounds: null,
             player: null, mutes: {}, fx2: {}, job: null, id: null, busy: false };

  function msg(t) { $("#rm-msg").textContent = t || ""; }
  function progress(p, text) {
    $("#rm-progress").hidden = p == null;
    if (p == null) return;
    $("#rm-bar").value = Math.max(0, Math.min(1, p));
    if (text) $("#rm-step").textContent = text + " " + Math.round(p * 100) + "%";
  }
  function showCard(title) {
    $("#remake-card").hidden = false; $("#rm-name-form").hidden = false;
    $("#rm-title").textContent = title;
  }

  // ---------- from a song file ----------
  function pick() { $("#rm-name-form").hidden = false; renderName(); var i = $("#file-remake"); i.value = ""; i.click(); }
  function readBytes(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer();
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsArrayBuffer(blob); });
  }
  // one channel at 22.05 kHz: a 4-minute song is ~21 MB in memory instead of ~85 MB
  function toMono(buf) {
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var n = Math.max(1, Math.ceil(buf.duration * SR)), ctx = new OAC(1, n, SR), src = ctx.createBufferSource();
    src.buffer = buf; src.connect(ctx.destination); src.start(0);
    return new Promise(function (res, rej) {
      ctx.oncomplete = function (e) { res(e.renderedBuffer); };
      var p = ctx.startRendering(); if (p && p.then) p.then(res, rej);
    }).then(function (b) { return new Float32Array(b.getChannelData(0)); });
  }
  function onFile(file) {
    if (!file) return;
    var wav = /\.wav$/i.test(file.name) || /wav/i.test(file.type || "");
    if (file.size > (wav ? MAX_WAV : MAX_PACKED)) { showCard(file.name); $("#rm-body").hidden = true; msg("This file is too big (over " + (wav ? 60 : 20) + " MB). Use a shorter file."); return; }
    stop(); reset(); st.name = file.name.replace(/\.[a-z0-9]+$/i, "");
    showCard(st.name); $("#rm-body").hidden = true; msg("");
    var sig = st.job = { aborted: false };
    st.busy = true; progress(0, "Opening the song…");
    readBytes(file).then(AT.decode).then(function (buf) {
      if (sig.aborted) throw abortErr();
      return toMono(buf);
    }, function () { throw new Error("cant-open"); }).then(function (mono) {
      st.mono = mono; st.sr = SR;
      return RM.prepare(mono, SR, function (p) { progress(p * .25, "Listening for the drums…"); }, sig);
    }).then(function () {
      st.a = AN.run(st.mono, SR);
      st.g = RM.grid(st.mono, SR, st.a.bpm);
      st.d = RM.drums(st.mono, SR, st.g);
      st.low = RM.lowOnsets(st.mono, SR);
      progress(.25, "Listening for 808, chords and melody…");
      return RM.hear(st.mono, SR, function (p) { progress(.25 + p * .75, "Listening for 808, chords and melody…"); }, sig).then(function (h) { st.heard = h; }, function (e) {
        if (e && e.name === "AbortError") throw e;
        st.heard = null; st.notesErr = true; // drums still work without the listening model
      });
    }).then(function () {
      if (sig !== st.job) return;
      st.busy = false; progress(null);
      st.hits = RM.hits(st.mono, SR, st.g, st.d);
      rebuild(); $("#rm-body").hidden = false; renderAll();
    }).catch(function (e) {
      if (sig !== st.job) return;
      st.busy = false; progress(null); $("#rm-body").hidden = true;
      msg(e && e.name === "AbortError" ? "Stopped. Pick the song again to start over."
        : e && e.message === "cant-open" ? "This phone can't open this file. Try MP3, WAV or M4A."
        : "Couldn't listen to this song on this phone. Try a shorter file.");
    });
  }
  function abortErr() { var e = new Error("Stopped"); e.name = "AbortError"; return e; }
  function cancel() { if (st.job) st.job.aborted = true; }
  function reset() {
    st.mono = st.a = st.g = st.d = st.heard = st.low = st.R = st.P = st.hits = st.recipe = null;
    st.notesErr = false; st.ai = false; st.own = false; st.id = null; st.mutes = {}; st.fx2 = {};
  }
  function rebuild() {
    var notes = st.heard ? RM.notes(st.heard, st.g, st.low, st.d) : { bass: [], chords: [], lead: [] };
    var secs = RM.sections(st.mono, SR, st.g, st.d.bars.length);
    st.R = RM.build({ grid: st.g, bpm: st.g.bpm, key: st.a && st.a.key, drums: st.d, notes: notes, sections: secs });
    applySounds();
  }

  // ---------- fixes: the beat grid moved by half a beat, or the tempo doubled/halved ----------
  function regrid(g) {
    if (!st.mono) return;
    var was = st.player && st.player.playing;
    st.g = g; st.d = RM.drums(st.mono, SR, g); st.hits = RM.hits(st.mono, SR, g, st.d);
    rebuild(); renderAll();
    if (was) play();
  }
  function fixHalf() {
    var b = st.g.beats, half = 60 / st.g.bpm / 2;
    regrid({ beats: b.map(function (t, i) { return i + 1 < b.length ? (t + b[i + 1]) / 2 : t + half; }), down: st.g.down, bpm: st.g.bpm });
  }
  function fixDouble() {
    if (st.g.bpm * 2 > 200) { toast("That would be over 200 BPM"); return; }
    var b = st.g.beats, out = [];
    b.forEach(function (t, i) { out.push(t); if (i + 1 < b.length) out.push((t + b[i + 1]) / 2); });
    regrid({ beats: out, down: st.g.down * 2, bpm: st.g.bpm * 2 });
  }
  function fixHalve() {
    if (st.g.bpm / 2 < 50) { toast("That would be under 50 BPM"); return; }
    var start = st.g.down % 2;
    regrid({ beats: st.g.beats.filter(function (t, i) { return i % 2 === start; }), down: (st.g.down - start) / 2, bpm: st.g.bpm / 2 });
  }

  // ---------- by name: the AI's guess of the song's recipe -> 8-bar loop ----------
  function byName(text) {
    var note = $("#rm-name-note"); text = String(text || "").trim();
    if (!text) return;
    if (!aiReady()) { renderName(); return; }
    note.textContent = "Asking the AI about “" + text + "”…";
    $("#btn-rm-name").disabled = true;
    AI.remakeRecipe(text).then(function (rec) {
      $("#btn-rm-name").disabled = false; note.textContent = "";
      stop(); cancel(); reset();
      st.name = text; st.ai = true; st.recipe = rec;
      st.R = fromRecipe(rec); applySounds();
      showCard(text); msg(""); progress(null); $("#rm-body").hidden = false; renderAll(); play();
    }, function (e) {
      $("#btn-rm-name").disabled = false;
      note.textContent = e && e.kind === "parse" ? "The AI couldn't make a beat recipe for that song. Try “artist – title”, or import the song file."
        : "Couldn't reach the AI. Check the internet and your free key in Settings.";
    });
  }
  function fromRecipe(rec) {
    var bars = [], i, r;
    for (i = 0; i < 8; i++) bars.push({ kick: rec.kick.map(function (v) { return v ? .9 : 0; }), snare: rec.snare.map(function (v) { return v ? .85 : 0; }),
                                        hat: rec.hat.map(function (v) { return v ? .45 : 0; }), roll: [] });
    var notes = { bass: [], chords: [], lead: [] };
    for (r = 0; r < 4; r++) {
      rec.bass.forEach(function (q) { notes.bass.push({ s: q.s + r * 32, n: q.n, d: q.d }); });
      rec.chords.forEach(function (q) { notes.chords.push({ s: q.s + r * 32, ns: q.notes.slice(), d: q.d }); });
    }
    return RM.build({ bpm: rec.bpm, key: rec.key, drums: { bars: bars, swing: 0, t0: 0, bpm: rec.bpm }, notes: notes, sections: [{ name: "Loop", start: 0, bars: 8 }] });
  }
  function aiReady() { return !!(window.GeshBeat && GeshBeat.aiReady && GeshBeat.aiReady()); }
  function renderName() {
    var why = window.GeshBeat && GeshBeat.aiWhyNot ? GeshBeat.aiWhyNot() : "";
    $("#btn-rm-name").disabled = !!why;
    $("#rm-name-note").textContent = why ? "Remake by name: " + why : "";
  }

  // ---------- sounds: a kit + instrument, or the drums cut from the song ----------
  function loadSounds() {
    var k = st.kit, i = st.inst, note = $("#rm-sound-note");
    return Sounds.load(k, i).then(function (S) {
      if (st.kit !== k || st.inst !== i) return;
      st.sounds = S; note.textContent = ""; applySounds();
    }, function () {
      if (st.kit !== k || st.inst !== i) return;
      st.sounds = null; applySounds();
      note.textContent = navigator.onLine === false ? "Real sounds need one download with internet (about 2.5 MB). Playing the made-in-phone sounds for now."
        : "Couldn't load the real sounds. Playing the made-in-phone sounds for now.";
    });
  }
  function soundsNow() {
    var S = st.sounds;
    if (!(st.own && st.hits && (st.hits.kick || st.hits.snare || st.hits.hat))) return S;
    var out = { kit: "song", inst: S ? S.inst : null, drums: {}, b808: S ? S.b808 : null, zones: S ? S.zones : [] }, k;
    if (S) for (k in S.drums) out.drums[k] = S.drums[k];
    ["kick", "snare", "hat"].forEach(function (k2) { if (st.hits[k2]) out.drums[k2] = st.hits[k2]; });
    return out;
  }
  function applySounds() {
    if (!st.R) return;
    st.P = BE.withSounds(st.R, soundsNow()); st.P.fx2 = Object.assign({}, st.fx2);
    if (st.player && st.player.playing) st.player.setPattern(st.P);
  }

  // ---------- play, parts, save, export ----------
  function getPlayer() {
    if (!st.player) {
      st.player = new BE.Player();
      st.player.onSection = function (name) { setTimeout(function () { $("#rm-section").textContent = st.player.playing ? name : ""; }, 100); };
    }
    PARTS.forEach(function (p) { st.player.mutes[p[0]] = !!st.mutes[p[0]]; });
    return st.player;
  }
  function play() {
    if (!st.P) return;
    if (window.GeshBeat) GeshBeat.stopBeat();
    if (window.Sampler && Sampler.stopPreview) Sampler.stopPreview();
    var p = getPlayer(); p.play(st.P); renderPlay();
  }
  function playPause() { if (st.player && st.player.playing) { st.player.pause(); renderPlay(); } else play(); }
  function stop() { if (st.player) st.player.stop(); $("#rm-section").textContent = ""; renderPlay(); }
  function mixFor() { var m = {}; PARTS.forEach(function (p) { m[p[0]] = st.mutes[p[0]] ? true : 1; }); m.perc = true; return m; }
  function pcm(buf) { return buf ? { sr: buf.sampleRate, data: new Float32Array(buf.getChannelData(0)) } : null; }
  function unpcm(o) {
    if (!o || !o.data) return null;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, b = new OAC(1, o.data.length, o.sr).createBuffer(1, o.data.length, o.sr);
    b.getChannelData(0).set(o.data); return b;
  }
  function save() {
    if (!st.R) return;
    if (st.id && GeshBeat.inLib(st.id)) { toast("Already saved"); return; }
    var id = st.id || uid(), h = st.hits || {};
    Samples.put({ id: "remake:" + id, name: st.name, remake: true, pattern: st.R, ai: st.ai, note: st.recipe ? st.recipe.note : "",
                  mutes: st.mutes, fx2: st.fx2, kit: st.kit, inst: st.inst, own: st.own, hits: { kick: pcm(h.kick), snare: pcm(h.snare), hat: pcm(h.hat) } }).then(function () {
      st.id = id;
      GeshBeat.addLib({ id: id, type: "remake", name: st.name, bpm: st.R.bpm, key: st.R.key, bars: st.R.len / 16, ai: st.ai, t: Date.now() });
      toast("Remake saved"); renderButtons();
    }, function () { toast("Couldn't save on this phone"); });
  }
  function open(id) {
    return Samples.get("remake:" + id).then(function (rec) {
      if (!rec || !rec.pattern) { toast("This remake was deleted"); return; }
      stop(); cancel(); reset();
      st.id = id; st.name = rec.name; st.R = rec.pattern; st.ai = !!rec.ai; st.recipe = rec.ai ? { note: rec.note || "", fx: [] } : null;
      st.mutes = rec.mutes || {}; st.fx2 = rec.fx2 || {}; st.kit = rec.kit || st.kit; st.inst = rec.inst || st.inst; st.own = !!rec.own;
      var h = rec.hits || {}; st.hits = { kick: unpcm(h.kick), snare: unpcm(h.snare), hat: unpcm(h.hat) };
      showCard(st.name); msg(""); progress(null); $("#rm-body").hidden = false;
      applySounds(); renderAll(); loadSounds(); play();
    });
  }
  function exportWav() {
    if (!st.P) return;
    var btn = $("#rm-wav"); btn.disabled = true; btn.textContent = "Making file…";
    var name = "gesh-remake-" + (st.name.replace(/[^a-z0-9Ѐ-ӿ]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "song") + "-" + Math.round(st.R.bpm) + "bpm.wav";
    BE.renderWav(st.P, mixFor(), 1).then(function (res) {
      btn.disabled = false; btn.textContent = "Export audio"; GeshBeat.shareFile(res.blob, name);
    }).catch(function () { btn.disabled = false; btn.textContent = "Export audio"; toast("Couldn't make the file"); });
  }
  function close() { stop(); cancel(); reset(); progress(null); $("#remake-card").hidden = true; }

  // ---------- drawing ----------
  function renderPlay() {
    var on = !!(st.player && st.player.playing), b = $("#rm-play");
    b.classList.toggle("on", on); b.innerHTML = on ? "&#10074;&#10074;" : "&#9654;"; b.setAttribute("aria-label", on ? "Pause" : "Play");
  }
  function row(box, a, b) { var r = el("div", "rrow"); r.appendChild(el("span", "", a)); r.appendChild(el("span", "", b)); box.appendChild(r); }
  function renderHeard() {
    var box = $("#rm-heard"), R = st.R; box.innerHTML = "";
    if (!R) return;
    var ev = R.events, count = function (f) { return ev.filter(f).length; }, bars = R.len / 16;
    if (st.ai) {
      box.appendChild(el("div", "ai-guess", "AI guess from the name “" + st.name + "”"));
      box.appendChild(el("div", "nm", "Not heard from the song: the AI wrote a rough recipe from what it knows, so it can be far off. For a closer remake, import the song file." +
        (st.recipe && st.recipe.note ? " AI: " + st.recipe.note : "")));
      row(box, "Tempo", Math.round(R.bpm) + " BPM"); row(box, "Key", R.key || "–"); row(box, "Length", bars + " bars (loop)");
      if (st.recipe && st.recipe.fx && st.recipe.fx.length) row(box, "Effects named", st.recipe.fx.join(", "));
      return;
    }
    row(box, "Tempo", Math.round(R.bpm * 10) / 10 + " BPM"); row(box, "Key", R.key || "–"); row(box, "Length", bars + " bars");
    row(box, "Drums", count(function (e) { return e.i === "kick"; }) + " kicks · " + count(function (e) { return e.i === "snare"; }) + " snares · " +
      count(function (e) { return e.i === "hat"; }) + " hats");
    var bass = ev.filter(function (e) { return e.i === "bass"; });
    row(box, "808 / bass", st.notesErr ? "not heard" : bass.length + " notes" + (bass.some(function (e) { return e.g != null; }) ? " · " + count(function (e) { return e.g != null; }) + " slides" : ""));
    row(box, "Chords", st.notesErr ? "not heard" : count(function (e) { return e.i === "chord"; }) + " changes");
    row(box, "Melody", st.notesErr ? "not heard" : count(function (e) { return e.i === "lead"; }) + " notes");
    row(box, "Parts", R.sections.map(function (x) { return x.name + " " + x.bars; }).join(" · "));
    box.appendChild(el("div", "nm", "A remake from what the app heard: close to the song, not an exact copy. Quiet or busy parts can be missed, and rim clicks can be heard as snares." +
      (st.notesErr ? " Notes couldn't be heard: listening for notes needs one download with internet (about 1 MB). Drums only for now." : "") +
      (st.mono ? " If the beat feels off, try the fixes below." : "")));
  }
  function renderParts() {
    var box = $("#rm-parts"); box.innerHTML = "";
    PARTS.forEach(function (p) {
      var b = el("button", "opt " + (st.mutes[p[0]] ? "off" : "on"), p[1]); b.type = "button";
      b.onclick = function () { st.mutes[p[0]] = !st.mutes[p[0]]; if (st.player) st.player.setMute(p[0], st.mutes[p[0]]); renderParts(); };
      box.appendChild(b);
    });
  }
  function renderFx2() {
    var box = $("#rm-fx2"); box.innerHTML = "";
    BE.FX2_LABELS.forEach(function (f) {
      var b = el("button", "opt" + (st.fx2[f[0]] ? " on" : ""), f[1]); b.type = "button"; b.dataset.fx = f[0];
      b.setAttribute("aria-pressed", st.fx2[f[0]] ? "true" : "false");
      b.onclick = function () { st.fx2[f[0]] = !st.fx2[f[0]]; applySounds(); renderFx2(); };
      box.appendChild(b);
    });
  }
  function renderSoundControls() {
    document.querySelectorAll("#rm-kit button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.kit === st.kit ? "true" : "false"); });
    $("#rm-inst").value = st.inst;
    var canOwn = !!(st.hits && (st.hits.kick || st.hits.snare || st.hits.hat));
    $("#rm-own-row").hidden = !canOwn; $("#rm-own").checked = st.own && canOwn;
  }
  function renderButtons() {
    $("#rm-fixes").hidden = !st.mono;
    $("#rm-save").innerHTML = st.id && GeshBeat.inLib(st.id) ? "&#9733; Saved" : "&#9734; Save remake";
  }
  function renderAll() { renderHeard(); renderParts(); renderFx2(); renderSoundControls(); renderButtons(); renderPlay(); }

  // ---------- wiring ----------
  function init() {
    var gb = window.GeshBeat && GeshBeat.sounds ? GeshBeat.sounds() : null;
    st.kit = gb && gb.kit && gb.kit !== "synth" ? gb.kit : "808";
    $("#act-remake").onclick = pick;
    $("#file-remake").onchange = function () { onFile(this.files && this.files[0]); };
    $("#rm-cancel").onclick = cancel;
    $("#rm-close").onclick = close;
    $("#rm-play").onclick = playPause;
    $("#rm-stop").onclick = stop;
    $("#rm-half").onclick = fixHalf; $("#rm-x2").onclick = fixDouble; $("#rm-d2").onclick = fixHalve;
    $("#rm-save").onclick = save; $("#rm-wav").onclick = exportWav;
    $("#rm-own").onchange = function () { st.own = this.checked; applySounds(); };
    document.querySelectorAll("#rm-kit button").forEach(function (b) { b.onclick = function () { st.kit = b.dataset.kit; renderSoundControls(); loadSounds(); }; });
    $("#rm-inst").onchange = function () { st.inst = this.value; loadSounds(); };
    $("#rm-name-form").onsubmit = function (e) { e.preventDefault(); byName($("#rm-name").value); };
    window.addEventListener("online", renderName); window.addEventListener("offline", renderName);
    renderName(); loadSounds();
  }
  window.RemakeUI = {
    open: open, stop: stop, renderName: renderName,
    _state: function () { return { playing: !!(st.player && st.player.playing), pattern: st.P, hits: st.hits, own: st.own, ai: st.ai, bpm: st.R && st.R.bpm, busy: st.busy }; }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
