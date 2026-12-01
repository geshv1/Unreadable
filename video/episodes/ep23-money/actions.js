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
  // projector flicker: 0 → 1 with a stutter, like a big lamp catching
  const lampAt = (tl, t0) => { const d = tl - t0; return d < 0 ? 0 : d < 0.05 ? 1 : d < 0.09 ? 0.25 : d < 0.14 ? 1 : d < 0.17 ? 0.6 : 1; };
  const flashAt = (tl, t0) => (tl < t0 ? 0 : Math.exp(-(tl - t0) / 0.16));

  // ─────────── 1 · HOOK "Two men. Two different worlds." — pitch black. "Two": the red projector bangs on → the Reactive, bouncing, angry,
  // feinting. "men.": the white one → the Unreadable (buzz cut), compact and controlled. Then the exchange: the Reactive throws a big
  // right hand, the Unreadable sways back out of range and counters — the camera drops into slow motion as it lands (both projectors
  // flare, a shockwave ring, floor dust), then time snaps back: the Reactive reels, the Unreadable resets his guard, quietly proud.
  // Camera: one slow push from wide, drifting across the stage, with a small punch-in on the impact.
  V.actions.m_hook = function (tl, sc) {
    const onR = lampAt(tl, 0.1), onW = lampAt(tl, 0.38), fR = flashAt(tl, 0.1), fW = flashAt(tl, 0.38), amb = 0.45 * onR + 0.55 * onW;
    // time warp: real time → action time, slow motion (×0.3) around the impact
    const S0 = 1.36, SL = 0.5, RATE = 0.3, IMPACT = 1.46;
    const at = tl < S0 ? tl : tl < S0 + SL ? S0 + (tl - S0) * RATE : S0 + SL * RATE + (tl - S0 - SL);
    const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;
    // ── Reactive: bounce + a quick feint (0.6), wind-up (0.95–1.1), the big right hand (1.1–1.24), eats the counter (1.46), reels, re-guards
    const rG = Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hB: [14, -76], hF: [26, -80], hd: [3, 1] });
    const rFeint = Object.assign({}, rG, { C: [8, -84], hF: [40, -86], hd: [6, 2] });
    const rWind = Object.assign({}, rG, { C: [-2, -84], P: [-6, -52], hF: [4, -84], hB: [16, -80], hd: [0, 1] });
    const rPunch = Object.assign({}, rG, { C: [14, -82], P: [2, -51], fB: [-28, -5], fF: [26, -5], hF: [58, -88], hB: [12, -78], hd: [10, 3] });
    const rHit = Object.assign({}, rG, { C: [-6, -84], P: [-6, -52], hF: [20, -70], hB: [6, -72], hd: [-9, -3] });
    let rp = poseAt(at, [[0, rG], [0.58, rG], [0.66, rFeint], [0.76, rG], [0.95, rG], [1.1, rWind], [1.22, rPunch], [1.3, rPunch], [1.42, rG], [IMPACT, rHit], [1.62, rHit], [1.95, rG], [9, rG]]);
    const busy = at > 0.9 && at < 1.9;
    rp = V.shift(rp, busy ? 0 : Math.sin(at * 19) * 1.4, busy ? 0 : hop(at, 3.0, 6.5), true);
    const rx = RX - 15 + 10 * Math.sin(at * 4.6) * (busy ? 0 : 1) + 46 * ease.inOut(V.seg(at, 1.08, 1.24)) - 36 * ease.out(V.seg(at, IMPACT, 1.62)) - 10 * ease.inOut(V.seg(at, 1.62, 2.2));
    const rExpr = at < 1.05 ? (at > 0.6 && at < 0.78 ? 'shout' : 'angry') : at < IMPACT ? 'shout' : at < 1.9 ? 'shock' : 'angry';
    // ── Unreadable: compact guard; sways back from the right hand (1.12–1.3), counters with a straight (1.32–1.46), resets; never rattled
    const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hB: [12, -78], hF: [22, -82] });
    const sBack = Object.assign({}, sG, { C: [-12, -82], P: [-8, -52], hd: [-6, 2], hB: [6, -80], hF: [16, -84] });
    const sCounter = Object.assign({}, sG, { C: [8, -84], P: [-2, -52], fF: [20, -5], hF: [54, -90], hB: [10, -80], hd: [5, 1] });
    let sp = poseAt(at, [[0, sG], [1.1, sG], [1.26, sBack], [1.32, sBack], [IMPACT, sCounter], [1.56, sCounter], [1.85, sG], [9, sG]]);
    sp = V.shift(sp, 0, busy ? 0 : hop(at + 0.2, 1.9, 3.2), true);
    const sx = SX + 25 - 5 * Math.sin(at * 3.1 + 1) * (busy ? 0 : 1) + 22 * ease.inOut(V.seg(at, 1.1, 1.28)) - 30 * ease.inOut(V.seg(at, 1.3, IMPACT)) + 8 * ease.inOut(V.seg(at, 1.6, 1.9));
    const sExpr = at < 1.6 ? 'focus' : 'assured';
    const hit = at >= IMPACT ? Math.exp(-(tl - (S0 + (IMPACT - S0) / RATE)) / 0.35) : 0;   // impact pulse (real time)
    const r = V.R({ x: rx, pose: rp, expr: rExpr, mouth: 0.6, beam: onR * (1 + 0.7 * fR + 0.5 * hit), tint: 1 - onR });
    const st = V.St({ x: sx, pose: sp, expr: sExpr, beam: onW * (1 + 0.7 * fW + 0.5 * hit), tint: 1 - onW });
    // camera: slow push from wide with a lateral drift; a small punch-in + tilt on the impact
    const push = ease.inOut(V.seg(tl, 0, sc.dur));
    const z = (0.84 + 0.16 * push) * (1 + 0.07 * hit), cx = -40 + 60 * push, cy = -20 * push;
    return { figs: [onR > 0 ? r : null, onW > 0 ? st : null].filter(Boolean), cam: { z, x: cx, y: cy, r: 0.018 * hit },
      back(g) { g.save(); g.fillStyle = `rgba(0,0,0,${(1 - amb).toFixed(3)})`; g.fillRect(-2000, -2000, 5100, 5500); g.restore();
        glow(g, RX, F - 420, 520, `rgba(229,33,43,${(0.07 * onR + 0.05 * hit).toFixed(3)})`); glow(g, SX, F - 420, 520, `rgba(235,240,255,${(0.06 * onW + 0.05 * hit).toFixed(3)})`); },
      front(g) {
        g.save(); g.globalCompositeOperation = 'lighter';   // the projector flash floods over the man it hits
        if (fR > 0.01) glow(g, r.x, F - 300, 430, `rgba(255,110,110,${(0.55 * fR).toFixed(3)})`);
        if (fW > 0.01) glow(g, st.x, F - 300, 430, `rgba(255,255,255,${(0.55 * fW).toFixed(3)})`);
        g.restore();
        if (at >= IMPACT && hit > 0.02) {   // the counter lands: shockwave ring + spark lines at the jaw, dust off the floor
          const H = V.figPoint(r, 'H'), u = 1 - hit;
          g.save(); g.strokeStyle = `rgba(255,255,255,${0.9 * hit})`; g.lineWidth = 6 * hit + 1; g.beginPath(); g.arc(H[0] + 20, H[1], 30 + 170 * u, 0, 6.283); g.stroke();
          g.lineWidth = 4; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.3, r0 = 40 + 120 * u, r1 = r0 + 40 * hit; g.beginPath(); g.moveTo(H[0] + 20 + Math.cos(a) * r0, H[1] + Math.sin(a) * r0); g.lineTo(H[0] + 20 + Math.cos(a) * r1, H[1] + Math.sin(a) * r1); g.stroke(); }
          g.fillStyle = `rgba(200,200,210,${0.35 * hit})`; for (let k = 0; k < 10; k++) { const fx = (k < 5 ? r.x : st.x) + (k % 5 - 2) * 30 * (1 + u), fy = F - 6 - 30 * u * ((k * 7) % 3); g.beginPath(); g.arc(fx, fy, 6 + 10 * u, 0, 6.283); g.fill(); }
          g.restore();
        }
      },
      fg: (g) => edges(g, 0.3 + 0.2 * push),
      overlay(g) { const a = ease.inOut(seg(tl, 2.1, 2.5)); if (a > 0) { g.save(); g.globalAlpha = a; V.drawLabels(g, V.cam.z, V.cam.px, null, V.ep.labelY, V.ep.labelNames); g.restore(); } },
    };
  };

  // ─────────── 2 · "The first one spends to be seen." — a ring light, a phone filming him, price tags hanging off him; flashes on "seen"
  V.actions.m_spends = function (tl) {
    tl += 0.24;   // the scene now starts on its sentence; beats stay on the words
    const r = V.R({ x: 600, s: 1.1, pose: alive(PO.selfie || PO.phoneUp || PO.phone, tl), expr: 'grin', mouth: 0.4 });
    return {
      figs: [r], cam: { z: 1.04 },
      back(g) { glow(g, 330, F - 560, 320, 'rgba(255,255,255,0.10)'); },
      mid(g) {   // ring light on its stand
        g.save(); g.strokeStyle = '#3b3e4a'; g.lineWidth = 8; g.beginPath(); g.moveTo(330, F); g.lineTo(330, F - 470); g.moveTo(330, F); g.lineTo(270, F - 2); g.moveTo(330, F); g.lineTo(390, F - 2); g.stroke();
        g.shadowColor = '#fff'; g.shadowBlur = 40; g.strokeStyle = '#f7f7ff'; g.lineWidth = 16; g.beginPath(); g.arc(330, F - 560, 90, 0, 6.283); g.stroke(); g.restore();
      },
      front(g) {
        const H = V.figPoint(r, 'hF'); V.phone(g, H[0], H[1] - 30, 0.15, 90, 'on', tl);
        const pts = [V.figPoint(r, 'hB'), V.figPoint(r, 'C'), V.figPoint(r, 'P'), V.figPoint(r, 'hF')], labs = ['$899', '$1,200', '$340', '$75'];
        pts.forEach((p, i) => tag(g, p[0] + (i % 2 ? 26 : -20), p[1] + 6, labs[i], V.pop(tl - 0.25 - i * 0.18, 0.2), Math.sin(tl * 3 + i) * 0.2, i === 1 ? RED : '#e8eaee'));
        bag(g, 760, F, 70, 90, RED, V.pop(tl - 0.3, 0.2)); bag(g, 840, F, 60, 74, '#e8eaee', V.pop(tl - 0.45, 0.2)); bag(g, 905, F, 76, 104, GOLD, V.pop(tl - 0.6, 0.2));
        for (let i = 0; i < 7; i++) { const u = ((tl - 0.3) * 0.9 + i / 7) % 1; if (tl < 0.3) break; heart(g, H[0] + 30 + Math.sin(i * 2 + tl * 3) * 30, H[1] - 60 - u * 260, 1.3 + (i % 3) * 0.3, (1 - u) * 0.9); }
        g.save(); g.fillStyle = Math.sin(tl * 8) > 0 ? RED : '#5a1a1e'; V.roundRect(g, 120, F - 760, 150, 52, 26); g.fill(); text(g, '● REC', 195, F - 734, 24, WHITE, { ls: '4px' }); g.restore();
        if (tl > 1.6) for (let i = 0; i < 3; i++) { const u = (tl - 1.6 - i * 0.14) / 0.25; if (u < 0 || u > 1) continue;
          const x = [820, 300, 900][i], y = [F - 640, F - 300, F - 260][i]; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 160, `rgba(255,255,255,${(1 - u) * 0.8})`); g.restore(); }
      },
    };
  };

  // ─────────── 3 · "New watch. New car. New debt. It's all for the audience." — a gold watch snaps on, car keys spin, then a DEBT
  // ball-and-chain slams onto his ankle; "the audience": a row of dark heads with phones up, filming him
  V.actions.m_items = function (tl) {
    tl += 0.23;   // the scene now starts on its sentence; beats stay on the words
    const W = 0.5, C = 1.42, D = 2.45, A = 3.35;
    const pose = tl < C ? PO.flex || PO.stand : tl < D ? PO.wave || PO.stand : tl < A ? PO.flinch || PO.stand : PO.selfie || PO.phone;
    const r = V.R({ x: 480, s: 1.15, pose: alive(pose, tl), expr: tl < D ? 'grin' : tl < A ? 'nervous' : 'grin', mouth: 0.5 });
    return {
      figs: [r], shake: tl > D && tl < D + 0.12 ? 9 : 0,
      back(g) { const k = V.pop(tl - C, 0.22); if (k > 0) { glow(g, 820, F - 260, 300, 'rgba(242,193,78,0.12)'); V.icon(g, 'car', 820, F - 200, 2.6 * k, 0.9); tag(g, 900, F - 330, '$640/mo', k * 1.2, Math.sin(tl * 2.6) * 0.12); } },
      front(g) {
        const wk = V.pop(tl - W, 0.18); if (wk > 0) { const h = V.figPoint(r, 'hF'); g.save(); g.translate(h[0], h[1] + 6); g.scale(wk, wk);
          g.fillStyle = '#8a6a1c'; g.fillRect(-14, -26, 28, 52); g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, 18, 0, 6.283); g.fill(); g.fillStyle = '#16171d'; g.beginPath(); g.arc(0, 0, 12, 0, 6.283); g.fill();
          g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -8); g.moveTo(0, 0); g.lineTo(6, 2); g.stroke();
          g.restore(); g.save(); tag(g, h[0] + 40, h[1] - 60, '$899', V.pop(tl - W - 0.1, 0.2) * 1.2, Math.sin(tl * 3) * 0.15); g.restore(); g.save(); g.translate(h[0], h[1] + 6); g.scale(wk, wk);
          if (tl < W + 0.5) { g.globalCompositeOperation = 'lighter'; glow(g, 8, -8, 60, `rgba(255,230,160,${0.8 * (1 - (tl - W) / 0.5)})`); } g.restore(); }
        if (tl > C) { const h = V.figPoint(r, 'hB'), a = tl * 14; g.save(); g.translate(h[0], h[1]); g.strokeStyle = '#c9ccd4'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 14, 0, 6.283); g.stroke();
          for (const o of [0, Math.PI]) { g.save(); g.rotate(a + o); g.fillStyle = o ? '#9a9da7' : '#16171d'; V.roundRect(g, 10, -9, 46, 18, 6); g.fill(); g.restore(); } g.restore(); }
        if (tl > D) { const f = V.figPoint(r, 'fB'), u = ease.out(V.clamp((tl - D) / 0.14)), bx = f[0] + 250, by = F - 46;
          g.save(); g.strokeStyle = '#6a6e7c'; g.lineWidth = 6; for (let i = 0; i <= 7; i++) { const q = i / 7; g.beginPath(); g.ellipse(V.lerp(f[0], bx, q), V.lerp(f[1] - 10, by - 10, q) + Math.sin(q * Math.PI) * 18, 12, 7, i % 2 ? 0 : 1.4, 0, 6.283); g.stroke(); }
          g.fillStyle = '#111217'; g.beginPath(); g.arc(bx, by - (1 - u) * 260, 52, 0, 6.283); g.fill(); g.strokeStyle = '#3a3c48'; g.lineWidth = 4; g.stroke();
          text(g, 'DEBT', bx, by - (1 - u) * 260 + 2, 26, RED, { ls: '3px' }); g.restore();
          if (u >= 1) tag(g, bx + 40, by - 70, '-$18,400', V.pop(tl - D - 0.2, 0.2) * 1.2, -0.1, RED); }
      },
      fg(g) {   // the audience: dark heads in the foreground, phones raised, screens lit
        const k = ease.out(seg(tl, A - 0.05, A + 0.35)); if (k <= 0) return;
        for (let i = 0; i < 6; i++) { const x = 90 + i * 180 + (i % 2) * 20, y = 1990 - 260 * k + (i % 2) * 40;
          g.save(); g.fillStyle = '#050608'; g.strokeStyle = 'rgba(120,125,140,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 70, 62, 0, 6.283); g.stroke(); g.fill(); g.beginPath(); g.ellipse(x, y + 60, 120, 90, 0, Math.PI, 0); g.fill();
          g.translate(x + (i % 2 ? -50 : 50), y - 150); g.rotate(i % 2 ? 0.15 : -0.15); g.fillStyle = '#1b1c22'; V.roundRect(g, -26, -46, 52, 92, 8); g.fill();
          g.fillStyle = `rgba(190,215,255,${0.85 * k})`; V.roundRect(g, -21, -40, 42, 78, 5); g.fill(); g.restore(); }
      },
    };
  };

  // ─────────── 4 · "So he earns more, and keeps nothing. His salary pays for the act." — a SALARY tank fills, then drains through a
  // pipe into a funnel labelled THE ACT (watch, car, plane, cash flying in); under him: SAVED $0
  V.actions.m_earns = function (tl) {
    tl += 0.23;   // the scene now starts on its sentence; beats stay on the words
    const fill = ease.inOut(seg(tl, 0.6, 1.25)) - ease.inOut(seg(tl, 1.55, 2.4)), ACT = 3.95;
    const r = V.R({ x: 300, s: 1.05, pose: alive(tl < 1.5 ? PO.stand : PO.shrug, tl), expr: tl < 1.5 ? 'grin' : tl < 3 ? 'nervous' : 'shame' });
    return {
      figs: [r],
      front(g) {
        { const k = V.pop(tl - 0.3, 0.2), tear = ease.in(V.clamp((tl - 1.3) / 0.6)); if (k > 0) { g.save(); g.translate(900, 700); g.scale(k, k);
          g.fillStyle = '#e8eaee'; V.roundRect(g, -70, -70, 140, 150, 10); g.fill(); g.fillStyle = RED; V.roundRect(g, -70, -70, 140, 38, 10); g.fill(); g.fillRect(-70, -44, 140, 12);
          text(g, 'PAYDAY', 0, -51, 20, WHITE, { ls: '3px' }); text(g, '1', 0, 22, 62, '#121318');
          if (tear > 0) { g.save(); g.translate(60 * tear, 300 * tear); g.rotate(0.8 * tear); g.globalAlpha = 1 - tear; g.fillStyle = '#d8d9de'; V.roundRect(g, -70, -32, 140, 112, 8); g.fill(); g.restore(); }
          g.restore(); } }
        const tx = 640, top = F - 600, h = 520;
        g.save(); g.fillStyle = 'rgba(12,13,18,0.9)'; V.roundRect(g, tx - 85, top, 170, h, 20); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.stroke();
        const lv = Math.max(0, fill) * (h - 20); const lg = g.createLinearGradient(0, top + h - lv, 0, top + h); lg.addColorStop(0, '#f6d27a'); lg.addColorStop(1, '#c9952b');
        g.fillStyle = lg; V.roundRect(g, tx - 75, top + h - 10 - lv, 150, lv, 14); g.fill(); g.restore();
        text(g, 'SALARY', tx, top - 34, 26, WHITE, { ls: '6px' });
        text(g, '$' + Math.round(4200 * Math.max(0, fill)).toLocaleString('en-US'), tx, top + 60, 34, '#121318', { alpha: fill > 0.15 ? 1 : 0 });
        if (tl > 1.4) {   // the pipe + THE ACT funnel
          const k = ease.out(seg(tl, 1.4, 1.7)), fx = 900, fy = F - 300;
          g.save(); g.globalAlpha = k; g.strokeStyle = '#4a4d5a'; g.lineWidth = 16; g.beginPath(); g.moveTo(tx, top + h); g.lineTo(tx, F - 40); g.lineTo(fx, F - 40); g.lineTo(fx, fy + 130); g.stroke();
          const lit = tl > ACT ? 1 : 0.5; g.fillStyle = tl > ACT ? RED : '#2a2c35'; g.beginPath(); g.moveTo(fx - 120, fy - 60); g.lineTo(fx + 120, fy - 60); g.lineTo(fx + 22, fy + 80); g.lineTo(fx - 22, fy + 80); g.closePath(); g.fill();
          text(g, 'THE ACT', fx, fy - 10, 30, WHITE, { ls: '4px', alpha: lit }); g.restore();
          if (tl > 1.55 && tl < 2.6) for (let i = 0; i < 7; i++) { const u = ((tl - 1.55) * 1.6 + i / 7) % 1, x = V.lerp(tx + 40, fx, u), y = top + 200 - Math.sin(u * Math.PI) * 220;
            V.icon(g, ['watch', 'car', 'plane', 'money'][i % 4], x, y, 0.9, 0.9); }
        }
        if (tl > 2.1) { const k = V.pop(tl - 2.1, 0.2); g.save(); g.translate(300, F - 700); g.scale(k, k); g.fillStyle = 'rgba(8,10,16,0.88)'; V.roundRect(g, -130, -34, 260, 68, 12); g.fill();
          g.strokeStyle = RED; g.lineWidth = 2; g.stroke(); text(g, 'SAVED  $0', 0, 1, 32, RED, { ls: '4px' }); g.restore(); }
      },
    };
  };

  // ─────────── 5 · "The second one buys nothing to impress. Not cheap. Just quiet." — the Unreadable alone; a scanner finds NO LABELS;
  // a CHEAP tag pops up and is struck through; "Just quiet": a gold ring, a small, assured nod
  V.actions.m_second = function (tl) {
    tl += 0.23;   // the scene now starts on its sentence; beats stay on the words
    const s = V.St({ x: 540, s: 1.15, face: -1, pose: alive(PO.stand, tl, 1), expr: tl < 3.9 ? 'focus' : 'assured' });
    if (tl > 4.0 && tl < 4.5) s.pose.hd = [s.pose.hd[0], s.pose.hd[1] + 2.5 * Math.sin(seg(tl, 4.0, 4.5) * Math.PI)];
    return {
      figs: [s], cam: { z: 1.04 },
      back(g) { glow(g, 540, F - 320, 420, 'rgba(235,240,255,0.08)'); },
      front(g) {
        const a = ease.out(seg(tl, 0.3, 0.6)) * (1 - ease.inOut(seg(tl, 2.7, 3.0)));
        if (a > 0) scan(g, s, seg(tl, 0.35, 2.6), tl > 1.9 ? 'NO LABELS' : 'SCANNING…', '#9fd3ff', a);
        { const k = V.pop(tl - 0.6, 0.2); if (k > 0) { const jx = 230, jy = F - 150; g.save(); g.translate(jx, jy); g.scale(k, k);
          g.strokeStyle = '#3b3e4a'; g.lineWidth = 8; g.beginPath(); g.moveTo(-50, 0); g.lineTo(-60, 150); g.moveTo(50, 0); g.lineTo(60, 150); g.stroke(); g.fillStyle = '#2a2c35'; g.fillRect(-70, -8, 140, 14);
          const n = Math.min(9, Math.floor(V.clamp((tl - 0.8) / 4) * 9)); for (let i = 0; i < n; i++) coin(g, (i % 3 - 1) * 20, -24 - Math.floor(i / 3) * 18, 14, 1, 0.6);
          g.strokeStyle = 'rgba(220,235,255,0.6)'; g.lineWidth = 4; V.roundRect(g, -48, -120, 96, 112, 18); g.stroke(); g.fillStyle = 'rgba(220,235,255,0.08)'; g.fill();
          g.fillStyle = '#6a6e7c'; g.fillRect(-36, -132, 72, 14); text(g, 'SAVINGS', 0, 30, 18, '#9a9da7', { ls: '4px' }); g.restore(); } }
        const c = V.pop(tl - 3.0, 0.2), st = ease.out(seg(tl, 3.3, 3.55)), cf = 1 - ease.inOut(seg(tl, 3.85, 4.15));
        if (c > 0 && cf > 0) { g.save(); g.globalAlpha = cf; tag(g, 800, F - 480, 'CHEAP', c * 1.6, -0.12, '#e8eaee');
          if (st > 0) { g.strokeStyle = RED; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(720, F - 380); g.lineTo(720 + 170 * st, F - 450); g.stroke(); } g.restore(); }
        if (tl > 4.0) { const H = V.figPoint(s, 'H'); g.save(); g.globalAlpha = 0.5 * ease.out(seg(tl, 4.0, 4.4)); g.strokeStyle = GOLD; g.lineWidth = 3;
          g.beginPath(); g.arc(H[0], H[1], 110, 0, 6.283); g.stroke(); g.restore(); }
      },
    };
  };

  // ─────────── 6 · "Loud money disappears. Quiet money grows." — side by side: the Reactive's coins burst out and vanish; the
  // Unreadable's coins drop in silently and stack into a growing gold column
  V.actions.m_loud = function (tl) {
    tl += 0.3;   // the scene now starts on its sentence; beats stay on the words
    const r = V.R({ x: RX, pose: alive(tl < 0.4 ? PO.stand : PO.shrug, tl), expr: tl < 0.4 ? 'grin' : 'shame' });
    const s = V.St({ x: SX - 40, pose: alive(PO.stand, tl, 1), expr: tl > 2.2 ? 'assured' : 'focus' });
    return {
      figs: [r, s],
      front(g) {
        const mh = V.figPoint(r, 'hF'), mk = V.pop(tl - 0.25, 0.18);
        if (mk > 0) { g.save(); g.translate(mh[0], mh[1]); g.rotate(-0.5); g.scale(mk, mk); g.fillStyle = RED; g.beginPath(); g.moveTo(0, -12); g.lineTo(80, -40); g.lineTo(80, 40); g.lineTo(0, 12); g.closePath(); g.fill();
          g.fillStyle = '#e8eaee'; g.beginPath(); g.ellipse(80, 0, 10, 40, 0, 0, 6.283); g.fill(); g.fillStyle = '#16171d'; g.fillRect(-26, -12, 28, 24); g.restore(); }
        const H = mk > 0 ? [mh[0] + 60, mh[1] - 50] : V.figPoint(r, 'C'), rnd = V.rng(3);
        for (let i = 0; i < 16; i++) { const t0 = 0.35 + rnd() * 0.5, d = tl - t0; if (d < 0) continue; const vx = (rnd() - 0.5) * 900, vy = -500 - rnd() * 500;
          const x = H[0] + vx * d, y = H[1] + vy * d + 900 * d * d, a = Math.max(0, 1 - d / 0.9); if (a > 0) coin(g, x, y, 18, a, tl * 9 + i); }
        const n = Math.floor(V.clamp((tl - 2.0) / 1.2) * 14), bx = SX + 140;
        for (let i = 0; i < n; i++) coin(g, bx, F - 18 - i * 16, 26, 1, 0);
        if (tl > 2.0 && n < 14) { const d = ((tl - 2.0) * 14 / 1.2) % 1; coin(g, bx, V.lerp(F - 600, F - 18 - n * 16, ease.in(d)), 26, 1, 0); }
        if (n > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, bx, F - n * 8, 120 + n * 6, 'rgba(242,193,78,0.18)'); g.restore(); }
        if (n > 6) { const k = V.pop(tl - 2.7, 0.2); g.save(); g.translate(bx + 10, F - 18 - n * 16 - 70); g.scale(k, k); g.fillStyle = 'rgba(8,10,16,0.85)'; V.roundRect(g, -70, -26, 140, 52, 10); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 2; g.stroke(); text(g, '▲ +8% / yr', 0, 1, 22, GOLD, { ls: '2px' }); g.restore(); }
      },
    };
  };

  // ─────────── 7 · "Buying to impress is a tax on insecurity. Stop paying it." — a receipt prints beside him: the purchases, then the
  // line INSECURITY TAX in red; on "Stop paying it." the receipt is torn in half and falls away
  V.actions.m_tax = function (tl) {
    tl += 0.27;   // the scene now starts on its sentence; beats stay on the words
    const TAX = 1.6, RIP = 3.25;   // insecurity → stamped PAID (2.6) → torn
    const r = V.R({ x: 330, s: 1.1, pose: alive(tl < RIP ? PO.stand : PO.flinch || PO.stand, tl), expr: tl < TAX ? 'neutral' : tl < RIP ? 'nervous' : 'shock' });
    const rows = [['NEW WATCH', '$899'], ['CAR / MONTH', '$640'], ['DESIGNER FIT', '$420'], ['BOTTLE SERVICE', '$300']];
    return {
      figs: [r],
      front(g) {
        const x = 720, top = 640, W = 360, len = ease.out(seg(tl, 0.1, 1.2)) * 640, rip = ease.in(V.clamp((tl - RIP) / 0.8));
        const draw = (clipL, clipR, dx, dy, rot) => {
          g.save(); g.translate(x + dx, top + dy); g.rotate(rot); g.beginPath(); g.rect(clipL, -10, clipR - clipL, len + 40); g.clip();
          g.fillStyle = '#ecebe6'; g.beginPath(); g.moveTo(-W / 2, 0); g.lineTo(W / 2, 0); g.lineTo(W / 2, len);
          for (let i = 0; i <= 18; i++) g.lineTo(W / 2 - i * W / 18, len + (i % 2 ? 10 : 0)); g.closePath(); g.fill();
          text(g, 'RECEIPT', 0, 40, 26, '#121318', { ls: '8px' });
          rows.forEach(([a, b], i) => { const y = 100 + i * 56; if (y > len - 20) return; g.save(); g.font = `600 22px ${V.FONT.sans}`; g.fillStyle = '#2a2c35'; g.textBaseline = 'middle';
            g.textAlign = 'left'; g.fillText(a, -W / 2 + 22, y); g.textAlign = 'right'; g.fillText(b, W / 2 - 22, y); g.restore(); });
          if (tl > TAX && len > 420) { const k = V.pop(tl - TAX, 0.2); g.save(); g.translate(0, 360); g.scale(k, k); g.fillStyle = RED; g.fillRect(-W / 2 + 12, -30, W - 24, 60);
            text(g, 'INSECURITY TAX', 0, 1, 28, WHITE, { ls: '3px' }); g.restore(); }
          if (tl > 2.57) { g.save(); g.translate(60, 360); g.rotate(-0.18); g.strokeStyle = RED; g.lineWidth = 5; V.roundRect(g, -80, -34, 160, 68, 8); g.stroke(); text(g, 'PAID', 0, 2, 42, RED, { ls: '6px', alpha: 0.9 }); g.restore(); }
          if (len > 520) { g.save(); g.strokeStyle = '#2a2c35'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(-W / 2 + 20, 440); g.lineTo(W / 2 - 20, 440); g.stroke(); g.restore();
            g.save(); g.font = `800 26px ${V.FONT.sans}`; g.fillStyle = '#121318'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('TOTAL', -W / 2 + 22, 490); g.textAlign = 'right'; g.fillText('EVERYTHING', W / 2 - 22, 490); g.restore(); }
          g.restore();
        };
        if (rip <= 0) draw(-W / 2 - 20, W / 2 + 20, 0, 0, 0);
        if (rip <= 0 && tl > 2.45) { const d = tl - 2.45, down = d < 0.12 ? ease.in(d / 0.12) : 1, lift = ease.out(V.clamp((d - 0.25) / 0.3));
          g.save(); g.translate(x + 60, top + 360 - 300 * (1 - down) - 260 * lift); g.fillStyle = '#5a3a2a'; V.roundRect(g, -22, -150, 44, 110, 12); g.fill(); g.fillStyle = '#2a2c35'; g.fillRect(-70, -44, 140, 40); g.fillStyle = '#8a1a24'; g.fillRect(-64, -6, 128, 10); g.restore(); }
        else { draw(-W / 2 - 20, 0, -60 * rip, 520 * rip, -0.5 * rip); draw(0, W / 2 + 20, 60 * rip, 560 * rip, 0.55 * rip); }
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

  // ─────────── 8 · "Want to know which buttons you're showing? Take the free quiz in my bio." — the quiz card, alive; its four types
  // glow like buttons on "buttons", then the selector scans; the button pulses on "Take the free quiz"
  V.actions.m_quiz = function (tl) {
    tl += 0.31;   // the scene now starts on its sentence; beats stay on the words
    const k = V.pop(tl - 0.1, 0.24), scan = tl < 1.4 ? -1 : tl < 2.2 ? 9 : Math.floor((tl - 2.2) / 0.2) % 4;
    return {
      figs: [],
      back(g) {
        g.save(); g.filter = 'blur(60px)';
        for (const [x, c] of [[RX - 40, 'rgba(229,33,43,0.55)'], [SX + 40, 'rgba(240,243,250,0.6)']]) {
          const gr = g.createLinearGradient(0, 200, 0, F); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, c); g.fillStyle = gr;
          g.beginPath(); g.moveTo(x - 90, -300); g.lineTo(x + 90, -300); g.lineTo(x + 300, F + 80); g.lineTo(x - 300, F + 80); g.closePath(); g.fill();
        }
        g.restore();
      },
      fg(g) {
        const y = 1230 + Math.sin(tl * 1.7) * 7;
        glow(g, 540, y, 520, 'rgba(242,193,78,0.12)');
        quizCard4(g, 540, y, 1.3 * k, tl, 0.1, scan === 9 ? -1 : scan, scan === 9);
        if (tl > 2.9) { const p = 0.5 + 0.5 * Math.sin((tl - 2.9) * 6); g.save(); g.shadowColor = '#fff'; g.shadowBlur = 30 * p; g.strokeStyle = `rgba(255,255,255,${0.6 * p})`; g.lineWidth = 3;
          V.roundRect(g, 540 - 200, y + 1.3 * 218 - 2, 400, 80, 40); g.stroke(); g.restore(); }
      },
    };
  };

  // ─────────── 9 · "Become Unreadable." — the book, alone, in a gold light; held a beat after the voice
  V.actions.m_book = function (tl) {
    tl += 0.18;   // the scene now starts on its sentence; beats stay on the words
    const k = V.pop(tl - 0.15, 0.26);
    return {
      figs: [],
      fg(g) {
        glow(g, 540, 1150, 560, `rgba(242,193,78,${0.16 + 0.06 * Math.sin(tl * 2)})`);
        if (V.img.cover && k > 0) V.bookCover(g, V.img.cover, 540, 1150 + Math.sin(tl * 1.6) * 6, 720, k, -0.03);
        text(g, 'LINK IN BIO', 540, 1600, 30, '#E8EAEE', { ls: '8px', alpha: ease.out(seg(tl, 1.0, 1.4)) });
      },
    };
  };
})();
