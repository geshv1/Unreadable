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

  // ─────────── THE REPLY (3.0 s) — "free tonight?" lands on both phones. The Reactive answers in 2 seconds ("YES!! what time??") and again
  // after "nvm" ("ok np" — 1 second). The Unreadable's phone lies face down; three hours pass on its clock; one word: "Tomorrow."
  // And the other side adapts to him at once: "ok, tomorrow works."
  function msg(g, x, y, w, txt, side, k, col, stamp) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k);
    g.font = `600 24px ${V.FONT.sans}`; const tw = Math.min(w, g.measureText(txt).width + 36); g.fillStyle = col; V.roundRect(g, side > 0 ? -tw : 0, -24, tw, 48, 16); g.fill();
    g.fillStyle = col === '#2a2c35' ? '#E8EAEE' : col === '#F4F5F7' ? '#121318' : '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, side > 0 ? -tw + 18 : 18, 1);
    if (stamp) { g.font = `700 16px ${V.FONT.sans}`; g.fillStyle = '#9a9da7'; g.fillText(stamp, side > 0 ? -tw : 0, 38); } g.restore(); }
  V.actions.p_reply = function (tl) {
    const r = V.R({ x: RX - 60, pose: alive(PO.type || PO.phone, tl), expr: tl < 1.3 ? 'grin' : tl < 1.6 ? 'nervous' : 'grin', mouth: 0.3 });
    const s = V.St({ x: SX + 80, pose: alive(tl < 1.7 ? Object.assign({}, PO.stand, { hF: [12, -54] }) : PO.phone, tl, 1), expr: 'assured' });
    return { figs: [r, s],
      mid(g) { g.save(); g.fillStyle = '#1d1e24'; g.fillRect(SX - 160, F - 240, 160, 16); g.fillStyle = '#2a2c35'; g.fillRect(SX - 148, F - 224, 12, 224); g.fillRect(SX - 24, F - 224, 12, 224); g.restore(); },
      front(g) {
        const h = V.figPoint(r, 'hF'); V.phone(g, h[0] + 4, h[1] - 26, 0.1, 76, 'on');
        // the Reactive's thread (left column)
        msg(g, 70, 670, 360, 'free tonight?', -1, on(tl, 0.15), '#2a2c35'); msg(g, 450, 740, 360, 'YES!! what time??', 1, on(tl, 0.45), RED, 'replied in 0:02');
        msg(g, 70, 820, 360, 'nvm', -1, on(tl, 1.2), '#2a2c35'); msg(g, 450, 890, 360, 'ok np', 1, on(tl, 1.4), RED, 'replied in 0:01');
        // the Unreadable: face-down phone + a clock running three hours, then one word — and they adapt to him
        if (tl < 1.7) { g.save(); g.fillStyle = '#16171d'; V.roundRect(g, SX - 120, F - 252, 84, 12, 4); g.fill(); g.restore();
          const ck = on(tl, 0.4); if (ck > 0) { g.save(); g.translate(SX - 78, F - 360); g.scale(ck, ck); g.strokeStyle = '#E8EAEE'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 34, 0, 6.283); g.stroke();
            const a = (tl - 0.4) * 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * 24, -Math.cos(a) * 24); g.moveTo(0, 0); g.lineTo(Math.sin(a / 12) * 16, -Math.cos(a / 12) * 16); g.stroke(); g.restore();
            text(g, '3h', SX - 78, F - 302, 22, '#9a9da7', { ls: '2px', alpha: ck }); } }
        else { const hs = V.figPoint(s, 'hF'); V.phone(g, hs[0] + 4, hs[1] - 26, 0.1, 76, 'on'); }
        msg(g, 640, 670, 360, 'free tonight?', -1, on(tl, 0.2), '#2a2c35'); msg(g, 1010, 750, 360, 'Tomorrow.', 1, on(tl, 1.95), '#F4F5F7', 'replied in 3h');
        msg(g, 640, 850, 380, 'ok, tomorrow works', -1, on(tl, 2.3), '#2a2c35');
      } };
  };

  // ─────────── AN OPEN BOOK (3.2 s) — beside the Reactive, a giant open book: his whole manual, readable from across the room
  // (ANGRY WHEN — ignored · SAYS YES TO — everything · WANTS — approval); a grey hand turns the page. Beside the Unreadable a closed black
  // book with a red wax G: the same hand tries the cover — it lifts an inch and drops shut.
  V.actions.p_book = function (tl) {
    const r = V.R({ x: 150, pose: alive(PO.shrug, tl), expr: 'nervous' });
    const s = V.St({ x: 870, face: -1, pose: alive(PO.stand, tl, 1), expr: 'assured' });
    return { figs: [r, s],
      front(g) {
        // the open book
        const k = on(tl, 0.1, 0.24); if (k > 0) { g.save(); g.translate(420, 1000); g.scale(0.8 * k, 0.8 * k); g.rotate(-0.04);
          g.fillStyle = '#ecebe6'; g.beginPath(); g.moveTo(-220, -150); g.quadraticCurveTo(-110, -175, 0, -150); g.lineTo(0, 150); g.quadraticCurveTo(-110, 125, -220, 150); g.closePath(); g.fill();
          g.beginPath(); g.moveTo(220, -150); g.quadraticCurveTo(110, -175, 0, -150); g.lineTo(0, 150); g.quadraticCurveTo(110, 125, 220, 150); g.closePath(); g.fill();
          g.strokeStyle = '#b9bbc2'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -150); g.lineTo(0, 150); g.stroke();
          const rows = [['ANGRY WHEN', 'ignored'], ['SAYS YES TO', 'everything'], ['WANTS', 'approval']];
          rows.forEach(([a, b], i) => { const ri = on(tl, 0.45 + i * 0.32, 0.18); if (ri <= 0) return; g.save(); g.globalAlpha = Math.min(1, ri);
            text(g, a, -110, -80 + i * 80, 20, RED, { ls: '3px' }); text(g, b, 110, -80 + i * 80, 30, '#121318', { font: V.FONT.serif, weight: 'italic 600' }); g.restore(); });
          // the page being turned by a grey hand at 2.2 s
          const pt = ease.inOut(seg(tl, 2.2, 2.7)); if (pt > 0 && pt < 1) { g.save(); g.scale(Math.cos(pt * Math.PI), 1); g.fillStyle = 'rgba(220,219,212,0.95)'; g.fillRect(0, -150, 220, 300); g.restore(); }
          g.restore(); }
        // the closed book with the seal; the hand tries the cover: it lifts a little and falls shut
        const c = on(tl, 0.3, 0.24); if (c > 0) { const lift = Math.sin(seg(tl, 1.4, 1.9) * Math.PI) * 0.22; g.save(); g.translate(660, 1250); g.scale(0.85 * c, 0.85 * c);
          g.fillStyle = '#d9d4c8'; g.fillRect(-120, -14, 240, 16); g.save(); g.translate(-120, -14); g.rotate(-lift); g.fillStyle = '#121318'; V.roundRect(g, 0, -20, 244, 22, 4); g.fill();
          g.fillStyle = '#9a0c18'; g.beginPath(); g.arc(150, -9, 13, 0, 6.283); g.fill(); g.restore(); g.fillStyle = '#121318'; V.roundRect(g, -122, 2, 244, 14, 4); g.fill(); g.restore();
          const hk = ease.inOut(seg(tl, 1.1, 1.4)) - ease.inOut(seg(tl, 2.0, 2.3)); if (hk > 0) { g.save(); g.globalAlpha = hk; g.fillStyle = '#5a5e6c'; V.roundRect(g, 660 - 140 + 40 * lift, 1160 + 40 * (1 - hk), 70, 50, 20); g.fill(); g.restore(); } }
      } };
  };

  // ─────────── THE ANSWER (3.0 s) — a grey figure starts to ask ("Can you…"). The Reactive's YES card is up before the question is finished;
  // the asker's smile says he knew. The Unreadable holds his card face down — the asker leans in, can't read it, and straightens up, unsure.
  V.actions.p_answer = function (tl) {
    const ask = V.X({ x: 540, y: F - 20, s: 0.85, face: tl < 1.5 ? -1 : 1, pose: alive(PO.explain || PO.stand, tl, 2), tint: 0.35, expr: tl < 1.3 ? 'grin' : tl < 1.5 ? 'knowing' : tl < 2.4 ? 'neutral' : 'nervous' });
    const r = V.R({ x: RX - 110, pose: alive(tl > 0.45 ? PO.cardUp : PO.stand, tl), expr: tl > 0.45 ? 'grin' : 'neutral' });
    const s = V.St({ x: SX + 120, face: -1, pose: alive(Object.assign({}, PO.stand, { hF: [24, -70] }), tl, 1), expr: tl > 2.3 ? 'knowing' : 'assured' });
    return { figs: [r, ask, s],
      front(g) {
        if (tl > 0.15 && tl < 1.0) V.jagged(g, 540, 820, 120, 44, 'Can you…', { size: 30, scale: V.pop(tl - 0.15), seed: 5, shake: 0, rot: 0 });
        const yk = on(tl, 0.45, 0.16); if (yk > 0) { const h = V.figPoint(r, 'hF'); g.save(); g.translate(h[0] + 6, h[1] - 60); g.scale(yk, yk); g.fillStyle = '#F4F5F7'; V.roundRect(g, -80, -50, 160, 100, 10); g.fill();
          text(g, 'YES', 0, 2, 52, RED, { ls: '4px' }); g.restore(); }
        const hs = V.figPoint(s, 'hF'), lean = Math.sin(seg(tl, 1.6, 2.4) * Math.PI);
        g.save(); g.translate(hs[0] - 10, hs[1] - 30); g.fillStyle = '#121318'; g.strokeStyle = '#4a4d5a'; g.lineWidth = 3; V.roundRect(g, -70, -44, 140, 88, 10); g.fill(); g.stroke();
        g.fillStyle = '#9a0c18'; g.beginPath(); g.arc(0, 0, 12, 0, 6.283); g.fill(); g.restore();
        if (lean > 0.3) text(g, '?', 640, 860, 60, '#9a9da7', { font: V.FONT.serif, weight: 'italic 600', alpha: lean });
        ask.x = 540 + 60 * lean;
      } };
  };

  // ─────────── PEOPLE RESPECT WHAT THEY CAN'T PREDICT (4.0 s) — a scanner sweeps both. The Reactive lights up from inside: every trigger
  // visible (anger, the need to be liked, the phone, the instant yes) — "100% READ". The Unreadable: "NO DATA", a quiet gold edge.
  V.actions.p_xray = function (tl) {
    const r = V.R({ x: RX - 20, pose: alive(PO.stand, tl), expr: 'nervous' });
    const s = V.St({ x: SX + 20, pose: alive(PO.stand, tl, 1), expr: 'assured' });
    return { figs: [r, s],
      front(g) {
        const a = ease.out(seg(tl, 0.2, 0.5));
        scan(g, r, seg(tl, 0.25, 2.3), tl > 1.5 ? '100% READ' : 'SCANNING…', '#ff6b74', a);
        scan(g, s, seg(tl, 0.25, 2.3), tl > 1.5 ? 'NO DATA' : 'SCANNING…', '#9fd3ff', a);
        const C = V.figPoint(r, 'C'), icons = [['!', RED], ['♥', '#ff8a94'], ['YES', '#F4F5F7'], ['0:02', '#9fd3ff']];
        icons.forEach(([t, col], i) => { const k = on(tl, 0.8 + i * 0.22, 0.18); if (k <= 0) return; g.save(); g.translate(C[0] + (i % 2 ? 34 : -34), C[1] - 40 + Math.floor(i / 2) * 70); g.scale(k, k);
          g.fillStyle = 'rgba(8,10,16,0.85)'; g.beginPath(); g.arc(0, 0, 30, 0, 6.283); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); text(g, t, 0, 1, t.length > 2 ? 15 : 28, col); g.restore(); });
        const gk = ease.out(seg(tl, 1.6, 2.2)); if (gk > 0) { g.save(); g.globalAlpha = gk * (0.6 + 0.15 * Math.sin(tl * 3)); g.strokeStyle = GOLD; g.lineWidth = 4; V.roundRect(g, SX + 20 - 120, F - 600, 240, 600, 120); g.stroke(); g.restore(); }
      } };
  };

  // ─────────── END (3.4 s) — the Unreadable alone in a widening light, a slow nod; GESHV1, and the quiz in one quiet line.
  V.actions.p_end = function (tl) {
    const s = V.St({ x: 540, s: 1.12, face: 1, pose: alive(PO.stand, tl, 1), expr: 'assured', beamW: 1.1 + 0.2 * ease.out(seg(tl, 0, 1.2)) });
    if (tl > 0.6 && tl < 1.1) s.pose.hd = [s.pose.hd[0], s.pose.hd[1] + 2.5 * Math.sin(seg(tl, 0.6, 1.1) * Math.PI)];
    return { figs: [s], cam: { z: 1 + 0.05 * ease.inOut(seg(tl, 0, 3.4)) },
      overlay(g) { text(g, 'HOW READABLE ARE YOU?  FREE QUIZ IN BIO', 540, 1560, 22, '#C9CBD3', { ls: '5px', alpha: ease.out(seg(tl, 0.9, 1.3)) });
        text(g, 'GESHV1', 540, 1620, 24, '#8b8b90', { ls: '9px', alpha: ease.out(seg(tl, 1.2, 1.6)) }); } };
  };
})();
