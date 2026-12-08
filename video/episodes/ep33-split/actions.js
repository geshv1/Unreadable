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

  // two beats of headline inside one scene (hold: no pop, the caption carries over from the previous scene)
  function beats(g, tl, list) {
    for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; if (tl >= b.t) { g.save(); g.letterSpacing = '0px'; V.drawText(g, b, tl - b.t, !b.hold); g.restore(); return; } }
  }
  // one label under one character (scenes where only one of them is on stage)
  function lab(g, who, x) {
    const sx = 540 + (x - 540) * 0.9; g.save(); g.font = `700 31px ${V.FONT.sans}`; g.letterSpacing = '10px'; g.textAlign = 'center';
    g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 12; g.fillStyle = who === 'r' ? V.COL.red : '#F4F5F7';
    g.fillText(who === 'r' ? 'REACTIVE' : 'UNREADABLE', sx + 5, 1452); g.restore();
  }
  const impactAt = (g, tl, t0, H) => { if (tl > t0 && tl < t0 + 0.35) { const u = (tl - t0) / 0.35; g.save(); g.strokeStyle = `rgba(255,255,255,${1 - u})`; g.lineWidth = 5; for (let k = 0; k < 6; k++) { const a = k * 1.047, r0 = 34 + 40 * u; g.beginPath(); g.moveTo(H[0] + Math.cos(a) * r0, H[1] + Math.sin(a) * r0); g.lineTo(H[0] + Math.cos(a) * (r0 + 24), H[1] + Math.sin(a) * (r0 + 24)); g.stroke(); } g.restore(); } };
  const jabP = Object.assign({}, PO.jab, { hF: [60, -94], C: [10, -86] });
  const snapP = Object.assign({}, rG, { hd: [-12, -4], C: [-10, -82], hF: [20, -80] });
  const ctrP = Object.assign({}, sG, { C: [8, -84], hF: [18, -92], hB: [60, -92] });
  const slipP = Object.assign({}, sG, { C: [-12, -78], hd: [-7, 6] });

  // ─────────── OPEN (0–2.5 s) — just the two of them, squared up in the signature light. Both bouncing, faces set.
  // The Reactive feints (a twitch of the lead hand and a dip), then commits; the Unreadable slips it and counters on the spot.
  V.actions.h_open = function (tl) {
    const FE = 0.45, TH = 0.95, CT = 1.12;
    const feint = ease.out(seg(tl, FE - 0.08, FE + 0.04)) - ease.inOut(seg(tl, FE + 0.08, FE + 0.25));
    let rp = V.lerpPose(bounce(rG, tl, 0, 3, 2.2), Object.assign({}, rG, { hF: [44, -92], C: [9, -80], hd: [5, 3] }), feint);
    if (tl > TH - 0.12) rp = poseAt(tl, [[TH - 0.12, Object.assign({}, rG, { C: [-2, -82] })], [TH, jabP], [CT, snapP], [CT + 0.3, Object.assign({}, snapP, { hd: [-6, 2] })], [CT + 0.8, rG], [9, rG]]);
    const rx = RX - 10 + 18 * feint + 70 * ease.out(seg(tl, TH - 0.12, TH)) - 95 * ease.out(seg(tl, CT, CT + 0.35));
    const r = V.R({ x: rx, pose: tl > CT + 0.8 ? bounce(rG, tl, 0, 2, 2.2) : rp, expr: tl < CT ? 'angry' : tl < CT + 0.6 ? 'shock' : 'angry', mouth: tl > TH - 0.1 && tl < CT ? 0.9 : 0 });
    const sp = tl < TH - 0.05 ? bounce(sG, tl, 0.4, 2, 1.6) : poseAt(tl, [[TH - 0.05, sG], [TH + 0.06, slipP], [CT, ctrP], [CT + 0.3, sG], [9, sG]]);
    const s = V.St({ x: SX + 20 - 22 * ease.out(seg(tl, TH, CT)), face: -1, pose: tl > CT + 0.3 ? bounce(sG, tl, 0.4, 2, 1.6) : sp, expr: tl > CT + 0.25 ? 'assured' : 'focus' });
    return { figs: [r, s], shake: tl > CT && tl < CT + 0.08 ? 6 : 0,
      front(g) { impactAt(g, tl, CT, V.figPoint(r, 'H')); } };
  };

  // ─────────── LESSON 1 · SPARRING — scene A: the Reactive and his sparring partner. "Come on." Three wild misses, the stamina drains, countered.
  V.actions.h_ringR = function (tl) {
    const M = [0.45, 0.95, 1.45], C1 = 1.8;
    const swing = (t0) => ease.out(seg(tl, t0 - 0.16, t0)) - ease.inOut(seg(tl, t0 + 0.08, t0 + 0.32));
    const sw = tl < C1 ? Math.max(0, ...M.map(swing)) : 0, gas = V.clamp(tl / C1);
    let rp = V.lerpPose(V.shift(rG, 0, hop(tl, 3, 5) * (1 - gas), true), PO.wild, sw);
    if (tl > C1) rp = poseAt(tl, [[C1, snapP], [C1 + 0.3, Object.assign({}, snapP, { hd: [-6, 2] })], [C1 + 0.8, PO.tired], [99, PO.tired]]);
    const RXa = 330, r = V.R({ x: RXa + 45 * sw - 45 * ease.out(seg(tl, C1, C1 + 0.3)), pose: tl > C1 + 0.8 ? alive(rp, tl) : rp, expr: tl < C1 ? (tl < 0.3 ? 'angry' : 'shout') : tl < C1 + 0.5 ? 'shock' : 'pant', mouth: 0.9 });
    let op = V.lerpPose(alive(oDrop, tl), PO.slip, sw);
    if (tl > C1 - 0.12) op = poseAt(tl, [[C1 - 0.12, rG], [C1, jabP], [C1 + 0.3, rG], [C1 + 0.8, oDrop], [99, oDrop]]);
    const o = OPP({ x: 665 + 22 * sw, face: -1, pose: op, expr: 'sneer' });
    return { figs: [r, o], shake: tl > C1 && tl < C1 + 0.08 ? 5 : 0,
      front(g) {
        M.forEach((t0) => { if (tl > t0 && tl < t0 + 0.55) { g.save(); g.globalAlpha = 1 - V.clamp((tl - t0 - 0.35) / 0.2); text(g, 'MISS', 430, 880 - 70 * (tl - t0), 44, '#E8EAEE', { ls: '6px', alpha: on(tl, t0, 0.14) }); g.restore(); } });
        g.save(); g.translate(RXa, 800); g.fillStyle = 'rgba(255,255,255,0.12)'; V.roundRect(g, -110, -12, 220, 24, 12); g.fill();
        const st = 1 - 0.8 * gas; g.fillStyle = st > 0.5 ? '#F4F5F7' : RED; V.roundRect(g, -110, -12, 220 * st, 24, 12); g.fill(); text(g, 'STAMINA', 0, -32, 20, '#C9CBD3', { ls: '5px' }); g.restore();
        const OH = V.figPoint(o, 'H'); if (tl < 1.7) pill(g, OH[0] + 70, OH[1] - 125, 'Come on.', 'g', on(tl, 0.05), 34);
        impactAt(g, tl, C1, V.figPoint(r, 'H'));
        if (tl > C1 + 0.3) { const H = V.figPoint(r, 'H'); V.sweat(g, H[0], H[1], tl, Math.min(1, (tl - C1) * 2)); }
      },
      overlay(g) { beats(g, tl, [{ t: 0, top: 'LESSON 1 · SPARRING', headline: 'Bait only works if you bite.', red: 'bite.' }]); lab(g, 'r', RXa); } };
  };

  // ─────────── LESSON 1 · SPARRING — scene B: the Unreadable and the same partner. Same taunt; nothing. The partner has to come in: slip, one counter.
  V.actions.h_ringU = function (tl) {
    const LUNGE = 1.0, HIT = 1.2, SXa = 760;
    const op = tl < LUNGE - 0.12 ? alive(oDrop, tl) : poseAt(tl, [[LUNGE - 0.12, rG], [LUNGE + 0.08, jabP], [HIT, Object.assign({}, rG, { hd: [-12, -5], C: [-10, -84] })], [HIT + 0.5, Object.assign({}, oDrop, { hd: [-4, 2] })], [99, oDrop]]);
    const o = OPP({ x: 420 + 30 * ease.out(seg(tl, LUNGE - 0.12, LUNGE + 0.08)) - 70 * ease.out(seg(tl, HIT, HIT + 0.4)), face: 1, pose: op, expr: tl > HIT ? 'shock' : 'sneer' });
    const sp = tl < LUNGE ? (V.breathe ? V.breathe(sG, tl, 0.5, 1.6) : sG) : poseAt(tl, [[LUNGE, sG], [LUNGE + 0.12, slipP], [HIT - 0.05, sG], [HIT + 0.05, ctrP], [HIT + 0.35, sG], [99, sG]]);
    const s = V.St({ x: SXa, face: -1, pose: sp, expr: tl > HIT + 0.2 ? 'assured' : 'focus' });
    return { figs: [o, s], shake: tl > HIT && tl < HIT + 0.08 ? 5 : 0,
      front(g) { const OH = V.figPoint(o, 'H'); if (tl < LUNGE - 0.1) pill(g, OH[0] - 10, OH[1] - 125, 'Come on.', 'g', on(tl, 0.05), 34); impactAt(g, tl, HIT, OH); },
      overlay(g) { beats(g, tl, [{ t: 0, hold: true, top: 'LESSON 1 · SPARRING', headline: 'Bait only works if you bite.', red: 'bite.' }]); lab(g, 'u', SXa); } };
  };

  const curb = (g, x0, w) => { g.save(); g.fillStyle = '#2b2d36'; V.roundRect(g, x0, F - 22, w, 22, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x0, F - 22, w, 3); g.restore(); };
  // ─────────── LESSON 2 · MY OLD CIRCLE — scene A: the Reactive and two of the old group. "You changed." "Big shot now?" He explains, and keeps explaining.
  V.actions.h_groupR = function (tl) {
    const RXa = 290, out = (t1) => 1 - ease.in(seg(tl, t1, t1 + 0.2));
    const r = V.R({ x: RXa, pose: alive(tl > 1.2 ? V.lerpPose(PO.talkA, PO.explain, 0.5 + 0.5 * Math.sin(tl * 4.2)) : PO.stand, tl), expr: tl < 1.2 ? 'neutral' : 'talk', mouth: tl > 1.2 ? 0.6 * Math.abs(Math.sin(tl * 9)) : 0 });
    const f1 = V.X({ x: 560, y: F, s: 0.86, face: -1, pose: alive(PO.sit, tl, 1), tint: 0.3, expr: tl > 2.0 ? 'laugh' : 'sneer' });
    const f2 = V.X({ x: 705, y: F, s: 0.86, face: -1, pose: alive(PO.sit, tl, 2), tint: 0.3, expr: 'grin' });
    return { figs: [r, f1, f2], back(g) { curb(g, 485, 300); },
      front(g) {
        pill(g, 560, 800, 'You changed.', 'g', on(tl, 0.1) * out(1.1), 34);
        pill(g, 700, 905, 'Big shot now?', 'g', on(tl, 0.5) * out(1.1), 34);
        pill(g, 330, 880, "I'm still the same!", 'r', on(tl, 1.25), 34);
        pill(g, 320, 775, 'Bro, just listen—', 'r', on(tl, 1.95), 34);
      },
      overlay(g) { beats(g, tl, [{ t: 0, top: 'LESSON 2 · MY OLD CIRCLE', headline: 'They said I changed.', red: 'changed.' }]); lab(g, 'r', RXa); } };
  };

  // ─────────── LESSON 2 · MY OLD CIRCLE — scene B: the Unreadable and the same two. "You changed, bro." "Maybe." He walks off.
  V.actions.h_groupU = function (tl) {
    const out = (t1) => 1 - ease.in(seg(tl, t1, t1 + 0.2));
    const f1 = V.X({ x: 360, y: F, s: 0.86, face: 1, pose: alive(PO.sit, tl, 1), tint: 0.3, expr: 'sneer' });
    const f2 = V.X({ x: 505, y: F, s: 0.86, face: 1, pose: alive(PO.sit, tl, 2), tint: 0.3, expr: tl > 2.0 ? 'neutral' : 'grin' });
    const W0 = 1.9, walk = ease.in(seg(tl, W0, 3.0)), SXa = 790, sx = SXa + 380 * walk;
    const s = V.St({ x: sx, face: walk > 0 ? 1 : -1, pose: walk > 0 ? gait(PO.stand, (sx - SXa) / 34) : alive(PO.stand, tl, 1), expr: 'assured', mouth: tl > 1.15 && tl < 1.5 ? 0.3 : 0 });
    return { figs: [f1, f2, s], back(g) { curb(g, 285, 300); },
      front(g) {
        pill(g, 470, 800, 'You changed, bro.', 'g', on(tl, 0.1) * out(1.0), 34);
        if (tl > 1.1 && tl < 2.4) { const S = V.figPoint(s, 'H'); pill(g, S[0] - 20, S[1] - 120, 'Maybe.', 'u', on(tl, 1.1) * out(2.2), 38); }
      },
      overlay(g) { beats(g, tl, [{ t: 0, top: 'LESSON 2 · MY OLD CIRCLE', headline: 'Not every jab needs an answer.', red: 'answer.' }]); lab(g, 'u', SXa); } };
  };

  // ─────────── ENDING (15.5–20 s) — the red diagonal wipe, then the ring again in the opening composition: the Reactive bent over, gassed;
  // the Unreadable calm, guard up. Two beats of text, then @GESHV1. The last frame matches frame 1 so the video loops.
  V.actions.h_end = function (tl) {
    // Beat 1 · "We all breathe and bleed the same." (0.3–2.85): an even trade. Same rhythm, same bounce, one clean shot each way,
    // both get tagged and cut, both breathe hard in sync (the breath shows). On screen they are the same.
    // Beat 2 · "So what makes you different?" (from 2.85): the difference. The Reactive forces it, wild and tired; the Unreadable
    // slips and counters, composed, and the light comes onto him.
    const D = 2.85, beat2 = tl >= D;
    let rp, sp, rx = RX - 20, sx = SX + 40, rex = 'angry', sex = 'focus', shakeOn = false, hits = [];
    const cutR = ease.out(seg(tl, 1.62, 1.8)), cutS = ease.out(seg(tl, 0.92, 1.1));
    if (!beat2) {
      // the even trade: the Reactive tags him at 0.9, the Unreadable tags back at 1.6
      const syncR = bounce(rG, tl, 0, 2.4, 1.8), syncS = bounce(sG, tl, 0, 2.4, 1.8);
      rp = poseAt(tl, [[0, syncR], [0.75, syncR], [0.9, jabP], [1.1, rG], [1.6, Object.assign({}, rG, { hd: [-10, -3], C: [-8, -83] })], [1.9, rG], [9, rG]]);
      sp = poseAt(tl, [[0, syncS], [0.9, Object.assign({}, sG, { hd: [9, -3], C: [-12, -83] })], [1.2, sG], [1.45, sG], [1.6, ctrP], [1.85, sG], [9, sG]]);
      if (tl > 1.9) { rp = bounce(rG, tl, 0, 1.6, 1.8); sp = bounce(sG, tl, 0, 1.6, 1.8); }
      rx += 55 * (ease.out(seg(tl, 0.75, 0.9)) - ease.inOut(seg(tl, 1.0, 1.3))) - 30 * (ease.out(seg(tl, 1.6, 1.75)) - ease.inOut(seg(tl, 1.8, 2.1)));
      sx += 30 * (ease.out(seg(tl, 0.9, 1.05)) - ease.inOut(seg(tl, 1.1, 1.4))) - 40 * (ease.out(seg(tl, 1.45, 1.6)) - ease.inOut(seg(tl, 1.7, 2.0)));
      rex = tl > 1.6 && tl < 1.95 ? 'shock' : tl > 2.0 ? 'pant' : 'angry';
      sex = tl > 2.0 ? 'focus' : 'focus';
      shakeOn = (tl > 0.9 && tl < 0.96) || (tl > 1.6 && tl < 1.66);
      hits = [[0.9, 's'], [1.6, 'r']];
    } else {
      const v = tl - D, EX = [0.45, 1.6], k = EX.reduce((a, t, i) => (v >= t - 0.3 ? i : a), -1), t0 = k >= 0 ? EX[k] : -9, u = v - t0;
      const rBase = Object.assign({}, bounce(rG, tl, 0, 3.4, 2.6)); sp = bounce(sG, tl, 0.4, 1.4, 1.4); rp = rBase; rex = 'angry';
      if (k >= 0 && u < 1.0) {
        rp = poseAt(u, [[-0.3, rBase], [-0.12, Object.assign({}, rG, { C: [-2, -82], hd: [-2, 2] })], [0, k ? PO.wild : Object.assign({}, jabP, { hB: [30, -96] })], [0.2, snapP], [0.45, Object.assign({}, snapP, { hd: [-6, 2] })], [1.0, rBase]]);
        rx += 75 * ease.out(seg(u, -0.12, 0)) - 75 * ease.inOut(seg(u, 0.18, 0.6));
        rex = u < 0 ? 'angry' : u < 0.18 ? 'shout' : u < 0.55 ? 'shock' : 'pant';
        sp = poseAt(u, [[-0.05, sp], [0.06, slipP], [0.2, ctrP], [0.45, sG], [1.0, sp]]);
        sx += -14 * ease.out(seg(u, 0.06, 0.2)) + 14 * ease.inOut(seg(u, 0.3, 0.7));
        sex = u > 0.25 && u < 0.95 ? 'assured' : 'focus';
        shakeOn = u > 0.2 && u < 0.26; hits = [[D + t0 + 0.2, 'r']];
      } else if (k >= 0) { rex = 'pant'; sex = 'assured'; }
    }
    const r = V.R({ x: rx, pose: rp, expr: rex, mouth: rex === 'pant' ? 0.5 : rex === 'shout' ? 0.9 : 0 });
    const s = V.St({ x: sx, face: -1, pose: sp, expr: sex });
    const hl = ease.inOut(seg(tl, D, D + 0.6));
    // breath: one puff from each mouth on the same beat (beat 1); in beat 2 only the Reactive is still blowing hard
    const puff = (g, f, dir, ph) => { const H = V.figPoint(f, 'H'), c = ((tl * 1.1 + ph) % 1); if (c > 0.55) return; const u = c / 0.55; g.save(); g.globalAlpha = 0.55 * (1 - u); g.fillStyle = '#EEF0F4'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(H[0] + dir * (40 + 50 * u + i * 14), H[1] + 18 - 8 * u - i * 6, 10 + 14 * u - i * 2, 0, 6.283); g.fill(); } g.restore(); };
    const cut = (g, f, dir, a) => { if (a <= 0) return; const H = V.figPoint(f, 'H'); g.save(); g.globalAlpha = a; g.strokeStyle = '#B3121B'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(H[0] + dir * 14, H[1] - 14); g.lineTo(H[0] + dir * 26, H[1] - 4); g.stroke(); g.fillStyle = '#C3161F'; g.beginPath(); g.ellipse(H[0] + dir * 24, H[1] + 6 + 10 * a, 4, 6, 0, 0, 6.283); g.fill(); g.restore(); };
    return { figs: [r, s], shake: shakeOn ? 4 : 0,
      back(g) { if (hl <= 0) return; const X = 540 + (sx - 540) * 0.9; glow(g, X, F - 160, 420, `rgba(255,255,255,${0.24 * hl})`); g.save(); g.fillStyle = `rgba(255,255,255,${0.16 * hl})`; g.beginPath(); g.ellipse(X, F + 4, 150, 22, 0, 0, 6.283); g.fill(); g.restore(); },
      front(g) {
        cut(g, r, 1, cutR); cut(g, s, -1, cutS);
        if (tl > 0.3 && !beat2) { puff(g, r, 1, 0); puff(g, s, -1, 0); }
        if (beat2) { puff(g, r, 1, 0.3); const H = V.figPoint(r, 'H'); V.sweat(g, H[0], H[1], tl, Math.min(1, (tl - D) * 2)); }
        hits.forEach(([t, who]) => impactAt(g, tl, t, V.figPoint(who === 'r' ? r : s, 'H')));
        const d = 0.32 * hl; if (d > 0) { const lg = g.createLinearGradient(0, 0, 560, 0); lg.addColorStop(0, `rgba(0,0,0,${d})`); lg.addColorStop(0.75, `rgba(0,0,0,${d * 0.7})`); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(-200, 300, 760, 1150); }
      },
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
      } };
  };

  // ═══════════ SPLIT COMPARISON (Ep. 33) ═══════════
  // shared header at the top (eyebrow ~y215, serif title ~y318), smaller than the full-frame headline so it fits above the panels
  function hdr(g, top, headline, red, t, pop = true) {
    g.save(); g.letterSpacing = '0px'; g.translate(540, 215); g.scale(0.78, 0.78); g.translate(-540, -412);
    V.drawText(g, { top, headline, red }, t, pop); g.restore();
  }
  function panelLabel(g, who, x) {   // the label under one character, in a panel (screen space of the sub-render)
    const sx = 540 + (x - V.cam.px - 540) * V.cam.z; g.save(); g.font = `700 34px ${V.FONT.sans}`; g.letterSpacing = '11px'; g.textAlign = 'center';
    g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 12; g.fillStyle = who === 'r' ? V.COL.red : '#F4F5F7'; g.fillText(who === 'r' ? 'REACTIVE' : 'UNREADABLE', sx + 6, 1460); g.restore();
  }
  function stamina(g, x, y, v) {
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,255,255,0.12)'; V.roundRect(g, -130, -14, 260, 28, 14); g.fill();
    g.fillStyle = v > 0.5 ? '#F4F5F7' : RED; V.roundRect(g, -130, -14, 260 * v, 28, 14); g.fill(); text(g, 'STAMINA', 0, -38, 24, '#C9CBD3', { ls: '6px' }); g.restore();
  }
  const bub = (tl, t0, t1 = 99) => V.pop(tl - t0, 0.3) * (tl < t1 ? 1 : 0);
  const L2 = 8.0, T0 = 2.3;   // rule II starts at L2; rule I's beats are offset by T0 so the intro (0–2.6 s) already shows both men in their stance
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



  // NO CAPTIONS in the split: the story is told by action and objects (owner). Callout tags label the key objects, like a diagram.
  V.actions.s_head = function (T) {   // short black fade between the two rules (out 0.25 s, a beat of black, in 0.3 s)
    const a = T < L2 ? ease.in(seg(T, L2 - 0.3, L2 - 0.05)) : 1 - ease.out(seg(T, L2 + 0.1, L2 + 0.4));
    return { overlay(g) { if (a > 0) { g.save(); g.fillStyle = `rgba(0,0,0,${a.toFixed(3)})`; g.fillRect(0, 0, V.W, V.H); g.restore(); } } };
  };
  function callout(g, label, x, y, tx, ty, k) {   // spaced caps tag + thin leader line to the object
    if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k); g.strokeStyle = 'rgba(232,234,238,0.85)'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(tx, ty); g.lineTo(x + (tx > x ? 60 : -60) * 0, y + 16); g.stroke(); g.fillStyle = '#E8EAEE'; g.beginPath(); g.arc(tx, ty, 5, 0, 6.283); g.fill();
    text(g, label, x, y, 40, '#F4F5F7', { ls: '10px', weight: 700 }); g.restore();
  }
  // the partner's fishing rod: held in his rear hand, line down to a red lure. hookTo = a point the hook is caught on (else it dangles)
  function rod(g, o, T, hookTo, drop = 0) {
    const h = V.figPoint(o, 'hB'), f = o.face, tipX = h[0] + f * (150 - 60 * drop), tipY = h[1] - 150 + 200 * drop;
    g.save(); g.strokeStyle = '#b08a4e'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(h[0] - f * 20, h[1] + 20); g.lineTo(tipX, tipY); g.stroke();
    const bx = hookTo ? hookTo[0] : tipX + f * 30 + Math.sin(T * 2.2) * 10, by = hookTo ? hookTo[1] : h[1] + 40 + Math.cos(T * 2.2) * 4;
    g.strokeStyle = 'rgba(230,230,235,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(tipX, tipY);
    if (hookTo) g.lineTo(bx, by); else g.quadraticCurveTo(tipX + f * 20, (tipY + by) / 2, bx, by); g.stroke();
    g.fillStyle = RED; g.beginPath(); g.ellipse(bx, by + 22, 18, 26, 0, 0, 6.283); g.fill(); g.strokeStyle = '#d9dbe0'; g.lineWidth = 4; g.beginPath(); g.arc(bx + 8, by + 44, 10, Math.PI, Math.PI * 2.4); g.stroke();
    g.restore(); return [bx, by + 18];
  }
  // a word thrown like a jab: flies from a to b over 0.35 s; on 'hit' it bursts on the target, on 'miss' it flies past and fades
  function wordJab(g, txt, a, b, tl, t0, hit) {
    const u = (tl - t0) / 0.35; if (u < 0) return; if (hit && u > 1.15) return; if (!hit && u > 2.2) return;
    const x = V.lerp(a[0], b[0], u), y = V.lerp(a[1], b[1], u) - 40 * Math.sin(Math.min(1, u) * Math.PI);
    g.save(); g.globalAlpha = hit ? 1 - V.clamp((u - 1) / 0.15) : 1 - V.clamp((u - 1.3) / 0.9); pill(g, x, y, txt, 'g', 1, 38); g.restore();
  }

  // ═══ TOPIC 3 · "THEY TALK BEHIND YOUR BACK" — ANIMATION v2: same rig, same characters; richer acting, props, camera and cause-and-effect.
  // Rule I · finding out: the boys type in their huddle → a message visibly flies to his pocket → buzz → screenshot springs out of his phone.
  // Rule II · face to face: the joker walks up, hand on the shoulder, "Bro, it was a joke." Reactive explains himself; Unreadable: "Noted." and walks.

  // ── motion kit ─────────────────────────────────────────────────────────────────────────────
  const P = (b, o) => Object.assign({}, b, o);
  const K = (t, keys, e = ease.inOut) => V.kf(t, keys, e);
  // damped spring 0 → 1 with a little overshoot (f = Hz, z = damping)
  const spring = (t, f = 2.6, z = 0.42) => (t <= 0 ? 0 : 1 - Math.exp(-z * 6.283 * f * t) * Math.cos(6.283 * f * Math.sqrt(1 - z * z) * t));
  const sIn = (t, t0, t1 = 99, f, z) => (t < t0 ? 0 : t < t1 ? spring(t - t0, f, z) : Math.max(0, 1 - ease.in(V.clamp((t - t1) / 0.18))));
  // idle life: breathing, a slow weight shift, small head and hand drift. Every character gets its own rates (sd), so nothing loops in sync.
  function idle(p, t, sd = 1, amp = 1) {
    const r = 0.2 + 0.04 * (sd % 3), br = Math.sin(t * 6.283 * r + sd * 1.3), sw = Math.sin(t * (0.31 + 0.05 * (sd % 2)) + sd * 1.7) * amp;
    const o = V.shift(p, 0.7 * sw, -0.9 * amp * (0.5 + 0.5 * br));
    o.P = [o.P[0] + 0.5 * sw, o.P[1]];
    const hd = p.hd || [0, 0]; o.hd = [hd[0] + Math.sin(t * 0.53 + sd * 2.3) * 0.6 * amp, hd[1] + Math.sin(t * 0.41 + sd) * 0.4 * amp];
    o.hB = [o.hB[0] + Math.sin(t * 0.6 + sd) * 0.5 * amp, o.hB[1] - 0.6 * amp * (0.5 + 0.5 * br)];
    o.hF = [o.hF[0] + Math.sin(t * 0.7 + sd * 2) * 0.5 * amp, o.hF[1] - 0.6 * amp * (0.5 + 0.5 * br)];
    return o;
  }
  // walking along keyed x positions: [[t, x], ...]. Speed ramps in and out; stride phase follows distance (no foot sliding).
  function track(t, keys, stride = 30) {
    let x = keys[0][1], mv = 0, dist = 0, dir = 0;
    for (let i = 1; i < keys.length; i++) {
      const [t0, x0] = keys[i - 1], [t1, x1] = keys[i];
      if (t >= t1) { dist += Math.abs(x1 - x0); x = x1; continue; }
      if (t > t0) { const u = (t - t0) / (t1 - t0), e = 0.55 * u + 0.45 * ease.inOut(u); x = V.lerp(x0, x1, e); dist += Math.abs(x - x0); if (x1 !== x0) { mv = Math.min(1, u * 6, (1 - u) * 6); dir = Math.sign(x1 - x0); } }
      break;
    }
    return { x, mv, ph: dist / stride, dir };
  }
  const walkPose = (base, w, A = 9) => (w.mv > 0 ? V.lerpPose(base, gait(P(PO.stand, {}), w.ph, A), w.mv) : base);
  // world point → rig-local point of a figure (to put a hand exactly on someone's shoulder, a fist on a fist)
  const toLocal = (f, w) => { const k = V.S * (f.s || 1); return [(w[0] - f.x) / (k * (f.face || 1)), (w[1] - (f.y == null ? F : f.y)) / k]; };
  const bob = (t, hz, a) => Math.abs(Math.sin(t * Math.PI * hz)) * a;
  const punch = (t, list, a = 0.03, d = 0.18) => list.reduce((s, t0) => s + (t > t0 ? a * Math.exp(-(t - t0) / d) : 0), 0);
  const shakeAt = (t, list, a = 6) => list.reduce((s, t0) => s + (t > t0 && t < t0 + 0.12 ? a * (1 - (t - t0) / 0.12) : 0), 0);

  // ── acting poses (all built from the existing rig poses) ─────────────────────────────────
  const HOLD = P(PO.phone, {});                                                   // reading the phone at chest height
  const TYPE = P(PO.phone, { C: [4, -86], hF: [20, -76], hB: [17, -73], hd: [4, 4] });   // hunched, thumbs going
  const REACH = P(PO.stand, { C: [2, -88], hF: [12, -53], hd: [3, 4], eF: [0.6, 1] });   // hand to the pocket
  const POCKET = P(PO.stand, { C: [-1, -90], P: [-1, -56], hB: [-5, -52], hF: [5, -53], hd: [-1, -1] });   // hands in pockets, chest up
  const LAUGH = P(PO.stand, { C: [-4, -88], hB: [3, -60], hF: [13, -59], hd: [-3, -3], eB: [0.4, 1], eF: [0.4, 1] });
  const DOUBLE = P(PO.bend, { C: [12, -76], hB: [14, -50], hF: [22, -48], hd: [4, 2] });   // doubled over laughing, hands on knees
  const FIST = P(PO.fists, { C: [6, -84], P: [-1, -53], fB: [-13, -5], fF: [13, -5], hd: [3, 1] });
  const SHOW = P(PO.phoneUp, { C: [2, -89], hF: [34, -98], hd: [0, -1] });          // holding the phone out for the others
  const NECK = P(PO.stand, { C: [4, -86], hB: [-1, -105], eB: [-1, 0.5], hd: [3, 4] });   // rubbing the back of the neck
  const LEAN = (dx) => P(PO.stand, { C: [dx, -88], hd: [dx * 0.6, 2] });

  // ── props (same outline language as the rig: dark fill, light 3–4 px outline, red accent) ────────────
  function phoneIn(g, f, T, screen, glow = 0, tilt = 0) {
    const h = V.figPoint(f, 'hF'); V.phone(g, h[0] + (f.face || 1) * 4, h[1] - 12, (f.face || 1) * (-0.18 + tilt), 66, screen, T);
    if (glow > 0) { g.save(); g.globalAlpha = glow; g.globalCompositeOperation = 'lighter'; const r = g.createRadialGradient(h[0], h[1] - 12, 0, h[0], h[1] - 12, 90); r.addColorStop(0, 'rgba(160,200,255,0.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(h[0] - 90, h[1] - 102, 180, 180); g.restore(); }
    return [h[0], h[1] - 12];
  }
  function rings(g, x, y, t, t0, n = 2, col = '232,234,238') {   // buzz: arcs either side of the phone
    for (let k = 0; k < n; k++) { const u = (t - t0 - k * 0.16) / 0.42; if (u < 0 || u > 1) continue;
      g.save(); g.strokeStyle = `rgba(${col},${(1 - u) * 0.9})`; g.lineWidth = 4; g.lineCap = 'round';
      for (const s of [-1, 1]) { g.beginPath(); g.arc(x, y, 30 + 40 * u, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.6 : Math.PI + 0.6); g.stroke(); } g.restore(); }
  }
  // a message in flight: a little chat-bubble chip travelling on an arc with a fading trail
  function packet(g, a, b, t, t0, t1, col = '#9a9daa', lift = 140) {
    if (t < t0 || t > t1) return; const at = (u) => { const e = ease.inOut(u); return [V.lerp(a[0], b[0], e), V.lerp(a[1], b[1], e) - lift * Math.sin(Math.PI * e)]; };
    const u = (t - t0) / (t1 - t0); g.save();
    for (let k = 6; k >= 0; k--) { const uu = Math.max(0, u - k * 0.035), p = at(uu); g.globalAlpha = k ? 0.35 * (1 - k / 7) : 1; g.fillStyle = col; g.beginPath(); g.arc(p[0], p[1], k ? 9 - k : 0, 0, 6.283); g.fill(); }
    const p = at(u); g.translate(p[0], p[1]); g.rotate(Math.sin(u * Math.PI) * 0.3); g.fillStyle = col; g.strokeStyle = '#121318'; g.lineWidth = 3;
    V.roundRect(g, -24, -17, 48, 34, 14); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-8, 15); g.lineTo(-14, 26); g.lineTo(2, 15); g.fill();
    g.fillStyle = '#121318'; for (let d = -1; d <= 1; d++) { g.beginPath(); g.arc(d * 10, 0, 3.2, 0, 6.283); g.fill(); } g.restore();
  }
  function typing(g, x, y, t, t0, t1) {   // "…" typing bubble above someone's head
    const k = sIn(t, t0, t1, 3.2, 0.5); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = '#3a3c46'; g.strokeStyle = '#cfd2da'; g.lineWidth = 3; V.roundRect(g, -46, -26, 92, 52, 26); g.fill(); g.stroke();
    for (let d = -1; d <= 1; d++) { g.fillStyle = '#E8EAEE'; g.beginPath(); g.arc(d * 22, -6 * Math.max(0, Math.sin((t - t0) * 12 - d * 1.1)), 7, 0, 6.283); g.fill(); }
    g.restore();
  }
  function emojis(g, x, y, t, t0, n = 4, sd = 1, dur = 1.5) {   // laughing faces floating up from a laugh
    const r = V.rng(sd); for (let k = 0; k < n; k++) { const d0 = t0 + k * 0.17 + r() * 0.08, u = (t - d0) / dur, dx = (r() - 0.5) * 140, sp = r() * 0.6 - 0.3;
      if (u < 0 || u > 1) continue; const s = Math.min(spring(t - d0, 3, 0.45), 1 - ease.in(V.clamp((u - 0.75) / 0.25)));
      g.save(); g.translate(x + dx * ease.out(u) + Math.sin(u * 6 + k) * 10, y - 40 - 230 * ease.out(u)); g.rotate(sp * u * 2); g.scale(s, s);
      g.font = `44px ${V.FONT.sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('😂', 0, 0); g.restore(); }
  }
  // social battery above the head: drains with every reply he fires off; low = red and blinking
  function battery(g, x, y, v, t, k = 1) {
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); const low = v < 0.3, blink = low ? 0.55 + 0.45 * Math.sin(t * 14) : 1;
    g.fillStyle = '#121318'; g.strokeStyle = '#cfd2da'; g.lineWidth = 4; V.roundRect(g, -38, -20, 76, 40, 9); g.fill(); g.stroke();
    g.fillStyle = '#cfd2da'; V.roundRect(g, 38, -8, 8, 16, 3); g.fill();
    g.globalAlpha = blink; g.fillStyle = low ? RED : '#F4F5F7'; V.roundRect(g, -32, -14, 64 * V.clamp(v), 28, 5); g.fill(); g.restore();
  }
  function lock(g, x, y, k) {   // screen locked
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = '#E8EAEE'; g.lineWidth = 5; g.beginPath(); g.arc(0, -14, 13, Math.PI, 0); g.stroke();
    g.fillStyle = '#E8EAEE'; V.roundRect(g, -20, -14, 40, 32, 7); g.fill(); g.fillStyle = '#121318'; g.beginPath(); g.arc(0, 1, 4.5, 0, 6.283); g.fill(); g.restore();
  }
  function burst(g, x, y, t, t0, r0 = 22, col = '255,255,255') {   // contact: a ring + spark lines
    const u = (t - t0) / 0.32; if (u < 0 || u > 1) return; g.save(); g.strokeStyle = `rgba(${col},${1 - u})`; g.lineWidth = 4;
    g.beginPath(); g.arc(x, y, r0 + 34 * ease.out(u), 0, 6.283); g.stroke();
    for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.3, r1 = r0 + 20 + 40 * ease.out(u); g.beginPath(); g.moveTo(x + Math.cos(a) * (r1 - 16), y + Math.sin(a) * (r1 - 16)); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke(); }
    g.restore();
  }
  function qmark(g, x, y, k) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#121318'; g.strokeStyle = '#cfd2da'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 30, 0, 6.283); g.fill(); g.stroke(); text(g, '?', 0, 2, 40, '#F4F5F7'); g.restore(); }
  // the screenshot springs OUT of the phone (origin o) to its spot (c); messages slide in one by one; red = his replies
  function chatCard(g, o, c, T, msgs, k, shake = 0) {
    if (k <= 0.01) return; const W = 500, rowH = 74, shown = msgs.filter((m) => T > m[0]).slice(-4), H = 96 + Math.max(3, shown.length) * rowH;
    const x = V.lerp(o[0], c[0], V.clamp(k)) + shake * Math.sin(T * 70) * 5, y = V.lerp(o[1], c[1], V.clamp(k));
    g.save(); g.translate(x, y); g.scale(0.85 * k, 0.85 * k); g.rotate((1 - V.clamp(k)) * 0.25);
    g.fillStyle = '#121318'; g.strokeStyle = '#cfd2da'; g.lineWidth = 4; V.roundRect(g, -W / 2, -H / 2, W, H, 28); g.fill(); g.stroke();
    g.fillStyle = '#1e2027'; V.roundRect(g, -W / 2 + 4, -H / 2 + 4, W - 8, 64, 24); g.fill();
    g.font = `700 30px ${V.FONT.sans}`; g.letterSpacing = '5px'; g.fillStyle = '#E8EAEE'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('THE BOYS · 4', 0, -H / 2 + 37); g.letterSpacing = '0px';
    let yy = -H / 2 + 100;
    shown.forEach((m) => { const p = spring(T - m[0], 3.4, 0.5), me = m[2] === 'r';
      g.save(); g.font = `600 38px ${V.FONT.sans}`; const w = Math.min(W - 40, g.measureText(m[1]).width + 44), mx = me ? W / 2 - 20 - w / 2 : -W / 2 + 20 + w / 2;
      g.translate(mx + (me ? 60 : -60) * (1 - V.clamp(p)), yy + 30); g.scale(V.clamp(0.6 + 0.4 * p, 0, 1.1), V.clamp(0.6 + 0.4 * p, 0, 1.1));
      g.fillStyle = me ? RED : '#3a3c46'; V.roundRect(g, -w / 2, -29, w, 58, 26); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(m[1], 0, 2); g.restore(); yy += rowH; });
    g.restore();
  }
  // speech bubble: springs in from its tail, floats a touch, shrinks away
  function say(g, x, y, txt, kind, t, t0, t1, size = 36) {
    const k = sIn(t, t0, t1, 2.8, 0.45); if (k <= 0) return; pill(g, x, y - 6 * Math.sin((t - t0) * 2.2), txt, kind, k, size);
  }
  // the circle of friends on the floor: marching dashes
  function circle(g, x, rx, t, k = 1) { if (k <= 0) return; g.save(); g.translate(x, F - 2); g.scale(1, 0.11); g.globalAlpha = k; g.strokeStyle = 'rgba(232,234,238,0.8)'; g.lineWidth = 13; g.setLineDash([30, 18]); g.lineDashOffset = -t * 40; g.beginPath(); g.arc(0, 0, rx, 0, 6.283); g.stroke(); g.restore(); }
  // the night street behind them: a far skyline (parallax), lit windows that switch, a street lamp with moths
  function street(g, t, lampX, sd) {
    const px = (V.cam ? V.cam.px : 0) * 0.45, r = V.rng(sd);
    g.save(); g.translate(px, 0);
    for (let b = 0; b < 9; b++) {
      const bx = -260 + b * 190 + r() * 40, bw = 130 + r() * 60, bh = 240 + r() * 300, top = F - 140 - bh;
      g.fillStyle = '#14151b'; g.strokeStyle = 'rgba(207,210,218,0.10)'; g.lineWidth = 3; g.fillRect(bx, top, bw, bh + 140); g.strokeRect(bx, top, bw, bh + 140);
      for (let wy = top + 26; wy < F - 170; wy += 46) for (let wx = bx + 18; wx < bx + bw - 24; wx += 36) {
        const id = (b * 97 + wy * 3 + wx) | 0, on = V.hash(id, 5) > 0.35 ? (V.hash(Math.floor(t * 0.7 + V.hash(id, 6) * 9), id) > -0.7 ? 1 : 0) : 0;
        if (on) { g.fillStyle = V.hash(id, 8) > 0.5 ? 'rgba(242,193,78,0.22)' : 'rgba(170,190,230,0.16)'; g.fillRect(wx, wy, 16, 22); }
      }
    }
    g.restore();
    // lamp post (world layer), flickers now and then; moths circle the light
    const fl = V.hash(Math.floor(t * 9), sd) > 0.93 ? 0.45 : 1, hx = lampX, hy = F - 640;
    g.save(); g.strokeStyle = '#cfd2da'; g.lineWidth = 4; g.fillStyle = '#121318';
    V.roundRect(g, hx - 9, hy, 18, F - hy, 6); g.fill(); g.stroke(); V.roundRect(g, hx - 40, hy - 26, 80, 30, 10); g.fill(); g.stroke();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55 * fl;
    const cone = g.createLinearGradient(0, hy, 0, F); cone.addColorStop(0, 'rgba(255,214,150,0.35)'); cone.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = cone; g.beginPath(); g.moveTo(hx - 32, hy + 4); g.lineTo(hx + 32, hy + 4); g.lineTo(hx + 190, F); g.lineTo(hx - 190, F); g.closePath(); g.fill();
    g.globalAlpha = fl; g.fillStyle = 'rgba(255,224,170,0.9)'; V.roundRect(g, hx - 30, hy - 2, 60, 8, 4); g.fill();
    g.globalAlpha = 0.9; g.fillStyle = '#E8EAEE';
    for (let m = 0; m < 3; m++) { const a = t * (2.1 + m * 0.7) + m * 2; g.beginPath(); g.arc(hx + Math.cos(a) * (26 + m * 10), hy + 30 + Math.sin(a * 1.3) * 16, 2.6, 0, 6.283); g.fill(); }
    g.restore();
  }

  // ── FACIAL ACTING: mature, restrained expressions built from the rig's own features (engine faceFx). They develop over time:
  // fxAt(t, [[t0, preset], [t1, preset, dur], ...]) eases from one to the next over `dur`; eyes can move first, the face follows.
  const FX = {
    neutral: {}, reading: { ly: 0.6, lid: 0.9 },
    confident: { bl: -0.1, br: 0.05, al: 0.1, lid: 0.82, sm: 0.15, as: 0.45 },
    curious: { bl: 0.7, br: 0.15, al: -0.1, sm: 0.05 },
    disbelief: { bl: 1, br: 0.2, lid: 0.95, sm: -0.12, w: 0.85 },
    concern: { bl: 0.35, br: 0.35, al: -0.45, ar: -0.45, sm: -0.15 },
    surprised: { bl: 1.1, br: 1.1, wide: 0.55, op: 0.28, sm: -0.05 },
    frustrated: { bl: -0.7, br: -0.7, al: 0.55, ar: 0.55, lid: 0.85, sm: -0.3, tense: 1, w: 0.9 },
    angry: { bl: -0.9, br: -0.9, al: 0.8, ar: 0.8, lid: 0.8, sm: -0.35, op: 0.12, tense: 1 },
    shout: { bl: -1, br: -1, al: 0.9, ar: 0.9, op: 0.85, sm: -0.25 },
    disappointed: { bl: 0.25, br: 0.25, al: -0.55, ar: -0.55, lid: 0.7, ly: 0.7, sm: -0.35 },
    embarrassed: { bl: 0.2, br: 0.3, al: -0.4, ar: -0.35, lid: 0.65, lx: -0.8, ly: 0.7, sm: -0.1, as: -0.3, wob: 1 },
    nervous: { bl: 0.55, br: 0.55, al: -0.6, ar: -0.6, wide: 0.3, sm: -0.15, wob: 1 },
    knowing: { bl: 0.65, br: -0.1, ar: 0.15, lid: 0.82, sm: 0.12, as: 0.65 },
    deadpan: { lid: 0.72, w: 0.8 },
    amused: { bl: 0.15, br: 0.15, lid: 0.78, sm: 0.35, as: 0.4 },
    smirk: { bl: -0.2, br: 0.45, lid: 0.72, sm: 0.28, as: 0.85 },
    sarcastic: { bl: 0.6, br: -0.2, lid: 0.7, sm: 0.3, as: 0.9, lx: 1 },
    laugh: { happy: 1, op: 0.75, sm: 0.8, bl: 0.2, br: 0.2 },
    expect: { bl: 0.4, br: 0.4, sm: 0.2, lx: 1 },
    confused: { bl: 0.6, br: -0.2, al: -0.2, ar: 0.3, sm: -0.1, as: -0.4 },
    warm: { lid: 0.8, sm: 0.45, bl: 0.15, br: 0.15 },
  };
  const FXD = { lid: 1, w: 1 };
  function mixFx(a, b, u) { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = FXD[k] || 0; o[k] = V.lerp(a[k] == null ? d : a[k], b[k] == null ? d : b[k], u); } return o; }
  const fxOf = (k) => (typeof k === 'string' ? FX[k] : Array.isArray(k) ? P(FX[k[0]], k[1]) : k);
  function fxAt(t, keys, sd = 1) {
    let cur = Object.assign({}, fxOf(keys[0][1]));
    for (let i = 1; i < keys.length; i++) { const [t0, k, d = 0.3] = keys[i]; if (t <= t0) break; cur = mixFx(cur, fxOf(k), ease.inOut(V.clamp((t - t0) / d))); }
    const per = 2.7 + (sd % 3) * 0.8, ph = (t + sd * 0.61 + 10) % per, bk = ph < 0.14 ? Math.abs(ph - 0.07) / 0.07 : 1;   // natural blinks, own rhythm per character
    cur.lid = (cur.lid == null ? 1 : cur.lid) * (cur.happy > 0.5 ? 1 : bk);
    return cur;
  }

  // ═══ v3 · MINIMAL, CENTRALISED, CINEMATIC. One focal point per shot; elements arrive when they matter and leave when they're done.
  // Composition: each panel is a soft-edged stage (no box) inside x 150–930; the camera frames wide → medium → close-up with a reason.
  const BZM = 1.0, MID = 316;   // the panels' base zoom; the panel's vertical centre sits MID px above the floor line
  // frame a world point at the panel centre with relative zoom z → cam {z, x, y}
  const frame = (wx, wy, z) => ({ z, x: wx - 540, y: wy - F + MID / (BZM * z) });
  const wide = (x) => ({ z: 1, x, y: 0 });
  function shots(t, keys) {   // keys: [[t, shot], ...]; eases between consecutive shots over the gap
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) { if (t <= keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i], u = ease.inOut((t - t0) / (t1 - t0)); return { z: V.lerp(a.z, b.z, u), x: V.lerp(a.x, b.x, u), y: V.lerp(a.y, b.y, u) }; } }
    return keys[keys.length - 1][1];
  }
  // ── the opening: pitch dark, a close-up on the boys' glowing phone, a message typed letter by letter (we don't know about whom yet);
  // the camera pulls back as it flies off; a silhouette walks in under the lamp; his pocket lights up — and his light bangs on.
  const O = 0.4, BANG = 1.52;
  const dark = (A) => (A < BANG ? 1 : A < BANG + 0.05 ? 0.25 : A < BANG + 0.1 ? 0.75 : 1 - ease.out(V.clamp((A - BANG - 0.1) / 0.3)));
  function night(g, A, glows, lampX, pocket) {
    const k = dark(A); if (k <= 0.01) return;
    g.save(); g.fillStyle = `rgba(3,3,6,${0.9 * k})`; g.fillRect(-3000, -3000, 8000, 8000);
    g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
    glows.forEach(([x, y, a, hx, hy]) => { glow(x, y, 260, '120,160,230', 0.55 * a * k); if (hx != null) glow(hx, hy, 120, '140,175,235', 0.32 * a * k); });
    if (pocket) glow(pocket[0], pocket[1], 160, '170,200,255', 0.7 * pocket[2] * k);
    g.restore();
  }
  function typed(g, ph, A, txt, t0, t1, tSend) {
    if (A < t0 || A > tSend + 0.12) return; const n = Math.max(1, Math.round(txt.length * V.clamp((A - t0) / (t1 - t0)))), sh = 1 - ease.in(V.clamp((A - tSend) / 0.12));
    g.save(); g.translate(ph[0], ph[1] - 95); g.scale(0.8 * sh, 0.8 * sh); g.font = `600 38px ${V.FONT.sans}`;
    const full = g.measureText(txt).width + 44, cur = txt.slice(0, n) + (A < t1 && Math.floor(A * 6) % 2 ? '|' : '');
    g.fillStyle = '#3a3c46'; g.strokeStyle = '#cfd2da'; g.lineWidth = 3; V.roundRect(g, -full / 2, -29, full, 58, 26); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(cur, -full / 2 + 22, 2); g.restore();
  }
  // the one street lamp: the only piece of set, a warm rim for the silhouette in the dark, quiet once the stage lights are on
  function lamp(g, x, A) {
    const hy = F - 640; g.save(); g.strokeStyle = 'rgba(207,210,218,0.55)'; g.lineWidth = 4; g.fillStyle = '#121318';
    V.roundRect(g, x - 9, hy, 18, F - hy, 6); g.fill(); g.stroke(); V.roundRect(g, x - 40, hy - 26, 80, 30, 10); g.fill(); g.stroke();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25 + 0.3 * dark(A);
    const cone = g.createLinearGradient(0, hy, 0, F); cone.addColorStop(0, 'rgba(255,214,150,0.35)'); cone.addColorStop(1, 'rgba(255,214,150,0.02)');
    g.fillStyle = cone; g.beginPath(); g.moveTo(x - 32, hy + 4); g.lineTo(x + 32, hy + 4); g.lineTo(x + 190, F); g.lineTo(x - 190, F); g.closePath(); g.fill();
    g.globalAlpha = 1; g.fillStyle = 'rgba(255,224,170,0.9)'; V.roundRect(g, x - 30, hy - 2, 60, 8, 4); g.fill(); g.restore();
  }
  function lit(g, A, fn) { const a = V.clamp((A - BANG) / 0.25); if (a <= 0) return; g.save(); g.globalAlpha = a; fn(); g.restore(); }
  function openCam(A, phone, rest) {   // tight on the glowing phone → pull back into the first shot
    if (A >= 1.4) return rest;
    const zc = K(A, [[0, 2.6], [0.78, 2.72]], ease.lin), c = frame(phone[0], phone[1], zc), u = ease.inOut(V.clamp((A - 0.78) / 0.62));
    return { z: V.lerp(c.z, rest.z, u), x: V.lerp(c.x, rest.x, u), y: V.lerp(c.y, rest.y, u) };
  }
  function tag(g, who) {   // one quiet label per panel, centred under the stage
    g.save(); g.font = `700 30px ${V.FONT.sans}`; g.letterSpacing = '12px'; g.textAlign = 'center';
    g.fillStyle = who === 'r' ? V.COL.red : '#F4F5F7'; g.globalAlpha *= 0.9 * (1 - V.clamp(((V.cam ? V.cam.z : BZM) / BZM - 1.08) / 0.15)); g.fillText(who === 'r' ? 'REACTIVE' : 'UNREADABLE', 546, 1458); g.restore();
  }
  // the group chat: one compact card, the latest three messages, beside his head while he reads
  function chat(g, o, c, T, msgs, k, shake = 0) {
    if (k <= 0.01) return; const W = 500, rowH = 74, shown = msgs.filter((m) => T > m[0]).slice(-3), H = 96 + Math.max(1, shown.length) * rowH;
    const x = V.lerp(o[0], c[0], V.clamp(k)) + shake * Math.sin(T * 70) * 4, y = V.lerp(o[1], c[1], V.clamp(k));
    g.save(); g.translate(x, y); g.scale(0.64 * k, 0.64 * k);
    g.fillStyle = '#121318'; g.strokeStyle = '#cfd2da'; g.lineWidth = 4; V.roundRect(g, -W / 2, -H / 2, W, H, 28); g.fill(); g.stroke();
    g.font = `700 30px ${V.FONT.sans}`; g.letterSpacing = '6px'; g.fillStyle = '#9a9daa'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('THE BOYS', 0, -H / 2 + 40); g.letterSpacing = '0px';
    let yy = -H / 2 + 92;
    shown.forEach((m) => { const p = spring(T - m[0], 3.4, 0.5), me = m[2] === 'r';
      g.save(); g.font = `600 40px ${V.FONT.sans}`; const w = Math.min(W - 40, g.measureText(m[1]).width + 46), mx = me ? W / 2 - 20 - w / 2 : -W / 2 + 20 + w / 2;
      g.translate(mx + (me ? 50 : -50) * (1 - V.clamp(p)), yy + 30); const sc = V.clamp(0.7 + 0.3 * p, 0, 1.08); g.scale(sc, sc);
      g.fillStyle = me ? RED : '#3a3c46'; V.roundRect(g, -w / 2, -30, w, 60, 27); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(m[1], 0, 2); g.restore(); yy += rowH; });
    g.restore();
  }

  const BZ = 1.1, CARD = 1.5;
  const MSG = [[1.1, 'lol he thinks he\'s him', 'g'], [2.2, '😂😂😂', 'g'], [2.95, 'fr he\'s done', 'g']];

  // ════════ TOP · the Reactive ════════
  V.actions.s_top = function (A) {
    if (A < L2) {
      const T = A - O, RX = 300, JX = 790, BX = 920;
      const RE = [[3.95, 'WHO SAID THAT??', 'r'], [4.45, 'say it to my face', 'r']], FR = [[5.3, 'relax 😂', 'g']];
      const STOMP = [3.86, 4.12];
      // the Reactive: silhouette walks in → buzz → reads (close-up) → double take (wide: they're laughing) → winds up, stomps closer, types →
      // they laugh at his reply, he points and shouts → close-up: it lands; he looks away, rubs his neck
      const w = track(T, [[-0.25, -60], [1.12, RX], [3.7, RX], [4.2, RX + 90], [5.95, RX + 90], [6.5, RX + 50]], 30);
      let rp = idle(PO.stand, T, 1);
      if (T > 1.12) rp = poseAt(T, [[1.12, PO.stand], [1.28, REACH], [1.5, HOLD], [1.85, P(HOLD, { C: [3, -88], hd: [3, 4] })], [2.2, P(HOLD, { C: [5, -87], hd: [4, 5] })], [2.95, P(HOLD, { C: [6, -86], hd: [5, 5] })],
        [3.05, P(HOLD, { C: [-2, -89], hd: [1, -3] })], [3.18, P(HOLD, { C: [5, -87], hd: [4, 5] })], [3.38, P(HOLD, { C: [-3, -89], hd: [0, -2] })],
        [3.68, FIST], [3.8, TYPE], [5.0, TYPE], [5.25, PO.pointYou], [5.75, PO.pointYou], [5.95, PO.slump], [6.6, NECK], [7.6, NECK]]);
      if (T > 3.8 && T < 5.0) rp = V.shift(rp, Math.sin(T * 38) * 1.0, 0);
      if (T > 6.6) rp = P(rp, { hB: [rp.hB[0] + Math.sin(T * 7) * 2, rp.hB[1] + Math.cos(T * 7) * 1.2] });
      rp = walkPose(T > 1.12 ? idle(rp, T, 1, 0.6) : rp, w, 10);
      const r = V.R({ x: w.x, pose: rp, speak: T > 5.25 && T < 5.8 ? Math.abs(Math.sin(T * 11)) * 0.7 : 0,
        blush: V.clamp((T - 3.5) / 0.4) * (1 - V.clamp((T - 6.0) / 0.8)) + 0.4 * V.clamp((T - 6.7) / 0.6), headTilt: T > 6.6 ? -0.08 : 0,
        fx: fxAt(T, [[0, ['neutral', { lx: 0.4 }]], [1.12, ['curious', { ly: 0.8 }], 0.25], [1.5, 'reading', 0.2], [1.65, ['disbelief', { ly: 0.6 }], 0.5], [2.25, ['concern', { ly: 0.6 }], 0.45],
          [2.97, ['concern', { lx: 1, ly: -0.2 }], 0.1], [3.1, ['surprised', { lx: 1 }], 0.25], [3.4, 'frustrated', 0.3], [3.8, ['angry', { ly: 0.6 }], 0.3], [5.2, ['shout', { lx: 1 }], 0.15],
          [5.85, ['frustrated', { lx: 1 }], 0.2], [6.05, 'disappointed', 0.6], [6.7, 'embarrassed', 0.6]], 1) });
      // the boys: just two. J types and holds the phone, B leans in. They laugh in the dark; they snicker at the double take; they crack up at his reply.
      const jLaugh = Math.max(ease.inOut(seg(A, 0.2, 0.45)) * (1 - ease.inOut(seg(A, 0.75, 0.95))), V.clamp((T - 4.6) / 0.2) * (1 - V.clamp((T - 6.4) / 0.4)));
      let jp = poseAt(T, [[0, HOLD], [4.3, HOLD], [4.55, SHOW], [5.0, SHOW], [5.1, TYPE], [5.3, HOLD], [7.6, HOLD]]);
      if (A < 0.9) jp = V.shift(TYPE, Math.sin(A * 34) * 0.6, 0);
      jp = V.shift(V.lerpPose(jp, LAUGH, jLaugh * 0.5), 0, -bob(T, 4.6, 2) * jLaugh);
      const j = V.X({ x: JX, y: F, s: 0.82, face: -1, pose: idle(jp, T, 2), tint: 0.3,
        fx: fxAt(A, [[0, ['smirk', { ly: 0.7 }]], [0.2, 'laugh', 0.15], [0.8, ['smirk', { ly: 0.7 }], 0.2], [O + 2.95, 'sarcastic', 0.25], [O + 3.7, ['smirk', { ly: 0.6 }], 0.3], [O + 4.6, 'laugh', 0.15], [O + 6.4, ['smirk', { lx: 1 }], 0.3]], 2) });
      const bLaugh = Math.max(ease.inOut(seg(A, 0.25, 0.5)) * (1 - ease.inOut(seg(A, 0.8, 1.0))), V.clamp((T - 4.6) / 0.25) * (1 - V.clamp((T - 6.6) / 0.4)));
      let bp = poseAt(T, [[0, LEAN(-5)], [4.6, LEAN(-5)], [4.85, DOUBLE], [5.5, DOUBLE], [5.8, LAUGH], [7.6, LAUGH]]);
      bp = V.shift(bp, 0, -bob(T, 5.2, 2.4) * bLaugh);
      const b = V.X({ x: BX, y: F, s: 0.8, face: -1, pose: idle(bp, T, 3), tint: 0.3, fx: fxAt(A, [[0, 'amused'], [0.25, 'laugh', 0.15], [0.95, 'amused', 0.2], [O + 2.95, 'laugh', 0.15], [O + 3.6, 'smirk', 0.3], [O + 4.6, 'laugh', 0.15]], 3) });
      const cardK = sIn(T, CARD, 4.95, 2.4, 0.55);
      const R = V.figPoint(r, 'H');
      const cam = shots(T, [[1.0, wide(55)], [1.45, wide(55)], [1.8, frame(RX + 130, F - 380, 1.42)], [2.95, frame(RX + 130, F - 380, 1.42)], [3.3, wide(55)],
        [5.95, wide(55)], [6.55, frame(RX + 70, F - 390, 1.62)], [8, frame(RX + 70, F - 390, 1.66)]]);
      cam.z += punch(T, STOMP, 0.02);
      return { figs: [j, b, r], shake: shakeAt(T, STOMP, 4), cam: openCam(A, V.figPoint(j, 'hF'), cam),
        back(g) { lamp(g, 60, A); },
        front(g) {
          const jp2 = V.figPoint(j, 'hF'), bp2 = V.figPoint(b, 'hF'), hip = V.figPoint(r, 'hipF'), J = V.figPoint(j, 'H'), B = V.figPoint(b, 'H');
          phoneIn(g, j, T, 'on', RE.some(([t0]) => T > t0 + 0.1 && T < t0 + 0.4) ? 1 : 0.35);
          if (T > 1.3) phoneIn(g, r, T, 'on', 0.5);
          night(g, A, [[jp2[0], jp2[1] - 20, 1, J[0], J[1]], [bp2[0], bp2[1] - 20, 0.5, B[0], B[1]]], 60, [hip[0], hip[1], ease.out(seg(T, BZ, BZ + 0.08))]);
          typed(g, jp2, A, MSG[0][1], 0.12, 0.8, O + BZ - 0.26);
          packet(g, [jp2[0], jp2[1] - 20], [hip[0], hip[1]], T, BZ - 0.26, BZ);
          rings(g, hip[0], hip[1], T, BZ, 2);
          const ph = V.figPoint(r, 'hF');
          const cw = ease.inOut(seg(T, 2.95, 3.3));   // in the wide shot the card rises above the boys, clear of his face
          chat(g, [ph[0], ph[1] - 20], [V.lerp(RX + 270, 860, cw), V.lerp(F - 440, F - 560, cw)], T, MSG.concat(RE, FR), cardK, T > 3.8 && T < 5.0 ? 1 : 0);
          if (T > 3.6) V.sweat(g, R[0], R[1], T, Math.min(1, (T - 3.6) * 1.2));
        },
        fg(g) { lit(g, A, () => tag(g, 'r')); } };
    }
    // ── Rule II · the joker walks up, a hand on the shoulder: "Bro, it was a joke." He explains; the joker turns away to laugh with B; close-up: facepalm.
    const u = A - L2, RX0 = 330, JX = 520;
    const jw = track(u, [[0, 1080], [0.1, 1080], [1.05, JX], [3.05, JX], [3.6, 680], [9, 680]], 28);
    let rp = poseAt(u, [[0, PO.slump], [1.18, PO.slump], [1.28, P(PO.flinch, { hB: [-2, -70], hF: [6, -74] })], [1.6, PO.stand], [2.6, PO.stand], [2.85, PO.talkA], [3.15, PO.explain], [3.35, PO.talkB], [3.7, PO.explain], [3.95, P(PO.talkA, { hF: [36, -90] })], [4.35, P(PO.talkA, { hF: [38, -92] })], [4.6, PO.facepalm], [5.3, PO.facepalm]]);
    rp = idle(rp, u, 5, 0.6);
    const talk = u > 2.85 && u < 4.2;
    const r = V.R({ x: RX0, pose: rp, speak: talk ? 0.4 + 0.5 * Math.abs(Math.sin(u * 10)) : 0, headTilt: u > 4.1 && u < 4.55 ? -0.1 : 0, blush: V.clamp((u - 4.55) / 0.5),
      fx: fxAt(u, [[0, 'disappointed'], [0.75, ['disappointed', { lx: 1, ly: 0 }], 0.25], [1.2, ['surprised', { lx: 1 }], 0.12], [1.55, ['concern', { lx: 1 }], 0.3], [2.8, ['nervous', { lx: 1 }], 0.3],
        [4.05, ['nervous', { lx: 1, ly: -0.2 }], 0.1], [4.15, ['disbelief', { lx: 1 }], 0.25], [4.55, 'embarrassed', 0.5]], 5) });
    const jtmp = { x: jw.x, s: 0.82, face: u > 3.52 ? 1 : -1 };
    let jp;
    if (u < 0.95) jp = walkPose(idle(PO.stand, u, 2), jw, 10);
    else if (u < 3.0) { const sh = V.figPoint(r, 'sF'), hand = toLocal(jtmp, [sh[0] + 6, sh[1] - 4]); const reach = ease.out(seg(u, 0.95, 1.2));
      jp = V.lerpPose(idle(P(PO.stand, { C: [-2, -89] }), u, 2), P(PO.stand, { C: [3, -88], hF: hand, eF: [0.3, 1] }), reach); }
    else jp = walkPose(idle(poseAt(u, [[3.0, PO.stand], [3.3, P(PO.stand, { hd: [-2, -2] })], [3.8, LAUGH], [5.3, LAUGH]]), u, 2), jw, 8);
    const jl = V.clamp((u - 3.8) / 0.2); if (jl) jp = V.shift(jp, 0, -bob(u, 4.8, 2) * jl);
    const j = V.X({ x: jw.x, y: F, s: 0.82, face: jtmp.face, pose: jp, tint: 0.3, speak: u > 1.35 && u < 2.6 ? 0.3 + 0.4 * Math.abs(Math.sin(u * 9)) : 0,
      fx: fxAt(u, [[0, 'smirk'], [1.3, 'amused', 0.2], [2.95, ['deadpan', { lx: -1 }], 0.3], [3.8, 'laugh', 0.15]], 2) });
    const lq = V.clamp((u - 3.85) / 0.2);
    const b = V.X({ x: 880, y: F, s: 0.8, face: -1, pose: V.shift(idle(V.lerpPose(PO.stand, LAUGH, lq * 0.7), u, 3), 0, -bob(u, 5.3, 2.2) * lq), tint: 0.3, fx: fxAt(u, [[0, 'smirk'], [3.85, 'laugh', 0.15]], 3) });
    const cam = shots(u, [[0, wide(60)], [1.0, wide(60)], [1.45, frame(430, F - 480, 1.22)], [4.4, frame(430, F - 480, 1.22)], [4.9, frame(RX0 + 40, F - 390, 1.62)], [5.4, frame(RX0 + 40, F - 390, 1.66)]]);
    cam.z += punch(u, [1.2], 0.025);
    return { figs: [b, j, r], shake: shakeAt(u, [1.2], 3), cam,
      back(g) { lamp(g, 60, A); },
      front(g) {
        const J = V.figPoint(j, 'H'), R = V.figPoint(r, 'H');
        say(g, J[0] + 30, J[1] - 135, 'Bro, it was a joke.', 'g', u, 1.3, 2.9);
        say(g, R[0] + 40, R[1] - 120, 'I wasn\'t even mad!', 'r', u, 2.95, 3.65);
        say(g, R[0] + 40, R[1] - 120, 'I just think—', 'r', u, 3.7, 4.4);
        if (u > 4.6) V.sweat(g, R[0], R[1], u, Math.min(1, (u - 4.6) * 2));
      },
      fg(g) { tag(g, 'r'); } };
  };

  // ════════ BOTTOM · the Unreadable — the same frames, mirrored ════════
  V.actions.s_bot = function (A) {
    if (A < L2) {
      const T = A - O, UX = 780, JX = 330, BX = 190;
      const OFF = 3.3, POCK = 3.65, SHR = [4.7, 6.2];
      // the Unreadable: unhurried silhouette → buzz → reads (close-up: one brow, the knowing look) → screen off → pocket → (wide) they wait,
      // nothing comes, they walk off; the circle closes around him → close-up: calm
      const w = track(T, [[-0.25, 1140], [1.12, UX], [9, UX]], 32);
      let sp = idle(POCKET, T, 6, 0.8);
      if (T > 1.15) sp = poseAt(T, [[1.15, POCKET], [1.4, REACH], [1.7, HOLD], [2.2, P(HOLD, { hd: [3, 5] })], [2.95, P(HOLD, { hd: [3, 5] })], [3.25, P(HOLD, { hd: [1, 2], C: [0, -89] })],
        [3.4, P(HOLD, { hF: [15, -72] })], [POCK, REACH], [POCK + 0.35, POCKET], [7.6, POCKET]]);
      sp = walkPose(T > 1.15 ? idle(sp, T, 6, 0.5) : sp, w, 7);
      const s = V.St({ x: w.x, face: -1, pose: sp, headTilt: T > 2.2 && T < 3.0 ? 0.1 : 0,
        fx: fxAt(T, [[0, 'confident'], [1.12, ['confident', { ly: 0.8 }], 0.2], [1.7, 'reading', 0.25], [2.25, ['curious', { ly: 0.6 }], 0.5], [2.97, ['knowing', { ly: 0.6 }], 0.7],
          [3.2, ['knowing', { lx: 1, ly: 0 }], 0.2], [3.45, 'confident', 0.3], [4.1, ['deadpan', { lx: 1 }], 0.3], [5.4, ['confident', { lx: 1 }], 0.5], [6.5, 'confident', 0.5]], 6) });
      const jw = track(T, [[0, JX], [5.0, JX], [6.9, -200], [9, -200]], 28), bw = track(T, [[0, BX], [4.8, BX], [6.6, -320], [9, -320]], 28);
      let jp = poseAt(T, [[0, HOLD], [2.95, HOLD], [3.1, P(HOLD, { hd: [0, -2] })], [3.9, P(HOLD, { hd: [3, 4] })], [4.3, PO.stand], [5.0, PO.stand]]);
      if (A < 0.9) jp = V.shift(TYPE, Math.sin(A * 34) * 0.6, 0);
      const j = V.X({ x: jw.x, y: F, s: 0.82, face: T < 5.0 ? 1 : -1, pose: walkPose(idle(jp, T, 2), jw, 9), tint: 0.3,
        fx: fxAt(A, [[0, ['smirk', { ly: 0.7 }]], [0.2, 'laugh', 0.15], [0.8, ['smirk', { ly: 0.7 }], 0.2], [O + 2.95, 'expect', 0.25], [O + 3.4, ['disbelief', { lx: 1 }], 0.4], [O + 4.0, ['confused', { ly: 0.6 }], 0.3], [O + 4.6, 'confused', 0.2], [O + 5.0, 'embarrassed', 0.4]], 2) });
      let bp = poseAt(T, [[0, LEAN(5)], [4.3, LEAN(0)], [4.45, PO.shrug], [4.8, PO.stand]]);
      const b = V.X({ x: bw.x, y: F, s: 0.8, face: T < 4.8 ? 1 : -1, pose: walkPose(idle(bp, T, 3), bw, 9), tint: 0.3,
        fx: fxAt(A, [[0, 'amused'], [0.25, 'laugh', 0.15], [0.95, 'amused', 0.2], [O + 2.95, ['expect', { lx: 1 }], 0.25], [O + 3.5, ['confused', { lx: 1 }], 0.35], [O + 4.8, 'deadpan', 0.3]], 3) });
      const shK = ease.inOut(seg(T, SHR[0], SHR[1]));
      const cardK = sIn(T, CARD, OFF, 2.4, 0.55);
      const cam = shots(T, [[1.0, wide(-55)], [1.45, wide(-55)], [1.8, frame(UX - 130, F - 380, 1.42)], [3.45, frame(UX - 130, F - 380, 1.42)], [3.85, wide(-55)],
        [6.3, wide(-20)], [6.9, frame(UX - 70, F - 390, 1.62)], [8, frame(UX - 70, F - 390, 1.66)]]);
      return { figs: [b, j, s], cam: openCam(A, V.figPoint(j, 'hF'), cam),
        back(g) { lamp(g, 1020, A); lit(g, A, () => circle(g, V.lerp(500, UX, shK), V.lerp(430, 150, shK), A, 0.55 + 0.35 * shK)); },
        front(g) {
          const jp2 = V.figPoint(j, 'hF'), bp2 = V.figPoint(b, 'hF'), hip = V.figPoint(s, 'hipF'), J = V.figPoint(j, 'H'), B = V.figPoint(b, 'H');
          if (T < 5.0) phoneIn(g, j, T, 'on', 0.35);
          if (T > 1.5 && T < POCK + 0.2) phoneIn(g, s, T, T < OFF ? 'on' : 'down', T < OFF ? 0.5 : 0);
          night(g, A, [[jp2[0], jp2[1] - 20, 1, J[0], J[1]], [bp2[0], bp2[1] - 20, 0.5, B[0], B[1]]], 1020, [hip[0], hip[1], ease.out(seg(T, BZ, BZ + 0.08))]);
          typed(g, jp2, A, MSG[0][1], 0.12, 0.8, O + BZ - 0.26);
          packet(g, [jp2[0], jp2[1] - 20], [hip[0], hip[1]], T, BZ - 0.26, BZ);
          rings(g, hip[0], hip[1], T, BZ, 2);
          const hp = V.figPoint(s, 'hF');
          chat(g, [hp[0], hp[1] - 20], [UX - 270, F - 440], T, MSG, cardK);
          lock(g, hp[0], hp[1] - 80, sIn(T, OFF + 0.05, OFF + 0.7, 3, 0.45));
        },
        fg(g) { lit(g, A, () => tag(g, 'u')); } };
    }
    // ── Rule II · the same joker, the same hand on the shoulder. No flinch. His eyes go to the hand, back to the joker: "Noted." He walks;
    // the camera stays on the joker, alone, hand still in the air.
    const u = A - L2, SX0 = 740, JX = 560;
    const jw = track(u, [[0, -40], [0.1, -40], [1.05, JX], [9, JX]], 28);
    const sw = track(u, [[0, SX0], [3.45, SX0], [5.3, 1260]], 32);
    const turned = u > 3.35;
    let sp = poseAt(u, [[0, POCKET], [1.85, POCKET], [2.05, P(POCKET, { hd: [3, 6] })], [2.45, POCKET], [2.95, P(POCKET, { hd: [2, 5] })], [3.15, POCKET], [5.3, POCKET]]);
    sp = walkPose(idle(sp, u, 6, 0.5), sw, 7);
    const s = V.St({ x: sw.x, face: turned ? 1 : -1, pose: sp, speak: u > 2.95 && u < 3.2 ? 0.35 : 0, headTilt: u > 1.85 && u < 2.45 ? -0.12 : 0,
      fx: fxAt(u, [[0, 'confident'], [0.6, ['confident', { lx: 1 }], 0.3], [1.85, ['deadpan', { lx: -1, ly: 0.8 }], 0.18], [2.45, ['deadpan', { lx: 1 }], 0.2], [2.85, 'knowing', 0.35], [3.4, 'confident', 0.4]], 6) });
    const jtmp = { x: jw.x, s: 0.82, face: 1 };
    let jp;
    const shoulder = [SX0 - 70, F - 385];
    if (u < 0.95) jp = walkPose(idle(PO.stand, u, 2), jw, 10);
    else { const hand = toLocal(jtmp, u < 3.35 ? (() => { const sh = V.figPoint(s, 'sF'); return [sh[0] - 6, sh[1] - 4]; })() : shoulder);
      const reach = ease.out(seg(u, 0.95, 1.2)), drop = ease.inOut(seg(u, 3.95, 4.4));
      jp = V.lerpPose(idle(PO.stand, u, 2), P(PO.stand, { C: [3, -88], hF: hand, eF: [0.3, 1] }), reach * (1 - drop));
      jp = V.lerpPose(jp, NECK, ease.inOut(seg(u, 4.5, 4.85)));
      if (u > 4.85) jp = P(jp, { hB: [jp.hB[0] + Math.sin(u * 7) * 2, jp.hB[1]] }); }
    const j = V.X({ x: jw.x, y: F, s: 0.82, face: 1, pose: jp, tint: 0.3, speak: u > 1.35 && u < 2.6 ? 0.3 + 0.4 * Math.abs(Math.sin(u * 9)) : 0,
      fx: fxAt(u, [[0, 'smirk'], [1.3, 'amused', 0.2], [2.9, 'expect', 0.25], [3.5, ['disbelief', { lx: 1 }], 0.45], [4.4, 'embarrassed', 0.5]], 2) });
    const cam = shots(u, [[0, wide(-40)], [1.0, wide(-40)], [1.45, frame(650, F - 370, 1.22)], [2.85, frame(650, F - 370, 1.22)], [3.25, frame(700, F - 480, 1.36)], [4.2, frame(700, F - 480, 1.36)], [4.7, frame(JX + 60, F - 380, 1.45)], [5.4, frame(JX + 50, F - 385, 1.55)]]);
    return { figs: [j, s], cam,
      back(g) { lamp(g, 1020, A); },
      front(g) {
        const J = V.figPoint(j, 'H'), S = V.figPoint(s, 'H');
        say(g, J[0] - 10, J[1] - 135, 'Bro, it was a joke.', 'g', u, 1.3, 2.9);
        say(g, S[0], S[1] - 130, 'Noted.', 'u', u, 2.95, 4.2, 44);
      },
      fg(g) { tag(g, 'u'); } };
  };

  function tether(g, a, b, k) { if (k <= 0) return; g.save(); g.globalAlpha = k * 0.7; g.strokeStyle = '#cfd2da'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore(); }

  // ── full-frame hook and ending: the floor sits higher (y≈1260) so the CTA clears TikTok's bottom UI; header at the top
  V.actions.s_hook = function (tl, sc) {
    const st = V.actions.h_open(tl, sc);
    st.overlay = (g) => hdr(g, 'WHAT BOXING TAUGHT ME', 'He wanted me to swing.', 'swing.', tl, false);
    return st;
  };
  V.actions.s_end = function (tl, sc) {
    const st = V.actions.h_end(tl, sc);
    st.overlay = (g) => {
      if (tl < 2.85) hdr(g, '', 'We all breathe and bleed the same.', 'bleed', tl, true);
      else hdr(g, '', 'So what makes you different?', 'different?', tl - 2.85, true);
      const c1 = ease.out(seg(tl, 3.0, 3.3)), c2 = ease.out(seg(tl, 3.3, 3.6));
      text(g, 'Find out in 2 minutes.', 540, 1395, 58, '#FFFFFF', { font: V.FONT.serif, weight: 'italic 700', alpha: c1 });
      text(g, 'Free quiz in bio.', 540, 1462, 58, RED, { font: V.FONT.serif, weight: 'italic 700', alpha: c1 });
      text(g, 'The book: How to Become Unreadable.', 540, 1535, 42, '#F1EFEA', { font: V.FONT.serif, weight: 'italic 700', alpha: c2 });
      text(g, '@GESHV1', 540, 1592, 24, '#9a9aa0', { ls: '9px', alpha: c2 });
    };
    return st;
  };
  // ── the CTA (full frame after the red wipe): Which one are you? · Comment down below. · Find out in 2 minutes. Free quiz in bio. · the quiz card
  V.actions.s_cta = function (tl) {
    const k = V.pop(tl - 0.15, 0.24), scan = tl < 0.8 ? 9 : Math.floor((tl - 0.8) / 0.22) % 4;
    return {
      fg(g) { quizCard4(g, 540, 1150 + Math.sin(tl * 1.7) * 5, 1.0 * k, tl, 0.15, scan === 9 ? -1 : scan, scan === 9); },
      overlay(g) {   // centred composition: headline, one line, the card — all inside y 430–1460
        g.save(); g.translate(0, 230); hdr(g, '', 'Which one are you?', 'you?', tl, true); g.restore();
        text(g, 'Find out in 2 minutes. Free quiz in bio.', 540, 700, 40, RED, { font: V.FONT.serif, weight: 'italic 700', alpha: ease.out(seg(tl, 0.55, 0.85)) });
      } };
  };
})();
