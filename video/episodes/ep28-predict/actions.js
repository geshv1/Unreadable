/* Ep. 28 "Predictable is beatable" — people respect what they can't predict. Visual only, 3:4 delivery (content kept in y 240–1680). */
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

  function scan(g, f, u, readout, col = '#9fd3ff', alpha = 1) {
    const top = F - 640, bot = F, y = top + (bot - top) * (0.5 - 0.5 * Math.cos(u * Math.PI * 2));
    g.save(); g.globalAlpha = alpha;
    const x0 = f.x - 190, x1 = f.x + 190;
    g.strokeStyle = col; g.lineWidth = 2; g.globalAlpha = 0.5 * alpha;
    for (const [cx, cy, sx, sy] of [[x0, top, 1, 1], [x1, top, -1, 1], [x0, bot, 1, -1], [x1, bot, -1, -1]]) { g.beginPath(); g.moveTo(cx, cy + 34 * sy); g.lineTo(cx, cy); g.lineTo(cx + 34 * sx, cy); g.stroke(); }
    g.globalAlpha = alpha; const lg = g.createLinearGradient(0, y - 40, 0, y + 4); lg.addColorStop(0, 'rgba(159,211,255,0)'); lg.addColorStop(1, 'rgba(159,211,255,0.35)');
    g.fillStyle = lg; g.fillRect(x0, y - 40, x1 - x0, 44); g.fillStyle = col; g.fillRect(x0, y, x1 - x0, 3);
    if (readout) { g.fillStyle = 'rgba(8,10,16,0.85)'; V.roundRect(g, f.x - 170, top - 96, 340, 66, 12); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
      text(g, readout, f.x, top - 63, 30, col, { ls: '5px' }); }
    g.restore();
  }
  // ── a geometric hand (index finger) for the press

  // ─────────── HOOK (3.0 s) — frame 0 is mid-feint. The Reactive feints on a rhythm (beats at 0.0 / 0.58 / 1.16): out, back, out, back —
  // three beat dots under him light up one by one, his face says he thinks he's in control. The Unreadable doesn't move on one, or two.
  // Just before three, a dashed red line shows the path he has already read; on the beat he slips inside and touches the Reactive's chest
  // with two fingers. That's all. The Reactive sits down on the floor. "Predictable is beatable."
  V.actions.p_hook = function (tl, sc) {
    const B = [0.0, 0.58, 1.16], T = 1.22;
    const rG = Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hF: [30, -88], hB: [12, -92], hd: [3, 1] });
    const rF = Object.assign({}, rG, { C: [13, -81], P: [3, -50], fB: [-24, -5], fF: [27, -5], hF: [54, -93], hB: [14, -90], hd: [9, 1] });
    const rHit = Object.assign({}, rG, { C: [-10, -84], P: [-6, -52], hF: [16, -78], hB: [6, -80], hd: [-8, -3] });
    const rSit = Object.assign({}, PO.sit, { hB: [-18, -26], hF: [24, -40], hd: [-2, 1] });
    const feint = (t0) => ease.out(seg(tl, t0 - 0.02, t0 + 0.1)) - ease.inOut(seg(tl, t0 + 0.2, t0 + 0.38));
    const fk = tl < T ? Math.max(0, feint(B[0] - 0.12) + feint(B[1]) + 0.6 * feint(B[2])) : 0;
    let rp = tl < T ? V.lerpPose(rG, rF, Math.min(1, fk)) : poseAt(tl, [[T, rHit], [T + 0.12, rHit], [T + 0.5, rSit], [9, rSit]]);
    const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;
    if (tl < T) rp = V.shift(rp, Math.sin(tl * 17) * 1.2, hop(tl, 1.72, 5) * (1 - Math.min(1, fk)), true);
    const fallU = ease.in(seg(tl, T + 0.1, T + 0.5)), sitBounce = tl > T + 0.5 ? 6 * Math.sin((tl - T - 0.5) * 14) * Math.exp(-(tl - T - 0.5) * 6) : 0;
    const r = V.R({ x: RX + 30 + 26 * Math.min(1, fk) - 70 * ease.out(seg(tl, T, T + 0.45)), y: F - sitBounce, pose: rp, rot: -0.06 * fallU * (1 - seg(tl, T + 0.5, T + 0.9)),
      expr: tl < T ? (fk > 0.4 ? 'shout' : 'sneer') : tl < T + 0.6 ? 'shock' : tl < 2.2 ? 'dizzy' : 'shame', mouth: 0.8 });
    // the Unreadable: planted (only breath) → slips in on beat three → two-finger tap → steps back, tall, unbothered
    const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hF: [28, -88], hB: [12, -92] });
    const sSlip = Object.assign({}, sG, { C: [8, -80], P: [0, -51], fF: [24, -5], hd: [4, 6], hF: [22, -84] });
    const sTap = Object.assign({}, sSlip, { hF: [50, -80], hd: [5, 5] });
    const sTall = Object.assign({}, PO.stand, { hF: [10, -52], hB: [-4, -50] });
    const sp = poseAt(tl, [[0, sG], [1.02, sG], [1.14, sSlip], [T, sTap], [T + 0.16, sSlip], [T + 0.6, sG], [2.1, sTall], [9, sTall]]);
    const sx = SX - 30 - 70 * ease.inOut(seg(tl, 1.02, 1.16)) + 50 * ease.inOut(seg(tl, T + 0.3, T + 0.9));
    const st = V.St({ x: sx, pose: tl < 1.0 && V.breathe ? V.breathe(sp, tl, 0.5, 1.6) : sp, expr: tl < 1.3 ? 'focus' : tl < 2.2 ? 'knowing' : 'assured' });
    const z = V.lerp(1.16, 1.0, ease.inOut(seg(tl, 0, sc.dur)));
    return { figs: [r, st], cam: { z, y: -40 * (1 - ease.inOut(seg(tl, 0, sc.dur))) },
      front(g) {
        // the read: a dashed red arc along the path of the third feint, drawn just before it comes
        const rd = ease.out(seg(tl, 0.86, 1.04)) * (1 - ease.inOut(seg(tl, T, T + 0.3)));
        if (rd > 0) { const h = V.figPoint(r, 'hF'); g.save(); g.globalAlpha = rd; g.strokeStyle = RED; g.lineWidth = 4; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(h[0], h[1]);
          g.quadraticCurveTo(h[0] + 70, h[1] - 30, h[0] + 130, h[1] - 6); g.stroke(); g.setLineDash([]); g.fillStyle = RED; g.beginPath(); g.arc(h[0] + 130, h[1] - 6, 7, 0, 6.283); g.fill(); g.restore(); }
        // the touch: a small clean ring at the chest
        if (tl > T && tl < T + 0.35) { const c = V.figPoint(r, 'C'), u = (tl - T) / 0.35; g.save(); g.strokeStyle = `rgba(255,255,255,${1 - u})`; g.lineWidth = 4; g.beginPath(); g.arc(c[0] + 10, c[1], 14 + 50 * u, 0, 6.283); g.stroke(); g.restore(); }
        if (tl > T + 0.7) { const H = V.figPoint(r, 'H'); V.sweat(g, H[0], H[1], tl, Math.min(1, (tl - T - 0.7) * 2)); }
      },
      fg(g) {   // the beat dots (screen space, under the Reactive's label): one, two… three turns red as the Unreadable moves
        for (let i = 0; i < 3; i++) { const lit = tl > B[i] - 0.05, red = i === 2 && tl > 1.02; g.save(); g.fillStyle = red ? RED : lit ? '#F4F5F7' : '#3a3c46';
          g.beginPath(); g.arc(250 + i * 46, 1520, red ? 11 : 9, 0, 6.283); g.fill(); g.restore(); }
        edges(g, 0.3 + 0.1 * ease.inOut(seg(tl, 0, sc.dur)));
      },
      overlay(g) { if (tl > 1.55) { g.save(); g.letterSpacing = '0px'; V.drawText(g, { top: '', headline: 'Predictable is beatable.', red: 'beatable.' }, tl - 1.55, true); g.restore(); } },
    };
  };

  // ─────────── THEY SEE HIM COMING (3.8 s) — the Reactive alone in his light. A pale ghost of him does each move a beat early:
  // steps forward, raises a fist, throws his hands up, turns away. Half a second later he does exactly that, landing in the ghost's outline.
  const gaitPose = (x, s) => gait(PO.stand, x * Math.PI / 2 / (9 * 4.3 * s));
  function rMoves(t) {   // the Reactive's script (the ghost plays it 0.45 s earlier)
    const x = 360 + 140 * ease.inOut(seg(t, 0.3, 1.0));
    const pose = t < 0.3 ? PO.stand : t < 1.0 ? gaitPose(x, 1) : t < 1.7 ? poseAt(t, [[1.0, PO.stand], [1.25, PO.shout]]) : t < 2.5 ? poseAt(t, [[1.7, PO.shout], [1.95, PO.handsUp]]) : poseAt(t, [[2.5, PO.handsUp], [2.8, PO.stand]]);
    const face = t > 2.65 ? -1 : 1;
    return { x, pose, face, expr: t < 1.0 ? 'neutral' : t < 1.7 ? 'shout' : t < 2.5 ? 'angry' : 'shame' };
  }
  V.actions.p_ghostR = function (tl) {
    const m = rMoves(tl - 0.6), gm = rMoves(tl);
    const r = V.R({ x: m.x, face: m.face, pose: alive(m.pose, tl), expr: m.expr, mouth: 0.8, beamX: 520 });
    const ghost = V.R({ x: gm.x, face: gm.face, pose: gm.pose, expr: gm.expr, alpha: 0.36, tint: 0.55, beam: 0 });
    return { figs: [ghost, r] };
  };

  // ─────────── NOBODY SEES HIM COMING (4.0 s) — the Unreadable alone. The same ghost tries to guess him: it steps left — he doesn't.
  // It raises a guard — he doesn't. It turns away — he doesn't. Each wrong guess fades a little more, until there's nothing left to guess with.
  // Only then, his own move: one calm step forward, toward you.
  V.actions.p_ghostU = function (tl) {
    const G = [[0.3, 1.2, 'left'], [1.3, 2.1, 'guard'], [2.2, 3.0, 'turn']];
    let gx = 540, gpose = PO.stand, gface = 1, ga = 0;
    for (const [a, b, kind] of G) if (tl >= a && tl < b) { const u = ease.inOut(seg(tl, a, a + 0.4)), fade = 0.32 * (1 - (G.findIndex((q) => q[2] === kind)) * 0.3) * (1 - ease.in(seg(tl, b - 0.25, b)));
      ga = fade; if (kind === 'left') { gx = 540 - 150 * u; gpose = gaitPose(gx, 1); } if (kind === 'guard') gpose = V.lerpPose(PO.stand, PO.guard, u); if (kind === 'turn') { gface = u > 0.5 ? -1 : 1; } }
    const step = ease.inOut(seg(tl, 3.2, 3.8));
    const s = V.St({ x: 540, s: 1 + 0.08 * step, pose: alive(step > 0 && step < 1 ? gaitPose(540 + 40 * step, 1) : PO.stand, tl, 1), expr: tl > 2.9 ? 'knowing' : 'assured' });
    const ghost = V.St({ x: gx, face: gface, pose: gpose, expr: 'neutral', alpha: ga, tint: 0.6, beam: 0 });
    return { figs: ga > 0.01 ? [ghost, s] : [s], cam: { z: 1 + 0.04 * step } };
  };

  // ─────────── CTA (5.0 s) — the Unreadable walks into his light, stops, and presents the book as it appears beside him (the Ep. 23 ending).
  V.actions.p_cta = function (tl) {
    const x0 = -170, x1 = 230, w0 = 0.15, w1 = 1.35, RAISE = 1.9;
    const u = V.clamp((tl - w0) / (w1 - w0)), dist = (x1 - x0) * (1 - Math.pow(1 - u, 2.2)), x = x0 + dist, moving = u < 1;
    const hold = Object.assign({}, PO.stand, { hF: [6, -50], hB: [-3, -50], eF: [0.3, 1], eB: [0.3, 1] });
    const show = Object.assign({}, PO.stand, { C: [3, -89], P: [-1, -56], hF: [55, -101], hB: [-3, -50], eF: [0.15, 1], eB: [0.3, 1], hd: [2, -0.5] });
    const r = V.clamp((tl - RAISE) / 0.6), rr = r * r * (3 - 2 * r);
    let pose = moving ? gait(hold, dist * Math.PI / 2 / (9 * 4.3 * 1.2), 9 * Math.min(1, (1 - u) * 3 + 0.25)) : alive(hold, tl, 1);
    pose = V.lerpPose(pose, alive(show, tl, 1), rr);
    const s = V.St({ x, s: 1.2, face: 1, pose, expr: 'assured', beamX: x + 40, beamW: 1.1 });
    const bk = ease.out(V.clamp((tl - RAISE - 0.1) / 0.45));
    return { figs: [s], cam: { z: 1 + 0.04 * ease.inOut(seg(tl, 1.4, 5)) },
      fg(g) { if (bk > 0 && V.img.cover) { g.save(); g.imageSmoothingQuality = 'high'; g.globalAlpha = bk; V.bookCover(g, V.img.cover, 690, 1060 + 24 * (1 - bk) + Math.sin(tl * 1.6) * 4, 500, 0.96 + 0.04 * bk, 0); g.restore(); } },
      overlay(g) { text(g, 'LINK IN BIO', 690, 1400, 30, '#E8EAEE', { ls: '9px', alpha: ease.out(seg(tl, RAISE + 0.4, RAISE + 0.8)) }); },
    };
  };
})();
