/* FRONT-FACING NARRATOR RIG — looks and talks straight into the camera.
   Same look as the side rig (capsule limbs, palettes, black spiky hair), drawn frontal.
   f = { x, y, s, gesture: {name or blended targets}, mouth 0..1, brow 0..1, blink 0..1 (1 open), look [dx, dy],
         point 0..1 (finger toward the lens), lean 0..1 (closer: scale up), nod (head offset), sway }
   Hand targets are in rig units (feet at y=0, head ≈ -112). L = screen-left hand, R = screen-right hand. */
(function () {
  const V = window.V;
  const { add, sub, mul, len, clamp } = V;
  const OL = '#16171c';

  V.FRONT = {
    idle: { L: [-18, -39], R: [18, -39] },
    explain: { L: [-17, -80], R: [18, -78] },
    palms: { L: [-36, -76], R: [36, -76] },
    chest: { L: [-18, -39], R: [3, -80] },
    shrug: { L: [-32, -86], R: [32, -86], up: 3 },
    present: { L: [-18, -39], R: [46, -94] },
    point: { L: [-18, -39], R: [12, -80] },         // with f.point = 1: finger at the lens (chest height, face stays clear)
    wave: { L: [-18, -39], R: [34, -120] },
    count: { L: [-14, -84], R: [16, -86] },
    cuff: { L: [-6, -70], R: [-2, -72] },          // adjusting a sleeve: composed, unhurried
    steeple: { L: [-5, -78], R: [5, -78] },         // fingertips together at the chest
    shh: { L: [-18, -39], R: [1, -93] },            // index finger to the lips (use f.finger = 1)
    temple: { L: [-18, -39], R: [16, -110] },       // finger to the temple: 'think'
    chin: { L: [-6, -66], R: [3, -92] },            // hand at the chin, other arm across: weighing you up
    hips: { L: [-24, -57], R: [24, -57] },          // hands on hips: settled, unbothered
    fold: { L: [13, -73], R: [-13, -71] },          // arms folded
    hold: { L: [-18, -39], R: [24, -72] },          // forearm out, palm up: holding something toward you
    lowPalm: { L: [-30, -60], R: [30, -60] },       // calm-down: palms low and open
    one: { L: [-18, -39], R: [23, -93] },            // index finger up beside the chest: 'one' / 'first' (use f.finger = 1)
    chop: { L: [-18, -39], R: [17, -68] },           // flat hand cutting forward: measured emphasis
  };
  // keys = [[t, name], ...]. Human timing: each change eases in with a small overshoot and settles (0.42 s);
  // the screen-left hand follows a beat later (secondary motion) instead of moving in lockstep.
  const settle = (u) => { u = V.clamp(u); return 1 - Math.pow(1 - u, 3) + 0.07 * Math.sin(u * Math.PI) * (1 - u); };
  V.frontGesture = function (t, keys) {
    const get = (k) => V.FRONT[k];
    const at = (tt) => { let j = 0; for (let i = 0; i < keys.length; i++) if (tt >= keys[i][0]) j = i; return j; };
    const blend = (tt, side) => {
      const j = at(tt), a = get(keys[Math.max(0, j - 1)][1]), b = get(keys[j][1]);
      const u = j === 0 ? 1 : settle((tt - keys[j][0]) / 0.42);
      return [V.lerp(a[side][0], b[side][0], u), V.lerp(a[side][1], b[side][1], u), V.lerp(a.up || 0, b.up || 0, u)];
    };
    const R = blend(t, 'R'), L = blend(t - 0.08, 'L');
    return { L: [L[0], L[1]], R: [R[0], R[1]], up: (R[2] + L[2]) / 2 };
  };

  function ik(A, T, l1, l2, pref) {
    const d = sub(T, A), dist = len(d) || 0.001, u = mul(d, 1 / dist);
    const dc = clamp(dist, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.05);
    const Tc = add(A, mul(u, dc));
    const a = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const base = add(A, mul(u, a)), n = [-u[1], u[0]];
    const m1 = add(base, mul(n, h)), m2 = add(base, mul(n, -h));
    return [(m1[0] - base[0]) * pref[0] + (m1[1] - base[1]) * pref[1] >= 0 ? m1 : m2, Tc];
  }
  function line(g, a, b, col, w, alpha = 1) { g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.globalAlpha = 1; }
  function capsule(g, a, b, w, pal) {
    g.lineCap = 'round';
    line(g, a, b, OL, w + 3.2); line(g, a, b, pal[0], w);
    const d = sub(b, a), L = len(d) || 1, u = mul(d, 1 / L), n = [-u[1], u[0]];
    const k = clamp((n[0] * -0.8 + n[1] * -0.6) * 2.5, -1, 1);
    const a2 = add(a, mul(u, L * 0.12)), b2 = sub(b, mul(u, L * 0.12));
    line(g, add(a2, mul(n, -k * w * 0.26)), add(b2, mul(n, -k * w * 0.26)), pal[1], w * 0.42, 0.5);
    line(g, add(a2, mul(n, k * w * 0.27)), add(b2, mul(n, k * w * 0.27)), pal[2], w * 0.3, 0.8);
  }
  const circle = (g, c, r, fill, ol = OL, lw = 1.6) => { g.beginPath(); g.arc(c[0], c[1], r, 0, 6.283); g.fillStyle = fill; g.fill(); if (ol) { g.strokeStyle = ol; g.lineWidth = lw; g.stroke(); } };

  V.frontGeom = function (f) {
    const gs = f.gesture || V.FRONT.idle, up = gs.up || 0, sw = f.sway || 0, br = f.breath || 0, t = f.t || 0;
    const p = f.point || 0;
    // weight shift: pelvis over the standing leg, chest counter-shifts, hip line tilts, head trails the chest
    const P = [sw, -54 + Math.abs(sw) * 0.12], C = [-sw * 0.35 + p * 1.2, -88 - br * 0.8 - up * 0.4];
    const G = { C, P };
    const sh = f.jacked ? 20 : 14, shUp = br * 0.35 + up;
    G.sL = [C[0] - sh, C[1] + 2 - shUp + sw * 0.08]; G.sR = [C[0] + sh, C[1] + 2 - shUp - sw * 0.08 - p * 1.2];
    G.hipL = [P[0] - 8, P[1] + 4 - sw * 0.15]; G.hipR = [P[0] + 8, P[1] + 4 + sw * 0.15];
    G.H = [C[0] * 0.8 + (f.headX || 0) + Math.sin(t * 0.9 - 0.6) * 0.5, C[1] - 23 + (f.nod || 0) - up * 0.3 + p * 0.6];
    // the free leg's knee softens as weight moves off it
    [G.kL, G.fL] = ik(G.hipL, [-12, -4], 24, 22.7, [-1, Math.max(0, -sw) * 0.4]);
    [G.kR, G.fR] = ik(G.hipR, [12, -4], 24, 22.7, [1, Math.max(0, sw) * 0.4]);
    // hands never freeze: small drift
    const drift = (k) => [Math.sin(t * 1.25 + k) * 0.7, Math.cos(t * 1.6 + k * 2) * 0.6];
    const dL = drift(0), dR = drift(1.7);
    let R = [gs.R[0] + dR[0] * (1 - p), gs.R[1] + dR[1] * (1 - p)];
    if (p > 0) R = [V.lerp(R[0], 12, p) + Math.sin(t * 7) * 0.15 * p, V.lerp(R[1], -80, p)];
    const L = [gs.L[0] + dL[0], gs.L[1] + dL[1]];
    [G.eL, G.hL] = ik(G.sL, L, 20.5, 28, [-1, 0.6]);
    [G.eR, G.hR] = ik(G.sR, R, 20.5 - p * 6, 28 - p * 16, [1, 0.6]);   // forearm foreshortens toward the lens
    return G;
  };
  V.frontPoint = function (f, name) {
    const G = V.frontGeom(f), k = V.S * (f.s || 1);
    return [f.x + G[name][0] * k, (f.y == null ? V.FLOOR : f.y) + G[name][1] * k];
  };

  V.drawFront = function (g, f) {
    const pal = V.PAL[f.kind || 'steady'];
    const G = V.frontGeom(f);
    g.save();
    g.translate(f.x, f.y == null ? V.FLOOR : f.y);
    const k = V.S * (f.s || 1);
    g.scale(k * (f.turn == null ? 1 : f.turn), k);   // turn < 1: quick turn toward the camera
    const J = f.jacked ? 1 : 0, aw = 8.5 + J * 5, lw = 12 + J * 3;
    // legs
    for (const [hip, kn, ft, side] of [[G.hipL, G.kL, G.fL, -1], [G.hipR, G.kR, G.fR, 1]]) {
      capsule(g, hip, kn, lw, pal.leg); capsule(g, kn, ft, lw - 1, pal.leg);
      g.beginPath(); g.ellipse(ft[0] + side * 3, ft[1] + 3, 8.5, 4.4, 0, 0, 6.283); g.fillStyle = pal.foot; g.fill(); g.strokeStyle = OL; g.lineWidth = 1.6; g.stroke();
    }
    // torso: V-taper when jacked (wide chest, narrow waist), with traps, pecs and abs
    if (J) {
      const C = G.C, P = G.P;
      g.beginPath();
      g.moveTo(C[0] - 23, C[1] + 1); g.quadraticCurveTo(C[0] - 25, C[1] + 16, P[0] - 12, P[1] - 2); g.lineTo(P[0] - 10, P[1] + 6);
      g.lineTo(P[0] + 10, P[1] + 6); g.lineTo(P[0] + 12, P[1] - 2); g.quadraticCurveTo(C[0] + 25, C[1] + 16, C[0] + 23, C[1] + 1);
      g.quadraticCurveTo(C[0], C[1] - 9, C[0] - 23, C[1] + 1); g.closePath();
      g.fillStyle = pal.torso[0]; g.fill(); g.strokeStyle = OL; g.lineWidth = 1.8; g.stroke();
      g.strokeStyle = pal.torso[1]; g.lineWidth = 1.2; g.globalAlpha = 0.8;
      g.beginPath(); g.moveTo(C[0] - 16, C[1] + 12); g.quadraticCurveTo(C[0] - 7, C[1] + 16, C[0], C[1] + 12); g.quadraticCurveTo(C[0] + 7, C[1] + 16, C[0] + 16, C[1] + 12); g.stroke();
      g.beginPath(); g.moveTo(C[0], C[1] + 13); g.lineTo(P[0], P[1] + 2); g.stroke();
      for (const y of [C[1] + 21, C[1] + 27, C[1] + 33]) { g.beginPath(); g.moveTo(C[0] - 5, y); g.lineTo(C[0] + 5, y); g.stroke(); }
      g.globalAlpha = 1;
      // traps / neck
      g.beginPath(); g.moveTo(C[0] - 18, C[1] + 1); g.quadraticCurveTo(C[0] - 8, C[1] - 7, C[0] - 5, C[1] - 12); g.lineTo(C[0] + 5, C[1] - 12); g.quadraticCurveTo(C[0] + 8, C[1] - 7, C[0] + 18, C[1] + 1); g.closePath();
      g.fillStyle = pal.torso[0]; g.fill(); g.strokeStyle = OL; g.lineWidth = 1.4; g.stroke();
    } else capsule(g, G.C, G.P, 27, pal.torso);
    const p = f.point || 0;
    // left arm (always behind nothing)
    if (J) circle(g, G.sL, 8.5, pal.arm[0]);
    capsule(g, G.sL, G.eL, aw, pal.arm); capsule(g, G.eL, G.hL, aw - J * 1.5, pal.arm); circle(g, G.hL, 5.8 + J, pal.fist);
    // head
    drawHead(g, G, f, pal);
    // right arm: when pointing, the hand comes toward the lens (bigger, finger out)
    if (J) circle(g, G.sR, 8.5, pal.arm[0]);
    capsule(g, G.sR, G.eR, aw + p * 2, pal.arm);
    capsule(g, G.eR, G.hR, aw - J * 1.5 + p * 4, pal.arm);
    if (p > 0.05) {
      const r = 5.8 + p * 6.5;
      circle(g, G.hR, r, pal.fist);
      // index finger pointing at the viewer: a fingertip disc with nail, in front of the fist
      const tip = [G.hR[0] - p * 1.5, G.hR[1] - p * 3];
      circle(g, tip, 2.6 + p * 3.6, '#ffffff');
      g.globalAlpha = 0.35; circle(g, [tip[0], tip[1] + 0.8], 1.3 + p * 1.6, '#c9cbd3', null); g.globalAlpha = 1;
      g.strokeStyle = OL; g.lineWidth = 1.1; g.beginPath(); g.arc(G.hR[0] + r * 0.25, G.hR[1] + r * 0.15, r * 0.55, 0.3, 2.2); g.stroke();   // curled fingers
    } else {
      const fg = f.finger || 0;
      if (fg > 0.05) {   // index finger (on the thumb side of the fist, slightly angled in) + a small thumb tucked across
        const b0 = [G.hR[0] - 2.2, G.hR[1] - 2], tip = [b0[0] - 1.6 * fg, b0[1] - 2 - 6.8 * fg]; g.lineCap = 'round'; line(g, b0, tip, OL, 5.6); line(g, b0, tip, '#ffffff', 3.4);
        circle(g, G.hR, 5.8 + J, pal.fist); g.strokeStyle = OL; g.lineWidth = 1.2; g.beginPath(); g.moveTo(G.hR[0] - 4, G.hR[1] + 1); g.quadraticCurveTo(G.hR[0], G.hR[1] + 3, G.hR[0] + 3, G.hR[1] - 0.5); g.stroke(); g.restore(); return;
      }
      circle(g, G.hR, 5.8 + J, pal.fist);
    }
    g.restore();
  };

  function drawHead(g, G, f, pal) {
    const H = G.H;
    g.save(); g.translate(H[0], H[1]); g.rotate(f.headTilt || 0);
    circle(g, [0, 0], 14.5, pal.head);
    g.globalAlpha = 0.5; circle(g, [-5, -5], 5, '#fff', null); g.globalAlpha = 1;
    if (pal.extra === 'hair' && (f.hair || (f.kind === 'steady' && V.ep && V.ep.steadyHair)) === 'buzz') {   // buzz cut, frontal (matches the side rig)
      g.save(); g.beginPath(); g.arc(0, 0, 14.5, 0, 6.283); g.clip();
      g.beginPath(); g.moveTo(-16, 2); g.lineTo(-16, -17); g.lineTo(16, -17); g.lineTo(16, 2); g.lineTo(12.6, 2); g.lineTo(12.6, -4.5);
      g.quadraticCurveTo(6, -6.8, 0, -6.9); g.quadraticCurveTo(-6, -6.8, -12.6, -4.5); g.lineTo(-12.6, 2); g.closePath();
      g.fillStyle = '#17181d'; g.fill();
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.ellipse(-4, -12, 6, 2, -0.15, 0, 6.283); g.fill(); g.restore();
      g.beginPath(); g.arc(0, 0, 14.5, Math.PI * 1.05, Math.PI * 1.95); g.strokeStyle = OL; g.lineWidth = 1.6; g.stroke();
    } else if (pal.extra === 'hair') { // spiky hair, frontal
      g.beginPath(); g.moveTo(-14.5, -1);
      g.quadraticCurveTo(-16, -12, -9, -15); g.lineTo(-7, -10); g.lineTo(-4, -17.5); g.lineTo(-1, -11); g.lineTo(3, -17.5); g.lineTo(5, -11); g.lineTo(10, -15.5);
      g.quadraticCurveTo(16, -11, 14.5, -1); g.quadraticCurveTo(10, -9, 3, -8.5); g.quadraticCurveTo(-6, -9, -14.5, -1); g.closePath();
      g.fillStyle = '#17181d'; g.fill(); g.strokeStyle = OL; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke();
    } else if (pal.extra === 'cap') {
      g.beginPath(); g.moveTo(-15, -2); g.quadraticCurveTo(-14, -18, 0, -18); g.quadraticCurveTo(14, -18, 15, -2); g.closePath(); g.fillStyle = '#d42a3c'; g.fill(); g.strokeStyle = OL; g.lineWidth = 1.6; g.stroke();
      g.beginPath(); g.ellipse(0, -1.5, 15, 3.4, 0, 0, 6.283); g.fillStyle = '#c22233'; g.fill(); g.stroke();
    }
    // face — looking into the lens
    const ink = '#101116', lx = (f.look ? f.look[0] : 0) * 1.4, ly = (f.look ? f.look[1] : 0) * 1;
    const blink = f.blink == null ? 1 : f.blink, br = f.brow || 0;
    g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round';
    const turn = f.yaw || 0, narrow = f.narrow || 0;
    for (const sx of [-1, 1]) {
      g.save(); g.translate(sx * 5.2 * (1 - Math.abs(turn) * 0.12) + lx + turn * 2.4, 2 + ly); g.scale(1, blink * (1 - 0.42 * narrow));
      g.beginPath(); g.ellipse(0, 0, 1.9, 2.3, 0, 0, 6.283); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(-0.6, -0.8, 0.6, 0, 6.283); g.fill();
      g.restore(); g.fillStyle = ink;
      if (narrow > 0.05) { g.lineWidth = 1.3; g.beginPath(); g.moveTo(sx * 5.2 + turn * 2.4 - 2.6, 0.4 - narrow * 0.6); g.lineTo(sx * 5.2 + turn * 2.4 + 2.6, 0.4 - narrow * 0.6); g.stroke(); }
      const one = f.browUp === sx ? 1.8 : 0;
      // brows: raise with emphasis, slight inner tilt when serious
      if (f.firm) { // serious but composed: straight, slightly lowered brows
        g.lineWidth = 1.8; g.beginPath(); g.moveTo(sx * 2.4 + turn * 2, -2.9 - br * 0.8 - one); g.lineTo(sx * 7.8 + turn * 2, -3.3 - br * 0.8 - one * 1.3); g.stroke();
      } else if (f.calm) { // composed: level brows, inner ends slightly raised (open, confident, not hostile)
        g.lineWidth = 1.6; g.beginPath(); g.moveTo(sx * 2.6 + turn * 2, -3.7 - br * 1.5 - one); g.quadraticCurveTo(sx * 5.2 + turn * 2, -4.4 - br * 1.5 - one * 1.4, sx * 7.8 + turn * 2, -3.4 - br * 1.1 - one); g.stroke();
      } else { g.lineWidth = f.serious ? 1.9 : 1.5; g.beginPath(); g.moveTo(sx * 2.6, -2.6 - br * 1.2 + (f.serious ? 1.6 : 0)); g.lineTo(sx * 7.8, -3.6 - br * 1.6 - (f.serious ? 0.6 : 0)); g.stroke(); }
    }
    const m = f.mouth || 0;
    const mx = (f.yaw || 0) * 1.8, wide = f.mouthW == null ? 1 : f.mouthW;
    if (m > 0.05) { g.beginPath(); g.ellipse(mx, 8.6, (3 + m * 0.6) * wide, 0.7 + m * (f.calm ? 1.8 : 2.8), (f.smirk || 0) * -0.12, 0, 6.283); g.fillStyle = '#3a0d14'; g.fill(); g.lineWidth = 1.1; g.stroke(); }
    else if (f.smirk) { const k = f.smirk; g.lineWidth = 1.4; g.beginPath(); g.moveTo(mx - 3.4, 8.5); g.quadraticCurveTo(mx + 0.6, 9.2 + k * 0.4, mx + 3.8, 8.3 - k * 1.9); g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(mx + 3.5, 8.6 - k * 1.8); g.lineTo(mx + 4.3, 7.4 - k * 2); g.stroke(); }
    else if (f.smile) { g.lineWidth = 1.4; g.beginPath(); g.moveTo(-3.6, 7.6); g.quadraticCurveTo(0, 10.2, 3.6, 7.6); g.stroke(); }
    else { g.lineWidth = 1.4; g.beginPath(); g.moveTo(-3, 8.4); g.lineTo(3, 8.4); g.stroke(); }
    g.restore();
  }

  // Life: blinks, breathing, weight shift, speech nods + emphasis (red words) brow lifts
  V.narratorLife = function (t) {
    const ep = V.ep, ws = V.narrationWords(ep);
    const mouth = V.speaking(t);
    let emph = 0;
    for (const w of ws) if (w.red && t >= w.t - 0.05 && t < w.t + 0.6) emph = Math.max(emph, Math.sin(V.clamp((t - w.t + 0.05) / 0.65) * Math.PI));
    const blink = ((t + 0.7) % 3.1) < 0.11 ? 0.12 : 1;
    return {
      t, mouth, blink, brow: 0.2 + 0.55 * emph, calm: true, smile: mouth === 0,
      look: [V.hash(Math.floor((t + 0.3) / 1.35), 21) * 0.35, V.hash(Math.floor((t + 0.3) / 1.35), 22) * 0.15],
      mouthW: 0.85 + 0.3 * Math.abs(Math.sin(t * 5.3)),
      nod: mouth * 0.5 + emph * 1.1 + Math.sin(t * 2.1) * 0.3,
      breath: 0.8 + 0.8 * Math.sin(t * 2.4),
      sway: Math.sin(t * 0.9) * 1.6,
      headTilt: Math.sin(t * 1.3) * 0.035 + emph * 0.05,
    };
  };
})();
