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

  // ═══ TOPIC 3 · "THEY TALK BEHIND YOUR BACK" — told with objects only (no captions until the CTA).
  // Rule I · finding out: the same group-chat screenshot buzzes in both panels on the same frame.
  // Rule II · face to face: the same guy walks up, "Bro, it was a joke." Reactive explains himself; Unreadable: "Noted." and leaves.
  const BUZZ = 0.8, CHAT = [[1.15, 'lol he thinks he\'s him'], [1.6, '😂😂😂'], [2.05, 'fr he\'s done']];
  // the screenshot: a dark chat window with a header; msgs = [[t, text, kind]] (kind 'g' = them, 'r' = him, typed in red)
  function chatCard(g, cx, cy, T, msgs, k, shake = 0) {
    if (k <= 0) return; const W = 500, rowH = 74, n = msgs.filter((m) => T > m[0]).length, H = 96 + Math.max(3, n) * rowH;
    g.save(); g.translate(cx + shake * Math.sin(T * 70) * 5, cy); g.scale(k, k);
    g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 30; g.fillStyle = '#121318'; g.strokeStyle = '#cfd2da'; g.lineWidth = 4;
    V.roundRect(g, -W / 2, -H / 2, W, H, 28); g.fill(); g.shadowBlur = 0; g.stroke();
    g.fillStyle = '#1e2027'; V.roundRect(g, -W / 2 + 4, -H / 2 + 4, W - 8, 64, 24); g.fill();
    g.font = `700 30px ${V.FONT.sans}`; g.letterSpacing = '5px'; g.fillStyle = '#E8EAEE'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('THE BOYS · 4', 0, -H / 2 + 37); g.letterSpacing = '0px';
    let y = -H / 2 + 100;
    msgs.forEach((m) => { if (T < m[0]) return; const p = V.pop(T - m[0], 0.25), me = m[2] === 'r';
      g.save(); g.font = `600 38px ${V.FONT.sans}`; const w = Math.min(W - 40, g.measureText(m[1]).width + 44), x = me ? W / 2 - 20 - w / 2 : -W / 2 + 20 + w / 2;
      g.translate(x, y + 30); g.scale(p, p); g.fillStyle = me ? RED : '#3a3c46'; V.roundRect(g, -w / 2, -29, w, 58, 26); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(m[1], 0, 2); g.restore(); y += rowH; });
    g.restore();
  }
  // a thin "zoom" line from the phone in his hand to the screenshot card
  function tether(g, a, b, k) { if (k <= 0) return; g.save(); g.globalAlpha = k * 0.7; g.strokeStyle = '#cfd2da'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore(); }
  const buzz = (T, t0) => (T > t0 && T < t0 + 0.4 ? Math.sin(T * 90) * 4 : 0);
  // the circle on the floor around him and his friends
  function circle(g, x, rx, k) { g.save(); g.translate(x, F - 2); g.scale(1, 0.11); g.globalAlpha = k; g.strokeStyle = 'rgba(232,234,238,0.75)'; g.lineWidth = 13; g.setLineDash([30, 18]); g.beginPath(); g.arc(0, 0, rx, 0, 6.283); g.stroke(); g.restore(); }

  // ── TOP PANEL · the Reactive.
  V.actions.s_top = function (T) {
    const RXa = 430;
    if (T < L2) {
      const REPLY = [3.1, 'WHO SAID THAT??', 'r'], R2 = [3.9, 'say it to my face', 'r'], LOL = [4.7, 'relax 😂', 'g'], LOL2 = [5.3, 'he\'s typing lmao', 'g'];
      const typing = T > 2.9 && T < 4.3, rage = V.clamp((T - 2.6) / 0.4);
      let rp = alive(T < 2.6 ? PO.phone : V.lerpPose(PO.phone, Object.assign({}, PO.phoneUp, { C: [6, -87] }), rage), T);
      if (typing) rp = V.shift(rp, Math.sin(T * 30) * 1.2, 0);
      if (T > 5.4) rp = V.lerpPose(rp, Object.assign({}, PO.phone, { C: [6, -84], hd: [4, 5] }), ease.inOut(seg(T, 5.4, 6.0)));
      const r = V.R({ x: RXa + 18 * Math.sin(T * 1.6) * V.clamp(T - 4.4), pose: rp, expr: T < 1.4 ? 'neutral' : T < 2.6 ? 'shock' : T < 5.4 ? 'shout' : 'nervous', mouth: typing ? 0.5 : 0 });
      const fr = [680, 850, 1020].map((x, i) => V.X({ x, y: F, s: 0.8, face: -1, pose: alive(i === 1 ? PO.phone : PO.stand, T, i + 1), tint: 0.3, expr: T > 4.8 ? 'laugh' : 'grin' }));
      return { figs: [r, ...fr], shake: 0, back(g) { circle(g, 725, 420, 1); },
        front(g) {
          const hp = V.figPoint(r, 'hF'), cy = F - 540; V.phone(g, hp[0] + 6 + buzz(T, BUZZ), hp[1] - 10, -0.2, 64, T > BUZZ ? 'on' : 'down', T);
          const k = V.pop(T - (BUZZ + 0.15), 0.3) * (1 - ease.in(seg(T, 7.1, 7.45)));
          tether(g, [hp[0], hp[1] - 30], [190 + 160, cy + 120], k);
          chatCard(g, 190, cy, T, CHAT.map((m) => [m[0], m[1], 'g']).concat([REPLY, R2, LOL, LOL2]).filter((m) => T > m[0]).slice(-4), k * 0.85, T > 3 && T < 4.4 ? 1 : 0);
          if (T > 3.2) V.sweat(g, V.figPoint(r, 'H')[0], V.figPoint(r, 'H')[1], T, Math.min(1, (T - 3.2)));
        },
        fg(g) { panelLabel(g, 'r', RXa); } };
    }
    const u = T - L2, IN = ease.out(seg(u, 0, 0.8)), fx = 860 - 170 * IN;
    const talk = u > 2.6 && u < 4.9;
    let rp = alive(talk ? V.lerpPose(PO.talkA, PO.explain, 0.5 + 0.5 * Math.sin(u * 5)) : PO.stand, u);
    const r = V.R({ x: RXa, pose: rp, expr: u < 2.5 ? 'neutral' : talk ? 'talk' : 'nervous', mouth: talk ? 0.6 * Math.abs(Math.sin(u * 9)) : 0 });
    const guy = V.X({ x: fx, y: F, s: 0.95, face: u > 3.6 ? 1 : -1, pose: IN < 1 ? gait(PO.stand, u * 7) : alive(u < 2.6 ? Object.assign({}, PO.point, {}) : PO.stand, u, 2), tint: 0.3, expr: u > 3.6 ? 'laugh' : 'grin' });
    const others = [880, 1020].map((x, i) => V.X({ x, y: F, s: 0.8, face: -1, pose: alive(PO.stand, u, i + 3), tint: 0.3, expr: u > 3.6 ? 'laugh' : 'grin' }));
    return { figs: [r, guy, ...others],
      front(g) {
        const G = V.figPoint(guy, 'H'), R = V.figPoint(r, 'H');
        pill(g, G[0] + 60, G[1] - 130, 'Bro, it was a joke.', 'g', V.pop(u - 0.9, 0.3) * (1 - V.clamp((u - 2.5) / 0.15)), 36);
        pill(g, R[0] - 30, R[1] - 125, 'I wasn\'t even mad!', 'r', bub(u, 2.7, 4.9), 36);
        pill(g, R[0] - 250, R[1] + 40, 'I just think—', 'r', bub(u, 3.5, 4.9), 36);
      },
      fg(g) { panelLabel(g, 'r', RXa); } };
  };

  // ── BOTTOM PANEL · the Unreadable, the SAME screenshot on the same frame. He reads it, the screen goes dark, the phone goes in the pocket,
  // and the circle on the floor shrinks: two of them are left outside it. Then the same guy, the same line: "Noted." and he walks.
  V.actions.s_bot = function (T) {
    const SXa = 650;
    if (T < L2) {
      const OFF = 3.3, POCKET = 3.9, SHRINK = [4.4, 5.8];
      const sp = T < POCKET ? alive(PO.phone, T) : V.lerpPose(alive(PO.phone, T), alive(PO.stand, T), ease.inOut(seg(T, POCKET, POCKET + 0.4)));
      const s = V.St({ x: SXa, face: T > POCKET + 0.3 ? -1 : 1, pose: sp, expr: T < 1.4 ? 'neutral' : T < POCKET ? 'focus' : 'knowing' });
      const sh = ease.inOut(seg(T, SHRINK[0], SHRINK[1]));
      const fr = [400, 230, 60].map((x, i) => { const w = i > 0 ? ease.inOut(seg(T, SHRINK[0] + 0.15 * i, SHRINK[1] + 0.15 * i)) : 0;
        return V.X({ x: x - 420 * w, y: F, s: 0.8, face: w > 0.02 ? -1 : 1, pose: w > 0.02 && w < 0.98 ? gait(PO.stand, (420 * w) / 34) : alive(i === 1 ? PO.phone : PO.stand, T, i + 1), tint: 0.3 + 0.4 * w, expr: T > 4.2 ? (i > 0 ? 'shock' : 'neutral') : 'grin' }); });
      return { figs: [...fr, s], back(g) { circle(g, V.lerp(340, 515, sh), V.lerp(420, 210, sh), 1); },
        front(g) {
          const hp = V.figPoint(s, 'hF'), cy = F - 560, on = T > BUZZ && T < OFF;
          if (T < POCKET + 0.2) V.phone(g, hp[0] - 6 + buzz(T, BUZZ), hp[1] - 10, 0.2, 64, on ? 'on' : 'down', T);
          const k = V.pop(T - (BUZZ + 0.15), 0.3) * (1 - ease.in(seg(T, OFF - 0.25, OFF)));
          tether(g, [hp[0], hp[1] - 30], [850 - 160, cy + 120], k);
          chatCard(g, 850, cy, T, CHAT.map((m) => [m[0], m[1], 'g']), k * 0.85);
          
          callout(g, 'CIRCLE', 860, F - 360, V.lerp(340, 515, sh) + V.lerp(420, 210, sh) * 0.85, F - 10, ease.out(seg(T, SHRINK[0], SHRINK[0] + 0.3)) * (1 - ease.in(seg(T, 7.0, 7.4))));
        },
        fg(g) { panelLabel(g, 'u', SXa); } };
    }
    const u = T - L2, IN = ease.out(seg(u, 0, 0.8)), gx = 220 + 170 * IN;
    const walk = ease.in(seg(u, 3.4, 5.3)), sx = SXa + 560 * walk;
    const base = walk > 0 ? gait(PO.stand, (sx - SXa) / 34) : alive(PO.stand, u, 1);
    const s = V.St({ x: sx, face: walk > 0 ? 1 : -1, pose: u > 2.7 && u < 3.3 ? V.lerpPose(base, Object.assign({}, PO.stand, { hd: [2, 5] }), Math.sin((u - 2.7) / 0.6 * Math.PI)) : base, expr: 'assured', mouth: u > 2.8 && u < 3.1 ? 0.3 : 0 });
    const guy = V.X({ x: gx, y: F, s: 0.95, face: 1, pose: IN < 1 ? gait(PO.stand, u * 7) : alive(PO.stand, u, 2), tint: 0.3, expr: u < 3.0 ? 'grin' : u < 4.2 ? 'neutral' : 'shock' });
    const others = [];
    return { figs: [...others, guy, s],
      front(g) {
        const G = V.figPoint(guy, 'H'), S = V.figPoint(s, 'H');
        pill(g, G[0] - 20, G[1] - 130, 'Bro, it was a joke.', 'g', V.pop(u - 0.9, 0.3) * (1 - V.clamp((u - 2.5) / 0.15)), 36);
        pill(g, S[0], S[1] - 130, 'Noted.', 'u', bub(u, 2.8, 4.4), 44);
      },
      fg(g) { if (walk < 0.3) panelLabel(g, 'u', SXa); } };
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
        text(g, 'Find out in 2 minutes. Free quiz in bio.', 540, 480, 42, RED, { font: V.FONT.serif, weight: 'italic 700', alpha: ease.out(seg(tl, 0.55, 0.85)) });
      } };
  };
})();
