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
  const L2 = 7.6, T0 = 2.3;   // rule II starts at L2; rule I's beats are offset by T0 so the intro (0–2.6 s) already shows both men in their stance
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



  // header for the split scene: lesson 1, then lesson 2 (its title swaps to the Unreadable takeaway mid-lesson)
  V.actions.s_head = function (tl) {
    return { overlay(g) {
      if (tl < 2.6) hdr(g, 'WHAT BOXING TAUGHT ME', 'Same bait. Different man.', 'man.', tl, false);
      else if (tl < L2) hdr(g, 'RULE I · SPARRING', 'Bait only works if you bite.', 'bite.', tl - 2.6, true);
      else if (tl < L2 + 2.6) hdr(g, 'RULE II · MY OLD CIRCLE', 'They said I changed.', 'changed.', tl - L2, true);
      else hdr(g, 'RULE II · MY OLD CIRCLE', 'Not every jab needs an answer.', 'answer.', tl - L2 - 2.6, true);
    } };
  };

  // ── TOP PANEL · the Reactive. L1: "Come on." → three wild misses, stamina drains, "Come here!", countered. L2: "You changed." "Big shot now?" → he argues.
  V.actions.s_top = function (T) {
    const tl = T - T0;
    if (T < L2) {
      const M = [0.9, 1.5, 2.1], C1 = 2.6, RXa = 400;
      const swing = (t0) => ease.out(seg(tl, t0 - 0.16, t0)) - ease.inOut(seg(tl, t0 + 0.08, t0 + 0.32));
      const sw = tl < C1 ? Math.max(0, ...M.map(swing)) : 0, gas = V.clamp((tl - 0.6) / (C1 - 0.6));
      let rp = V.lerpPose(V.shift(rG, 0, hop(tl, 3, 5) * (1 - gas), true), PO.wild, sw);
      if (tl > C1) rp = poseAt(tl, [[C1, snapP], [C1 + 0.3, Object.assign({}, snapP, { hd: [-6, 2] })], [C1 + 0.8, PO.tired], [99, PO.tired]]);
      const r = V.R({ x: RXa + 50 * sw - 50 * ease.out(seg(tl, C1, C1 + 0.3)), pose: tl > C1 + 0.8 ? alive(rp, tl) : rp, expr: tl < 0.5 ? 'angry' : tl < C1 ? 'shout' : tl < C1 + 0.5 ? 'shock' : 'pant', mouth: tl > 0.5 ? 0.9 : 0 });
      let op = V.lerpPose(alive(tl < 0.3 ? rG : oDrop, tl), PO.slip, sw);
      if (tl > C1 - 0.12) op = poseAt(tl, [[C1 - 0.12, rG], [C1, jabP], [C1 + 0.3, rG], [C1 + 0.8, oDrop], [99, oDrop]]);
      const o = OPP({ x: 690 + 25 * sw + 70 * (1 - ease.inOut(V.clamp(T / T0))) + 12 * Math.sin(T * 3), face: -1, pose: op, expr: 'sneer' });
      return { figs: [r, o], shake: tl > C1 && tl < C1 + 0.08 ? 5 : 0,
        front(g) {
          M.forEach((t0) => { if (tl > t0 && tl < t0 + 0.55) { g.save(); g.globalAlpha = 1 - V.clamp((tl - t0 - 0.35) / 0.2); text(g, 'MISS', 545, 790 - 60 * (tl - t0), 56, '#E8EAEE', { ls: '8px', alpha: on(tl, t0, 0.14) }); g.restore(); } });
          stamina(g, 150, 1150, 1 - 0.8 * gas);
          const OH = V.figPoint(o, 'H'); pill(g, OH[0] + 110, OH[1] - 130, 'Come on.', 'g', bub(tl, 0.3, C1), 40);
          const RH = V.figPoint(r, 'H'); pill(g, RH[0] - 100, RH[1] - 130, 'Come here!', 'r', bub(tl, 1.6, C1), 40);
          impactAt(g, tl, C1, RH);
          if (tl > C1 + 0.3) V.sweat(g, RH[0], RH[1], tl, Math.min(1, (tl - C1) * 2));
        },
        fg(g) { panelLabel(g, 'r', RXa); } };
    }
    const u = T - L2, RXa = 430;
    const r = V.R({ x: RXa, pose: alive(u > 1.3 ? V.lerpPose(PO.talkA, PO.explain, 0.5 + 0.5 * Math.sin(u * 4.6)) : PO.stand, u), expr: u < 1.3 ? 'neutral' : u > 3.4 ? 'nervous' : 'talk', mouth: u > 1.3 ? 0.6 * Math.abs(Math.sin(u * 9)) : 0 });
    const f1 = V.X({ x: 690, y: F, s: 0.86, face: -1, pose: alive(PO.sit, u, 1), tint: 0.3, expr: u > 2.6 ? 'laugh' : 'sneer' });
    const f2 = V.X({ x: 830, y: F, s: 0.86, face: -1, pose: alive(PO.sit, u, 2), tint: 0.3, expr: 'grin' });
    return { figs: [r, f1, f2], back(g) { curb(g, 615, 300); },
      front(g) {
        pill(g, 690, 900, 'You changed.', 'g', bub(u, 0.2, 1.3), 40); pill(g, 840, 1010, 'Big shot now?', 'g', bub(u, 0.7, 1.3), 40);
        pill(g, 470, 900, "I'm still the same!", 'r', bub(u, 1.35), 40); pill(g, 450, 780, 'Bro, just listen—', 'r', bub(u, 2.3), 40);
      },
      fg(g) { panelLabel(g, 'r', RXa); } };
  };

  // ── BOTTOM PANEL · the Unreadable, the SAME moment, mirrored (others on the left). L1: same "Come on."; nothing. The partner has to come in:
  // slip, one clean counter (lands ~0.15 s after the Reactive gets hit), stamina stays full. L2: same two lines; "Maybe." and he walks off.
  V.actions.s_bot = function (T) {
    const tl = T - T0;
    if (T < L2) {
      const LUNGE = 2.55, HIT = 2.75, SXa = 690;
      const op = tl < LUNGE - 0.12 ? alive(tl < 0.3 ? rG : oDrop, tl) : poseAt(tl, [[LUNGE - 0.12, rG], [LUNGE + 0.08, jabP], [HIT, Object.assign({}, rG, { hd: [-12, -5], C: [-10, -84] })], [HIT + 0.5, Object.assign({}, oDrop, { hd: [-4, 2] })], [99, oDrop]]);
      const o = OPP({ x: 420 - 70 * (1 - ease.inOut(V.clamp(T / T0))) - 12 * Math.sin(T * 3) + 35 * ease.out(seg(tl, LUNGE - 0.12, LUNGE + 0.08)) - 70 * ease.out(seg(tl, HIT, HIT + 0.4)), face: 1, pose: op, expr: tl > HIT ? 'shock' : 'sneer' });
      const sp = tl < LUNGE ? (V.breathe ? V.breathe(sG, tl, 0.5, 1.6) : sG) : poseAt(tl, [[LUNGE, sG], [LUNGE + 0.12, slipP], [HIT - 0.05, sG], [HIT + 0.05, ctrP], [HIT + 0.35, sG], [99, sG]]);
      const s = V.St({ x: SXa, face: -1, pose: tl > HIT + 0.4 ? V.shift(sG, 0, hop(tl, 1.4, 2), true) : sp, expr: tl > HIT + 0.2 ? 'assured' : 'focus' });
      return { figs: [o, s], shake: tl > HIT && tl < HIT + 0.08 ? 5 : 0,
        front(g) { stamina(g, 930, 1150, 1); const OH = V.figPoint(o, 'H'); pill(g, OH[0] - 90, OH[1] - 130, 'Come on.', 'g', bub(tl, 0.3, LUNGE - 0.1), 40); impactAt(g, tl, HIT, OH); },
        fg(g) { panelLabel(g, 'u', SXa); } };
    }
    const u = T - L2, SX0 = 680;
    const f1 = V.X({ x: 300, y: F, s: 0.86, face: 1, pose: alive(PO.sit, u, 1), tint: 0.3, expr: 'sneer' });
    const f2 = V.X({ x: 440, y: F, s: 0.86, face: 1, pose: alive(PO.sit, u, 2), tint: 0.3, expr: u > 3 ? 'neutral' : 'grin' });
    const walk = ease.in(seg(u, 2.4, 4.6)), sx = SX0 + 520 * walk;
    const s = V.St({ x: sx, face: walk > 0 ? 1 : -1, pose: walk > 0 ? gait(PO.stand, (sx - SX0) / 34) : alive(PO.stand, u, 1), expr: 'assured', mouth: u > 1.5 && u < 1.8 ? 0.3 : 0 });
    return { figs: [f1, f2, s], back(g) { curb(g, 225, 300); },
      front(g) {
        pill(g, 300, 900, 'You changed.', 'g', bub(u, 0.2, 1.3), 40); pill(g, 470, 1010, 'Big shot now?', 'g', bub(u, 0.7, 1.3), 40);
        const S = V.figPoint(s, 'H'); pill(g, S[0] - 10, S[1] - 130, 'Maybe.', 'u', bub(u, 1.5, 3.4), 44);
      },
      fg(g) { if (walk < 0.3) panelLabel(g, 'u', SX0); } };
  };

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
      fg(g) { quizCard4(g, 540, 1080 + Math.sin(tl * 1.7) * 6, 1.18 * k, tl, 0.15, scan === 9 ? -1 : scan, scan === 9); },
      overlay(g) {
        hdr(g, '', 'Which one are you?', 'you?', tl, true);
        text(g, 'Comment down below.', 540, 470, 60, WHITE, { font: V.FONT.serif, weight: 'italic 700', alpha: ease.out(seg(tl, 0.3, 0.6)) });
        text(g, 'Find out in 2 minutes. Free quiz in bio.', 540, 545, 42, RED, { font: V.FONT.serif, weight: 'italic 700', alpha: ease.out(seg(tl, 0.55, 0.85)) });
      } };
  };
})();
