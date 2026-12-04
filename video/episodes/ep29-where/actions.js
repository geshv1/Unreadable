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
  // OPENING (0.6 s, the brand's signature): pitch black, the frame frozen mid-feint; the red projector snaps on over the Reactive (0.12 s),
  // the white one over the Unreadable (0.32 s), the stage comes up, and at 0.6 s the action starts moving.
  V.actions.p_hook = function (tl0, sc) {
    const PRE = 0.6, onR = V.clamp((tl0 - 0.12) / 0.05), onW = V.clamp((tl0 - 0.32) / 0.05), amb = 0.45 * onR + 0.55 * onW;
    const tl = Math.max(0, tl0 - PRE);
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
      beam: onR, tint: 1 - onR, expr: tl < T ? (fk > 0.4 ? 'shout' : 'sneer') : tl < T + 0.6 ? 'shock' : tl < 2.2 ? 'dizzy' : 'shame', mouth: 0.8 });
    // the Unreadable: planted (only breath) → slips in on beat three → two-finger tap → steps back, tall, unbothered
    const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hF: [28, -88], hB: [12, -92] });
    const sSlip = Object.assign({}, sG, { C: [8, -80], P: [0, -51], fF: [24, -5], hd: [4, 6], hF: [22, -84] });
    const sTap = Object.assign({}, sSlip, { hF: [50, -80], hd: [5, 5] });
    const sTall = Object.assign({}, PO.stand, { hF: [10, -52], hB: [-4, -50] });
    const sp = poseAt(tl, [[0, sG], [1.02, sG], [1.14, sSlip], [T, sTap], [T + 0.16, sSlip], [T + 0.6, sG], [2.1, sTall], [9, sTall]]);
    const sx = SX - 30 - 70 * ease.inOut(seg(tl, 1.02, 1.16)) + 50 * ease.inOut(seg(tl, T + 0.3, T + 0.9));
    const st = V.St({ x: sx, beam: onW, tint: 1 - onW, pose: tl < 1.0 && V.breathe ? V.breathe(sp, tl, 0.5, 1.6) : sp, expr: tl < 1.3 ? 'focus' : tl < 2.2 ? 'knowing' : 'assured' });
    const z = V.lerp(1.16, 1.0, ease.inOut(seg(tl, 0, sc.dur)));
    return { figs: [onR > 0 ? r : null, onW > 0 ? st : null].filter(Boolean), cam: { z, y: -40 * (1 - ease.inOut(seg(tl, 0, sc.dur))) },
      back(g) { g.save(); g.fillStyle = `rgba(0,0,0,${(1 - amb).toFixed(3)})`; g.fillRect(-2000, -2000, 5100, 5500); g.restore();
        glow(g, RX, F - 420, 520, `rgba(229,33,43,${(0.07 * onR).toFixed(3)})`); glow(g, SX, F - 420, 520, `rgba(235,240,255,${(0.06 * onW).toFixed(3)})`); },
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
        if (amb < 0.05) return;
        edges(g, 0.3 + 0.1 * ease.inOut(seg(tl, 0, sc.dur)));
      },

    };
  };

  const gaitPose = (x, sc) => gait(PO.stand, x * Math.PI / 2 / (9 * 4.3 * sc));
  // two recurring side characters (grey, no spotlight): A — the instigator, B — the one with the countdown card
  function countCard(g, f, tl, t0, k) {   // B holds a white card over his head; 3 → 2 → 1, each flip a quick squash
    const h = V.figPoint(f, 'hF'), i = Math.min(2, Math.floor((tl - t0) / 0.45)), n = 3 - i, flip = 1 - Math.min(1, ((tl - t0) % 0.45) / 0.08) * 0;
    const sq = ((tl - t0) % 0.45) < 0.08 ? 0.6 + 5 * ((tl - t0) % 0.45) : 1;
    g.save(); g.translate(h[0], h[1] - 70); g.scale(k, k * Math.min(1, sq)); g.rotate(f.cardShake || 0);
    g.fillStyle = '#F4F5F7'; V.roundRect(g, -56, -66, 112, 132, 10); g.fill(); g.strokeStyle = '#121318'; g.lineWidth = 3; g.stroke();
    text(g, tl < t0 ? '3' : String(n), 0, 4, 92, RED, { font: V.FONT.serif, weight: 'italic 700' }); g.restore();
  }
  function trigger(g, f, k) { if (k <= 0) return; const H = V.figPoint(f, 'H'); g.save(); g.translate(H[0] - 60, H[1] - 150); g.scale(1.45 * k, 1.45 * k);
    g.fillStyle = '#2a2c35'; V.roundRect(g, -190, -34, 300, 68, 18); g.fill(); g.beginPath(); g.moveTo(60, 30); g.lineTo(90, 60); g.lineTo(40, 30); g.fill();
    text(g, "He says you're scared.", -40, 1, 26, '#E8EAEE', { font: V.FONT.serif, weight: 'italic 600' }); g.restore(); }
  const COUNT = 0.75, ONE = COUNT + 0.9;   // 3 at 0.75, 2 at 1.2, 1 at 1.65

  // ─────────── THEY SEE HIM COMING (4.2 s) — A leans in with the trigger; B lifts his card: 3, 2, 1. On "1" — exactly on it — the Reactive
  // explodes and lunges. B lowers the card; A and B share a look. They didn't guess. They knew.
  V.actions.p_countR = function (tl) {
    const boom = tl > ONE + 0.05, lunge = ease.out(seg(tl, ONE + 0.05, ONE + 0.35));
    const r = V.R({ x: 300 + 80 * lunge, pose: alive(boom ? PO.shout : tl > 0.4 ? PO.stand : PO.stand, tl), expr: boom ? 'shout' : tl > 0.5 ? 'angry' : 'neutral', mouth: 1 });
    const A = V.X({ x: 700 - 30 * lunge, y: F - 22, face: -1, s: 0.9, pose: alive(tl < 1.2 ? PO.point : PO.stand, tl, 1), tint: 0.22, expr: tl < ONE ? 'grin' : tl < 2.6 ? 'knowing' : 'smile' });
    const down = ease.inOut(seg(tl, 2.5, 2.8));
    const B = V.X({ x: 880, y: F - 46, face: -1, s: 0.8, pose: alive(V.lerpPose(PO.cardUp, PO.stand, down), tl, 2), tint: 0.3, expr: tl > 2.8 ? 'knowing' : 'neutral', headTilt: tl > 2.8 ? 0.08 : 0 });
    if (tl > 2.8) { A.face = 1; }   // A turns to B: "told you"
    return { figs: [r, A, B],
      back(g) {   // the bar: a long counter with a lit edge, a row of bottles and glasses catching the neon, two stools
        g.save(); g.fillStyle = '#121218'; g.fillRect(-300, F - 300, 1700, 170); g.fillStyle = 'rgba(224,52,74,0.45)'; g.fillRect(-300, F - 302, 1700, 3);
        const rb = V.rng(5); for (let i = 0; i < 16; i++) { const bx = 60 + i * 62 + rb() * 10, bh = 70 + rb() * 50; g.fillStyle = i % 3 ? 'rgba(40,44,56,0.95)' : 'rgba(70,24,32,0.95)';
          V.roundRect(g, bx, F - 470 - bh * 0.4, 26, bh, 6); g.fill(); g.fillRect(bx + 9, F - 488 - bh * 0.4, 8, 22); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(bx + 4, F - 464 - bh * 0.4, 3, bh - 16); }
        g.fillStyle = '#1b1c22'; g.fillRect(-300, F - 380, 1700, 10);
        for (const sx of [150, 980]) { g.fillStyle = '#26272e'; V.roundRect(g, sx - 50, F - 180, 100, 16, 8); g.fill(); g.fillRect(sx - 4, F - 164, 8, 164); g.fillRect(sx - 34, F - 6, 68, 6); }
        g.restore(); },
      front(g) {
        { const h = V.figPoint(B, 'hB'); V.glass && V.glass(g, h); }
        trigger(g, A, on(tl, 0.2, 0.2) * (1 - ease.inOut(seg(tl, ONE - 0.1, ONE + 0.1))));
        if (down < 1 && tl > COUNT - 0.25) countCard(g, B, tl, COUNT, (1 - down) * on(tl, COUNT - 0.25, 0.2));
        if (boom) V.jagged(g, 360 + 60 * lunge, 830, 220, 66, 'SAY IT TO MY FACE!', { size: 34, scale: V.pop(tl - ONE - 0.05), seed: 8, shake: 6, rot: -0.03 });
      } };
  };

  // ─────────── NOBODY SEES HIM COMING (4.6 s) — the same two, the same trick on the Unreadable. 3, 2, 1 … nothing. He just looks at them.
  // B looks at his own card and shakes it; A loses the grin. Then the Unreadable takes one calm step in — and they both step back.
  V.actions.p_countU = function (tl) {
    const step = ease.inOut(seg(tl, 2.9, 3.5)), back = ease.out(seg(tl, 3.0, 3.5));
    const s = V.St({ x: 300 + 70 * step, pose: alive(step > 0 && step < 1 ? gaitPose(300 + 70 * step, 1) : PO.stand, tl, 1), expr: tl < ONE ? 'focus' : tl < 3.4 ? 'assured' : 'knowing' });
    const A = V.X({ x: 700 + 50 * back, y: F - 22, face: -1, s: 0.9, pose: alive(tl < 1.2 ? PO.point : PO.stand, tl, 1), tint: 0.22, expr: tl < ONE + 0.3 ? 'grin' : tl < 2.9 ? 'neutral' : 'nervous' });
    const shake = tl > ONE + 0.35 && tl < ONE + 1.1 ? Math.sin(tl * 40) * 0.12 : 0, down = ease.inOut(seg(tl, 2.6, 2.9));
    const B = V.X({ x: 880 + 40 * back, y: F - 46, face: -1, s: 0.8, pose: alive(V.lerpPose(PO.cardUp, PO.stand, down), tl, 2), tint: 0.3, expr: tl < ONE + 0.3 ? 'neutral' : 'nervous', cardShake: shake });
    return { figs: [s, A, B],
      back(g) {   // rain: thin slanted streaks in two depths, catching the lamp
        g.save(); const rr = V.rng(31);
        for (let i = 0; i < 140; i++) { const x0 = -200 + rr() * 1500, sp = 1400 + rr() * 500, len = 30 + rr() * 30, far = i % 3 === 0, y = ((rr() * 2400 + tl * sp) % 2000) - 300;
          g.strokeStyle = far ? 'rgba(180,190,210,0.18)' : 'rgba(210,220,240,0.38)'; g.lineWidth = far ? 1.2 : 2; g.beginPath(); g.moveTo(x0 - y * 0.12, y); g.lineTo(x0 - y * 0.12 - len * 0.12, y + len); g.stroke(); }
        for (let i = 0; i < 10; i++) { const u = ((tl * 1.3 + i * 0.37) % 1), x = 80 + (i * 97) % 920; g.strokeStyle = `rgba(200,210,230,${0.25 * (1 - u)})`; g.lineWidth = 1.5;
          g.beginPath(); g.ellipse(x, F + 20 + (i % 3) * 18, 6 + 40 * u, 2 + 7 * u, 0, 0, 6.283); g.stroke(); }
        g.restore(); },
      front(g) {
        trigger(g, A, on(tl, 0.2, 0.2) * (1 - ease.inOut(seg(tl, ONE - 0.1, ONE + 0.1))));
        if (down < 1 && tl > COUNT - 0.25) countCard(g, B, tl, COUNT, (1 - down) * on(tl, COUNT - 0.25, 0.2));
        if (tl > ONE + 0.2 && tl < 2.7) text(g, '…', 300, 760, 110, '#9a9da7', { font: V.FONT.serif, weight: 'italic 600', alpha: ease.out(seg(tl, ONE + 0.2, ONE + 0.5)) });
      } };
  };

  // ─────────── CTA (6.8 s) — the Unreadable walks into his light and presents both: the quiz result card (your type, your weakness,
  // how it's used on you) lands first, then the book with its 12-week pill. Under them: FREE QUIZ — Find your type. THE BOOK — Transform
  // it in 12 weeks. — BOTH IN MY BIO.
  function resultCard(g, x, y, k) {
    if (k <= 0) return; const W = 380, H = 560; g.save(); g.translate(x, y); g.scale(k, k);
    g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 40; g.fillStyle = '#121216'; V.roundRect(g, -W / 2, -H / 2, W, H, 40); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 3; g.stroke();
    const ttl = (s2, x2, y2, sz, col, o = {}) => { g.save(); g.font = `${o.w || 700} ${sz}px ${o.f || V.FONT.sans}`; g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'middle'; if (o.ls) g.letterSpacing = o.ls; g.fillText(s2, x2, y2); g.restore(); };
    g.fillStyle = '#C8363F'; V.roundRect(g, -W / 2 + 26, -H / 2 - 26, 112, 50, 25); g.fill(); ttl('FREE', -W / 2 + 46, -H / 2 - 1, 24, '#fff', { ls: '4px' });
    g.save(); g.filter = 'blur(3px)'; ttl('YOUR RESULT · 10 ANSWERS', -W / 2 + 30, -H / 2 + 52, 14, '#C8363F', { ls: '3px' });
    g.restore();
    ttl("You're a", -W / 2 + 30, -H / 2 + 100, 30, '#E8EAEE', { f: V.FONT.serif, w: 'italic 500' });
    ttl('Hothead.', -W / 2 + 28, -H / 2 + 160, 70, '#D9424B', { f: V.FONT.serif, w: 'italic 600' });
    g.save(); g.filter = 'blur(3px)';
    ttl('Strong. And easy to control.', -W / 2 + 30, -H / 2 + 222, 25, '#E8EAEE', { f: V.FONT.serif, w: 'italic 500' });
    g.restore();
    g.save(); g.filter = 'blur(5px)';   // the details stay a teaser: only the type reads
    const rows = [['WEAKNESS', 'Whoever makes you angry', 'controls you.'], ['USED ON YOU', 'Provocation. One comment', 'and you bite.'], ['POTENTIAL', 'Add control, and nobody', 'can rattle you.']];
    rows.forEach(([a, b, c], i) => { const ry = -H / 2 + 280 + i * 88; g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(-W / 2 + 24, ry - 18, W - 48, 1.5);
      ttl(a, -W / 2 + 30, ry + 22, 13, i === 1 ? '#C8363F' : '#9a9da7', { ls: '3px' }); ttl(b, -W / 2 + 150, ry + 10, 19, '#E8EAEE', { w: 500 }); ttl(c, -W / 2 + 150, ry + 36, 19, '#E8EAEE', { w: 500 }); });
    g.restore();
    g.restore();
  }
  // CTA — no props: the two of them squared up again, close, all tension. The Reactive twitchy, jaw tight, bouncing, a shoulder flick;
  // the Unreadable planted, eyes locked, the faintest knowing look. A slow push-in, their lights breathing. "Which one are you?"
  V.actions.p_cta = function (tl, sc) {
    const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;
    const rG = Object.assign({}, PO.guard, { C: [5, -82], P: [-4, -51], fB: [-26, -5], fF: [19, -5], hF: [30, -88], hB: [12, -92], hd: [4, 2] });
    const tw = Math.sin(seg(tl, 2.4, 2.6) * Math.PI) + Math.sin(seg(tl, 4.6, 4.8) * Math.PI);
    const rp = V.shift(rG, Math.sin(tl * 19) * 1.3 + 4 * tw, hop(tl, 3.0, 6), true); rp.hB = [rp.hB[0] + Math.sin(tl * 23) * 1.4, rp.hB[1] + Math.cos(tl * 17) * 1.4];
    const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hF: [28, -88], hB: [12, -92] });
    const sp = V.breathe ? V.breathe(sG, tl, 0.5, 1.6) : sG;
    const r = V.R({ x: RX + 40 + 8 * Math.sin(tl * 4.3), pose: rp, expr: tw > 0.3 ? 'shout' : 'angry', mouth: 0.25 });
    const st = V.St({ x: SX - 40, pose: sp, expr: tl > 3.0 ? 'knowing' : 'focus' });
    const push = ease.inOut(seg(tl, 0, sc.dur));
    return { figs: [r, st], cam: { z: 1.0 + 0.1 * push, y: -30 * push }, labels: true,
      fg: (g) => edges(g, 0.35 + 0.15 * push) };
  };

  // ─────────── RULE III (3.4 s) — a quiet café. From above, two fishing lines drop a red heart-shaped bait in front of each man (approval,
  // a like, a "you up?"). The Reactive reaches for his at once — the line snaps taut and drags him off balance, up on his toes, out of frame
  // side. The Unreadable glances at his, once, and goes back to his coffee; it hangs, sways, and is reeled up empty.
  const land = (u) => { u = V.clamp(u); return u < 0.62 ? ease.in(u / 0.62) : 1 - 0.07 * Math.sin((u - 0.62) / 0.38 * Math.PI) * (1 - u) / 0.38; };
  function bait(g, x, top, y, sway, k, taut) {
    g.save(); g.strokeStyle = taut ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.45)'; g.lineWidth = taut ? 2.5 : 1.6; g.beginPath(); g.moveTo(x, top);
    g.quadraticCurveTo(x + sway * 0.5, (top + y) / 2, x + sway, y - 30); g.stroke();
    g.translate(x + sway, y); g.scale(k, k); g.strokeStyle = '#c9ccd4'; g.lineWidth = 4; g.beginPath(); g.arc(0, -16, 12, Math.PI * 0.1, Math.PI * 1.05); g.stroke();
    g.fillStyle = RED; g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-34, 2, -20, -26, 0, -8); g.bezierCurveTo(20, -26, 34, 2, 0, 26); g.fill(); g.restore();
  }
  V.actions.p_bait = function (tl) {
    const DROP = 0.25, GRAB = 1.15, YANK = 1.3, LIFT = 2.0;
    const drop = land(seg(tl, DROP, DROP + 0.5)), yank = ease.in(seg(tl, YANK, YANK + 0.6)), lift = ease.in(seg(tl, LIFT, LIFT + 0.8));
    const reach = ease.out(seg(tl, 0.75, GRAB));
    const rPose = tl < YANK ? V.lerpPose(PO.stand, Object.assign({}, PO.stand, { hF: [30, -128], C: [4, -90], hd: [3, -3] }), reach) : Object.assign({}, PO.stand, { hF: [26, -134], hB: [-12, -110], C: [-6, -92], fF: [4, -16], fB: [-14, -5], hd: [-4, -3] });
    const r = V.R({ x: RX - 30 - 180 * yank, y: F - 30 * yank, pose: alive(rPose, tl), expr: tl < GRAB ? 'grin' : tl < YANK + 0.1 ? 'shock' : 'fear', rot: -0.12 * yank });
    const glance = Math.sin(seg(tl, 0.8, 1.5) * Math.PI);
    const sp = Object.assign({}, PO.stand); if (glance > 0) sp.hd = [(sp.hd || [0, 0])[0] + 2 * glance, (sp.hd || [0, 0])[1] - 3 * glance];
    const s = V.St({ x: SX + 40, face: -1, pose: alive(sp, tl, 1), expr: tl > 1.6 ? 'assured' : 'focus' });
    return { figs: [r, s],
      back(g) { g.save(); g.fillStyle = '#17181e'; g.fillRect(SX - 120, F - 250, 220, 14); g.fillStyle = '#2a2c35'; g.fillRect(SX - 20, F - 236, 12, 236); g.fillRect(SX - 70, F - 6, 112, 6); g.restore(); },
      front(g) {
        const sw = Math.sin(tl * 2.2) * 14;
        if (tl < YANK) { const h = V.figPoint(r, 'hF'); bait(g, RX - 20, -200, V.lerp(-120, 1010, drop), sw * (1 - reach), 1, false); }
        else { const h = V.figPoint(r, 'hF'); g.save(); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(RX - 260, -200); g.lineTo(h[0], h[1]); g.stroke(); g.restore(); bait(g, h[0], h[1] - 1, h[1] + 20, 0, 1, true); }
        bait(g, SX + 140, -200, V.lerp(-120, 1010, drop) - 900 * lift, sw, 1, false);
      } };
  };

  // Rule I opens the video: skip its slow lead-in (+0.4 s) and snap the red light on at 0.06 s.
  { const f = V.actions.p_countR; V.actions.p_countR = function (tl, sc) {
    const o = f(tl + 0.4, sc), on = V.clamp((tl - 0.06) / 0.05), fg0 = o.fg;
    o.fg = (g) => { if (fg0) fg0(g); if (on < 1) { g.save(); g.fillStyle = `rgba(0,0,0,${(1 - on).toFixed(3)})`; g.fillRect(0, 0, V.W, V.H); g.restore(); } };
    return o; }; }

  // ─────────── THE SERIES LAYER — a fight-broadcast scoreboard over rounds 1–3: TIMES READ. The Reactive's count ticks up each time someone
  // reads him (the tap, the countdown); the Unreadable's stays at 0 — on round 3 the attempt hits it and it holds.
  const EV = { r1: 1.3, u3: 5.05, r2: 8.5, r3: 12.52 };   // absolute times (approx. scene starts + beats)
  function board(g, t, id, a) {
    const rN = (t > EV.r1 ? 1 : 0) + (t > EV.r2 ? 1 : 0) + (t > EV.r3 ? 1 : 0), round = id === 'him' ? 'ROUND 1 · X' : id === 'unread' ? 'ROUND 2 · X' : id === 'bait' ? 'ROUND 3 · X' : 'ROUND 4 · X';
    const bump = (te) => (t > te && t < te + 0.35 ? 1 + 0.35 * Math.sin((t - te) / 0.35 * Math.PI) : 1);
    g.save(); g.globalAlpha = a; g.translate(540, 300); g.scale(0.96, 0.96);
    g.fillStyle = 'rgba(10,10,14,0.88)'; V.roundRect(g, -360, -40, 720, 80, 14); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#C8363F'; V.roundRect(g, -360, -40, 250, 80, 14); g.fill(); g.fillStyle = '#E9E7E2'; V.roundRect(g, 110, -40, 250, 80, 14); g.fill();
    text(g, 'REACTIVE', -235, -16, 20, '#fff', { ls: '4px' }); text(g, 'UNREADABLE', 235, -16, 20, '#121318', { ls: '4px' });
    g.save(); g.translate(-235, 16); const k1 = Math.max(bump(EV.r1), bump(EV.r2), bump(EV.r3)); g.scale(k1, k1); text(g, String(rN), 0, 0, 40, '#fff'); g.restore();
    g.save(); g.translate(235, 16); const hold = t > EV.u3 && t < EV.u3 + 0.5 ? Math.sin((t - EV.u3) * 40) * 3 : 0; text(g, '0', hold, 0, 40, '#121318'); g.restore();
    text(g, 'TIMES READ', 0, -10, 16, '#9a9da7', { ls: '5px' }); text(g, round.split(' · ')[0], 0, 16, 24, '#F1EFEA', { ls: '4px' });
    g.restore();
  }
  for (const k of ['p_countR', 'p_countU', 'p_bait', 'p_hook']) { const f = V.actions[k]; V.actions[k] = function (tl, sc) {
    const o = f(tl, sc), ov = o.overlay, a = sc.id === 'hook' ? ease.out(seg(tl, 0.4, 0.7)) : 1;
    o.overlay = (g) => { if (ov) ov(g); board(g, tl + sc.start, sc.id, a); }; return o; }; }
})();
