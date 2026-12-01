/* "Same age. Same city." — Consistency. Reactive LEFT (red light), Steady RIGHT (white light), every scene, as in Ep. 2.
   Newer mechanics: smoothing (ep.smooth), bounce on the toes, planted-feet walking, Steady's knowing / resolve / assured faces. */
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


  // ── per-scene backdrops: each DAY lives in its own place (drawn behind the spotlights; world x −360…1440)
  const L = -1400, Wd = 3900, TOP = -900;
  function backdrop(g, kind, t) {
    g.save();
    if (kind === 'gym') {            // cold steel: a long mirror wall, a plate tree, rubber floor tiles
      const sky = g.createLinearGradient(0, 200, 0, F); sky.addColorStop(0, '#08090c'); sky.addColorStop(1, '#151b22'); g.fillStyle = sky; g.fillRect(L, TOP, Wd, F - TOP);
      g.fillStyle = 'rgba(170,190,210,0.06)'; g.fillRect(-120, 760, 1320, 420);
      g.strokeStyle = 'rgba(190,205,225,0.22)'; g.lineWidth = 4; g.strokeRect(-120, 760, 1320, 420);
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.beginPath(); g.moveTo(120, 760); g.lineTo(260, 760); g.lineTo(60, 1180); g.lineTo(-80, 1180); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(820, 760); g.lineTo(880, 760); g.lineTo(680, 1180); g.lineTo(620, 1180); g.closePath(); g.fill();
      for (const [x, r] of [[1290, 70], [1290, 52], [1290, 38]]) { g.strokeStyle = '#3a4250'; g.lineWidth = 14; g.beginPath(); g.arc(x, 1150 - r * 2.2, r, 0, 6.283); g.stroke(); }
    } else if (kind === 'room') {    // 5:58 a.m. — deep blue window, the city still asleep, a radiator
      { const sk = g.createLinearGradient(0, 200, 0, F); sk.addColorStop(0, '#07080c'); sk.addColorStop(1, '#0e1220'); g.fillStyle = sk; g.fillRect(L, TOP, Wd, F - TOP); }
      const wx = 640, wy = 640, ww = 380, wh = 420;
      const sk = g.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, '#0f1a38'); sk.addColorStop(1, '#2a3560'); g.fillStyle = sk; g.fillRect(wx, wy, ww, wh);
      const r = V.rng(7); g.fillStyle = '#080b15';
      for (let x = wx; x < wx + ww; x += 46) { const h = 80 + r() * 200; g.fillRect(x, wy + wh - h, 40, h); }
      g.fillStyle = 'rgba(255,214,150,0.55)'; for (let i = 0; i < 14; i++) g.fillRect(wx + 8 + r() * (ww - 20), wy + wh - 20 - r() * 150, 5, 7);
      g.strokeStyle = '#3c4256'; g.lineWidth = 8; g.strokeRect(wx, wy, ww, wh); g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
      g.fillStyle = 'rgba(110,130,200,0.10)'; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx + ww, wy + wh); g.lineTo(wx + ww - 120, F); g.lineTo(wx - 260, F); g.closePath(); g.fill();
    } else if (kind === 'court') {   // night court: a fence, one floodlight, painted lines
      const sk = g.createLinearGradient(0, 200, 0, F); sk.addColorStop(0, '#05070b'); sk.addColorStop(1, '#0d1424'); g.fillStyle = sk; g.fillRect(L, TOP, Wd, F - TOP);
      g.save(); g.beginPath(); g.rect(L, 820, Wd, F - 820); g.clip(); g.strokeStyle = 'rgba(150,170,210,0.13)'; g.lineWidth = 2;
      for (let x = -2000; x < 2600; x += 34) { g.beginPath(); g.moveTo(x, 820); g.lineTo(x + 520, F); g.moveTo(x + 520, 820); g.lineTo(x, F); g.stroke(); } g.restore();
      g.strokeStyle = '#3a4152'; g.lineWidth = 6; g.beginPath(); g.moveTo(L, 820); g.lineTo(L + Wd, 820); g.stroke();
      for (const x of [-1200, -700, -200, 300, 800, 1300, 1800]) { g.beginPath(); g.moveTo(x, 820); g.lineTo(x, F); g.stroke(); }
      g.strokeStyle = '#4a4d5a'; g.lineWidth = 10; g.beginPath(); g.moveTo(1180, F); g.lineTo(1180, 520); g.stroke(); g.fillStyle = '#4a4d5a'; g.fillRect(1100, 490, 170, 40);
      g.save(); g.filter = 'blur(18px)'; const fl = g.createLinearGradient(0, 530, 0, F); fl.addColorStop(0, 'rgba(225,235,255,0.24)'); fl.addColorStop(1, 'rgba(225,235,255,0.04)');
      g.fillStyle = fl; g.beginPath(); g.moveTo(1110, 530); g.lineTo(1260, 530); g.lineTo(980, F); g.lineTo(380, F); g.closePath(); g.fill(); g.restore();
      g.fillStyle = '#f1f4ff'; g.shadowColor = '#dfe8ff'; g.shadowBlur = 40; g.fillRect(1110, 520, 150, 12); g.shadowBlur = 0;
    } else if (kind === 'roof') {    // rooftop at sunrise: a warm sky, the city skyline, the sun coming up between them
      const sk = g.createLinearGradient(0, 200, 0, 1150); sk.addColorStop(0, '#07060c'); sk.addColorStop(0.5, '#3a2236'); sk.addColorStop(1, '#c46a3c'); g.fillStyle = sk; g.fillRect(L, TOP, Wd, 1150 - TOP);
      const sy = 1110 - 120 * t; const sg = g.createRadialGradient(540, sy, 20, 540, sy, 520); sg.addColorStop(0, 'rgba(255,200,120,0.55)'); sg.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = sg; g.fillRect(L, 300, Wd, 900);
      g.fillStyle = '#ffcf7a'; g.shadowColor = '#ffb347'; g.shadowBlur = 50; g.beginPath(); g.arc(540, sy, 110, 0, 6.283); g.fill(); g.shadowBlur = 0;
      const r = V.rng(21); g.fillStyle = '#140f1c';
      for (let x = L; x < L + Wd; x += 70 + r() * 40) { const h = 70 + r() * 230, w = 60 + r() * 50; g.fillRect(x, 1150 - h, w, h + 10); }
      g.fillStyle = 'rgba(255,200,130,0.35)'; for (let i = 0; i < 30; i++) g.fillRect(L + r() * Wd, 1150 - 20 - r() * 180, 5, 7);
      g.fillStyle = '#1b1621'; g.fillRect(L, 1150, Wd, F - 1150);
      g.strokeStyle = '#4a3f4c'; g.lineWidth = 6; g.beginPath(); g.moveTo(L, 1150); g.lineTo(L + Wd, 1150); g.stroke();
      for (let x = L; x < L + Wd; x += 60) { g.lineWidth = 3; g.beginPath(); g.moveTo(x, 1150); g.lineTo(x, 1220); g.stroke(); }
      g.beginPath(); g.moveTo(L, 1220); g.lineTo(L + Wd, 1220); g.stroke();
    }
    if (kind !== 'room') stars(g, t, kind === 'roof' ? 760 : F - 40);   // the Ep. 2 star dust, over every place
    g.restore();
  }
  const STARS = (() => { const r = V.rng(77), a = []; for (let i = 0; i < 190; i++) a.push([L + r() * Wd, -500 + r() * 1900, 1.2 + r() * 2.6, 0.18 + r() * 0.34, r() * 6.28]); return a; })();
  function stars(g, t, maxY) { g.save(); g.fillStyle = '#c9ccd6'; for (const [x, y, rad, o, ph] of STARS) { if (y > maxY) continue; g.globalAlpha = o * (0.75 + 0.25 * Math.sin(t * 1.3 + ph)); g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill(); } g.restore(); }

  // ─────────────────────────────── HOOK — both square up on their toes; one twitchy, one compact
  // Hook (2.3 s): they square up. Reactive irritated → a snarl; Unreadable focused → quietly assured. Slow dramatic push-in, edges sink to black.
  V.actions.c_hook = function (tl, sc) {
    const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;
    const low = (p, dx, dy) => { const q = Object.assign({}, p); q.hF = [p.hF[0] + dx, p.hF[1] + dy]; q.hB = [p.hB[0] + dx, p.hB[1] + dy]; return q; };   // guards a touch lower: the faces read
    // REACTIVE: hot, fast bounce, edging in; at 0.75 s a sharp feint (lunge step + half jab, snapped straight back); a shoulder twitch at 1.7 s
    const rLean = low(Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hB: [9, -90], hF: [21, -94], hd: [3, 1] }), 5, 15);
    const fe = V.seg(tl, 0.72, 0.84) - V.seg(tl, 0.9, 1.08);              // out fast, back fast
    const fk = ease.out(Math.max(0, fe));
    let rp = V.lerpPose(rLean, low(Object.assign({}, PO.jab, { C: [9, -84], hd: [7, 2] }), 2, 10), fk);
    const tw = Math.sin(V.seg(tl, 1.65, 1.85) * Math.PI);                 // shoulder twitch
    rp = V.shift(rp, Math.sin(tl * 19) * 1.6 + tw * 4, hop(tl, 3.0, 7.5) * (1 - fk), true);
    rp.hB = [rp.hB[0] + Math.sin(tl * 23) * 1.6, rp.hB[1] + Math.cos(tl * 19) * 1.6];
    const rx = RX + 12 * Math.sin(tl * 4.6) + 22 * ease.out(V.seg(tl, 0, 1.4)) + 14 * fk;
    // UNREADABLE: compact, slower rhythm, eyes locked. On the feint: no flinch, only a small slip of the head; then he steps IN.
    let sp = low(Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hB: [7, -92], hF: [17, -96] }), 5, 14);
    const slip = Math.sin(V.seg(tl, 0.76, 1.1) * Math.PI);
    sp = V.shift(sp, 0, hop(tl + 0.2, 2.0, 4), true); sp.hd = [(sp.hd || [0, 0])[0] - 3 * slip, (sp.hd || [0, 0])[1] + 2 * slip];
    const sx = SX - 6 * Math.sin(tl * 3.1 + 1) - 10 * ease.out(V.seg(tl, 0, 1.0)) - 16 * ease.inOut(V.seg(tl, 1.2, 1.7));
    const r = V.R({ x: rx, pose: rp, expr: fk > 0.2 || (tl > 1.65 && tl < 1.9) ? 'shout' : 'angry', mouth: 0.3 });
    const st = V.St({ x: sx, pose: sp, expr: tl > 1.45 ? 'assured' : 'focus' });
    return { figs: [r, st], fg: (g) => edges(g, 0.5 + 0.3 * ease.inOut(seg(tl, 0, sc.dur))) };
  };
  function edges(g, a) {   // screen space: black closing in from every edge
    g.save(); const r = g.createRadialGradient(540, 980, 240, 540, 980, 1050);
    r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.45, `rgba(0,0,0,${0.5 * a})`); r.addColorStop(1, `rgba(0,0,0,${a})`);
    g.translate(540, 980); g.scale(0.72, 1.05); g.translate(-540, -980); g.fillStyle = r; g.fillRect(-600, -600, 2400, 3200); g.restore();
  }

  // ─────────────────────────────── DAY 1 — GYM: Reactive loads the bar way too heavy, grinds wild reps, drops it, sweating, selfie: "NEW ME!".
  // Steady: calm, even curls with dumbbells. Rep counters over both.
  V.actions.c_day1 = function (tl) {
    const DROP = 2.0;
    const rRep = (tl < DROP ? Math.floor(tl * 4.2) : 11);
    let rPose, rExpr = 'grin';
    if (tl < DROP) { const k = Math.abs(Math.sin(tl * Math.PI * 2.1)); rPose = V.lerpPose(PO.liftChest, V.shift(PO.press, Math.sin(tl * 30) * 1.2, 0), k); rExpr = tl < 1.2 ? 'grin' : 'strain'; }
    else rPose = poseAt(tl, [[DROP, PO.liftChest], [DROP + 0.12, V.shift(PO.stand, 0, 3)], [DROP + 0.6, PO.selfie || PO.phoneUp || PO.phone], [9, PO.selfie || PO.phoneUp || PO.phone]]);
    const reactive = V.R({ x: RX, face: 1, pose: tl > DROP + 0.6 ? alive(rPose, tl) : rPose, expr: tl > DROP + 0.6 ? 'grin' : tl > DROP ? 'pant' : rExpr, mouth: 0.6 });
    const curl = 0.5 - 0.5 * Math.cos(tl * Math.PI * 1.3);   // slow, even reps
    const steady = V.St({ x: SX, face: -1, pose: alive(V.lerpPose(PO.curlDown, PO.curlUp, curl), tl, 1), expr: 'focus' });
    return {
      figs: [reactive, steady], shake: tl > DROP && tl < DROP + 0.15 ? 9 : 0,
      back(g) { backdrop(g, 'gym', tl); },
      front(g) {
        const hR = V.figPoint(reactive, 'hF');
        if (tl < DROP + 0.1) V.barbell(g, hR, tl < DROP ? 0.6 : 0, tl);
        else { V.barbell(g, [RX + 20, F - 30], 0, tl); V.sweat(g, ...V.figPoint(reactive, 'H'), tl, 1.2); V.phone(g, hR[0] + 4, hR[1] - 20, -0.2, 70, 'on'); }
        V.dumbbell(g, V.figPoint(steady, 'hF'), 0); V.dumbbell(g, V.figPoint(steady, 'hB'), 0);
        V.counterPanel(g, RX, 730, 'REPS', String(rRep), true);
        V.counterPanel(g, SX, 730, 'REPS', String(Math.floor(tl * 0.65 + 0.2) + 1), false);
        if (tl > DROP + 0.7) V.jagged(g, RX + 10, 790, 150, 60, 'NEW ME!!', { size: 40, scale: V.pop(tl - DROP - 0.7), seed: 5, shake: 4, rot: -0.04 });
      },
    };
  };

  // ─────────────────────────────── DAY 4 — ROOM: the alarm. Reactive stays in bed, sore: "too sore…" → snooze.
  // Steady is already up: shoulders the gym bag and walks out (planted feet), a quiet, decided face.
  V.actions.c_day4 = function (tl) {
    const BED_TOP = F - 150;   // (tighter: he leaves at 1.6 s)
    const reactive = V.R({ x: 520, y: BED_TOP - 36, s: 0.76, rot: -Math.PI / 2, noReflect: true, beamX: 360, pose: V.shift(PO.lie, 0, -Math.sin(tl * 1.5) * 0.6), expr: tl < 0.5 ? 'sleepy' : 'shame' });
    const LEAVE = 1.6, d = 230 * ease.inOut(seg(tl, LEAVE, 3.2));
    const sPose = tl < LEAVE ? poseAt(tl, [[0, alive(PO.stand, tl)], [1.0, alive(PO.stand, tl)], [1.5, alive(V.set(PO.stand, 'hB', [-2, -104]), tl)]]) : V.set(gait(PO.stand, d / (4.3 * 9), 9), 'hB', [-2, -104]);
    const steady = V.St({ x: SX + d, face: 1, pose: sPose, expr: tl > 1.0 ? 'resolve' : 'neutral' });
    return {
      figs: [reactive, steady],
      back(g) { backdrop(g, 'room', tl); },
      mid(g) { V.bed(g, 110, 560, BED_TOP, true, '#3a3c46'); V.pillow(g, 170, BED_TOP - 4); },
      front(g) {
        V.bedBlanket(g, 300, 560, BED_TOP, '#3a3c46');
        V.alarmCard(g, 300, 700, 300, V.pop(tl, 0.16), '6:00', tl < 1.2 ? 'GYM' : 'SNOOZED', tl < 1.2 ? 1 : 0, tl);
        if (tl > 0.8) V.jagged(g, 360, 880, 140, 52, 'too sore…', { size: 34, scale: V.pop(tl - 1.0), seed: 9, shake: 0, rot: 0.03 });
        if (tl > 1.4) { const h = V.figPoint(steady, 'hB'); g.save(); g.translate(h[0], h[1] + 60); V.gymBag(g, 0, 0); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── DAY 30 — the night court: Steady skips rope under the one floodlight, his week fills, week after week.
  // Reactive stands by the fence scrolling; his week keeps resetting ("START MONDAY").
  V.actions.c_day30 = function (tl) {
    const rN = [2, 0, 3, 0][Math.min(3, Math.floor(tl / 0.8))], sN = Math.min(7, 1 + Math.floor(tl * 3.4)), weeks = 1 + Math.floor(tl / 0.8);
    const u = (tl * 2.4) % 1, lift = Math.max(0, Math.sin(u * Math.PI * 2 - Math.PI)) * 6;
    const sPose = V.shift(PO.rope, 0, -lift, true); const w = Math.sin(u * Math.PI * 2) * 2.5; sPose.hB = [sPose.hB[0] - w * 0.3, sPose.hB[1] + w]; sPose.hF = [sPose.hF[0] + w * 0.3, sPose.hF[1] + w];
    const reactive = V.R({ x: RX, pose: V.breathe(PO.phone, tl, 0.6, 1.6), expr: rN === 0 ? 'shame' : 'neutral' });
    const steady = V.St({ x: SX, face: 1, pose: sPose, expr: tl > 2.0 ? 'assured' : 'resolve' });
    return {
      figs: [reactive, steady],
      back(g) { backdrop(g, 'court', tl); },
      front(g) {
        V.jumpRope(g, V.figPoint(steady, 'hB'), V.figPoint(steady, 'hF'), u, 800, F + 14);
        const h = V.figPoint(reactive, 'hF'); V.phone(g, h[0] + 4, h[1] - 26, 0.1, 70, 'on');
        g.save(); g.translate(RX - 20, 760); g.scale(0.44, 0.44); V.streak(g, 0, 0, rN); g.restore();
        g.save(); g.translate(SX + 20, 760); g.scale(0.44, 0.44); V.streak(g, 0, 0, sN); g.restore();
        text(g, `WEEK ${Math.min(4, weeks)}`, SX + 20, 708, 22, '#e8eaee', { ls: '6px' });
        if (rN === 0) text(g, 'START MONDAY', RX - 20, 708, 22, RED, { ls: '5px' });
      },
    };
  };

  // ─────────────────────────────── DAY 365 — the rooftop at sunrise. Steady: stronger, a medal on his chest, the gold growth curve, a quiet assured
  // half-smile. Reactive: the same body, a flat line, "WHY NOT ME?!" → shame.
  V.actions.c_day365 = function (tl) {
    const reactive = V.R({ x: RX, pose: tl < 1.2 ? alive(PO.stand, tl) : poseAt(tl, [[1.2, PO.stand], [1.4, PO.shout], [2.1, PO.shout], [2.5, alive(PO.slump || PO.stand, tl)]]), expr: tl < 1.2 ? 'neutral' : tl < 2.2 ? 'shout' : 'shame', mouth: 0.7 });
    const steady = V.St({ x: SX, jacked: true, pose: alive(PO.stand, tl, 1), expr: tl > 0.8 ? 'assured' : 'focus' });
    const u = ease.inOut(seg(tl, 0.1, 1.2));
    return {
      figs: [reactive, steady],
      back(g) {
        backdrop(g, 'roof', u);
        g.save(); g.globalAlpha = 0.95; V.growthCurve(g, SX + 70, 1040, SX + 330, 720, u, GOLD); g.restore();
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(RX - 330, 1040); g.lineTo(RX - 330 + 260 * u, 1040 - 4 * u); g.stroke(); g.restore();
        glow(g, SX + 200, 880, 260, `rgba(242,193,78,${0.14 * u})`);
      },
      front(g) {
        const k = ease.out(seg(tl, 0.3, 0.6)); if (k > 0) { const n = V.figPoint(steady, 'neck'), c = V.figPoint(steady, 'C'); V.medal(g, n, [c[0], c[1] + 40], k); }
        if (tl > 1.4) V.jagged(g, RX - 10, 790, 160, 60, 'WHY NOT ME?!', { size: 38, scale: V.pop(tl - 1.4), seed: 12, shake: 6, rot: -0.03 });
      },
    };
  };

  // ─────────────────────────────── END — personal, and the FREE QUIZ first: the four-types card big in the middle (a gold selector scans it);
  // the book beside it, smaller. "You watched till the end. That's already day one."
  const TYPES = [['NICE GUY', 'Liked by everyone,', 'respected by no one.'], ['OVERTHINKER', 'Sees every move,', 'makes none.'],
    ['HOTHEAD', 'Strong, and', 'easy to control.'], ['DREAMER', 'Big plans', 'every Monday.']];
  function quizCard4(g, x, y, k, tl, t0, scan) {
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
      const cx = (i % 2 ? 1 : -1) * (TW / 2 + GX / 2), cy = top + TH / 2 + Math.floor(i / 2) * (TH + GY), on = scan === i;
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
  // END: no characters. Their red and white light, blurred, behind one object: the quiz card, alive (it floats, the selector scans the four
  // types, lands on one with a tap, the button pulses). The headline stays; under it: "Who are you when no one's watching? Find out now."
  V.actions.c_end = function (tl) {
    const k = V.pop(tl - 0.15, 0.24), scan = tl < 0.9 ? -1 : tl < 2.6 ? Math.floor((tl - 0.9) / 0.2) % 4 : 1;
    const tap = tl > 2.6 ? Math.exp(-(tl - 2.6) / 0.18) : 0;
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
        const y = 1290 + Math.sin(tl * 1.7) * 7;
        glow(g, 540, y, 520, `rgba(242,193,78,${0.10 + 0.1 * tap})`);
        quizCard4(g, 540, y, 1.3 * k * (1 + 0.025 * tap), tl, 0.15, scan);
        if (tl > 2.6) {   // the tap ripple on the chosen tile + the button breathing
          const u = (tl - 2.6) / 0.6; if (u < 1) { g.save(); g.strokeStyle = `rgba(242,193,78,${1 - u})`; g.lineWidth = 4; g.beginPath(); g.arc(540 + 130, y - 18, 30 + 100 * u, 0, 6.283); g.stroke(); g.restore(); }
          const p = 0.5 + 0.5 * Math.sin((tl - 2.6) * 6); g.save(); g.shadowColor = '#fff'; g.shadowBlur = 30 * p; g.strokeStyle = `rgba(255,255,255,${0.5 * p})`; g.lineWidth = 3; V.roundRect(g, 540 - 200, y + 1.3 * 218 - 2, 400, 80, 40); g.stroke(); g.restore();
        }
      },
      overlay(g) {
        const a = ease.out(seg(tl, 0.35, 0.75));
        text(g, "Who are you when no one's watching?", 540, 760, 54, WHITE, { font: V.FONT.serif, weight: 'italic 400', alpha: a });
        text(g, 'Find out now.', 540, 832, 56, RED, { font: V.FONT.serif, weight: 'italic 700', alpha: ease.out(seg(tl, 0.8, 1.2)) });
      },
    };
  };
})();
