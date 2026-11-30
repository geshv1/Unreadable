/* "Same age. Same city." — Consistency. Reactive LEFT (red light), Steady RIGHT (white light), every scene, as in Ep. 2.
   Newer mechanics: smoothing (ep.smooth), bounce on the toes, planted-feet walking, Steady's knowing / resolve / assured faces. */
(function () {
  const V = window.V;
  const { kf, poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR, RED = '#E5212B', GOLD = '#F2C14E';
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

  // ─────────────────────────────── HOOK — both square up on their toes; one twitchy, one compact
  V.actions.c_hook = function (tl, sc) { return V.actions.squareUp(tl, sc); };

  // ─────────────────────────────── DAY 1 — GYM: Reactive loads the bar way too heavy, grinds wild reps, drops it, sweating, selfie: "NEW ME!".
  // Steady: calm, even curls with dumbbells. Rep counters over both.
  V.actions.c_day1 = function (tl) {
    const DROP = 2.55;
    const rRep = (tl < DROP ? Math.floor(tl * 4.2) : 11);
    let rPose, rExpr = 'grin';
    if (tl < DROP) { const k = Math.abs(Math.sin(tl * Math.PI * 2.1)); rPose = V.lerpPose(PO.liftChest, V.shift(PO.press, Math.sin(tl * 30) * 1.2, 0), k); rExpr = tl < 1.2 ? 'grin' : 'strain'; }
    else rPose = poseAt(tl, [[DROP, PO.liftChest], [DROP + 0.12, V.shift(PO.stand, 0, 3)], [DROP + 0.6, PO.selfie || PO.phoneUp || PO.phone], [9, PO.selfie || PO.phoneUp || PO.phone]]);
    const reactive = V.R({ x: RX, face: 1, pose: tl > DROP + 0.6 ? alive(rPose, tl) : rPose, expr: tl > DROP + 0.6 ? 'grin' : tl > DROP ? 'pant' : rExpr, mouth: 0.6 });
    const curl = 0.5 - 0.5 * Math.cos(tl * Math.PI * 1.3);   // slow, even reps
    const steady = V.St({ x: SX, face: -1, pose: alive(V.lerpPose(PO.curlDown, PO.curlUp, curl), tl, 1), expr: 'focus' });
    return {
      figs: [reactive, steady], shake: tl > DROP && tl < DROP + 0.15 ? 9 : 0,
      front(g) {
        const hR = V.figPoint(reactive, 'hF');
        if (tl < DROP + 0.1) V.barbell(g, hR, tl < DROP ? 0.6 : 0, tl);
        else { V.barbell(g, [RX + 20, F - 30], 0, tl); V.sweat(g, ...V.figPoint(reactive, 'H'), tl, 1.2); V.phone(g, hR[0] + 4, hR[1] - 20, -0.2, 70, 'on'); }
        V.dumbbell(g, V.figPoint(steady, 'hF'), 0); V.dumbbell(g, V.figPoint(steady, 'hB'), 0);
        V.counterPanel(g, RX, 640, 'REPS', String(rRep), true);
        V.counterPanel(g, SX, 640, 'REPS', String(Math.floor(tl * 0.65 + 0.2) + 1), false);
        if (tl > DROP + 0.7) V.jagged(g, RX + 10, 790, 150, 60, 'NEW ME!!', { size: 40, scale: V.pop(tl - DROP - 0.7), seed: 5, shake: 4, rot: -0.04 });
      },
    };
  };

  // ─────────────────────────────── DAY 4 — ROOM: the alarm. Reactive stays in bed, sore: "too sore…" → snooze.
  // Steady is already up: shoulders the gym bag and walks out (planted feet), a quiet, decided face.
  V.actions.c_day4 = function (tl) {
    const BED_TOP = F - 150;
    const reactive = V.R({ x: 520, y: BED_TOP - 36, s: 0.76, rot: -Math.PI / 2, noReflect: true, beamX: 360, pose: V.shift(PO.lie, 0, -Math.sin(tl * 1.5) * 0.6), expr: tl < 0.5 ? 'sleepy' : 'shame' });
    const LEAVE = 2.2, d = 230 * ease.inOut(seg(tl, LEAVE, 4.1));
    const sPose = tl < LEAVE ? poseAt(tl, [[0, alive(PO.stand, tl)], [1.4, alive(PO.stand, tl)], [2.0, alive(V.set(PO.stand, 'hB', [-2, -104]), tl)]]) : V.set(gait(PO.stand, d / (4.3 * 9), 9), 'hB', [-2, -104]);
    const steady = V.St({ x: SX + d, face: 1, pose: sPose, expr: tl > 1.0 ? 'resolve' : 'neutral' });
    return {
      figs: [reactive, steady],
      mid(g) { V.bed(g, 110, 560, BED_TOP, true, '#3a3c46'); V.pillow(g, 170, BED_TOP - 4); },
      front(g) {
        V.bedBlanket(g, 300, 560, BED_TOP, '#3a3c46');
        V.alarmCard(g, 300, 700, 300, V.pop(tl, 0.16), '6:00', tl < 1.6 ? 'GYM' : 'SNOOZED', tl < 1.6 ? 1 : 0, tl);
        if (tl > 1.0) V.jagged(g, 360, 880, 140, 52, 'too sore…', { size: 34, scale: V.pop(tl - 1.0), seed: 9, shake: 0, rot: 0.03 });
        if (tl > 1.9) { const h = V.figPoint(steady, 'hB'); g.save(); g.translate(h[0], h[1] + 60); V.gymBag(g, 0, 0); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── DAY 30 — the streaks: Reactive's week keeps resetting ("MONDAY. AGAIN."), Steady's fills, week after week
  V.actions.c_day30 = function (tl) {
    const rN = [2, 0, 3, 0, 1][Math.min(4, Math.floor(tl / 0.8))], sN = Math.min(7, 1 + Math.floor(tl * 3.2));
    const weeks = 1 + Math.floor(tl / 0.9);
    const reactive = V.R({ x: RX, pose: tl % 0.8 > 0.55 ? alive(PO.shrug, tl) : alive(PO.stand, tl), expr: tl % 0.8 > 0.55 ? 'shame' : 'grin' });
    const steady = V.St({ x: SX, pose: alive(PO.stand, tl, 1), expr: tl > 2.4 ? 'assured' : 'resolve' });
    return {
      figs: [reactive, steady],
      front(g) {
        g.save(); g.translate(RX - 20, 760); g.scale(0.44, 0.44); V.streak(g, 0, 0, rN); g.restore();
        g.save(); g.translate(SX + 20, 760); g.scale(0.44, 0.44); V.streak(g, 0, 0, sN === 7 ? 7 : sN); g.restore();
        text(g, `WEEK ${Math.min(4, weeks)}`, SX + 20, 708, 22, '#e8eaee', { ls: '6px' });
        if (rN === 0) text(g, 'RESET', RX - 20, 708, 22, RED, { ls: '6px' });
      },
    };
  };

  // ─────────────────────────────── DAY 365 — same stage, a year later. Steady: stronger, a gold growth curve behind him, a quiet assured half-smile.
  // Reactive: the same body, a flat line, "WHY NOT ME?!" → shame.
  V.actions.c_day365 = function (tl) {
    const reactive = V.R({ x: RX, pose: tl < 1.6 ? alive(PO.stand, tl) : poseAt(tl, [[1.6, PO.stand], [1.85, PO.shout], [2.6, PO.shout], [3.1, alive(PO.slump || PO.stand, tl)]]), expr: tl < 1.6 ? 'neutral' : tl < 2.7 ? 'shout' : 'shame', mouth: 0.7 });
    const steady = V.St({ x: SX, jacked: true, pose: alive(PO.stand, tl, 1), expr: tl > 1.0 ? 'assured' : 'focus' });
    const u = ease.inOut(seg(tl, 0.2, 1.6));
    return {
      figs: [reactive, steady],
      back(g) {
        g.save(); g.globalAlpha = 0.9; V.growthCurve(g, SX + 70, 1040, SX + 330, 720, u, GOLD); g.restore();
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(RX - 330, 1040); g.lineTo(RX - 330 + 260 * u, 1040 - 4 * u); g.stroke(); g.restore();
        glow(g, SX + 200, 880, 260, `rgba(242,193,78,${0.14 * u})`);
      },
      front(g) { if (tl > 1.85) V.jagged(g, RX + 20, 800, 160, 60, 'WHY NOT ME?!', { size: 38, scale: V.pop(tl - 1.85), seed: 12, shake: 6, rot: -0.03 }); },
    };
  };

  // ─────────────────────────────── END — personal: "You watched till the end. That's already day one." The book + the free quiz, between them.
  V.actions.c_end = function (tl, sc) {
    const reactive = V.R({ x: RX - 40, pose: alive(PO.stand, tl), expr: 'neutral', look: 0.5 });
    const steady = V.St({ x: SX + 60, jacked: true, pose: alive(PO.stand, tl, 1), expr: tl > 1.2 ? 'assured' : 'knowing' });
    const k = V.pop(tl - 0.25, 0.22), q = V.pop(tl - 0.65, 0.22);
    return {
      figs: [reactive, steady],
      front(g) {
        if (V.img.cover) { glow(g, 540, 930, 300, 'rgba(242,193,78,0.16)'); V.bookCover(g, V.img.cover, 510, 900, 270, k, -0.04); }
        if (q > 0) { g.save(); g.translate(510, 1090); g.scale(q, q); g.fillStyle = RED; V.roundRect(g, -150, -30, 300, 60, 30); g.fill(); text(g, '+ FREE QUIZ', 0, 1, 26, '#fff', { ls: '5px' }); g.restore(); }
      },
    };
  };
})();
