/* Ep. 27 "Whoever flinches first, loses." — 10-second visual. Body language carries it: the Reactive bounces, twitches, over-commits;
   the Unreadable is planted and still, and every reaction he refuses to give is the point. */
(function () {
  const V = window.V;
  const { kf, poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR, RED = '#E5212B', GOLD = '#F2C14E', WHITE = '#F4F5F7';
  const RX = V.POS.reactive, SX = V.POS.steady;
  // ── the newer movement kit (from Ep. 17)
  function bounce(p, tl, ph = 0, amp = 2.2, hz = 1.9) {
    const s = Math.sin((tl * hz + ph) * Math.PI * 2), o = V.shift(p, 0, -amp * (0.5 + 0.5 * s)), h = Math.sin((tl * hz + ph + 0.2) * Math.PI * 2);
    o.hF = [o.hF[0] + h * 1.4, o.hF[1] - 0.8 * h]; o.hB = [o.hB[0] - h * 0.9, o.hB[1] + 0.6 * h];
    o.fF = [o.fF[0], o.fF[1] - Math.max(0, s) * 1.6]; o.fB = [o.fB[0], o.fB[1] - Math.max(0, -s) * 1.6]; return o;
  }
  const alive = (p, tl, ph = 0) => { const o = V.shift(p, Math.sin(tl * 0.9 + ph) * 0.8, -1.1 * (0.5 + 0.5 * Math.sin(tl * 2.6 + ph))); o.hd = [(o.hd || [0, 0])[0] + Math.sin(tl * 0.7 + ph) * 0.5, (o.hd || [0, 0])[1]]; return o; };
  function gait(base, ph, A = 9) {
    const sn = Math.sin(ph), cs = Math.cos(ph), p = V.shift(base, 1.6, -1.6 * (1 - Math.abs(sn)) + 0.5);
    p.fF = [base.fF[0] + A * sn, -5 - 5 * Math.max(0, cs)]; p.fB = [base.fB[0] - A * sn, -5 - 5 * Math.max(0, -cs)];
    p.hF = [base.hF[0] + 1.6 - 8 * sn, base.hF[1] - 1.5 * Math.abs(sn)]; p.hB = [base.hB[0] + 1.6 + 8 * sn, base.hB[1] - 1.5 * Math.abs(sn)];
    p.hd = [(base.hd || [0, 0])[0] + 0.6, (base.hd || [0, 0])[1] + 0.6 * Math.abs(sn)]; return p;
  }
  const text = (g, s, x, y, size, color, o = {}) => { g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; g.fillText(s, x, y); g.restore(); };
  const glow = (g, x, y, r, c) => { const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, c); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };

  const on = (tl, t, d = 0.2) => V.pop(tl - t, d);
  function edges(g, a) {
    g.save(); const r = g.createRadialGradient(540, 980, 240, 540, 980, 1050);
    r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.45, `rgba(0,0,0,${0.5 * a})`); r.addColorStop(1, `rgba(0,0,0,${a})`);
    g.translate(540, 980); g.scale(0.72, 1.05); g.translate(-540, -980); g.fillStyle = r; g.fillRect(-600, -600, 2400, 3200); g.restore();
  }
  function hits(g, H, k) {   // crisp impact lines (no flash)
    if (k <= 0.05) return; const u = 1 - k; g.save(); g.strokeStyle = `rgba(255,255,255,${0.95 * k})`; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4, r0 = 36 + 60 * u, r1 = r0 + 34; g.beginPath(); g.moveTo(H[0] + 24 + Math.cos(a) * r0, H[1] + Math.sin(a) * r0); g.lineTo(H[0] + 24 + Math.cos(a) * r1, H[1] + Math.sin(a) * r1); g.stroke(); }
    g.restore();
  }


  // ─────────── HOOK (0–2.6 s) — frame 0: both already squared up under their lights, camera tight.
  // 0.05 s  the Reactive explodes into a feint: lunge step, lead hand snapped out, a shout — and snapped back.
  //         The Unreadable: nothing. No step, no blink, no guard change. Eyes locked.
  // 1.05 s  the Unreadable drops his shoulder an inch — barely a feint.
  // 1.15 s  the Reactive panics: covers his face, eyes shut, jumps back, stumbles and nearly goes down. Nobody touched him.
  // 1.30 s  "Whoever flinches first, loses." — the Unreadable's half-smile; he settles, composed. The Reactive, sweating, ashamed, re-guards.
  V.actions.f_hook = function (tl, sc) {
    const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;
    const rG = Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hF: [30, -88], hB: [12, -92], hd: [3, 1] });
    const rFeint = Object.assign({}, rG, { C: [14, -81], P: [3, -50], fB: [-24, -5], fF: [28, -5], hF: [54, -93], hB: [14, -90], hd: [10, 1] });
    const rFlinch = Object.assign({}, PO.flinch, { C: [-12, -86], P: [-6, -55], hB: [6, -101], hF: [11, -107], hd: [-7, 3], fB: [-26, -5], fF: [6, -5] });
    const rStumble = Object.assign({}, PO.stumble, { fB: [-30, -5], fF: [4, -5] });
    const rp0 = poseAt(tl, [[0, rG], [0.05, rG], [0.17, rFeint], [0.3, rFeint], [0.48, rG], [1.13, rG], [1.21, rFlinch], [1.42, rFlinch], [1.6, rStumble], [1.95, rStumble], [2.35, rG], [9, rG]]);
    const still = tl > 1.12 && tl < 2.3;
    const rp = V.shift(rp0, still ? 0 : Math.sin(tl * 19) * 1.3, still ? 0 : hop(tl, 3.1, 6.5), true);
    const step = ease.out(seg(tl, 0.05, 0.17)) - ease.inOut(seg(tl, 0.3, 0.48)), back = ease.out(seg(tl, 1.15, 1.55));
    const r = V.R({ x: RX + 30 + 34 * step - 95 * back, pose: rp, rot: -0.09 * Math.sin(seg(tl, 1.5, 2.1) * Math.PI),
      expr: tl < 0.08 ? 'angry' : tl < 0.42 ? 'shout' : tl < 1.13 ? 'sneer' : tl < 1.6 ? 'fear' : tl < 2.1 ? 'shock' : 'shame', mouth: 0.95 });
    // the Unreadable: planted. Only breath until the shoulder drop; then the half-smile, the guard settling an inch lower.
    const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hF: [28, -88], hB: [12, -92] });
    const sDrop = Object.assign({}, sG, { C: [3, -82], P: [-4, -52], hF: [36, -88], hd: [2, 2] });
    const sEase = Object.assign({}, sG, { hF: [26, -82], hB: [12, -86] });
    const sp = poseAt(tl, [[0, sG], [1.02, sG], [1.1, sDrop], [1.3, sG], [1.9, sG], [2.4, sEase], [9, sEase]]);
    const st = V.St({ x: SX - 20, pose: V.breathe ? V.breathe(sp, tl, 0.5, 1.6) : sp, expr: tl < 1.3 ? 'focus' : tl < 2.0 ? 'knowing' : 'assured' });
    const z = V.lerp(1.2, 1.02, ease.inOut(seg(tl, 0, sc.dur)));
    return { figs: [r, st], cam: { z, x: 10, y: -60 * (1 - ease.inOut(seg(tl, 0, sc.dur))) }, shake: tl > 1.16 && tl < 1.24 ? 3 : 0,
      front(g) {
        if (tl > 0.15 && tl < 0.34) { const h = V.figPoint(r, 'hF'), a = 1 - seg(tl, 0.15, 0.34); g.save(); g.strokeStyle = `rgba(255,255,255,${0.55 * a})`; g.lineWidth = 3; g.lineCap = 'round';
          for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(h[0] - 34, h[1] - 14 + i * 14); g.lineTo(h[0] - 92 + i * 10, h[1] - 14 + i * 14); g.stroke(); } g.restore(); }
        if (tl > 1.45) { const H = V.figPoint(r, 'H'); V.sweat(g, H[0], H[1], tl, Math.min(1, (tl - 1.45) * 2)); }
      },
      fg: (g) => edges(g, 0.35 + 0.1 * ease.inOut(seg(tl, 0, sc.dur))),
      overlay(g) { if (tl > 1.3) { g.save(); g.letterSpacing = '0px'; V.drawText(g, { top: '', headline: 'Whoever flinches first, loses.', red: 'loses.' }, tl - 1.3, true); g.restore(); } },
    };
  };

  // ─────────── A COMMENT (1.7 s) — the same comment lands on both phones. The Reactive types back before he has finished reading it.
  // The Unreadable reads it, and flicks it away with his thumb; the phone goes down.
  function card(g, x, y, k, alpha) { if (k <= 0) return; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(k, k);
    g.fillStyle = '#f4f5f7'; V.roundRect(g, -150, -42, 300, 84, 18); g.fill(); g.fillStyle = '#5a5e6c'; g.beginPath(); g.arc(-112, 0, 22, 0, 6.283); g.fill();
    g.fillStyle = '#121318'; g.font = `700 22px ${V.FONT.sans}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('lol. nobody asked.', -78, 1); g.restore(); }
  V.actions.f_comment = function (tl) {
    const IN = 0.15, TYPE = 0.4, FLICK = 0.65, DOWN = 0.95;
    const r = V.R({ x: RX - 30, pose: alive(tl < TYPE ? PO.phone : PO.type || PO.phone, tl), expr: tl < TYPE ? 'neutral' : 'angry' });
    const down = ease.inOut(seg(tl, DOWN, DOWN + 0.35));
    const s = V.St({ x: SX + 40, pose: alive(V.lerpPose(PO.phone, Object.assign({}, PO.stand, { hF: [12, -54] }), down), tl, 1), expr: tl < FLICK ? 'focus' : 'assured' });
    return { figs: [r, s],
      front(g) {
        const hr = V.figPoint(r, 'hF'), hs = V.figPoint(s, 'hF');
        V.phone(g, hr[0] + 4, hr[1] - 26, 0.1, 76, 'on'); if (down < 1) V.phone(g, hs[0] + 4, hs[1] - 26, V.lerp(0.1, 1.2, down), 76, down < 0.5 ? 'on' : 'off');
        card(g, RX - 30, 790, on(tl, IN, 0.18), 1);
        const fl = ease.in(seg(tl, FLICK, FLICK + 0.25)); card(g, SX + 40 + 600 * fl, 790 - 40 * fl, on(tl, IN + 0.06, 0.18), 1 - fl);
        if (tl > TYPE) { const n = Math.min(6, 1 + Math.floor((tl - TYPE) / 0.17)), bx = RX - 30, by = 960; g.save(); g.fillStyle = 'rgba(229,33,43,0.92)';
          V.roundRect(g, bx - 150, by, 300, 26 + n * 20, 16); g.fill(); g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < n; i++) g.fillRect(bx - 130, by + 16 + i * 20, i === n - 1 ? 120 : 260, 7); g.restore(); }
      } };
  };

  // ─────────── A SHOULDER (1.7 s) — a stranger walks straight through both. He clips the Reactive, who spins round, points, shouts.
  // The Unreadable has already seen him coming: a half-step of weight to the side, the contact absorbed, he doesn't turn.
  V.actions.f_shoulder = function (tl) {
    const gx = -160 + 840 * tl, hitR = (RX + 160) / 840, hitS = (SX + 160) / 840;
    const x = V.X({ x: gx, s: 0.95, face: 1, pose: gait(PO.stand, gx * Math.PI / 2 / (9 * 4.3 * 0.95)), tint: 0.35, expr: 'neutral' });
    const rK = tl > hitR ? Math.exp(-(tl - hitR) / 0.15) : 0, turned = tl > hitR + 0.18;
    const r = V.R({ x: RX - 20 - 18 * (1 - rK) * (tl > hitR ? 1 : 0), face: turned ? -1 : 1, pose: alive(turned ? PO.point : V.shift(PO.stand, -6 * rK, 0), tl), expr: turned ? 'shout' : rK > 0.3 ? 'shock' : 'neutral', mouth: 0.9, rot: -0.06 * rK });
    const lean = ease.inOut(seg(tl, hitS - 0.3, hitS - 0.05)), sK = tl > hitS ? Math.exp(-(tl - hitS) / 0.12) : 0;
    const s = V.St({ x: SX + 40 + 16 * lean, pose: alive(V.shift(PO.stand, 3 * sK, 0), tl, 1), expr: 'assured' });
    return { figs: [r, x, s],
      front(g) { if (turned) V.jagged(g, RX + 40, 800, 90, 42, 'HEY!', { size: 34, scale: V.pop(tl - hitR - 0.18), seed: 3, shake: 5, rot: -0.05 }); } };
  };

  // ─────────── EVERY REACTION IS A HANDLE (2.0 s) — the Reactive on three strings, each tagged with what pulled it (FEINT, COMMENT, SHOULDER);
  // a grey hand works the bar and he jerks with it. Over the Unreadable the same hand comes down, searches, finds nothing to hold, withdraws.
  V.actions.f_handles = function (tl) {
    const tug = Math.sin(tl * 6);
    const r = V.R({ x: RX - 50 + 12 * tug, pose: alive(tug > 0 ? PO.handsUp : PO.stumble, tl), expr: 'nervous', rot: 0.05 * tug });
    const s = V.St({ x: SX + 50, pose: alive(PO.stand, tl, 1), expr: tl > 1.2 ? 'knowing' : 'assured' });
    const search = ease.inOut(seg(tl, 0.5, 0.95)) - ease.inOut(seg(tl, 1.35, 1.8));
    return { figs: [r, s],
      front(g) {
        const bx = RX - 50 + 18 * tug, by = 560;
        g.save(); g.fillStyle = '#4a4d58'; g.fillRect(bx - 120, by - 8, 240, 16); g.fillRect(bx - 8, by - 70, 16, 140); g.fillStyle = '#5a5e6c'; V.roundRect(g, bx - 30, by - 150, 60, 90, 24); g.fill(); g.fillRect(bx - 14, by - 500, 28, 360); g.restore();
        const tags = [['FEINT', 'H', bx, by + 70], ['COMMENT', 'hB', bx - 120, by], ['SHOULDER', 'hF', bx + 120, by]];
        for (const [lab, pt, ax, ay] of tags) { const p = V.figPoint(r, pt); g.save(); g.strokeStyle = 'rgba(240,240,245,0.75)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ax, ay); g.lineTo(p[0], p[1]); g.stroke(); g.restore();
          const f = lab === 'FEINT' ? 0.35 : 0.62, mx = V.lerp(ax, p[0], f), my = V.lerp(ay, p[1], f); g.save(); g.translate(mx, my); g.fillStyle = RED; V.roundRect(g, -64, -16, 128, 32, 8); g.fill(); text(g, lab, 0, 1, 18, '#fff', { ls: '3px' }); g.restore(); }
        // the hand over the Unreadable: reaches down, opens, finds nothing, pulls back up
        const hx = SX + 50, hy = V.lerp(-200, 560, search); g.save(); g.fillStyle = '#5a5e6c'; g.strokeStyle = '#7a7e8c'; g.lineWidth = 3; g.fillRect(hx - 14, hy - 600, 28, 520);
        V.roundRect(g, hx - 34, hy - 90, 68, 96, 26); g.fill(); g.stroke(); for (let i = 0; i < 3; i++) { V.roundRect(g, hx - 30 + i * 22, hy, 16, 46, 8); g.fill(); } g.restore();
      } };
  };

  // ─────────── END (2.0 s) — the Unreadable alone, his light widening; a slow nod. "Stay unreadable."
  V.actions.f_end = function (tl) {
    const s = V.St({ x: 540, s: 1.12, face: 1, pose: alive(PO.stand, tl, 1), expr: 'assured', beamW: 1.1 + 0.2 * ease.out(seg(tl, 0, 1.2)) });
    if (tl > 0.5 && tl < 1.0) s.pose.hd = [s.pose.hd[0], s.pose.hd[1] + 2.5 * Math.sin(seg(tl, 0.5, 1.0) * Math.PI)];
    return { figs: [s], cam: { z: 1 + 0.05 * ease.inOut(seg(tl, 0, 2)) },
      overlay(g) { text(g, 'GESHV1', 540, 1600, 26, '#9a9da7', { ls: '9px', alpha: ease.out(seg(tl, 0.6, 1.0)) }); } };
  };
})();
