/* Ep. 23 "Loud Money" — workflow E, one scene per sentence. Reactive LEFT/red, Unreadable RIGHT/white (centre when alone).
   Objects: a ring light + price tags, a gold watch / spinning car keys / a DEBT ball-and-chain, an audience of phones,
   a SALARY tank draining into THE ACT, a scanner that finds NO LABELS, coins that vanish vs coins that stack,
   a receipt with an INSECURITY TAX line torn in half, the quiz card, the book. */
(function () {
  const V = window.V;
  const { poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR, RED = '#E5212B', GOLD = '#F2C14E', WHITE = '#F4F5F7';
  const RX = V.POS.reactive, SX = V.POS.steady;
  const alive = (p, tl, ph = 0) => { const o = V.shift(p, Math.sin(tl * 0.9 + ph) * 0.8, -1.1 * (0.5 + 0.5 * Math.sin(tl * 2.6 + ph))); o.hd = [(o.hd || [0, 0])[0] + Math.sin(tl * 0.7 + ph) * 0.5, (o.hd || [0, 0])[1]]; return o; };
  const text = (g, s, x, y, size, color, o = {}) => { g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; g.fillText(s, x, y); g.restore(); };
  const glow = (g, x, y, r, c) => { const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, c); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  function edges(g, a) {   // screen space: black closing in from the edges
    g.save(); const r = g.createRadialGradient(540, 980, 240, 540, 980, 1050);
    r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.45, `rgba(0,0,0,${0.5 * a})`); r.addColorStop(1, `rgba(0,0,0,${a})`);
    g.translate(540, 980); g.scale(0.72, 1.05); g.translate(-540, -980); g.fillStyle = r; g.fillRect(-600, -600, 2400, 3200); g.restore();
  }

  // ── an arcade button: dark rim, glossy dome, label; press = dome sinks + flash ring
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
  const coin = (g, x, y, r = 22, a = 1, rot = 0) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(1, Math.max(0.15, Math.abs(Math.cos(rot))));
    g.fillStyle = '#c9952b'; g.beginPath(); g.arc(0, 4, r, 0, 6.283); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(120,80,10,0.8)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 0.7, 0, 6.283); g.stroke();
    g.fillStyle = 'rgba(120,80,10,0.9)'; g.font = `800 ${Math.round(r * 0.9)}px ${V.FONT.sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 1); g.restore(); };
  function tag(g, x, y, label, k, sw, col = '#e8eaee') {   // a price tag on a string
    if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(sw); g.scale(k, k);
    g.strokeStyle = '#c9ccd4'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26); g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(-34, 36); g.lineTo(-22, 26); g.lineTo(34, 26); g.lineTo(34, 62); g.lineTo(-22, 62); g.lineTo(-34, 52); g.closePath(); g.fill();
    g.fillStyle = '#121318'; g.beginPath(); g.arc(-20, 44, 4, 0, 6.283); g.fill();
    text(g, label, 6, 45, 20, col === RED ? WHITE : '#121318', { ls: '1px' }); g.restore();
  }
  function bag(g, x, y, w, h, col, k) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = col; g.beginPath(); g.moveTo(-w / 2, -h); g.lineTo(w / 2, -h); g.lineTo(w / 2 + 6, 0); g.lineTo(-w / 2 - 6, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-w / 2, -h, w, 10); g.strokeStyle = '#121318'; g.lineWidth = 4; g.beginPath(); g.arc(0, -h, w * 0.22, Math.PI, 0); g.stroke(); g.restore(); }
  function heart(g, x, y, s, a) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); g.fillStyle = '#ff4d6d'; g.beginPath(); g.moveTo(0, 6);
    g.bezierCurveTo(-14, -4, -8, -16, 0, -8); g.bezierCurveTo(8, -16, 14, -4, 0, 6); g.fill(); g.restore(); }
  // ── word clock: the absolute time of the n-th spoken occurrence of a word (from build.py's ep.words), as scene-local time
  function wordAt(sc, txt, n = 1) {
    const key = txt.toLowerCase(); let k = 0;
    for (const [w, t] of V.ep.words) if (w.toLowerCase().replace(/[.,!?;:]+$/, '') === key && ++k === n) return t - (sc.start || 0);
    return 99;
  }
  const on = (tl, t, d = 0.2) => V.pop(tl - t, d);          // pop in on a word
  const lampAt = (tl, t0) => V.clamp((tl - t0) / 0.05);    // a projector: clean on, no flicker

  // ─────────── 1 · HOOK "Two men. Two different worlds." — pitch black. "Two": red projector → the Reactive; "men.": white → the
  // Unreadable (buzz cut). Both in a real guard: lead hand out, rear hand at the chin. Exchange, synced to the words:
  // Reactive pumps a lead jab (≈"Two"), then throws the REAR power cross on "different"; the Unreadable parries with his lead hand,
  // sways back out of range and lands his own REAR-hand counter exactly on "worlds." — time slows for the reaction (no blur),
  // the Reactive reels, the Unreadable resets his guard, quietly proud. Camera: one slow push across the stage.
  V.actions.m_hook = function (tl, sc) {
    const onR = lampAt(tl, wordAt(sc, 'two') - 0.02), onW = lampAt(tl, wordAt(sc, 'men') - 0.02), amb = 0.45 * onR + 0.55 * onW;
    const JAB = wordAt(sc, 'two', 2) - 0.1, CROSS = wordAt(sc, 'different') - 0.08, IMPACT = wordAt(sc, 'worlds');
    // time warp: slow motion (×0.35) for 0.45 s after the counter lands, then normal
    const SL = 0.45, RATE = 0.35, at = tl < IMPACT ? tl : tl < IMPACT + SL ? IMPACT + (tl - IMPACT) * RATE : IMPACT + SL * RATE + (tl - IMPACT - SL);
    const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;
    // Reactive (faces right). hF = lead hand, hB = rear hand.
    const rG = Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hF: [30, -88], hB: [12, -92], hd: [3, 1] });
    const rJab = Object.assign({}, rG, { C: [8, -84], hF: [56, -92], hB: [12, -93], hd: [6, 1] });
    const rLoad = Object.assign({}, rG, { C: [0, -84], P: [-6, -52], hF: [24, -90], hB: [4, -90], hd: [1, 1] });
    const rCross = Object.assign({}, rG, { C: [16, -82], P: [2, -51], fB: [-24, -5], fF: [26, -5], hF: [16, -92], hB: [62, -90], hd: [11, 2] });
    const rHit = Object.assign({}, rG, { C: [-6, -84], P: [-6, -52], hF: [22, -74], hB: [8, -78], hd: [-9, -3] });
    const rp0 = poseAt(at, [[0, rG], [0.62, rG], [0.7, rJab], [0.8, rG], [JAB, rG], [JAB + 0.08, rJab], [JAB + 0.18, rG], [CROSS - 0.12, rLoad], [CROSS, rCross],
      [CROSS + 0.14, rCross], [IMPACT - 0.06, rG], [IMPACT + 0.06, rHit], [IMPACT + 0.32, rHit], [IMPACT + 0.7, rG], [9, rG]]);
    const busy = at > JAB - 0.1 && at < IMPACT + 0.6;
    const rp = V.shift(rp0, busy ? 0 : Math.sin(at * 19) * 1.2, busy ? 0 : hop(at, 3.0, 6.5), true);
    const rx = RX - 15 + (busy ? 0 : 10 * Math.sin(at * 4.6)) + 46 * ease.inOut(V.seg(at, CROSS - 0.1, CROSS)) - 46 * ease.out(V.seg(at, IMPACT, IMPACT + 0.25));
    const rExpr = at < CROSS - 0.15 ? (Math.abs(at - 0.7) < 0.08 || Math.abs(at - JAB - 0.08) < 0.08 ? 'shout' : 'angry') : at < IMPACT ? 'shout' : at < IMPACT + 0.6 ? 'shock' : 'angry';
    // Unreadable (faces left). Parries the jab with his lead hand, sways back from the cross, rear-hand counter on "worlds."
    const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hF: [28, -88], hB: [12, -92] });
    const sParry = Object.assign({}, sG, { hF: [34, -96], hd: [-2, 1] });
    const sBack = Object.assign({}, sG, { C: [-12, -82], P: [-8, -52], hd: [-7, 2], hF: [26, -92], hB: [8, -92] });
    const sCounter = Object.assign({}, sG, { C: [10, -84], P: [-2, -52], fF: [20, -5], hF: [18, -92], hB: [60, -92], hd: [6, 1] });
    const sp0 = poseAt(at, [[0, sG], [JAB, sG], [JAB + 0.08, sParry], [JAB + 0.2, sG], [CROSS - 0.06, sG], [CROSS + 0.08, sBack], [CROSS + 0.16, sBack],
      [IMPACT, sCounter], [IMPACT + 0.2, sCounter], [IMPACT + 0.6, sG], [9, sG]]);
    const sp = V.shift(sp0, 0, busy ? 0 : hop(at + 0.2, 1.9, 3.2), true);
    const sx = SX + 25 - (busy ? 0 : 5 * Math.sin(at * 3.1 + 1)) + 26 * ease.inOut(V.seg(at, CROSS - 0.06, CROSS + 0.1)) - 34 * ease.inOut(V.seg(at, CROSS + 0.16, IMPACT)) + 8 * ease.inOut(V.seg(at, IMPACT + 0.3, IMPACT + 0.7));
    const sExpr = at < IMPACT + 0.12 ? 'focus' : 'assured';
    const r = V.R({ x: rx, pose: rp, expr: rExpr, mouth: 0.6, beam: onR, tint: 1 - onR });
    const st = V.St({ x: sx, pose: sp, expr: sExpr, beam: onW, tint: 1 - onW });
    const hit = tl >= IMPACT ? Math.exp(-(tl - IMPACT) / 0.3) : 0;
    const push = ease.inOut(V.seg(tl, 0, sc.dur));
    const z = (0.84 + 0.16 * push) * (1 + 0.05 * hit), cx = -40 + 60 * push, cy = -20 * push;
    return { figs: [onR > 0 ? r : null, onW > 0 ? st : null].filter(Boolean), cam: { z, x: cx, y: cy },
      back(g) { g.save(); g.fillStyle = `rgba(0,0,0,${(1 - amb).toFixed(3)})`; g.fillRect(-2000, -2000, 5100, 5500); g.restore();
        glow(g, RX, F - 420, 520, `rgba(229,33,43,${(0.07 * onR).toFixed(3)})`); glow(g, SX, F - 420, 520, `rgba(235,240,255,${(0.06 * onW).toFixed(3)})`); },
      front(g) {   // the counter lands: crisp impact lines at the jaw (no flash)
        if (hit > 0.05) { const H = V.figPoint(r, 'H'), u = 1 - hit; g.save(); g.strokeStyle = `rgba(255,255,255,${0.95 * hit})`; g.lineWidth = 5; g.lineCap = 'round';
          for (let k = 0; k < 7; k++) { const a = -1.2 + k * 0.4, r0 = 36 + 60 * u, r1 = r0 + 34; g.beginPath(); g.moveTo(H[0] + 24 + Math.cos(a) * r0, H[1] + Math.sin(a) * r0); g.lineTo(H[0] + 24 + Math.cos(a) * r1, H[1] + Math.sin(a) * r1); g.stroke(); }
          g.restore(); }
      },
      fg: (g) => edges(g, 0.3 + 0.2 * push),
      overlay(g) { const a = ease.inOut(seg(tl, IMPACT + 0.35, IMPACT + 0.7)); if (a > 0) { g.save(); g.globalAlpha = a; V.drawLabels(g, V.cam.z, V.cam.px, null, V.ep.labelY, V.ep.labelNames); g.restore(); } },
    };
  };

  // ─────────── 2 · "The first one spends to be seen." — "The": ring light; "first": REC; "spends": a price tag on every limb, one by one;
  // "to be": shopping bags drop at his feet; "seen": the likes start pouring out of the phone
  V.actions.m_spends = function (tl, sc) {
    const T = wordAt(sc, 'the'), FI = wordAt(sc, 'first'), SP = wordAt(sc, 'spends'), TO = wordAt(sc, 'to'), BE = wordAt(sc, 'be'), SE = wordAt(sc, 'seen');
    const r = V.R({ x: 600, s: 1.1, pose: alive(PO.selfie || PO.phoneUp || PO.phone, tl), expr: tl < SE ? 'grin' : 'laugh', mouth: 0.4 });
    return {
      figs: [r], cam: { z: 1.04 },
      mid(g) { const k = on(tl, T); if (k <= 0) return; g.save(); g.translate(330, F); g.scale(1, k); g.translate(-330, -F);
        g.strokeStyle = '#3b3e4a'; g.lineWidth = 8; g.beginPath(); g.moveTo(330, F); g.lineTo(330, F - 470); g.moveTo(330, F); g.lineTo(270, F - 2); g.moveTo(330, F); g.lineTo(390, F - 2); g.stroke();
        g.strokeStyle = '#f7f7ff'; g.lineWidth = 16; g.beginPath(); g.arc(330, F - 560, 90, 0, 6.283); g.stroke(); g.restore(); },
      front(g) {
        const H = V.figPoint(r, 'hF'); V.phone(g, H[0], H[1] - 30, 0.15, 90, 'on', tl);
        const pts = [V.figPoint(r, 'hB'), V.figPoint(r, 'C'), V.figPoint(r, 'P'), V.figPoint(r, 'hF')], labs = ['$899', '$1,200', '$340', '$75'];
        pts.forEach((p, i) => tag(g, p[0] + (i % 2 ? 26 : -20), p[1] + 6, labs[i], on(tl, SP + i * 0.1), Math.sin(tl * 3 + i) * 0.2, i === 1 ? RED : '#e8eaee'));
        bag(g, 760, F, 70, 90, RED, on(tl, TO)); bag(g, 840, F, 60, 74, '#e8eaee', on(tl, BE)); bag(g, 905, F, 76, 104, GOLD, on(tl, BE + 0.1));
        if (tl > SE) for (let i = 0; i < 8; i++) { const u = (tl - SE) * 1.1 - i * 0.11; if (u < 0 || u > 1) continue; heart(g, H[0] + 30 + Math.sin(i * 2.3) * 40, H[1] - 60 - u * 300, 1.4 + (i % 3) * 0.3, (1 - u)); }
        const rk = on(tl, FI); if (rk > 0) { g.save(); g.translate(195, F - 734); g.scale(rk, rk); g.fillStyle = Math.sin(tl * 8) > 0 ? RED : '#5a1a1e'; V.roundRect(g, -75, -26, 150, 52, 26); g.fill(); text(g, '● REC', 0, 0, 24, WHITE, { ls: '4px' }); g.restore(); }
      },
    };
  };

  // ─────────── 3 · "New watch. New car. New debt. It's all for the audience." — each object lands on its word: the gold watch on
  // "watch", the car + spinning keys on "car", the DEBT ball slams on "debt"; on "It's all for the audience" the phones rise
  V.actions.m_items = function (tl, sc) {
    const W = wordAt(sc, 'watch'), C = wordAt(sc, 'car'), D = wordAt(sc, 'debt'), A0 = wordAt(sc, "it's"), A = wordAt(sc, 'audience');
    const pose = tl < C ? PO.flex || PO.stand : tl < D ? PO.wave || PO.stand : tl < A0 ? PO.flinch || PO.stand : PO.selfie || PO.phone;
    const r = V.R({ x: 480, s: 1.15, pose: alive(pose, tl), expr: tl < D ? 'grin' : tl < A0 ? 'nervous' : 'grin', mouth: 0.5 });
    return {
      figs: [r], shake: tl > D && tl < D + 0.1 ? 8 : 0,
      back(g) { const k = on(tl, C, 0.22); if (k > 0) { V.icon(g, 'car', 820, F - 200, 2.6 * k, 0.95); tag(g, 900, F - 330, '$640/mo', k * 1.2, Math.sin(tl * 2.6) * 0.12); } },
      front(g) {
        const wk = on(tl, W, 0.18); if (wk > 0) { const h = V.figPoint(r, 'hF'); g.save(); g.translate(h[0], h[1] + 6); g.scale(wk, wk);
          g.fillStyle = '#8a6a1c'; g.fillRect(-14, -26, 28, 52); g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, 18, 0, 6.283); g.fill(); g.fillStyle = '#16171d'; g.beginPath(); g.arc(0, 0, 12, 0, 6.283); g.fill();
          g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -8); g.moveTo(0, 0); g.lineTo(6, 2); g.stroke(); g.restore();
          tag(g, h[0] + 40, h[1] - 60, '$899', on(tl, W + 0.12) * 1.2, Math.sin(tl * 3) * 0.15); }
        if (tl > C) { const h = V.figPoint(r, 'hB'), a = tl * 14; g.save(); g.translate(h[0], h[1]); g.strokeStyle = '#c9ccd4'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 14, 0, 6.283); g.stroke();
          for (const o of [0, Math.PI]) { g.save(); g.rotate(a + o); g.fillStyle = o ? '#9a9da7' : '#16171d'; V.roundRect(g, 10, -9, 46, 18, 6); g.fill(); g.restore(); } g.restore(); }
        if (tl > D - 0.12) { const f = V.figPoint(r, 'fB'), u = ease.in(V.clamp((tl - D + 0.12) / 0.12)), bx = f[0] + 250, by = F - 46;
          g.save(); g.strokeStyle = '#6a6e7c'; g.lineWidth = 6; if (u >= 1) for (let i = 0; i <= 7; i++) { const q = i / 7; g.beginPath(); g.ellipse(V.lerp(f[0], bx, q), V.lerp(f[1] - 10, by - 10, q) + Math.sin(q * Math.PI) * 18, 12, 7, i % 2 ? 0 : 1.4, 0, 6.283); g.stroke(); }
          g.fillStyle = '#111217'; g.beginPath(); g.arc(bx, by - (1 - u) * 420, 52, 0, 6.283); g.fill(); g.strokeStyle = '#3a3c48'; g.lineWidth = 4; g.stroke();
          text(g, 'DEBT', bx, by - (1 - u) * 420 + 2, 26, RED, { ls: '3px' }); g.restore();
          if (u >= 1) tag(g, bx + 40, by - 70, '-$18,400', on(tl, D + 0.2) * 1.2, -0.1, RED); }
      },
      fg(g) {   // the audience: dark heads rise on "It's all for the", phones up — screens light on "audience"
        const k = ease.out(seg(tl, A0, A0 + 0.45)); if (k <= 0) return;
        for (let i = 0; i < 6; i++) { const x = 90 + i * 180 + (i % 2) * 20, y = 1990 - 260 * k + (i % 2) * 40, lit = V.clamp((tl - A - i * 0.04) / 0.1);
          g.save(); g.fillStyle = '#050608'; g.strokeStyle = 'rgba(120,125,140,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 70, 62, 0, 6.283); g.fill(); g.stroke(); g.beginPath(); g.ellipse(x, y + 60, 120, 90, 0, Math.PI, 0); g.fill();
          g.translate(x + (i % 2 ? -50 : 50), y - 150); g.rotate(i % 2 ? 0.15 : -0.15); g.fillStyle = '#1b1c22'; V.roundRect(g, -26, -46, 52, 92, 8); g.fill();
          g.fillStyle = `rgba(190,215,255,${0.2 + 0.7 * lit})`; V.roundRect(g, -21, -40, 42, 78, 5); g.fill(); g.restore(); }
      },
    };
  };

  // ─────────── 4 · "So he earns more, and keeps nothing. His salary pays for the act." — PAYDAY on "So"; the SALARY tank fills on
  // "earns more"; it empties on "keeps nothing" (SAVED $0 on "nothing"); "His salary": it refills — and on "pays for the act" it pours
  // through the pipe into a funnel; THE ACT lights red on "act"
  V.actions.m_earns = function (tl, sc) {
    const SO = wordAt(sc, 'so'), EA = wordAt(sc, 'earns'), MO = wordAt(sc, 'more'), KE = wordAt(sc, 'keeps'), NO = wordAt(sc, 'nothing'), SA = wordAt(sc, 'salary'), PA = wordAt(sc, 'pays'), ACT = wordAt(sc, 'act');
    const fill1 = ease.inOut(seg(tl, EA, MO + 0.2)) - ease.inOut(seg(tl, KE, NO + 0.25)), fill2 = ease.inOut(seg(tl, SA, SA + 0.4)) - ease.inOut(seg(tl, PA, ACT + 0.1));
    const fill = Math.max(0, tl < SA ? fill1 : fill2), draining2 = tl > PA && tl < ACT + 0.2;
    const r = V.R({ x: 300, s: 1.05, pose: alive(tl < KE ? PO.stand : PO.shrug, tl), expr: tl < KE ? 'grin' : tl < SA ? 'nervous' : 'shame' });
    return {
      figs: [r],
      front(g) {
        { const k = on(tl, SO), tear = ease.in(V.clamp((tl - MO) / 0.4)); if (k > 0) { g.save(); g.translate(900, 700); g.scale(k, k);
          g.fillStyle = '#e8eaee'; V.roundRect(g, -70, -70, 140, 150, 10); g.fill(); g.fillStyle = RED; V.roundRect(g, -70, -70, 140, 38, 10); g.fill(); g.fillRect(-70, -44, 140, 12);
          text(g, 'PAYDAY', 0, -51, 20, WHITE, { ls: '3px' }); text(g, tear < 1 ? '1' : '2', 0, 22, 62, '#121318');
          if (tear > 0 && tear < 1) { g.save(); g.translate(60 * tear, 300 * tear); g.rotate(0.8 * tear); g.globalAlpha = 1 - tear; g.fillStyle = '#d8d9de'; V.roundRect(g, -70, -32, 140, 112, 8); g.fill(); g.restore(); }
          g.restore(); } }
        const tx = 640, top = F - 600, h = 520;
        g.save(); g.fillStyle = 'rgba(12,13,18,0.9)'; V.roundRect(g, tx - 85, top, 170, h, 20); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.stroke();
        const lv = fill * (h - 20); const lg = g.createLinearGradient(0, top + h - lv, 0, top + h); lg.addColorStop(0, '#f6d27a'); lg.addColorStop(1, '#c9952b');
        g.fillStyle = lg; V.roundRect(g, tx - 75, top + h - 10 - lv, 150, lv, 14); g.fill(); g.restore();
        text(g, 'SALARY', tx, top - 34, 26, WHITE, { ls: '6px' });
        text(g, '$' + Math.round(4200 * fill).toLocaleString('en-US'), tx, top + 60, 34, '#121318', { alpha: fill > 0.15 ? 1 : 0 });
        if (tl > KE && tl < NO + 0.4) for (let i = 0; i < 6; i++) { const u = V.clamp((tl - KE - i * 0.08) / 0.45); if (u <= 0 || u >= 1) continue;   // the money leaves as he "keeps nothing"
          V.icon(g, ['watch', 'car', 'plane', 'money', 'watch', 'money'][i], tx + (i - 2.5) * 40, top + 120 - u * 420, 0.9, 1 - u); }
        if (tl > NO - 0.05) { const k = on(tl, NO); g.save(); g.translate(300, F - 700); g.scale(k, k); g.fillStyle = 'rgba(8,10,16,0.88)'; V.roundRect(g, -130, -34, 260, 68, 12); g.fill();
          g.strokeStyle = RED; g.lineWidth = 2; g.stroke(); text(g, 'SAVED  $0', 0, 1, 32, RED, { ls: '4px' }); g.restore(); }
        if (tl > SA) {   // the pipe + THE ACT funnel
          const k = ease.out(seg(tl, SA, SA + 0.3)), fx = 900, fy = F - 300;
          g.save(); g.globalAlpha = k; g.strokeStyle = '#4a4d5a'; g.lineWidth = 16; g.beginPath(); g.moveTo(tx, top + h); g.lineTo(tx, F - 40); g.lineTo(fx, F - 40); g.lineTo(fx, fy + 130); g.stroke();
          if (draining2) { g.strokeStyle = GOLD; g.lineWidth = 8; g.setLineDash([18, 14]); g.lineDashOffset = -tl * 260; g.beginPath(); g.moveTo(tx, top + h); g.lineTo(tx, F - 40); g.lineTo(fx, F - 40); g.lineTo(fx, fy + 130); g.stroke(); g.setLineDash([]); }
          const lit = tl > ACT; g.fillStyle = lit ? RED : '#2a2c35'; g.beginPath(); g.moveTo(fx - 120, fy - 60); g.lineTo(fx + 120, fy - 60); g.lineTo(fx + 22, fy + 80); g.lineTo(fx - 22, fy + 80); g.closePath(); g.fill();
          const lk = lit ? on(tl, ACT) : 1; g.save(); g.translate(fx, fy - 10); g.scale(lk, lk); text(g, 'THE ACT', 0, 0, 30, WHITE, { ls: '4px', alpha: lit ? 1 : 0.5 }); g.restore(); g.restore();
        }
      },
    };
  };

  // ─────────── 5 · "The second one buys nothing to impress. Not cheap. Just quiet." — "The second": scanner; NO LABELS on "nothing";
  // the SAVINGS jar appears on "buys" and takes a coin on each beat; "Not": a CHEAP tag, struck on "cheap"; "quiet": gold ring + nod
  V.actions.m_second = function (tl, sc) {
    const SEC = wordAt(sc, 'second'), BU = wordAt(sc, 'buys'), NO = wordAt(sc, 'nothing'), IM = wordAt(sc, 'impress'), NOT = wordAt(sc, 'not'), CH = wordAt(sc, 'cheap'), QU = wordAt(sc, 'quiet');
    const s = V.St({ x: 540, s: 1.15, face: -1, pose: alive(PO.stand, tl, 1), expr: tl < QU ? 'focus' : 'assured' });
    if (tl > QU && tl < QU + 0.5) s.pose.hd = [s.pose.hd[0], s.pose.hd[1] + 2.5 * Math.sin(seg(tl, QU, QU + 0.5) * Math.PI)];
    return {
      figs: [s], cam: { z: 1.04 },
      back(g) { glow(g, 540, F - 320, 420, 'rgba(235,240,255,0.08)'); },
      front(g) {
        const a = ease.out(seg(tl, SEC - 0.1, SEC + 0.15)) * (1 - ease.inOut(seg(tl, IM + 0.35, IM + 0.6)));
        if (a > 0) scan(g, s, seg(tl, SEC - 0.1, IM + 0.3), tl > NO ? 'NO LABELS' : 'SCANNING…', '#9fd3ff', a);
        { const k = on(tl, BU); if (k > 0) { const jx = 230, jy = F - 150; g.save(); g.translate(jx, jy); g.scale(k, k);
          g.strokeStyle = '#3b3e4a'; g.lineWidth = 8; g.beginPath(); g.moveTo(-50, 0); g.lineTo(-60, 150); g.moveTo(50, 0); g.lineTo(60, 150); g.stroke(); g.fillStyle = '#2a2c35'; g.fillRect(-70, -8, 140, 14);
          const beats = [NO, IM, NOT, CH, wordAt(sc, 'just'), QU].filter((t) => tl > t).length; for (let i = 0; i < beats + 1; i++) coin(g, (i % 3 - 1) * 20, -24 - Math.floor(i / 3) * 18, 14, 1, 0.6);
          g.strokeStyle = 'rgba(220,235,255,0.6)'; g.lineWidth = 4; V.roundRect(g, -48, -120, 96, 112, 18); g.stroke(); g.fillStyle = 'rgba(220,235,255,0.08)'; g.fill();
          g.fillStyle = '#6a6e7c'; g.fillRect(-36, -132, 72, 14); text(g, 'SAVINGS', 0, 30, 18, '#9a9da7', { ls: '4px' }); g.restore(); } }
        const c = on(tl, NOT), st = ease.out(seg(tl, CH, CH + 0.2)), cf = 1 - ease.inOut(seg(tl, QU - 0.25, QU));
        if (c > 0 && cf > 0) { g.save(); g.globalAlpha = cf; tag(g, 800, F - 480, 'CHEAP', c * 1.6, -0.12, '#e8eaee');
          if (st > 0) { g.strokeStyle = RED; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(720, F - 380); g.lineTo(720 + 170 * st, F - 450); g.stroke(); } g.restore(); }
        if (tl > QU) { const H = V.figPoint(s, 'H'); g.save(); g.globalAlpha = 0.6 * ease.out(seg(tl, QU, QU + 0.35)); g.strokeStyle = GOLD; g.lineWidth = 3;
          g.beginPath(); g.arc(H[0], H[1], 110, 0, 6.283); g.stroke(); g.restore(); }
      },
    };
  };

  // ─────────── 6 · "Loud money disappears. Quiet money grows." — "Loud": the megaphone; "money": coins blast out of it; "disappears":
  // they're gone. "Quiet": the first coin drops beside the Unreadable — the column climbs through "grows"; +8%/yr on "grows"
  V.actions.m_loud = function (tl, sc) {
    const LO = wordAt(sc, 'loud'), M1 = wordAt(sc, 'money'), DI = wordAt(sc, 'disappears'), QU = wordAt(sc, 'quiet'), GR = wordAt(sc, 'grows');
    const r = V.R({ x: RX, pose: alive(tl < M1 ? PO.stand : PO.shrug, tl), expr: tl < M1 ? 'grin' : 'shame' });
    const s = V.St({ x: SX - 40, pose: alive(PO.stand, tl, 1), expr: tl > GR ? 'assured' : 'focus' });
    return {
      figs: [r, s],
      front(g) {
        const mh = V.figPoint(r, 'hF'), mk = on(tl, LO, 0.18);
        if (mk > 0) { g.save(); g.translate(mh[0], mh[1]); g.rotate(-0.5); g.scale(mk, mk); g.fillStyle = RED; g.beginPath(); g.moveTo(0, -12); g.lineTo(80, -40); g.lineTo(80, 40); g.lineTo(0, 12); g.closePath(); g.fill();
          g.fillStyle = '#e8eaee'; g.beginPath(); g.ellipse(80, 0, 10, 40, 0, 0, 6.283); g.fill(); g.fillStyle = '#16171d'; g.fillRect(-26, -12, 28, 24); g.restore(); }
        const H = [mh[0] + 60, mh[1] - 50], rnd = V.rng(3), gone = 1 - ease.inOut(seg(tl, DI, DI + 0.6));
        for (let i = 0; i < 16; i++) { const t0 = M1 + rnd() * 0.35, d = tl - t0; if (d < 0) continue; const vx = (rnd() - 0.2) * 700, vy = -500 - rnd() * 500;
          const x = H[0] + vx * d, y = H[1] + vy * d + 900 * d * d; if (gone > 0) coin(g, x, y, 18, gone, tl * 9 + i); }
        const n = Math.floor(V.clamp((tl - QU) / (GR + 0.4 - QU)) * 14), bx = SX + 140;
        for (let i = 0; i < n; i++) coin(g, bx, F - 18 - i * 16, 26, 1, 0);
        if (tl > QU && n < 14) { const d = ((tl - QU) * 14 / (GR + 0.4 - QU)) % 1; coin(g, bx, V.lerp(F - 600, F - 18 - n * 16, ease.in(d)), 26, 1, 0); }
        if (tl > GR) { const k = on(tl, GR); g.save(); g.translate(bx + 10, F - 18 - n * 16 - 70); g.scale(k, k); g.fillStyle = 'rgba(8,10,16,0.85)'; V.roundRect(g, -70, -26, 140, 52, 10); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 2; g.stroke(); text(g, '▲ +8% / yr', 0, 1, 22, GOLD, { ls: '2px' }); g.restore(); }
      },
    };
  };

  // ─────────── 7 · "Buying to impress is a tax on insecurity. Stop paying it." — the receipt prints a line per beat; INSECURITY TAX
  // lands on "insecurity"; a stamp slams PAID right after; on "Stop" it is torn in half and falls on "paying it"
  V.actions.m_tax = function (tl, sc) {
    const BUY = wordAt(sc, 'buying'), TAX = wordAt(sc, 'insecurity'), RIP = wordAt(sc, 'stop'), STAMP = TAX + 0.6;
    const beats = [BUY, wordAt(sc, 'impress'), wordAt(sc, 'is'), wordAt(sc, 'tax')];
    const r = V.R({ x: 330, s: 1.1, pose: alive(tl < RIP ? PO.stand : PO.flinch || PO.stand, tl), expr: tl < TAX ? 'neutral' : tl < RIP ? 'nervous' : 'shock' });
    const rows = [['NEW WATCH', '$899'], ['CAR / MONTH', '$640'], ['DESIGNER FIT', '$420'], ['BOTTLE SERVICE', '$300']];
    return {
      figs: [r],
      front(g) {
        const x = 720, top = 640, W = 360, len = 140 + beats.filter((t) => tl > t).length * 70 + (tl > TAX ? 260 : 0) * ease.out(seg(tl, TAX, TAX + 0.25)), rip = ease.in(V.clamp((tl - RIP) / 0.7));
        const draw = (clipL, clipR, dx, dy, rot) => {
          g.save(); g.translate(x + dx, top + dy); g.rotate(rot); g.beginPath(); g.rect(clipL, -10, clipR - clipL, len + 40); g.clip();
          g.fillStyle = '#ecebe6'; g.beginPath(); g.moveTo(-W / 2, 0); g.lineTo(W / 2, 0); g.lineTo(W / 2, len);
          for (let i = 0; i <= 18; i++) g.lineTo(W / 2 - i * W / 18, len + (i % 2 ? 10 : 0)); g.closePath(); g.fill();
          text(g, 'RECEIPT', 0, 40, 26, '#121318', { ls: '8px' });
          rows.forEach(([a, b], i) => { if (tl < beats[i]) return; const y = 100 + i * 56; g.save(); g.font = `600 22px ${V.FONT.sans}`; g.fillStyle = '#2a2c35'; g.textBaseline = 'middle';
            g.textAlign = 'left'; g.fillText(a, -W / 2 + 22, y); g.textAlign = 'right'; g.fillText(b, W / 2 - 22, y); g.restore(); });
          if (tl > TAX) { const k = on(tl, TAX); g.save(); g.translate(0, 360); g.scale(k, k); g.fillStyle = RED; g.fillRect(-W / 2 + 12, -30, W - 24, 60);
            text(g, 'INSECURITY TAX', 0, 1, 28, WHITE, { ls: '3px' }); g.restore();
            g.save(); g.strokeStyle = '#2a2c35'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(-W / 2 + 20, 440); g.lineTo(W / 2 - 20, 440); g.stroke(); g.restore();
            g.save(); g.font = `800 26px ${V.FONT.sans}`; g.fillStyle = '#121318'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('TOTAL', -W / 2 + 22, 490); g.textAlign = 'right'; g.fillText('EVERYTHING', W / 2 - 22, 490); g.restore(); }
          if (tl > STAMP + 0.1) { g.save(); g.translate(60, 360); g.rotate(-0.18); g.strokeStyle = RED; g.lineWidth = 5; V.roundRect(g, -80, -34, 160, 68, 8); g.stroke(); text(g, 'PAID', 0, 2, 42, RED, { ls: '6px', alpha: 0.9 }); g.restore(); }
          g.restore();
        };
        if (rip <= 0) draw(-W / 2 - 20, W / 2 + 20, 0, 0, 0);
        else { draw(-W / 2 - 20, 0, -60 * rip, 520 * rip, -0.5 * rip); draw(0, W / 2 + 20, 60 * rip, 560 * rip, 0.55 * rip); }
        if (rip <= 0 && tl > STAMP - 0.12) { const d = tl - STAMP + 0.12, down = d < 0.12 ? ease.in(d / 0.12) : 1, lift = ease.out(V.clamp((d - 0.25) / 0.3));
          g.save(); g.translate(x + 60, top + 360 - 300 * (1 - down) - 300 * lift); g.fillStyle = '#5a3a2a'; V.roundRect(g, -22, -150, 44, 110, 12); g.fill(); g.fillStyle = '#2a2c35'; g.fillRect(-70, -44, 140, 40); g.fillStyle = '#8a1a24'; g.fillRect(-64, -6, 128, 10); g.restore(); }
      },
    };
  };

  const TYPES = [['NICE GUY', 'Liked by everyone,', 'respected by no one.'], ['OVERTHINKER', 'Sees every move,', 'makes none.'],
    ['HOTHEAD', 'Strong, and', 'easy to control.'], ['DREAMER', 'Big plans', 'every Monday.']];
  function quizCard4(g, x, y, k, tl, t0, scan, all = false) {
    if (k <= 0) return;
    const CW = 430, CH = 600;
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(0.02);
    g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 50; g.fillStyle = '#101116'; V.roundRect(g, -CW / 2, -CH / 2, CW, CH, 24); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = RED; V.roundRect(g, -CW / 2 + 24, -CH / 2 + 24, 104, 40, 20); g.fill(); text(g, 'FREE', -CW / 2 + 76, -CH / 2 + 45, 21, '#fff', { ls: '5px' });
    g.fillStyle = 'rgba(255,255,255,0.12)'; V.roundRect(g, CW / 2 - 128, -CH / 2 + 24, 104, 40, 20); g.fill(); text(g, '2 MIN', CW / 2 - 76, -CH / 2 + 45, 18, '#E8EAEE', { ls: '3px' });
    text(g, 'PERSONALITY QUIZ', 0, -CH / 2 + 104, 17, '#9a9da7', { ls: '6px' });
    text(g, 'Which one are you?', 0, -CH / 2 + 150, 44, WHITE, { font: V.FONT.serif, weight: 'italic 400' });
    const TW = 186, TH = 150, GX = 12, GY = 12, top = -CH / 2 + 196;
    TYPES.forEach(([name, l1, l2], i) => {
      const u = V.pop(tl - t0 - 0.12 - i * 0.12, 0.18); if (u <= 0) return;
      const cx = (i % 2 ? 1 : -1) * (TW / 2 + GX / 2), cy = top + TH / 2 + Math.floor(i / 2) * (TH + GY), on = all || scan === i;
      g.save(); g.translate(cx, cy); g.scale(u, u);
      g.fillStyle = on ? 'rgba(245,185,66,0.14)' : 'rgba(255,255,255,0.05)'; V.roundRect(g, -TW / 2, -TH / 2, TW, TH, 14); g.fill();
      g.strokeStyle = on ? GOLD : 'rgba(255,255,255,0.22)'; g.lineWidth = on ? 3.5 : 1.5; if (on) { g.shadowColor = GOLD; g.shadowBlur = 18; } g.stroke(); g.shadowBlur = 0;
      text(g, '0' + (i + 1), -TW / 2 + 22, -TH / 2 + 22, 14, on ? GOLD : '#6c6f78', { weight: 700 });
      text(g, 'THE', 0, -TH / 2 + 46, 13, '#9a9da7', { ls: '5px', weight: 700 });
      g.save(); g.font = `800 25px ${V.FONT.sans}`; const nw = g.measureText(name).width; g.restore();
      text(g, name, 0, -TH / 2 + 74, Math.min(25, 25 * (TW - 22) / nw), on ? GOLD : WHITE, { ls: '0.5px' });
      text(g, l1, 0, TH / 2 - 46, 19, '#c9ccd4', { font: V.FONT.serif, weight: 'italic 400' });
      text(g, l2, 0, TH / 2 - 24, 19, '#c9ccd4', { font: V.FONT.serif, weight: 'italic 400' });
      g.restore();
    });
    g.fillStyle = WHITE; V.roundRect(g, -150, CH / 2 - 82, 300, 58, 29); g.fill(); text(g, 'TAKE IT · LINK IN BIO  →', 0, CH / 2 - 53, 19, '#0d0e12', { ls: '2px' });
    g.restore();
  }

  function gait(base, ph, A = 9) {   // planted-feet walk cycle (Ep. 17)
    const sn = Math.sin(ph), cs = Math.cos(ph), p = V.shift(base, 1.6, -1.6 * (1 - Math.abs(sn)) + 0.5);
    p.fF = [base.fF[0] + A * sn, -5 - 5 * Math.max(0, cs)]; p.fB = [base.fB[0] - A * sn, -5 - 5 * Math.max(0, -cs)];
    p.hF = [base.hF[0] + 1.6 - 8 * sn, base.hF[1] - 1.5 * Math.abs(sn)]; p.hB = [base.hB[0] + 1.6 + 8 * sn, base.hB[1] - 1.5 * Math.abs(sn)];
    p.hd = [(base.hd || [0, 0])[0] + 0.6, (base.hd || [0, 0])[1] + 0.6 * Math.abs(sn)]; return p;
  }
  // ─────────── 8 + 9 · ONE CONTINUOUS SHOT across the cut. Same stage and light in both scenes; everything runs on absolute time.
  // Right after "quiz" the quiz card is pulled away to the right, and from the left the Unreadable walks into his own white light,
  // book held at his side, decelerating to a natural stop in the centre; on "Unreadable" he lifts the book to his chest, toward the viewer.
  const FIN = { slide0: 31.3, slide1: 31.95, walk0: 31.25, walk1: 32.45, x0: -170, x1: 230, raise: 32.96, S: 1.2 };   // enters after "quiz", stops left of centre, points up on "Unreadable"   // he enters right after "quiz"
  function finale(T) {
    const card = ease.inOut(V.clamp((T - FIN.slide0) / (FIN.slide1 - FIN.slide0)));
    if (T < FIN.walk0) return { card, s: null, walk: 0 };
    const u = V.clamp((T - FIN.walk0) / (FIN.walk1 - FIN.walk0)), dist = (FIN.x1 - FIN.x0) * (1 - Math.pow(1 - u, 2.2));   // walks in, eases to a stop
    const x = FIN.x0 + dist, moving = u < 1, A = 9 * (moving ? Math.min(1, (1 - u) * 3 + 0.25) : 0);
    const hold = Object.assign({}, PO.stand, { hF: [6, -50], hB: [-3, -50], eF: [0.3, 1], eB: [0.3, 1] });                      // arms relaxed
    const show = Object.assign({}, PO.stand, { hF: [30, -138], hB: [-3, -50], eF: [0.2, -0.4], eB: [0.3, 1], C: [1, -89], hd: [1, -1] });   // points up at the book
    const r = ease.out(V.clamp((T - FIN.raise + 0.05) / 0.28));
    let pose = moving ? gait(hold, dist * Math.PI / 2 / (9 * 4.3 * FIN.S), A) : alive(hold, T, 1);
    pose = V.lerpPose(pose, alive(show, T, 1), r);
    const s = V.St({ x, s: FIN.S, face: 1, pose, expr: 'assured', beam: 0.4 + 0.75 * u, beamX: x + 40, beamW: 1.1 });
    return { card, s, raise: r, walk: u };
  }
  function finaleBack(g, T) {   // the same soft red / white light under both scenes; the white one gathers as he arrives
    const w = finale(T).walk || 0;
    for (const [x, c] of [[RX - 40, `rgba(229,33,43,${(0.32 * (1 - 0.6 * w)).toFixed(3)})`], [SX + 40, `rgba(240,243,250,${(0.3 * (1 - 0.5 * w)).toFixed(3)})`]]) {
      const gr = g.createLinearGradient(0, 200, 0, F); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, c); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - 90, -300); g.lineTo(x + 90, -300); g.lineTo(x + 300, F + 80); g.lineTo(x - 300, F + 80); g.closePath(); g.fill();
    }
  }
  function finaleBook(g, T) {   // the book appears in the centre as he points: crisp, native size (643×1040 art drawn at ~1:1), gentle float
    const k = ease.out(V.clamp((T - FIN.raise + 0.05) / 0.3)); if (k <= 0 || !V.img.cover) return;
    g.save(); g.imageSmoothingQuality = 'high'; g.globalAlpha = k; V.bookCover(g, V.img.cover, 610, 1010 + 30 * (1 - k) + Math.sin(T * 1.6) * 5, 640, 0.94 + 0.06 * k, 0); g.restore();
  }

  // ─────────── 8 · "Want to know what's really driving your spending? Take the free quiz in my bio." — the card pops on "Want"; its four
  // types light up on "driving", the selector scans from "spending"; the button pulses from "Take"; after "bio" it slides out (finale)
  V.actions.m_quiz = function (tl, sc) {
    const T = tl + sc.start, fin = finale(T);
    const WA = wordAt(sc, 'want'), DR = wordAt(sc, 'driving'), SPN = wordAt(sc, 'spending'), TK = wordAt(sc, 'take');
    const k = V.pop(tl - WA, 0.24), scan = tl < DR ? -1 : tl < SPN + 0.3 ? 9 : Math.floor((tl - SPN - 0.3) / 0.2) % 4;
    return {
      figs: fin.s ? [fin.s] : [],
      back(g) { finaleBack(g, T); },
      fg(g) {
        if (fin.card >= 1) return;
        const y = 1230 + Math.sin(tl * 1.7) * 7; g.save(); g.translate(1000 * fin.card, -40 * fin.card); g.rotate(0.12 * fin.card);
        quizCard4(g, 540, y, 1.3 * k, tl, WA, scan === 9 ? -1 : scan, scan === 9);
        if (tl > TK) { const p = 0.5 + 0.5 * Math.sin((tl - TK) * 6); g.strokeStyle = `rgba(255,255,255,${0.35 + 0.5 * p})`; g.lineWidth = 3 + 2 * p;
          V.roundRect(g, 540 - 200, y + 1.3 * 218 - 2, 400, 80, 40); g.stroke(); }
        g.restore();
      },
    };
  };

  // ─────────── 9 · "Become Unreadable." — the same shot continues (no cut to black): the card finishes leaving, he stops in his light,
  // on "Unreadable" he points up and the book appears in the centre. UNREADABLE under him, LINK IN BIO below; a slow push-in.
  V.actions.m_book = function (tl, sc) {
    const T = tl + sc.start, fin = finale(T), UN = wordAt(sc, 'unreadable'), push = ease.inOut(seg(tl, 0.7, sc.dur));
    return {
      figs: fin.s ? [fin.s] : [], cam: { z: 1 + 0.06 * push, y: -30 * push },
      back(g) { finaleBack(g, T); },
      fg(g) {   // the last of the card leaving, then the book
        finaleBook(g, T);
        if (fin.card >= 1) return; g.save(); g.translate(1000 * fin.card, -40 * fin.card); g.rotate(0.12 * fin.card);
        quizCard4(g, 540, 1230, 1.3, 99, 0, -1, false); g.restore();
      },
      overlay(g) {
        const a = ease.out(seg(tl, UN + 0.1, UN + 0.4));
        if (a > 0 && fin.s) { const lx = 540 + (fin.s.x - 540) * V.cam.z - V.cam.px * V.cam.z; text(g, 'UNREADABLE', lx + 6, 1452, 31, '#F4F5F7', { weight: 700, ls: '10px', alpha: a }); }
        text(g, 'LINK IN BIO', 540, 1640, 32, '#E8EAEE', { ls: '9px', alpha: a });
      },
    };
  };
})();
