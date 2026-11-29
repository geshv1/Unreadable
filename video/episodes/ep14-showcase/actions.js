/* SHOWCASE — "yours is still burning", rendered with the HQ pipeline.
   Layers (back → front): hall + perspective floor · defocused crowd (¼-res layer, upscaled = optical blur) · volumetric spot
   with drifting haze · god rays from the chest · floor reflection + contact shadow · the figure on its own layer, LIT
   (cool rim from above, warm key from the chest light, shadow side) · the light · embers. */
(function () {
  const V = window.V;
  const { POSES: PO, seg, ease, kf } = V;
  const F = V.FLOOR;
  const GOLD = '#F5B942', GOLD_HI = '#FFE2A6';
  const gold = (a) => `rgba(245,185,66,${a})`;
  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const glow = (g, x, y, r, color) => { if (r <= 0) return; const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, color); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
  const W = (sc, word) => { const w = V.narrationWords(V.ep).find((x) => norm(x.w) === word); return w.t - sc.start; };

  // ── cached textures
  let HAZE = null, CROWD_LAYER = null, FIG = null, FIGR = null;
  function haze() {   // soft drifting smoke: many faint blobs on a tileable sheet
    if (HAZE) return HAZE;
    HAZE = V.makeCanvas(512, 512); const x = HAZE.getContext('2d'), r = V.rng(77);
    for (let i = 0; i < 260; i++) { const cx = r() * 512, cy = r() * 512, rad = 20 + r() * 90, a = 0.02 + r() * 0.05;
      for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { const p = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, rad); p.addColorStop(0, `rgba(255,255,255,${a})`); p.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = p; x.fillRect(cx + dx - rad, cy + dy - rad, rad * 2, rad * 2); } }
    return HAZE;
  }
  const layer = (w, h) => { const c = V.makeCanvas(w, h); return c; };

  // the light
  function gift(g, x, y, k, t, flick = 0.14) {
    if (k <= 0.01) return;
    const f = 1 - flick + flick * (0.5 + 0.5 * Math.sin(t * 9.3)) * (0.7 + 0.3 * Math.sin(t * 23.7));
    const kk = k * f;
    glow(g, x, y, 160 * kk, gold(0.35 * Math.min(1, kk))); glow(g, x, y, 60 * kk, gold(0.75 * Math.min(1, kk)));
    glow(g, x, y, 24 * kk, `rgba(255,240,210,${Math.min(1, kk)})`);
    g.fillStyle = '#fffaf0'; g.globalAlpha = Math.min(1, kk * 1.5); g.beginPath(); g.arc(x, y, 6 * Math.min(1.8, kk), 0, 6.283); g.fill(); g.globalAlpha = 1;
  }
  function embers(g, x, y, t, k, n = 34) {
    const r = V.rng(9);
    for (let i = 0; i < n; i++) { const sp = 50 + r() * 110, ph = r(), u = ((t * sp / 300 + ph) % 1), sway = Math.sin(t * (1 + r() * 2) + i) * 26 * u;
      const px = x + (r() - 0.5) * 90 * (0.3 + u) + sway, py = y - u * 420, a = k * Math.sin(u * Math.PI) * (0.5 + 0.5 * r());
      g.globalAlpha = a * 0.5; g.fillStyle = GOLD; g.beginPath(); g.arc(px, py, 5 + r() * 5, 0, 6.283); g.fill();
      g.globalAlpha = a; g.fillStyle = GOLD_HI; g.beginPath(); g.arc(px, py, 1.6 + r() * 2.2, 0, 6.283); g.fill(); }
    g.globalAlpha = 1;
  }

  V.actions.hq_ignite = function (tl, sc) {
    const BUT = W(sc, 'but'), WATCH = W(sc, 'watching'), YOURS = W(sc, 'yours'), BURN = W(sc, 'burning');
    const ign = tl < YOURS - 0.12 ? 0 : ease.out(seg(tl, YOURS - 0.12, YOURS + 0.35));
    const k = ign * (1 + 0.3 * ease.out(seg(tl, BURN, BURN + 0.4))) + (tl > YOURS - 0.25 && tl < YOURS - 0.1 ? 0.25 * Math.random() * 0 : 0);
    const spark = tl > YOURS - 0.25 && tl < YOURS - 0.05 ? 0.35 * (0.5 + 0.5 * Math.sin(tl * 90)) : 0;
    const look = tl < WATCH + 0.6 ? [0, 0] : tl < YOURS + 0.5 ? [0, 0.75] : [0, 0];
    const lift = ease.inOut(seg(tl, BURN + 0.1, BURN + 0.8));
    const n = Object.assign({ kind: 'reactive', front: true, x: 540, s: 1.14, beam: 0, noReflect: true, calm: true }, V.narratorLife(tl + sc.start), {
      gesture: { L: [V.lerp(-18, -28, lift), V.lerp(-39, -50, lift)], R: [V.lerp(18, 28, lift), V.lerp(-39, -50, lift)] },
      look, smile: tl > BURN + 0.5, nod: tl > WATCH + 0.6 && tl < YOURS + 0.5 ? 3 : 0, headTilt: Math.sin(tl * 0.8) * 0.025, mouth: 0,
    });
    const C = V.frontPoint(n, 'C'), LX = C[0], LY = C[1] + 26 * 1.14;
    const warm = k, crowdTurn = (i) => tl > BURN + 0.35 + i * 0.12;

    return {
      figs: [],
      back(g) {
        // the hall: deep blue-black, receding floor lines, faint columns
        g.fillStyle = lin(g, 0, 480, 0, F, ['#05060a', '#0a0c14', '#0b0c12']); g.fillRect(-500, 300, 2100, F - 300);
        g.fillStyle = lin(g, 0, F, 0, F + 400, ['#0d0e14', '#020203']); g.fillRect(-500, F, 2100, 500);
        g.save(); g.strokeStyle = 'rgba(160,175,220,0.05)'; g.lineWidth = 2; for (let i = -12; i <= 12; i++) { g.beginPath(); g.moveTo(540 + i * 30, F); g.lineTo(540 + i * 260, F + 500); g.stroke(); } for (let y = F + 20, s = 20; y < F + 500; y += s, s *= 1.35) { g.beginPath(); g.moveTo(-500, y); g.lineTo(1600, y); g.stroke(); } g.restore();
        for (const x of [60, 1020]) { g.save(); g.fillStyle = lin(g, x - 60, 0, x + 60, 0, ['#07080c', '#11131b', '#07080c']); g.fillRect(x - 60, 420, 120, F - 420); g.restore(); }
        if (warm > 0) glow(g, LX, LY - 80, 900, gold(0.10 * warm));
        // defocused crowd: drawn at ¼ resolution then upscaled (optical blur), lit by his glow as they turn
        const m = g.getTransform();
        if (!CROWD_LAYER) CROWD_LAYER = layer(270, 480);
        const cx = CROWD_LAYER.getContext('2d'); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, 270, 480); cx.setTransform(m.a / 4, m.b / 4, m.c / 4, m.d / 4, m.e / 4, m.f / 4);
        [[170, -1], [300, 1], [400, -1], [690, 1], [800, -1], [930, 1]].forEach(([x, face], i) => {
          const turned = crowdTurn(i % 3); const f = V.X({ kind: 'crowd', x, y: F - 70, s: 0.78, face: turned ? (x < 540 ? 1 : -1) : face, pose: V.breathe(PO.stand, tl, 0.8, 2, i), noReflect: true, tint: 0.55 });
          V.drawFigure(cx, f);
        });
        if (warm > 0) { cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = gold(0.12 * warm); cx.fillRect(-1000, 0, 4000, 3000); cx.globalCompositeOperation = 'source-over'; }
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.5; g.imageSmoothingQuality = 'high'; g.drawImage(CROWD_LAYER, 0, 0, V.W, V.H); g.restore();
        // volumetric spotlight with drifting haze
        g.save(); const beam = new Path2D(); beam.moveTo(470, 300); beam.lineTo(610, 300); beam.lineTo(820, F); beam.lineTo(260, F); beam.closePath();
        g.fillStyle = lin(g, 0, 300, 0, F, [`rgba(${warm > 0 ? '255,230,200' : '220,230,255'},0.12)`, 'rgba(220,230,255,0.03)']); g.fill(beam); g.clip(beam);
        const hz = haze(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.32;
        for (const [sp, sc2, off] of [[18, 1.6, 0], [30, 2.3, 200]]) { const oy = ((tl * sp + off) % (512 * sc2)); for (let yy = -1; yy <= 2; yy++) for (let xx = -1; xx <= 1; xx++) g.drawImage(hz, 540 - 256 * sc2 + xx * 512 * sc2, 300 - oy + yy * 512 * sc2, 512 * sc2, 512 * sc2); }
        g.restore();
        // pool of light on the floor
        g.save(); g.translate(540, F + 10); g.scale(1, 0.2); glow(g, 0, 0, 340, `rgba(225,232,255,${0.22})`); if (warm > 0) glow(g, 0, 0, 420, gold(0.45 * warm)); g.restore();
      },
      front(g) {
        const m = g.getTransform();
        // god rays from the chest light
        if (k > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.translate(LX, LY); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + tl * 0.12 + Math.sin(i * 7.3) * 0.1, len = (380 + 260 * Math.sin(i * 3.1 + tl)) * k;
          const gr = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len); gr.addColorStop(0, gold(0.10 * k)); gr.addColorStop(1, gold(0));
          g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.05) * len, Math.sin(a - 0.05) * len); g.lineTo(Math.cos(a + 0.05) * len, Math.sin(a + 0.05) * len); g.closePath(); g.fill(); } g.restore(); }
        // the figure on its own layer, then lit
        if (!FIG) { FIG = layer(V.W, V.H); FIGR = layer(V.W, V.H); }
        const fx = FIG.getContext('2d'); fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, V.W, V.H); fx.setTransform(m);
        V.drawFigure(fx, n);
        fx.globalCompositeOperation = 'source-atop';
        fx.fillStyle = lin(fx, 300, 0, 780, 0, ['rgba(0,0,0,0.38)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.12)']); fx.fillRect(0, 300, 1100, 1300);              // shadow side (form)
        fx.fillStyle = lin(fx, 0, 820, 0, 1000, ['rgba(225,232,255,0.22)', 'rgba(225,232,255,0)']); fx.fillRect(0, 700, 1100, 400);                     // cool top light from the spot
        if (k > 0) { const p = fx.createRadialGradient(LX, LY, 0, LX, LY, 360); p.addColorStop(0, gold(0.75 * Math.min(1, k))); p.addColorStop(0.45, gold(0.28 * Math.min(1, k))); p.addColorStop(1, gold(0)); fx.fillStyle = p; fx.fillRect(LX - 400, LY - 400, 800, 800); } // warm key
        fx.globalCompositeOperation = 'source-over';
        // floor reflection (flipped about the floor line, fading) + contact shadow
        const fy = m.d * F + m.f;
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(0, fy, V.W, V.H - fy); g.clip(); g.globalAlpha = 0.16; g.translate(0, 2 * fy); g.scale(1, -1); g.drawImage(FIG, 0, 0); g.restore();
        g.save(); g.translate(540, F + 2); g.scale(1, 0.16); glow(g, 0, 0, 150, 'rgba(0,0,0,0.75)'); g.restore();
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(FIG, 0, 0); g.restore();
        // the light + embers
        if (spark > 0) gift(g, LX, LY, spark, tl, 0.5);
        g.save(); g.globalCompositeOperation = 'lighter'; gift(g, LX, LY, k, tl); g.restore();
        if (k > 0) embers(g, LX, LY, tl, Math.min(1, k));
        if (tl > BURN - 0.05) { const r = ease.out(seg(tl, BURN - 0.05, BURN + 0.6)); g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = gold(0.55 * (1 - r * 0.6)); g.lineWidth = 3; g.beginPath(); g.arc(LX, LY, 40 + 260 * r, 0, 6.283); g.stroke(); g.strokeStyle = gold(0.3 * (1 - r * 0.5)); g.setLineDash([6, 12]); g.beginPath(); g.arc(LX, LY, 70 + 360 * r, 0, 6.283); g.stroke(); g.restore(); }
      },
    };
  };
})();
