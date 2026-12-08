/* Player: turns an episode config into frames. One call per frame: V.renderFrame(i). */
(function () {
  const V = window.V;

  V.load = function (ep) {
    let t = 0;
    ep.scenes.forEach((s) => { s.start = t; s.end = t + s.dur; t = s.end; });
    ep.duration = t;
    ep.cuts = ep.scenes.slice(1).map((s) => ({ t: +s.start.toFixed(3), scene: s.id }));
    // resolve scene-relative sound cues to absolute seconds (+ one whoosh per cut)
    const byId = Object.fromEntries(ep.scenes.map((s) => [s.id, s]));
    ep.sfxResolved = (ep.sfx || []).map((c) => {
      if (!byId[c.scene]) throw new Error('sfx cue for unknown scene ' + c.scene);
      return Object.assign({}, c, { t: +(byId[c.scene].start + c.at / (byId[c.scene].speed || 1)).toFixed(4) });
    });
    if (ep.sfxCut) for (const c of ep.cuts) ep.sfxResolved.push({ id: ep.sfxCut.id, gain: ep.sfxCut.gain, t: +(c.t + ep.sfxCut.offset).toFixed(4), note: 'cut -> ' + c.scene });
    ep.sfxResolved.sort((a, b) => a.t - b.t);
    // CONTROL meter track: { reactive: [[scene, at, value], ...], steady: [...] } -> absolute [t, value]
    if (ep.control) {
      ep.controlResolved = {};
      for (const k of Object.keys(ep.control)) ep.controlResolved[k] = ep.control[k].map(([s, at, v]) => [byId[s].start + at / (byId[s].speed || 1), v]);
    }
    V.ep = ep;
    return ep;
  };

  // Standard helpers for actions
  V.R = (o = {}) => Object.assign({ kind: 'reactive', x: V.POS.reactive, face: 1, pose: V.POSES.guard }, o);
  V.St = (o = {}) => Object.assign({ kind: 'steady', x: V.POS.steady, face: -1, pose: V.POSES.guard }, o);
  V.X = (o = {}) => Object.assign({ kind: 'other', x: 540, face: 1, pose: V.POSES.stand }, o);

  function sceneAt(t) {
    const sc = V.ep.scenes;
    for (const s of sc) if (t < s.end - 1e-9) return s;
    return sc[sc.length - 1];
  }

  // ── temporal pose smoothing (episode.smooth = sigma seconds): every numeric field of every figure (pose joints, x, y,
  //    gestures, expressions) is averaged over a short gaussian window of the action's own timeline, so keyframed
  //    poses ease in and out with natural follow-through instead of snapping. The centre sample keeps everything else.
  let dissolveCanvas = null;
  const SMOOTH_SKIP = new Set(['face', 'kind', 'expr', 'depth', 'outfit', 'mouth', 'blink', 'speak']);
  function avgInto(c, samples, w) {
    for (const k of Object.keys(c)) {
      if (SMOOTH_SKIP.has(k)) continue;
      const v = c[k];
      if (typeof v === 'number') {
        let s = 0, ws = 0; for (let j = 0; j < samples.length; j++) { const x = samples[j] && samples[j][k]; if (typeof x === 'number' && isFinite(x)) { s += x * w[j]; ws += w[j]; } }
        if (ws > 0) c[k] = s / ws;
      } else if (Array.isArray(v) && v.length && typeof v[0] === 'number') {
        const o = v.slice(); for (let e = 0; e < v.length; e++) { let s = 0, ws = 0; for (let j = 0; j < samples.length; j++) { const a = samples[j] && samples[j][k]; if (Array.isArray(a) && typeof a[e] === 'number') { s += a[e] * w[j]; ws += w[j]; } } if (ws > 0) o[e] = s / ws; }
        c[k] = o;
      } else if (v && typeof v === 'object' && !Array.isArray(v) && typeof v !== 'function') {
        const o = Object.assign({}, v); avgInto(o, samples.map((x) => x && x[k]), w); c[k] = o;
      }
    }
  }
  function smoothed(act, tl, sc, ep) {
    const st = act(tl, sc, ep) || {};
    const sig = sc.smooth != null ? sc.smooth : ep.smooth;
    if (!sig || !st.figs || !st.figs.length) return st;
    const offs = [-2, -1.33, -0.67, 0.67, 1.33, 2].map((m) => m * sig), w = [1, ...offs.map((o) => Math.exp(-0.5 * (o / sig) ** 2))];
    const others = offs.map((o) => (act(Math.max(0, tl + o), sc, ep) || {}).figs || []);
    st.figs = st.figs.map((f, n) => {
      if (f.sharp) return f;
      const c = Object.assign({}, f), samples = [f, ...others.map((fs) => fs[n])];
      if (samples.some((x) => x && x.kind !== f.kind)) return f;
      avgInto(c, samples, w); return c;
    });
    return st;
  }

  V.renderFrame = function (i, g, opts = {}) {
    const ep = V.ep;
    g = g || V.ctx;
    const t = i / ep.fps;
    const sc = opts.scene || sceneAt(t);
    const tl = t - sc.start;
    if (sc.split && !opts.sub) return renderSplit(i, g, sc, t, tl, opts);
    const act = V.actions[sc.action];
    if (!act) throw new Error('Unknown action ' + sc.action);
    // scene.speed > 1 plays the scene's choreography faster (dur is the real, shortened length)
    const st = smoothed(act, tl * (sc.speed || 1), sc, ep);
    const figs = st.figs || [];
    const back = figs.filter((f) => f.depth === 'back');
    const main = figs.filter((f) => f.depth !== 'back');

    g.save();
    { const c = ep.canvas; if (c) { const k = c.s || 1; g.setTransform(k, 0, 0, k, c.w / 2 - (c.cx || 540) * k, c.h / 2 - (c.cy || 960) * k); } else g.setTransform(1, 0, 0, 1, 0, 0); }
    g.globalAlpha = 1; g.filter = 'none';
    if (ep.canvas) { g.fillStyle = V.COL.bg; g.fillRect(-1200, -1200, V.W + 2400, V.H + 2400); }
    V.drawBackground(g, t);

    // world layer gets a slow camera push-in per scene (like the original)
    const push = 1 + 0.025 * V.ease.inOut(V.clamp(tl / sc.dur));
    const shake = st.shake || 0;
    g.save();
    // camera zoom (episode.zoom < 1 = zoomed out), pivot on the floor line so the floor stays put
    // scene.zoom: number or [from, to] animated over the scene (slow push-in / pull-out)
    // scene.cam = { zoom, x, y, ease }: each a number or [from, to] animated over the scene (pan in world px)
    const cam = sc.cam || {};
    const zs = cam.zoom != null ? cam.zoom : sc.zoom != null ? sc.zoom : ep.zoom || 1;
    const cu = (V.ease[cam.ease || sc.zoomEase || 'inOut'])(V.clamp(tl / sc.dur));
    const anim = (v) => (Array.isArray(v) ? V.lerp(v[0], v[1], cu) : v || 0);
    let z = anim(zs), px = anim(cam.x), py = anim(cam.y);
    if (st.cam) { z *= st.cam.z || 1; px += st.cam.x || 0; py += st.cam.y || 0; }
    // episode.cutPunch = a: every hard cut lands with a snap — the new shot starts a% tighter and settles (dramatic cut, not a plain change)
    if (ep.cutPunch && sc.start > 0 && !sc.noPunch) z *= 1 + ep.cutPunch * Math.exp(-Math.max(0, tl) / 0.13);   // per-frame camera beats from the action (punch-ins, whips)
    V.cam = { z, px, py };
    if (st.cam && st.cam.r) { g.translate(540, 945); g.rotate(st.cam.r); g.translate(-540, -945); }   // camera roll (dutch angle)
    g.translate(540, V.FLOOR); g.scale(z, z); g.translate(-540 - px, -V.FLOOR - py);
    g.translate(540 + V.hash(i, 3) * shake, 1180 + V.hash(i, 4) * shake); g.scale(push, push); g.translate(-540, -1180);
    (V.sets[sc.set] || V.sets.stage)(g, t);
    V.drawFloor(g);
    if (st.back) st.back(g);
    for (const f of main) if (f.kind === 'reactive' || f.kind === 'steady') V.drawBeam(g, f.kind, f.beamX != null ? f.beamX : f.x, t, V.POS[f.kind], f.beam == null ? 1 : f.beam, f.beamW || 1, f.beamWarm || 0);
    for (const f of back) V.drawFigure(g, f);
    if (st.mid) st.mid(g);
    V.drawReflections(g, main);
    for (const f of main) V.drawFigure(g, f);
    if (st.front) st.front(g);
    g.restore();

    if (st.fg) st.fg(g);                       // foreground layer (screen space): blurred figures close to the lens
    if (sc.grade || ep.grade) drawGrade(g, sc.grade || ep.grade, tl, sc.dur);   // ep.grade = the whole video's look (scene.grade overrides)
    // labels: scene setting wins (true/false), otherwise the episode setting
    if (ep.panel) V.drawPanel(g, ep.panel);
    if (!opts.sub && (sc.labels != null ? sc.labels : ep.labels !== false)) V.drawLabels(g, z, px, sc.labels === 'reactive' || sc.labels === 'steady' ? sc.labels : null, ep.labelY, ep.labelNames);
    if (opts.sub) { g.restore(); return { t, scene: sc.id }; }
    if (ep.vignette) drawVignette(g, ep.vignette);
    if (ep.grain && !opts.noGrain) drawGrain(g, ep.grain, Math.floor(i));
    // CONTROL meters above each character (screen space, follow the camera)
    if (ep.controlResolved && sc.meters !== false) {
      const sx = (wx) => 540 + (wx - V.cam.px - 540) * V.cam.z;
      const ma = sc.meters === 'fade' ? 1 - V.clamp(tl / 0.3) : 1;
      g.save(); g.globalAlpha = ma;
      for (const [k, col] of [['reactive', 'red'], ['steady', 'white']]) {
        const m = V.meterAt(t, ep.controlResolved[k]);
        V.meter(g, sx(V.POS[k]), ep.meterY || 800, m.v, col, m.flash, m.up);
      }
      g.restore();
    }
    if (ep.narration) V.drawNarration(g, t); else if (sc.headline || sc.top) V.drawText(g, sc, tl, sc.start > 0);   // a scene with no text draws none
    if (ep.captions && !sc.noCaption) V.drawCaptions(g, t);   // scene-authored caption cards (instant line pop + spoken-word highlights)
    if (st.overlay) st.overlay(g);
    drawTransition(g, t);
    if (ep.cutFlash && sc.start > 0 && !sc.noPunch && tl < 0.1) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(255,255,255,${(ep.cutFlash * (1 - tl / 0.1)).toFixed(3)})`; g.fillRect(0, 560, V.W, 770); g.restore(); }
    // scene.dissolve = d: the outgoing shot keeps playing and dissolves (with a slight push) into this one over d seconds
    if (sc.dissolve && !opts.scene && tl < sc.dissolve) {
      const k = V.ep.scenes.indexOf(sc), prev = V.ep.scenes[k - 1];
      if (prev) {
        if (!dissolveCanvas) dissolveCanvas = V.makeCanvas(V.W, V.H);
        const dg = dissolveCanvas.getContext('2d'); dg.setTransform(1, 0, 0, 1, 0, 0); dg.clearRect(0, 0, V.W, V.H);
        V.renderFrame(i, dg, { scene: prev, noGrain: true });
        const u = V.ease.inOut(V.clamp(tl / sc.dissolve)), sc2 = 1 + 0.035 * u;
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - u;
        g.translate(540, 945); g.scale(sc2, sc2); g.translate(-540, -945); g.drawImage(dissolveCanvas, 0, 0); g.restore();
      }
    }
    // opening fade from black (episode.fadeIn seconds) and closing fade to black (episode.fadeOut)
    if (ep.fadeIn && t < ep.fadeIn) { g.fillStyle = `rgba(0,0,0,${(1 - V.ease.inOut(t / ep.fadeIn)).toFixed(3)})`; g.fillRect(-1200, -1200, V.W + 2400, V.H + 2400); }
    if (ep.fadeOut && t > ep.duration - ep.fadeOut) { g.fillStyle = `rgba(0,0,0,${V.ease.inOut(V.clamp((t - (ep.duration - ep.fadeOut)) / ep.fadeOut)).toFixed(3)})`; g.fillRect(-1200, -1200, V.W + 2400, V.H + 2400); }
    if (V.debug) drawSafe(g);
    g.restore();
    return { t, scene: sc.id };
  };

  // ── SPLIT COMPARISON (scene.split = { top, bottom, sets: [[until, set], ...], zoom }): two stacked stages.
  //    Each panel is a full render of its own sub-action (own set, beam, dust, floor, reflection) at a smaller camera zoom,
  //    cropped around its floor and faded softly into black at its top and bottom edges. The scene's own action draws the shared header (overlay).
  const PANELS = [['top', 430, 1020, 910], ['bottom', 1030, 1620, 1510]];
  let splitSrc = null, splitPan = null;
  function renderSplit(i, g, sc, t, tl, opts) {
    const ep = V.ep, sp = sc.split;
    if (!splitSrc) { splitSrc = V.makeCanvas(V.W, V.H); splitPan = V.makeCanvas(V.W, 1100); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, V.W, V.H);
    const set = (sp.sets || [[99, sc.set]]).find(([u]) => tl < u)[1];
    for (const [key, y0, y1, fy] of (sp.panels || PANELS)) {
      const sub = Object.assign({}, sc, { split: null, action: sp[key], set, cam: { zoom: sp.zoom || 0.7 }, panel: key, smooth: sc.smooth });
      const sg = splitSrc.getContext('2d'); sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, V.W, V.H);
      V.renderFrame(i, sg, { scene: sub, sub: true, noGrain: true });
      const h = y1 - y0, sy = V.FLOOR - (fy - y0), pg = splitPan.getContext('2d');
      pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalCompositeOperation = 'source-over'; pg.clearRect(0, 0, V.W, 1100);
      pg.drawImage(splitSrc, 0, sy, V.W, h, 0, 0, V.W, h);
      if (sp.full) {   // ONE FULL-SCREEN COMPOSITION: edge-to-edge wide panels, hard inner edges at a thin gap, outer edges melt into the frame
        const fe = sp.full.feather || 140;
        pg.globalCompositeOperation = 'destination-in';
        const mv = pg.createLinearGradient(0, 0, 0, h), top = y0 <= 0, bot = y1 >= V.H;
        mv.addColorStop(0, top ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)'); mv.addColorStop(top ? fe / h : 0.001, 'rgba(0,0,0,1)');
        mv.addColorStop(bot ? 1 - fe / h : 0.999, 'rgba(0,0,0,1)'); mv.addColorStop(1, bot ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
        pg.fillStyle = mv; pg.fillRect(0, 0, V.W, h); pg.globalCompositeOperation = 'source-over';
        g.drawImage(splitPan, 0, 0, V.W, h, 0, y0, V.W, h);
        continue;
      }
      if (sp.soft) {   // CENTRALISED, NO BOX: the panel melts into the black negative space with feathered edges on all four sides
        const { x0 = 150, x1 = 930, fx = 90, fy = 70 } = sp.soft;
        pg.globalCompositeOperation = 'destination-in';
        const mh = pg.createLinearGradient(x0, 0, x1, 0), a = fx / (x1 - x0);
        mh.addColorStop(0, 'rgba(0,0,0,0)'); mh.addColorStop(a, 'rgba(0,0,0,1)'); mh.addColorStop(1 - a, 'rgba(0,0,0,1)'); mh.addColorStop(1, 'rgba(0,0,0,0)');
        pg.fillStyle = mh; pg.fillRect(0, 0, V.W, h);
        const mv = pg.createLinearGradient(0, 0, 0, h), b = fy / h;
        mv.addColorStop(0, 'rgba(0,0,0,0)'); mv.addColorStop(b, 'rgba(0,0,0,1)'); mv.addColorStop(1 - b, 'rgba(0,0,0,1)'); mv.addColorStop(1, 'rgba(0,0,0,0)');
        pg.fillStyle = mv; pg.fillRect(0, 0, V.W, h); pg.globalCompositeOperation = 'source-over';
        g.drawImage(splitPan, 0, 0, V.W, h, 0, y0, V.W, h);
        continue;
      }
      if (sp.card) {   // clean framed card: hard rounded edges + a hairline border, no soft fades
        const M = sp.card.margin || 24, R = sp.card.radius || 30;
        g.save(); V.roundRect(g, M, y0, V.W - 2 * M, h, R); g.clip(); g.drawImage(splitPan, 0, 0, V.W, h, 0, y0, V.W, h); g.restore();
        g.save(); g.strokeStyle = sp.card.border || 'rgba(255,255,255,0.10)'; g.lineWidth = 2; V.roundRect(g, M, y0, V.W - 2 * M, h, R); g.stroke(); g.restore();
        continue;
      }
      const m = pg.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.1, 'rgba(0,0,0,1)'); m.addColorStop(0.9, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
      pg.globalCompositeOperation = 'destination-in'; pg.fillStyle = m; pg.fillRect(0, 0, V.W, h); pg.globalCompositeOperation = 'source-over';
      g.drawImage(splitPan, 0, 0, V.W, h, 0, y0, V.W, h);
    }
    if (sp.full && sp.sepY) { g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(0, sp.sepY - 1, V.W, 2); }
    if (!sp.card && !sp.soft && !sp.full) { g.fillStyle = '#2a2c34'; g.fillRect(120, sp.sepY || 1025, V.W - 240, 2); }
    const act = V.actions[sc.action], st = act ? act(tl, sc, ep) || {} : {};
    if (ep.vignette) drawVignette(g, ep.vignette);
    if (st.overlay) st.overlay(g);
    drawTransition(g, t);
    if (ep.fadeOut && t > ep.duration - ep.fadeOut) { g.fillStyle = `rgba(0,0,0,${V.ease.inOut(V.clamp((t - (ep.duration - ep.fadeOut)) / ep.fadeOut)).toFixed(3)})`; g.fillRect(0, 0, V.W, V.H); }
    g.restore();
    return { t, scene: sc.id };
  }

  // Cut transitions. type 'fade': quick dip to black (fade out `pre`, fade in `post`). type 'swipe': red band.
  function drawTransition(g, t) {
    const tr = V.ep.transition || { pre: 0.16, post: 0.08 };
    if (tr.type === 'cut' && !V.ep.scenes.some((s) => s.fadeIn || s.fadeOut)) return;   // hard cuts only
    if (tr.type === 'fade' || tr.type === 'cut') {   // with type 'cut', only scenes that ask for a fade (fadeIn/fadeOut) get one
      for (const c of V.ep.cuts) {
        const k = V.ep.scenes.findIndex((s) => s.id === c.scene);
        if (V.ep.scenes[k].cut === 'hard' || V.ep.scenes[k].dissolve || (V.ep.transition.type === 'cut' && !V.ep.scenes[k].fadeIn && !V.ep.scenes[k].fadeOut && !(V.ep.scenes[k - 1] || {}).fadeOut)) continue;   // scene.cut = 'hard': straight cut; dissolves are drawn in renderFrame
        const pre = V.ep.scenes[k - 1].fadeOut || tr.pre, post = V.ep.scenes[k].fadeIn || tr.post, hold = V.ep.scenes[k].blackHold || 0;
        const d = t - c.t;
        // scene.blackHold: a beat of pure black between the dip out and the dip in
        const a = d < 0 ? 1 + d / pre : d < hold ? 1 : 1 - (d - hold) / post;
        if (a > 0 && d > -pre && d < hold + post) { g.fillStyle = `rgba(0,0,0,${V.ease.inOut(V.clamp(a)).toFixed(3)})`; g.fillRect(-1200, -1200, V.W + 2400, V.H + 2400); }
      }
      return;
    }
    for (const c of V.ep.cuts) {
      const u = (t - (c.t - tr.pre)) / (tr.pre + tr.post);
      if (u >= 0 && u <= 1) {
        const x = V.lerp(V.W + 420, -420, V.ease.inOut(u));
        g.save(); g.translate(x, 960); g.rotate(-0.22);
        g.fillStyle = 'rgba(224,52,74,0.92)'; g.fillRect(-150, -1300, 300, 2600);
        g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(150, -1300, 16, 2600); g.fillRect(-190, -1300, 8, 2600);
        g.restore();
      }
      const f = t - c.t;
      if (!tr.noFlash && f >= 0 && f < 0.1) { g.fillStyle = `rgba(255,255,255,${0.22 * (1 - f / 0.1)})`; g.fillRect(-1200, -1200, V.W + 2400, V.H + 2400); }
    }
  }

  // ── HQ path (episode.hq = { motionBlur: N sub-frames, shutter: 0..1 of a frame, bloom: 0..1 }):
  //    true temporal motion blur (N renders averaged), then a bright-pass bloom, then grain once.
  let acc = null, sub = null, bl1 = null, bl2 = null;
  V.renderFrameHQ = function (i) {
    const ep = V.ep, hq = ep.hq, g = V.ctx;
    if (!hq) return V.renderFrame(i);
    const N = Math.max(1, hq.motionBlur || 1), sh = hq.shutter == null ? 0.5 : hq.shutter;
    if (!sub) { sub = V.makeCanvas(g.canvas.width, g.canvas.height); bl1 = V.makeCanvas(270, 480); bl2 = V.makeCanvas(135, 240); }
    let info;
    if (N === 1) info = V.renderFrame(i, g, { noGrain: true });
    else for (let k = 0; k < N; k++) {
      const sc = sub.getContext('2d'); info = V.renderFrame(i + ((k + 0.5) / N - 0.5) * sh, sc, { noGrain: true });
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 / (k + 1); g.drawImage(sub, 0, 0); g.restore();
    }
    if (hq.bloom) {
      for (const [c, f, a] of [[bl1, 'brightness(0.7) contrast(3.2) blur(4px)', hq.bloom], [bl2, 'brightness(0.75) contrast(2.8) blur(5px)', hq.bloom * 0.8]]) {
        const x = c.getContext('2d'); x.filter = 'none'; x.clearRect(0, 0, c.width, c.height); x.filter = f; x.drawImage(g.canvas, 0, 0, c.width, c.height); x.filter = 'none';
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, g.canvas.width, g.canvas.height); g.restore();
      }
    }
    if (ep.grain) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); drawGrain(g, ep.grain, Math.floor(i)); g.restore(); }
    return info;
  };

  // Black edges: radial falloff from the centre of the action + darker top/bottom bands. Text is drawn after it.
  let vigCache = null, vigAmt = -1;
  function drawVignette(g, amt) {
    if (V.ep.canvas) { const c = g.canvas; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const r = g.createRadialGradient(c.width / 2, c.height * 0.52, c.height * 0.25, c.width / 2, c.height * 0.52, c.width * 0.75);
      r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.6, `rgba(0,0,0,${0.35 * amt})`); r.addColorStop(1, `rgba(0,0,0,${0.9 * amt})`); g.fillStyle = r; g.fillRect(0, 0, c.width, c.height); g.restore(); return; }
    if (!vigCache || vigAmt !== amt) {
      vigCache = V.makeCanvas(V.W, V.H); vigAmt = amt;
      const x = vigCache.getContext('2d');
      const r = x.createRadialGradient(540, 1060, 260, 540, 1060, 1180);
      r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.55, `rgba(0,0,0,${0.35 * amt})`); r.addColorStop(1, `rgba(0,0,0,${amt})`);
      x.save(); x.translate(540, 1060); x.scale(1, 1.25); x.translate(-540, -1060); x.fillStyle = r; x.fillRect(-400, -600, V.W + 800, V.H + 1200); x.restore();
      const top = x.createLinearGradient(0, 0, 0, 380); top.addColorStop(0, `rgba(0,0,0,${0.85 * amt})`); top.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = top; x.fillRect(0, 0, V.W, 380);
      const bot = x.createLinearGradient(0, V.H, 0, V.H - 520); bot.addColorStop(0, `rgba(0,0,0,${amt})`); bot.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = bot; x.fillRect(0, V.H - 520, V.W, 520);
    }
    g.drawImage(vigCache, 0, 0);
  }

  // Colour grade: soft-light wash (e.g. cool rain, warm sunrise). grade = {color, amount, to?, toAmount?}
  function drawGrade(g, gr, tl, dur) {
    const u = V.clamp(tl / dur);
    g.save();
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = gr.to ? V.lerp(gr.amount, gr.toAmount == null ? gr.amount : gr.toAmount, u) : gr.amount;
    g.fillStyle = gr.color; g.fillRect(-1200, -1200, V.W + 2400, V.H + 2400);
    if (gr.to) { g.globalAlpha = (gr.toAmount == null ? gr.amount : gr.toAmount) * V.ease.inOut(u); g.fillStyle = gr.to; g.fillRect(-1200, -1200, V.W + 2400, V.H + 2400); }
    g.restore();
  }
  // Film grain: a few pre-baked noise plates cycled per frame
  let grainPlates = null;
  function drawGrain(g, amt, i) {
    if (!grainPlates) {
      grainPlates = [];
      for (let p = 0; p < 6; p++) {
        const c = V.makeCanvas(540, 960), x = c.getContext('2d'), d = x.createImageData(540, 960), r = V.rng(900 + p);
        for (let k = 0; k < d.data.length; k += 4) { const v = 128 + (r() - 0.5) * 255; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; }
        x.putImageData(d, 0, 0); grainPlates.push(c);
      }
    }
    g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = amt; g.imageSmoothingEnabled = false;
    g.drawImage(grainPlates[i % grainPlates.length], 0, 0, V.W, V.H); g.restore();
  }

  function drawSafe(g) {
    g.save(); g.fillStyle = 'rgba(0,160,255,0.18)';
    g.fillRect(0, 0, V.W, V.SAFE.top); g.fillRect(0, V.SAFE.bottom, V.W, V.H - V.SAFE.bottom); g.fillRect(V.SAFE.right, 0, V.W - V.SAFE.right, V.H);
    g.fillStyle = 'rgba(0,160,255,0.08)'; g.fillRect(0, 0, 150, V.H);
    g.strokeStyle = 'rgba(0,200,255,0.8)'; g.lineWidth = 2; g.strokeRect(0, 400, V.W, 350);
    g.restore();
  }
})();
