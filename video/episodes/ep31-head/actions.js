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
    const o = OPP({ x: 560, face: -1, pose: V.lerpPose(oDrop, PO.slip, 0.6 * lunge), expr: 'sneer' });
    const s = V.St({ x: SX + 120, face: -1, pose: V.breathe ? V.breathe(sG, tl, 0.5, 1.6) : sG, expr: 'focus' });
    return { figs: [r, o, s], cam: { z: V.lerp(1.1, 1.0, ease.out(seg(tl, 0, 1.5))) },
      front(g) { const H = V.figPoint(o, 'H'); pill(g, H[0] + 10, H[1] - 120, 'Come on.', 'g', on(tl, 0.05)); } };
  };

  // ─────────── THE RING (1.5–6.5 s) — split stage, the same taunt for both. Left: the Reactive throws three wild misses (MISS ×3), his stamina
  // bar drains red, "Come here!", and he eats a counter. Right: the Unreadable keeps his guard, slips once, lands ONE clean counter. Silent.
  V.actions.h_ring = function (tl) {
    const M = [0.55, 1.25, 1.95], HIT = 3.2;
    const swing = (t0) => ease.out(seg(tl, t0 - 0.12, t0 + 0.05)) - ease.inOut(seg(tl, t0 + 0.12, t0 + 0.4));
    const sw = Math.max(0, ...M.map(swing));
    const gas = V.clamp(tl / HIT);
    let rp = V.lerpPose(V.shift(rG, 0, hop(tl, 3, 5) * (1 - gas), true), PO.wild, sw);
    if (tl > HIT) rp = poseAt(tl, [[HIT, Object.assign({}, rG, { hd: [-10, -3], C: [-8, -84] })], [HIT + 0.4, PO.tired || rG], [9, PO.tired || rG]]);
    const r = V.R({ x: 220 + 40 * sw - 30 * ease.out(seg(tl, HIT, HIT + 0.3)), pose: rp, expr: tl < 2.3 ? 'shout' : tl < HIT ? 'angry' : 'pant', mouth: 0.9 });
    const o1 = OPP({ x: 430, face: -1, s: 0.95, pose: V.lerpPose(oDrop, PO.slip, sw), expr: 'sneer' });
    if (tl > HIT - 0.15) o1.pose = poseAt(tl, [[HIT - 0.15, rG], [HIT, Object.assign({}, PO.jab, { hF: [56, -92] })], [HIT + 0.25, oDrop]]);
    // the Unreadable: one slip at 2.3, one clean counter at 2.55
    const sp = poseAt(tl, [[0, sG], [2.2, sG], [2.32, Object.assign({}, sG, { C: [-10, -80], hd: [-6, 5] })], [2.42, sG], [2.55, Object.assign({}, sG, { C: [8, -84], hF: [18, -92], hB: [58, -92] })], [2.8, sG], [9, sG]]);
    const s = V.St({ x: 860, face: -1, pose: sp, expr: tl > 2.7 ? 'assured' : 'focus' });
    const o2 = OPP({ x: 650, face: 1, s: 0.95, pose: tl > 2.55 ? poseAt(tl, [[2.55, Object.assign({}, oDrop, { hd: [-10, -4], C: [-10, -88] })], [3.2, oDrop]]) : poseAt(tl, [[0, oDrop], [2.15, oDrop], [2.3, Object.assign({}, PO.jab, { hF: [54, -92] })], [2.45, oDrop]]), expr: tl > 2.55 ? 'shock' : 'sneer' });
    return { figs: [r, o1, o2, s], shake: (tl > HIT && tl < HIT + 0.1) || (tl > 2.55 && tl < 2.62) ? 5 : 0,
      front(g) {
        M.forEach((t0) => { if (tl > t0 - 0.02 && tl < t0 + 0.55) { const k = on(tl, t0 - 0.02, 0.14); g.save(); g.globalAlpha = 1 - V.clamp((tl - t0 - 0.35) / 0.2); text(g, 'MISS', 330, 860 - 60 * (tl - t0), 40, '#E8EAEE', { ls: '6px' }); g.restore(); } });
        // stamina bar over the Reactive
        g.save(); g.translate(220, 790); g.fillStyle = 'rgba(255,255,255,0.12)'; V.roundRect(g, -110, -12, 220, 24, 12); g.fill();
        const st = 1 - 0.78 * gas; g.fillStyle = st > 0.5 ? '#F4F5F7' : RED; V.roundRect(g, -110, -12, 220 * st, 24, 12); g.fill(); text(g, 'STAMINA', 0, -32, 18, '#C9CBD3', { ls: '5px' }); g.restore();
        const RH = V.figPoint(r, 'H'); if (tl > 2.25 && tl < HIT) pill(g, RH[0] + 40, RH[1] - 120, 'Come here!', 'r', on(tl, 2.25));
        if (tl > 2.55 && tl < 2.9) { const H = V.figPoint(o2, 'H'), u = (tl - 2.55) / 0.35; g.save(); g.strokeStyle = `rgba(255,255,255,${1 - u})`; g.lineWidth = 5; for (let k = 0; k < 6; k++) { const a = Math.PI + (k - 2.5) * 0.35, r0 = 30 + 40 * u; g.beginPath(); g.moveTo(H[0] + Math.cos(a) * r0, H[1] + Math.sin(a) * r0); g.lineTo(H[0] + Math.cos(a) * (r0 + 26), H[1] + Math.sin(a) * (r0 + 26)); g.stroke(); } g.restore(); }
        if (tl > HIT + 0.3) { const H = V.figPoint(r, 'H'); V.sweat(g, H[0], H[1], tl, Math.min(1, (tl - HIT) * 2)); }
      } };
  };

  // ─────────── THE GROUP (6.5–11 s) — a bench at night, two grey friends in the middle: "You changed. Think you're the big shot?"
  // The Reactive over-explains, red bubbles pile up. Around the Unreadable, faded labels float ("big shot?", "irritated?"); he ignores them,
  // says "Maybe." and walks out of frame.
  V.actions.h_group = function (tl) {
    const r = V.R({ x: 230, pose: alive(Math.floor(tl * 3) % 2 ? PO.talkA : PO.talkB, tl), expr: tl > 3.2 ? 'nervous' : 'talk', mouth: 0.6 * Math.abs(Math.sin(tl * 10)) });
    const f1 = V.X({ x: 480, y: F - 60, s: 0.82, face: -1, pose: alive(PO.sit, tl, 1), tint: 0.3, expr: 'sneer' });
    const f2 = V.X({ x: 600, y: F - 60, s: 0.82, face: 1, pose: alive(PO.sit, tl, 2), tint: 0.3, expr: 'grin' });
    const W0 = 3.0, walk = ease.in(seg(tl, W0, 4.5)), sx = 850 + 380 * walk;
    const s = V.St({ x: sx, face: walk > 0 ? 1 : -1, pose: walk > 0 ? gait(PO.stand, sx * Math.PI / 2 / (9 * 4.3)) : alive(PO.stand, tl, 1), expr: 'assured', mouth: tl > 2.4 && tl < 2.9 ? 0.3 : 0 });
    return { figs: [r, f1, f2, s],
      back(g) { g.save(); g.fillStyle = '#2a2c35'; g.fillRect(410, F - 90, 260, 16); g.fillRect(420, F - 74, 10, 74); g.fillRect(650, F - 74, 10, 74); g.restore(); },
      front(g) {
        const H1 = V.figPoint(f1, 'H'); pill(g, 600, H1[1] - 260, 'You changed.', 'g', on(tl, 0.1), 32); pill(g, 600, H1[1] - 150, 'Big shot now?', 'g', on(tl, 0.55), 32);
        const lines = ['Nah bro', "I'm the same", 'I swear—', 'listen—', 'it\'s just—'];
        lines.forEach((t, i) => { const t0 = 1.0 + i * 0.42; if (tl < t0) return; pill(g, 200 + (i % 2 ? 24 : 0), 1170 - i * 92, t, 'r', on(tl, t0), 28); });
        [['big shot?', -120, 760], ['irritated?', 110, 690], ['changed?', -60, 640]].forEach(([t, dx, y], i) => { const a = 0.45 * ease.out(seg(tl, 0.6 + i * 0.3, 1.0 + i * 0.3)) * (1 - walk); if (a > 0) text(g, t, 850 + dx, y + 60 + Math.sin(tl * 2 + i) * 8, 48, '#B9BBC4', { font: V.FONT.serif, weight: 'italic 500', alpha: Math.min(1, a * 1.6) }); });
        if (tl > 2.4 && tl < 3.6) { const S = V.figPoint(s, 'H'); pill(g, S[0] - 30, S[1] - 110, 'Maybe.', 'u', on(tl, 2.4), 38); }
      } };
  };

  // ─────────── TELLING PLANS (11–15.5 s) — split: left, the Reactive at a table, "Bro, this year I'm changing everything." — everyone is on
  // their phone, his bubble shrinks to nothing. Right: a garage under one warm light; the Unreadable wraps his hands next to his mechanic
  // best friend (under a car). A calendar flips: 3 MONTHS. He looks sharper.
  V.actions.h_plans = function (tl) {
    const r = V.R({ x: 205, pose: alive(tl < 2.0 ? PO.explain : PO.slump || PO.stand, tl), expr: tl < 2.0 ? 'grin' : 'shame', mouth: 0.4 });
    const a1 = V.X({ x: 390, y: F - 40, s: 0.78, face: -1, pose: alive(PO.phone, tl, 1), tint: 0.3, expr: 'neutral' });
    const a2 = V.X({ x: 20, y: F - 40, s: 0.78, face: 1, pose: alive(PO.phone, tl, 2), tint: 0.3, expr: 'neutral' });
    const FLIP = 2.6, sharp = ease.out(seg(tl, FLIP, FLIP + 0.5));
    const s = V.St({ x: 760, face: -1, jacked: sharp > 0.5, pose: alive(tl < FLIP ? PO.glove || PO.stand : sG, tl, 1), expr: tl < FLIP ? 'focus' : 'assured', beamWarm: 0.9 });
    const mech = V.X({ x: 960, y: F - 10, s: 0.9, face: -1, pose: alive(PO.bend || PO.stand, tl, 3), tint: 0.2, expr: 'neutral' });
    return { figs: [a2, r, a1, s, mech],
      back(g) {
        g.save(); g.fillStyle = 'rgba(255,200,130,0.08)'; g.fillRect(540, 0, 700, F); g.strokeStyle = '#4a4d5a'; g.lineWidth = 6; g.beginPath(); g.moveTo(540, 600); g.lineTo(540, F); g.stroke();   // the split
        g.fillStyle = '#3a3c46'; g.fillRect(880, 540, 140, 10); glow(g, 950, 560, 300, 'rgba(255,190,110,0.22)');   // the garage lamp
        g.fillStyle = '#ffd08a'; g.fillRect(930, 548, 40, 8);
        g.fillStyle = '#26272e'; V.roundRect(g, 900, F - 120, 260, 80, 20); g.fill(); g.beginPath(); g.moveTo(940, F - 120); g.lineTo(980, F - 170); g.lineTo(1100, F - 170); g.lineTo(1140, F - 120); g.fill();
        for (const x of [950, 1110]) { g.fillStyle = '#111217'; g.beginPath(); g.arc(x, F - 40, 34, 0, 6.283); g.fill(); }
        g.fillStyle = '#1d1e24'; g.fillRect(40, F - 230, 360, 16); g.fillStyle = '#2a2c35'; g.fillRect(60, F - 214, 12, 214); g.fillRect(368, F - 214, 12, 214);   // the table
        g.restore(); },
      front(g) {
        const RH = V.figPoint(r, 'H'), shrink = 1 - ease.inOut(seg(tl, 1.0, 2.2));
        pill(g, 290, RH[1] - 130, "This year I change everything.", 'r', on(tl, 0.1) * Math.max(0.0001, shrink), 26);
        const k = on(tl, 0.6, 0.2); if (k > 0) { g.save(); g.translate(720, 760); g.scale(k, k); g.fillStyle = '#ecebe6'; V.roundRect(g, -80, -80, 160, 170, 12); g.fill();
          g.fillStyle = RED; V.roundRect(g, -80, -80, 160, 44, 12); g.fill(); g.fillRect(-80, -50, 160, 14);
          text(g, tl < FLIP ? 'DAY 1' : '3 MONTHS', 0, -58, tl < FLIP ? 22 : 18, '#fff', { ls: '3px' }); text(g, tl < FLIP ? '1' : '90', 0, 22, 62, '#121318');
          const fl = seg(tl, FLIP - 0.15, FLIP); if (fl > 0 && fl < 1) { g.globalAlpha = 1 - fl; g.translate(0, -36); g.scale(1, 1 - fl); g.fillStyle = '#d8d9de'; g.fillRect(-80, 0, 160, 120); }
          g.restore(); }
      } };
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
        if (tl > 0.35 && tl < 2.2) V.drawText(g, { top: '', headline: 'We all breathe and bleed the same.', red: 'bleed' }, tl - 0.35, true);
        if (tl > 1.9) V.drawText(g, { top: '', headline: 'So what makes you different?', red: 'different?' }, tl - 1.9, true);
        g.restore();
        // the CTA answers the question: find out what makes YOU different
        text(g, 'Find out in 2 minutes. Free quiz in bio.', 540, 1520, 46, '#F1EFEA', { font: V.FONT.serif, weight: 'italic 600', alpha: ease.out(seg(tl, 2.5, 2.85)) });
        text(g, 'The full method: How to Become Unreadable.', 540, 1590, 34, '#B9BBC4', { font: V.FONT.serif, weight: 'italic 500', alpha: ease.out(seg(tl, 3.0, 3.35)) });
        text(g, '@GESHV1', 540, 1660, 24, '#8b8b90', { ls: '9px', alpha: ease.out(seg(tl, 3.3, 3.6)) });
      } };
  };
})();
