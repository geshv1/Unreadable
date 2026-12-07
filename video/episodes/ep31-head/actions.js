/* Ep. 31 "Think with your head. Not your hands." — Reactive vs Unreadable. */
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
  // ─────────── 8 + 9 · ONE CONTINUOUS SHOT across the cut. Same stage and light in both scenes; everything runs on absolute time.
  // Right after "quiz" the quiz card is pulled away to the right, and from the left the Unreadable walks into his own white light,
  // book held at his side, decelerating to a natural stop in the centre; on "Unreadable" he lifts the book to his chest, toward the viewer.

  // speech pill: red for the Reactive, white for the Unreadable, grey for everyone else; big enough for a phone
  function pill(g, x, y, txt, kind, k = 1, size = 38) {
    if (k <= 0) return; size = Math.round(size * 1.45); g.save(); g.translate(x, y); g.scale(k, k);
    g.font = `700 ${size}px ${V.FONT.sans}`; const w = g.measureText(txt).width + 54, h = size * 1.6;
    g.fillStyle = kind === 'r' ? RED : kind === 'u' ? '#F4F5F7' : '#3a3c46'; V.roundRect(g, -w / 2, -h / 2, w, h, h / 2); g.fill();
    g.beginPath(); g.moveTo(-10, h / 2 - 2); g.lineTo(-22, h / 2 + 18); g.lineTo(8, h / 2 - 2); g.closePath(); g.fill();
    g.fillStyle = kind === 'u' ? '#121318' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 2); g.restore();
  }
  const OPP = (o) => V.X(Object.assign({ tint: 0.55, s: 1.02 }, o));   // the bigger-name fighter: darker, no spotlight
  const rG = Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hF: [30, -88], hB: [12, -92], hd: [3, 1] });
  const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hF: [28, -88], hB: [12, -92] });
  const oDrop = Object.assign({}, PO.stand, { hF: [16, -56], hB: [-4, -54], C: [-2, -90], hd: [-2, -2] });   // hands down, chin up: "come on"
  const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;

  // ─────────── OPEN (0–1.5 s) — frame 1: the bigger name in the middle drops his hands and smirks, "Come on." The Reactive is already lunging
  // at him; the Unreadable, guard up, doesn't move. The signature composition: red light left, grey right.
  V.actions.h_open = function (tl) {
    const lunge = ease.out(seg(tl, 0.35, 0.6)) - ease.inOut(seg(tl, 0.85, 1.3));
    const r = V.R({ x: RX - 40 + 120 * lunge, pose: V.lerpPose(V.shift(rG, Math.sin(tl * 19) * 1.3, hop(tl, 3, 6), true), PO.wild, lunge), expr: 'shout', mouth: 0.9 });
    const o = OPP({ x: 520, face: -1, pose: V.lerpPose(oDrop, PO.slip, 0.6 * lunge), expr: 'sneer' });
    const s = V.St({ x: SX + 120, face: -1, pose: V.breathe ? V.breathe(sG, tl, 0.5, 1.6) : sG, expr: 'focus' });
    return { figs: [r, o, s], cam: { z: V.lerp(1.1, 1.0, ease.out(seg(tl, 0, 1.5))) },
      front(g) { const H = V.figPoint(o, 'H'); pill(g, H[0] + 10, H[1] - 120, 'Come on.', 'g', on(tl, 0.05)); }, overlay(g) { me(g); } };
  };

  // first person: the labels say who these two are. The Reactive is me before; the Unreadable is me now.
  function me(g, a = 1) {
    return; if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `700 31px ${V.FONT.sans}`; g.letterSpacing = '9px'; g.textAlign = 'center';
    g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 10;
    g.fillStyle = V.COL.red; g.fillText('ME, BEFORE', 350, 1504); g.fillStyle = '#F4F5F7'; g.fillText('ME, NOW', 693, 1504); g.restore();
  }
  // two beats of headline inside one scene
  function beats(g, tl, list) {
    for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; if (tl >= b.t) { g.save(); g.letterSpacing = '0px'; V.drawText(g, b, tl - b.t, !b.hold); g.restore(); return; } }
  }
  V.actions.h_open_txt = me;

  // ─────────── LESSON 1 · THE RING (1.5–8.5 s). The bigger name drops his hands at me: "Come on." Old me bites: three wild misses,
  // the stamina drains, he counters. Then he turns to me now, same taunt; nothing. He has to come in, and that's the opening.
  V.actions.h_ring = function (tl) {
    const M = [0.6, 1.3, 2.0], C1 = 2.4, TURN = 2.95, LUNGE = 4.4, HIT = 4.6;
    const swing = (t0) => ease.out(seg(tl, t0 - 0.18, t0)) - ease.inOut(seg(tl, t0 + 0.1, t0 + 0.38));
    const sw = tl < C1 ? Math.max(0, ...M.map(swing)) : 0;
    const gas = V.clamp(tl / C1);
    // old me
    let rp = V.lerpPose(V.shift(rG, 0, hop(tl, 3, 5) * (1 - gas), true), PO.wild, sw);
    const snap = Object.assign({}, rG, { hd: [-12, -4], C: [-10, -82], hF: [20, -80] });
    if (tl > C1) rp = poseAt(tl, [[C1, snap], [C1 + 0.35, Object.assign({}, snap, { hd: [-6, 2] })], [C1 + 0.9, PO.tired], [99, PO.tired]]);
    const rx = 215 + 45 * sw - 45 * ease.out(seg(tl, C1, C1 + 0.35));
    const r = V.R({ x: rx, pose: tl > C1 + 0.9 ? alive(rp, tl) : rp, expr: tl < C1 ? (tl < 0.4 ? 'angry' : 'shout') : tl < C1 + 0.5 ? 'shock' : 'pant', mouth: 0.9 });
    // the bigger name: taunts left, slips, counters, turns, taunts right, lunges, eats the counter
    const turned = tl > TURN, walk = seg(tl, TURN, TURN + 0.65);
    let ox = 475 + 22 * sw + 175 * ease.inOut(walk), op;
    if (!turned) {
      op = V.lerpPose(alive(oDrop, tl), PO.slip, sw);
      if (tl > C1 - 0.12) op = poseAt(tl, [[C1 - 0.12, rG], [C1, Object.assign({}, PO.jab, { hF: [58, -92] })], [C1 + 0.3, rG], [TURN, oDrop]]);
    } else if (walk < 1) op = gait(oDrop, walk * 7);
    else if (tl < LUNGE - 0.12) op = alive(oDrop, tl);
    else op = poseAt(tl, [[LUNGE - 0.12, rG], [LUNGE + 0.08, Object.assign({}, PO.jab, { hF: [58, -92] })], [HIT, Object.assign({}, rG, { hd: [-12, -5], C: [-10, -84] })], [HIT + 0.5, Object.assign({}, oDrop, { hd: [-4, 2] })], [99, oDrop]]);
    ox += 30 * ease.out(seg(tl, LUNGE - 0.12, LUNGE + 0.08)) - 60 * ease.out(seg(tl, HIT, HIT + 0.4));
    const o = OPP({ x: ox, face: turned ? 1 : -1, pose: op, expr: tl > HIT ? 'shock' : 'sneer' });
    // me now: still, guard up; one slip, one counter
    const sp = poseAt(tl, [[0, sG], [LUNGE, sG], [LUNGE + 0.12, Object.assign({}, sG, { C: [-12, -78], hd: [-7, 6] })], [HIT - 0.05, sG], [HIT + 0.05, Object.assign({}, sG, { C: [8, -84], hF: [18, -92], hB: [60, -92] })], [HIT + 0.35, sG], [99, sG]]);
    const s = V.St({ x: 880, face: -1, pose: tl < LUNGE ? (V.breathe ? V.breathe(sG, tl, 0.5, 1.6) : sG) : sp, expr: tl > HIT + 0.2 ? 'assured' : 'focus' });
    return { figs: [r, o, s], shake: (tl > C1 && tl < C1 + 0.08) || (tl > HIT && tl < HIT + 0.08) ? 5 : 0,
      front(g) {
        M.forEach((t0) => { if (tl > t0 && tl < t0 + 0.6) { g.save(); g.globalAlpha = 1 - V.clamp((tl - t0 - 0.38) / 0.22); text(g, 'MISS', 290, 880 - 70 * (tl - t0), 44, '#E8EAEE', { ls: '6px', alpha: on(tl, t0, 0.14) }); g.restore(); } });
        g.save(); g.translate(215, 800); g.fillStyle = 'rgba(255,255,255,0.12)'; V.roundRect(g, -110, -12, 220, 24, 12); g.fill();
        const st = 1 - 0.8 * gas; g.fillStyle = st > 0.5 ? '#F4F5F7' : RED; V.roundRect(g, -110, -12, 220 * st, 24, 12); g.fill(); text(g, 'STAMINA', 0, -32, 20, '#C9CBD3', { ls: '5px' }); g.restore();
        const OH = V.figPoint(o, 'H');
        if (tl < 2.2) pill(g, OH[0] + 30, OH[1] - 125, 'Come on.', 'g', on(tl, 0.05), 34);
        if (tl > 3.55 && tl < LUNGE - 0.1) pill(g, OH[0] - 20, OH[1] - 125, 'Come on.', 'g', on(tl, 3.55), 34);
        const impact = (t0, H) => { if (tl > t0 && tl < t0 + 0.35) { const u = (tl - t0) / 0.35; g.save(); g.strokeStyle = `rgba(255,255,255,${1 - u})`; g.lineWidth = 5; for (let k = 0; k < 6; k++) { const a = k * 1.047, r0 = 34 + 40 * u; g.beginPath(); g.moveTo(H[0] + Math.cos(a) * r0, H[1] + Math.sin(a) * r0); g.lineTo(H[0] + Math.cos(a) * (r0 + 24), H[1] + Math.sin(a) * (r0 + 24)); g.stroke(); } g.restore(); } };
        impact(C1, V.figPoint(r, 'H')); impact(HIT, OH);
        if (tl > C1 + 0.4) { const H = V.figPoint(r, 'H'); V.sweat(g, H[0], H[1], tl, Math.min(1, (tl - C1) * 2)); }
      },
      overlay(g) { beats(g, tl, [{ t: 0, hold: true, top: 'WHAT BOXING TAUGHT ME', headline: 'He wanted me to swing.', red: 'swing.' }, { t: 3.4, top: 'LESSON 1 · THE RING', headline: 'Bait only works if you bite.', red: 'bite.' }]); me(g); } };
  };

  // ─────────── LESSON 2 · MY OLD CIRCLE (8.5–15.5 s). Two of the old group on a low wall. "You changed." "Big shot now?"
  // Old me explains himself, and keeps explaining. Then they turn to me now: "And you?" "Maybe." He walks off; they're still on old me.
  V.actions.h_group = function (tl) {
    const r = V.R({ x: 225, pose: alive(tl > 1.5 ? V.lerpPose(PO.talkA, PO.explain, 0.5 + 0.5 * Math.sin(tl * 4.2)) : PO.stand, tl), expr: tl < 1.5 ? 'neutral' : tl > 4.6 ? 'nervous' : 'talk', mouth: tl > 1.5 ? 0.6 * Math.abs(Math.sin(tl * 9)) : 0 });
    const W0 = 5.1, walk = ease.in(seg(tl, W0, 6.45)), sx = 870 + 420 * walk;
    const f2turn = tl > 3.4 && tl < 5.6;
    const f1 = V.X({ x: 470, y: F, s: 0.86, face: -1, pose: alive(PO.sit, tl, 1), tint: 0.3, expr: tl > 2.6 ? 'laugh' : 'sneer' });
    const f2 = V.X({ x: 615, y: F, s: 0.86, face: f2turn ? 1 : -1, pose: alive(PO.sit, tl, 2), tint: 0.3, expr: 'grin' });
    const s = V.St({ x: sx, face: walk > 0 ? 1 : -1, pose: walk > 0 ? gait(PO.stand, (sx - 870) / 34) : alive(PO.stand, tl, 1), expr: 'assured', mouth: tl > 4.45 && tl < 4.85 ? 0.3 : 0 });
    const out = (t1) => 1 - ease.in(seg(tl, t1, t1 + 0.2));
    return { figs: [r, f1, f2, s],
      back(g) { g.save(); g.fillStyle = '#2b2d36'; V.roundRect(g, 395, F - 22, 300, 22, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(395, F - 22, 300, 3); g.restore(); },
      front(g) {
        pill(g, 430, 800, 'You changed.', 'g', on(tl, 0.2) * out(1.45), 34);
        pill(g, 650, 905, 'Big shot now?', 'g', on(tl, 0.8) * out(1.45), 34);
        pill(g, 270, 880, "I'm still the same!", 'r', on(tl, 1.6), 34);
        pill(g, 240, 775, 'Bro, just listen—', 'r', on(tl, 2.5), 34);
        if (tl > 3.3 && tl < 4.5) pill(g, 705, 770, 'You changed, bro.', 'g', on(tl, 3.3) * out(4.25), 34);
        if (tl > 4.45 && tl < 5.8) { const S = V.figPoint(s, 'H'); pill(g, S[0] - 20, S[1] - 120, 'Maybe.', 'u', on(tl, 4.45) * out(5.55), 38); }
      },
      overlay(g) { beats(g, tl, [{ t: 0, top: 'LESSON 2 · MY OLD CIRCLE', headline: 'They said I changed.', red: 'changed.' }, { t: 3.5, top: 'LESSON 2 · MY OLD CIRCLE', headline: 'Not every jab needs an answer.', red: 'answer.' }]); me(g); } };
  };

  // ─────────── ENDING (15.5–20 s) — the red diagonal wipe, then the ring again in the opening composition: the Reactive bent over, gassed;
  // the Unreadable calm, guard up. Two beats of text, then @GESHV1. The last frame matches frame 1 so the video loops.
  V.actions.h_end = function (tl) {
    const r = V.R({ x: RX - 40, pose: alive(PO.tired || PO.slump, tl), expr: 'pant' });
    const s = V.St({ x: SX + 120, face: -1, pose: V.breathe ? V.breathe(sG, tl, 0.5, 1.6) : sG, expr: tl > 2.5 ? 'assured' : 'focus' });
    return { figs: [r, s],
      front(g) { const H = V.figPoint(r, 'H'); V.sweat(g, H[0], H[1], tl, 1); },
      overlay(g) {
        const w = seg(tl, 0, 0.4); if (w < 1) { const x = V.lerp(V.W + 500, -500, ease.inOut(w)); g.save(); g.translate(x, 960); g.rotate(-0.22); g.fillStyle = 'rgba(224,52,74,0.95)'; g.fillRect(-170, -1400, 340, 2800); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(170, -1400, 14, 2800); g.restore(); }
        g.save(); g.letterSpacing = '0px';
        if (tl > 0.3 && tl < 2.85) V.drawText(g, { top: '', headline: 'We all breathe and bleed the same.', red: 'bleed' }, tl - 0.35, true);
        if (tl > 2.85) V.drawText(g, { top: '', headline: 'So what makes you different?', red: 'different?' }, tl - 2.85, true);
        g.restore();
        // the CTA answers the question: find out what makes YOU different. Big and bold enough for a phone.
        const c1 = ease.out(seg(tl, 3.0, 3.3)), c2 = ease.out(seg(tl, 3.3, 3.6));
        text(g, 'Find out in 2 minutes.', 540, 1575, 60, '#FFFFFF', { font: V.FONT.serif, weight: 'italic 700', alpha: c1 });
        text(g, 'Free quiz in bio.', 540, 1645, 60, RED, { font: V.FONT.serif, weight: 'italic 700', alpha: c1 });
        text(g, 'The book: How to Become Unreadable.', 540, 1730, 46, '#F1EFEA', { font: V.FONT.serif, weight: 'italic 700', alpha: c2 });
        text(g, '@GESHV1', 540, 1800, 26, '#9a9aa0', { ls: '9px', alpha: c2 });
        me(g, 1 - c1);
      } };
  };
})();
