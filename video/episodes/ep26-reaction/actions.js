/* Ep. 26 "Not everything deserves a reaction" — Same age. Same city. (no narrator). */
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

  // ─────────── HOOK — no build-up: frame 0 is already mid-exchange. The Reactive's right cross is in the air (slow motion), the Unreadable
  // slips it by an inch; at 0.6 s time snaps back to normal, his counter lands at 0.95 s (the only sound), the Reactive stumbles back, the
  // Unreadable resets his guard, quietly proud. Camera: starts tight on the exchange, pulls out to both men.
  V.actions.r_hook = function (tl, sc) {
    const SNAP = 0.6, IMP = 0.95, at = tl < SNAP ? 0.35 + tl * 0.3 : 0.35 + SNAP * 0.3 + (tl - SNAP);   // action clock: slow → real time
    const rG = Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hF: [30, -88], hB: [12, -92], hd: [3, 1] });
    const rCross = Object.assign({}, rG, { C: [16, -82], P: [2, -51], fB: [-24, -5], fF: [26, -5], hF: [16, -92], hB: [64, -90], hd: [11, 2] });
    const rHit = Object.assign({}, rG, { C: [-8, -84], P: [-6, -52], hF: [22, -74], hB: [8, -78], hd: [-10, -3] });
    const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hF: [28, -88], hB: [12, -92] });
    const sSlip = Object.assign({}, sG, { C: [-10, -80], P: [-7, -51], hd: [-6, 5], hF: [26, -86], hB: [10, -88] });
    const sCounter = Object.assign({}, sG, { C: [10, -84], P: [-2, -52], fF: [20, -5], hF: [18, -92], hB: [62, -92], hd: [6, 1] });
    const A = 0.35 + SNAP * 0.3, I = A + (IMP - SNAP);   // action-clock times of the snap and the impact
    const rp = poseAt(at, [[0.3, V.lerpPose(rG, rCross, 0.55)], [A, rCross], [A + 0.12, rG], [I - 0.02, rG], [I + 0.08, rHit], [I + 0.45, rHit], [I + 0.95, rG], [9, rG]]);
    const sp = poseAt(at, [[0.3, sSlip], [A, sSlip], [I - 0.18, sG], [I, sCounter], [I + 0.2, sCounter], [I + 0.6, sG], [9, sG]]);
    const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h, after = at > I + 0.9;
    const r = V.R({ x: RX + 50 - 60 * ease.out(seg(at, I, I + 0.3)) + (after ? 8 * Math.sin(tl * 4.4) : 0), pose: after ? V.shift(rp, 0, hop(tl, 3, 6), true) : rp,
      expr: at < A + 0.1 ? 'shout' : at < I ? 'angry' : at < I + 0.8 ? 'shock' : 'angry', mouth: 0.7 });
    const st = V.St({ x: SX - 20 + 16 * ease.inOut(seg(at, I - 0.18, I)), pose: after ? V.shift(sp, 0, hop(tl + 0.2, 1.9, 3), true) : sp, expr: at < I + 0.3 ? 'focus' : 'assured' });
    const z = V.lerp(1.28, 0.95, ease.inOut(seg(tl, 0.9, 1.9))), cx = V.lerp(-20, 0, ease.inOut(seg(tl, 0.9, 1.9))), cy = V.lerp(-120, 0, ease.inOut(seg(tl, 0.9, 1.9)));
    const hit = tl >= IMP ? Math.exp(-(tl - IMP) / 0.3) : 0;
    return { figs: [r, st], cam: { z, x: cx, y: cy },
      front(g) { hits(g, V.figPoint(r, 'H'), hit);
        if (tl < SNAP) { g.save(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; const h = V.figPoint(r, 'hB'); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(h[0] - 30 - i * 26, h[1] - 12 + i * 12); g.lineTo(h[0] - 90 - i * 26, h[1] - 12 + i * 12); g.stroke(); } g.restore(); } },
      fg: (g) => edges(g, 0.35 + 0.15 * ease.inOut(seg(tl, 0, sc.dur))),
    };
  };

  // ─────────── THE INSULT — a grey figure between them throws one word at both. It hits the Reactive: he explodes and lunges at it.
  // It hits the Unreadable and shatters against nothing; the pieces fall, he doesn't even turn his head.
  V.actions.r_insult = function (tl) {
    const SAY = 0.3, FLY = 0.6, HIT = 1.05;
    const x = V.X({ x: 540, y: F - 30, s: 0.82, face: 1, pose: alive(tl < SAY + 0.5 ? PO.point : PO.stand, tl, 2), tint: 0.35, expr: tl > HIT + 0.6 ? 'knowing' : 'grin' });
    const r = V.R({ x: RX - 60 + 70 * ease.out(seg(tl, HIT + 0.25, HIT + 0.6)), pose: alive(tl < HIT ? PO.stand : tl < HIT + 0.25 ? PO.flinch : PO.shout, tl), expr: tl < HIT ? 'neutral' : 'shout', mouth: 0.9 });
    const s = V.St({ x: SX + 70, pose: alive(PO.stand, tl, 1), expr: tl < HIT + 0.2 ? 'focus' : 'assured' });
    const fly = ease.in(seg(tl, FLY, HIT));
    return { figs: [x, r, s],
      front(g) {
        const H = V.figPoint(x, 'H');
        if (tl > SAY && tl < FLY + 0.05) V.jagged(g, H[0], H[1] - 130, 120, 48, 'LOSER.', { size: 40, scale: V.pop(tl - SAY), seed: 4, shake: 3, rot: -0.03 });
        if (tl > FLY && tl < HIT) for (const [tx, ty] of [[V.figPoint(r, 'H')[0], V.figPoint(r, 'H')[1]], [V.figPoint(s, 'H')[0] - 70, V.figPoint(s, 'H')[1]]]) {
          const px = V.lerp(H[0], tx, fly), py = V.lerp(H[1] - 130, ty, fly) - 80 * Math.sin(fly * Math.PI);
          text(g, 'LOSER.', px, py, 34, RED, { ls: '3px' }); }
        if (tl > HIT) { hits(g, V.figPoint(r, 'H'), Math.exp(-(tl - HIT) / 0.3));
          if (tl > HIT + 0.35) V.jagged(g, RX - 10, 760, 190, 60, 'SAY THAT AGAIN?!', { size: 36, scale: V.pop(tl - HIT - 0.35), seed: 9, shake: 6, rot: 0.03 });
          // the word breaks against the Unreadable's calm: shards fall with weight and bounce once on the floor
          const sx0 = V.figPoint(s, 'H')[0] - 80, sy0 = V.figPoint(s, 'H')[1], rnd = V.rng(12), d = tl - HIT;
          g.save(); g.fillStyle = RED; for (let i = 0; i < 9; i++) { const vx = (rnd() - 0.6) * 260, vy = -120 - rnd() * 160, t2 = d;
            let y = sy0 + vy * t2 + 900 * t2 * t2; const ground = F - 8; if (y > ground) y = ground - Math.abs(Math.sin((t2 - 0.5) * 9)) * 18 * Math.exp(-(t2 - 0.5) * 4);
            g.save(); g.translate(sx0 + vx * Math.min(t2, 0.8), y); g.rotate(t2 * 6 + i); g.beginPath(); g.moveTo(-9, -5); g.lineTo(10, -2); g.lineTo(-2, 8); g.closePath(); g.fill(); g.restore(); }
          g.restore(); }
      } };
  };

  // ─────────── THE 2 A.M. MESSAGE — the same text arrives on both phones. The Reactive types and types (the reply grows line by line), SENT,
  // then "Seen" and nothing: hand to forehead. The Unreadable glances once, turns his phone face down on the table, and it stays there.
  V.actions.r_message = function (tl) {
    const BUZZ = 0.2, SENT = 1.9, DOWN = 0.9;
    const r = V.R({ x: RX - 40, pose: alive(tl < SENT + 0.6 ? PO.phone : PO.facepalm || PO.slump, tl), expr: tl < SENT ? 'angry' : tl < SENT + 0.6 ? 'nervous' : 'shame' });
    const sDown = ease.inOut(seg(tl, DOWN - 0.3, DOWN + 0.1));
    const s = V.St({ x: SX + 40, pose: alive(V.lerpPose(PO.phone, Object.assign({}, PO.stand, { hF: [26, -66] }), sDown), tl, 1), expr: tl > DOWN + 0.3 ? 'assured' : 'focus' });
    return { figs: [r, s],
      mid(g) { g.save(); g.fillStyle = '#1d1e24'; g.fillRect(SX + 70, F - 250, 220, 16); g.fillStyle = '#2a2c35'; g.fillRect(SX + 85, F - 234, 12, 234); g.fillRect(SX + 263, F - 234, 12, 234); g.restore(); },
      front(g) {
        text(g, '2:14 AM', 540, 760, 30, '#9a9da7', { ls: '6px', alpha: ease.out(seg(tl, 0, 0.2)) });
        // the Reactive's phone + his reply growing
        const h = V.figPoint(r, 'hF'); if (tl < SENT + 0.6) V.phone(g, h[0] + 4, h[1] - 26, 0.1, 80, 'on');
        if (tl > BUZZ + 0.2 && tl < SENT + 1.2) { const n = Math.min(7, Math.floor((tl - BUZZ - 0.2) / 0.2) + 1), bx = RX - 40, by = 930;
          g.save(); g.fillStyle = 'rgba(80,140,255,0.92)'; V.roundRect(g, bx - 160, by - n * 22 - 30, 320, n * 22 + 40, 18); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)';
          for (let i = 0; i < n; i++) g.fillRect(bx - 140, by - n * 22 - 12 + i * 22, i === n - 1 ? 150 : 280, 8); g.restore();
          if (tl > SENT) text(g, tl > SENT + 0.5 ? 'Seen' : 'SENT', bx + 120, by + 30, 22, '#c9ccd4', { ls: '2px' }); }
        // the Unreadable's phone: buzz, then face down on the table
        const hs = V.figPoint(s, 'hF');
        if (sDown < 1) { const sh = tl < DOWN - 0.3 ? Math.sin(tl * 60) * 2 : 0; V.phone(g, V.lerp(hs[0] + 4, SX + 180, sDown) + sh, V.lerp(hs[1] - 26, F - 262, sDown), V.lerp(0.1, Math.PI / 2, sDown), 80, 'on'); }
        else { g.save(); g.fillStyle = '#16171d'; V.roundRect(g, SX + 140, F - 262, 84, 12, 4); g.fill(); g.restore(); }
      } };
  };

  // ─────────── A YEAR LATER — the principle: the Reactive still hangs on strings (a grey hand above works the control bar; every tug moves him).
  // The Unreadable's strings snap, the bar is pulled up and away, and he walks out into the centre, his light widening.
  V.actions.r_control = function (tl) {
    const SNAP = 0.7;
    const tug = Math.sin(tl * 5.5), r = V.R({ x: RX - 60 + 14 * tug, pose: alive(tug > 0 ? PO.handsUp : PO.dragged || PO.stumble, tl), expr: 'nervous', rot: 0.05 * tug });
    const walk = ease.inOut(seg(tl, SNAP + 0.4, SNAP + 1.8)), sx = V.lerp(SX + 40, 560, walk);
    const s = V.St({ x: sx, s: V.lerp(1, 1.08, walk), face: -1, pose: walk > 0 && walk < 1 ? gait(PO.stand, sx * Math.PI / 2 / (9 * 4.3)) : alive(PO.stand, tl, 1), expr: 'assured', beamW: 1 + 0.25 * walk });
    return { figs: [r, s],
      front(g) {
        // the Reactive's control bar + the grey hand working it
        const bx = RX - 60 + 20 * tug, by = 640; g.save(); g.fillStyle = '#4a4d58'; g.fillRect(bx - 110, by - 8, 220, 16); g.fillRect(bx - 8, by - 70, 16, 140);
        g.fillStyle = '#5a5e6c'; V.roundRect(g, bx - 30, by - 150, 60, 90, 24); g.fill(); g.fillRect(bx - 14, by - 400, 28, 260); g.restore();
        g.save(); g.strokeStyle = 'rgba(240,240,245,0.7)'; g.lineWidth = 2.5;
        for (const [ax, ay, pt] of [[bx - 110, by, 'hB'], [bx + 110, by, 'hF'], [bx, by + 70, 'H']]) { const p = V.figPoint(r, pt); g.beginPath(); g.moveTo(ax, ay); g.lineTo(p[0], p[1]); g.stroke(); }
        g.restore();
        // the Unreadable's strings: taut until they snap, then the cut ends fall, the bar is pulled up and away
        const up = ease.in(seg(tl, SNAP, SNAP + 0.6)), ux = SX + 40, uy = 640 - 700 * up;
        g.save(); g.fillStyle = '#4a4d58'; g.fillRect(ux - 110, uy - 8, 220, 16); g.fillRect(ux - 8, uy - 70, 16, 140); g.restore();
        g.save(); g.strokeStyle = 'rgba(240,240,245,0.7)'; g.lineWidth = 2.5;
        for (const [dx, dy, pt] of [[-110, 0, 'hB'], [110, 0, 'hF'], [0, 70, 'H']]) { const p = V.figPoint(s, pt);
          if (tl < SNAP) { g.beginPath(); g.moveTo(ux + dx, uy + dy); g.lineTo(p[0], p[1]); g.stroke(); }
          else { const d = tl - SNAP, fall = Math.min(F - 10, p[1] - 90 + 400 * d * d * 4); g.beginPath(); g.moveTo(p[0] + (tl < SNAP + 0.4 ? 0 : 9e9), p[1]); g.globalAlpha = Math.max(0, 1 - d * 1.5);
            g.moveTo(ux + dx - 40 * d, Math.min(fall, F - 10)); g.lineTo(ux + dx - 40 * d + 6, Math.min(fall, F - 10) + 70); g.stroke(); g.globalAlpha = 1; } }
        g.restore();
        if (tl > SNAP && tl < SNAP + 0.3) { g.save(); g.strokeStyle = `rgba(255,255,255,${1 - (tl - SNAP) / 0.3})`; g.lineWidth = 4; g.beginPath(); g.arc(SX + 40, 720, 40 + 120 * (tl - SNAP), 0, 6.283); g.stroke(); g.restore(); }
      } };
  };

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

  // ─────────── END — the quiz card centre stage in their red and white light (no blur); under the headline: "Find out what you give away."
  V.actions.r_end = function (tl) {
    const k = V.pop(tl - 0.15, 0.24), scan = tl < 0.9 ? -1 : tl < 2.6 ? Math.floor((tl - 0.9) / 0.2) % 4 : 1;
    const tap = tl > 2.6 ? Math.exp(-(tl - 2.6) / 0.18) : 0;
    return { figs: [],
      back(g) { for (const [x, c] of [[RX - 40, 'rgba(229,33,43,0.32)'], [SX + 40, 'rgba(240,243,250,0.3)']]) {
          const gr = g.createLinearGradient(0, 200, 0, F); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, c); g.fillStyle = gr;
          g.beginPath(); g.moveTo(x - 90, -300); g.lineTo(x + 90, -300); g.lineTo(x + 300, F + 80); g.lineTo(x - 300, F + 80); g.closePath(); g.fill(); } },
      fg(g) {
        const y = 1290 + Math.sin(tl * 1.7) * 7;
        quizCard4(g, 540, y, 1.3 * k * (1 + 0.025 * tap), tl, 0.15, scan);
        if (tl > 2.6) { const u = (tl - 2.6) / 0.6; if (u < 1) { g.save(); g.strokeStyle = `rgba(242,193,78,${1 - u})`; g.lineWidth = 4; g.beginPath(); g.arc(540 + 130, y - 18, 30 + 100 * u, 0, 6.283); g.stroke(); g.restore(); }
          const p = 0.5 + 0.5 * Math.sin((tl - 2.6) * 6); g.save(); g.strokeStyle = `rgba(255,255,255,${0.35 + 0.5 * p})`; g.lineWidth = 3 + 2 * p; V.roundRect(g, 540 - 200, y + 1.3 * 218 - 2, 400, 80, 40); g.stroke(); g.restore(); }
      },
      overlay(g) {
        text(g, 'Find out what you give away.', 540, 790, 54, WHITE, { font: V.FONT.serif, weight: 'italic 400', alpha: ease.out(seg(tl, 0.35, 0.75)) });
        text(g, 'Free quiz · link in bio', 540, 860, 30, RED, { ls: '5px', alpha: ease.out(seg(tl, 0.8, 1.2)) });
      } };
  };
})();
