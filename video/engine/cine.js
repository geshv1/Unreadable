/* CINE RIG — the upgraded, "blockbuster" stickman: clothed, cel-shaded, lit, with an acting face.
   Units: feet at y=0, head centre ≈ -152; k = 4 * s px per unit. Front/three-quarter view (yaw -1..1 turns body + face).
   f = { x, y, s, yaw, lean, tilt (head), nod, breath,
         hands: { L: [x,y], R: [x,y] } (rig units, body space), elbows: { L: [bx,by], R: [...] } (bend hint),
         face: { browL, browR (raise -1..1), browAng (anger +), lidL, lidR (0 open → 1 shut), lower (squint 0..1),
                 look: [x,y], mouth: { open 0..1, smile -1..1, width 0..1.4, smirk -1..1 (side), teeth 0..1 } },
         outfit: { skin, jacket, jacket2, shirt, tie, pants, shoe, hair: 'spiky'|'cap'|'slick'|null, cap },
         light: { key: [dx,dy] (direction light comes FROM), keyCol, keyAmt, rim: [dx,dy], rimCol, rimAmt, warm: {x,y,col,amt} },
         legs: false (hidden behind furniture), seated: 0..1 } */
(function () {
  const V = window.V;
  const OL = '#121318';
  const { add, sub, mul, len, clamp } = V;
  function ik(A, T, l1, l2, pref) {
    const d = sub(T, A), dist = len(d) || 0.001, u = mul(d, 1 / dist);
    const dc = clamp(dist, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.05);
    const a = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const base = add(A, mul(u, a)), n = [-u[1], u[0]], m1 = add(base, mul(n, h)), m2 = add(base, mul(n, -h));
    return [(m1[0] - base[0]) * pref[0] + (m1[1] - base[1]) * pref[1] >= 0 ? m1 : m2, add(A, mul(u, dc))];
  }
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = (c) => Math.round(clamp(k < 0 ? c * (1 + k) : c + (255 - c) * k, 0, 255)); return `rgb(${f(r)},${f(g)},${f(b)})`; };

  V.CINE_OUTFITS = {
    narrator: { skin: '#f2efe9', jacket: '#1d1f26', jacket2: '#14151b', shirt: '#e9e6df', tie: null, pants: '#191a20', shoe: '#2a2b31', hair: 'spiky', hairCol: '#141418' },
    reactive: { skin: '#f2efe9', jacket: '#6e717b', jacket2: '#53565f', shirt: '#9a9da6', tie: null, pants: '#3c3e46', shoe: '#e9e9ec', hair: 'cap', cap: '#c8262f', hoodie: true },
    steady: { skin: '#f2efe9', jacket: '#e8e9ec', jacket2: '#c4c6cc', shirt: '#ffffff', tie: '#1d1f26', pants: '#2a2c34', shoe: '#101014', hair: 'spiky', hairCol: '#141418' },
    boss: { skin: '#cfccc6', jacket: '#2b2433', jacket2: '#1f1a25', shirt: '#d9d6d0', tie: '#6b1520', pants: '#1f1a25', shoe: '#0c0c0f', hair: 'slick', hairCol: '#2a2a30' },
    extra: { skin: '#9a9ca4', jacket: '#34363e', jacket2: '#2a2c33', shirt: '#7a7c84', tie: null, pants: '#2a2c33', shoe: '#1a1b20', hair: null },
  };

  V.cineGeom = function (f) {
    const yaw = f.yaw || 0, br = f.breath || 0, lean = f.lean || 0, sx = 1 - 0.22 * Math.abs(yaw);
    const G = {};
    G.P = [lean * 3, -70 - br * 0.3];
    G.C = [lean * 8, -121 - br * 0.9];
    G.N = [G.C[0] + yaw * 2, -128 - br * 0.9];
    G.H = [G.C[0] + yaw * 4 + (f.headX || 0), -152 - br * 0.9 + (f.nod || 0)];
    const sw = 21 * sx;
    G.sL = [G.C[0] - sw + yaw * 3, G.C[1] - br * 0.3]; G.sR = [G.C[0] + sw + yaw * 3, G.C[1] - br * 0.3];
    G.hipL = [G.P[0] - 8 * sx, G.P[1]]; G.hipR = [G.P[0] + 8 * sx, G.P[1]];
    const hands = f.hands || { L: [-22, -76], R: [22, -76] }, el = f.elbows || { L: [-1, 0.4], R: [1, 0.4] };
    [G.eL, G.hL] = ik(G.sL, hands.L, 27, 26, el.L); [G.eR, G.hR] = ik(G.sR, hands.R, 27, 26, el.R);
    const feet = f.feet || { L: [-11, 0], R: [11, 0] };
    [G.kL, G.fL] = ik(G.hipL, feet.L, 36, 35, [-0.2, -1]); [G.kR, G.fR] = ik(G.hipR, feet.R, 36, 35, [0.2, -1]);
    return G;
  };

  V.cinePoint = function (f, name) { const G = V.cineGeom(f), k = 4 * (f.s || 1); return [f.x + G[name][0] * k, (f.y == null ? V.FLOOR : f.y) + G[name][1] * k]; };

  function limb(g, pts, w0, w1, col, col2, lightX) {
    // two capsules with round joints: dark outline pass, colour pass, then a shaded far-side stroke and a soft lit edge
    g.lineCap = 'round'; g.lineJoin = 'round';
    const segs = [[pts[0], pts[1], w0], [pts[1], pts[2], w1]];
    for (const [a, b, w] of segs) { g.strokeStyle = OL; g.lineWidth = w + 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    for (const [a, b, w] of segs) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    for (const [a, b, w] of segs) { const d = sub(b, a), l = len(d) || 1, n = [-d[1] / l, d[0] / l], side = (n[0] * lightX) > 0 ? 1 : -1;
      g.globalAlpha = 0.6; g.strokeStyle = col2; g.lineWidth = w * 0.38; g.beginPath(); g.moveTo(a[0] + n[0] * side * w * 0.28, a[1] + n[1] * side * w * 0.28); g.lineTo(b[0] + n[0] * side * w * 0.28, b[1] + n[1] * side * w * 0.28); g.stroke();
      g.globalAlpha = 0.12; g.strokeStyle = '#ffffff'; g.lineWidth = w * 0.16; g.beginPath(); g.moveTo(a[0] - n[0] * side * w * 0.3, a[1] - n[1] * side * w * 0.3); g.lineTo(b[0] - n[0] * side * w * 0.3, b[1] - n[1] * side * w * 0.3); g.stroke(); g.globalAlpha = 1; }
  }
  function hand(g, p, dir, col, r = 6.2, finger = 0) {
    g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(dir[1], dir[0]) - Math.PI / 2);
    g.fillStyle = col; g.strokeStyle = OL; g.lineWidth = 1.5;
    if (finger > 0) { g.lineCap = 'round'; g.strokeStyle = OL; g.lineWidth = 4.6; g.beginPath(); g.moveTo(-1, r * 0.6); g.lineTo(-1, r * 0.6 + 8 * finger); g.stroke(); g.strokeStyle = col; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = OL; g.lineWidth = 1.5; }
    g.beginPath(); g.ellipse(0, r * 0.25, r * 0.95, r * 1.1, 0, 0, 6.283); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(r * 0.85, -r * 0.1, r * 0.35, r * 0.6, -0.5, 0, 6.283); g.fill(); g.stroke();   // thumb
    g.restore();
  }

  function face(g, f, o, H, yaw) {
    const F = f.face || {}, m = F.mouth || {}, look = F.look || [0, 0];
    const ex = 9.4 * (1 - 0.18 * Math.abs(yaw)), ey = -1, fx = yaw * 8;
    for (const side of [-1, 1]) {
      const cx = H[0] + fx + side * ex + (side === Math.sign(yaw) ? yaw * 1.2 : 0), cy = H[1] + ey;
      const w = 6.6 * (side === -Math.sign(yaw) ? 1 - 0.25 * Math.abs(yaw) : 1), h = 5.8;
      const lid = side < 0 ? (F.lidL ?? F.lid ?? 0.1) : (F.lidR ?? F.lid ?? 0.1), lower = F.lower || 0;
      // sclera
      g.save(); g.beginPath(); g.ellipse(cx, cy, w, h, 0, 0, 6.283); g.fillStyle = '#fbfaf7'; g.fill(); g.clip();
      // iris + pupil + catchlight
      const ix = cx + look[0] * w * 0.45, iy = cy + look[1] * h * 0.35;
      g.fillStyle = '#4a3a30'; g.beginPath(); g.arc(ix, iy, 3.9, 0, 6.283); g.fill(); g.fillStyle = '#2a201b'; g.beginPath(); g.arc(ix, iy + 0.8, 3.0, 0, 6.283); g.fill();
      g.fillStyle = '#0c0b0b'; g.beginPath(); g.arc(ix, iy, 1.9, 0, 6.283); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ix - 1.3, iy - 1.5, 1.05, 0, 6.283); g.fill(); g.globalAlpha = 0.6; g.beginPath(); g.arc(ix + 1.3, iy + 1.2, 0.45, 0, 6.283); g.fill(); g.globalAlpha = 1;
      // lids (skin) close from above / squint from below
      g.fillStyle = o.skin; g.beginPath(); g.rect(cx - w - 1, cy - h - 1, 2 * w + 2, (2 * h + 2) * lid); g.fill();
      if (lower > 0) { g.beginPath(); g.rect(cx - w - 1, cy + h + 1 - (2 * h + 2) * lower * 0.45, 2 * w + 2, 2 * h); g.fill(); }
      g.restore();
      // lid line (thick upper lash line follows the lid), outer eye contour
      const ly = cy - h + 2 * h * lid;
      g.strokeStyle = OL; g.lineCap = 'round'; g.lineWidth = 2.1; g.beginPath(); g.moveTo(cx - w, Math.min(ly + 0.6, cy + h * 0.6)); g.quadraticCurveTo(cx, ly - (1 - lid) * 2.2, cx + w, Math.min(ly + 0.6, cy + h * 0.6)); g.stroke();
      g.lineWidth = 0.9; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(cx, cy, w, h, 0, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); g.globalAlpha = 1;
      // brows: tapered, angle = anger (inner end down), raise per side
      const raise = side < 0 ? (F.browL ?? F.brow ?? 0) : (F.browR ?? F.brow ?? 0), ang = F.browAng || 0;
      const by = cy - 9.6 - raise * 3.6, inner = [cx - side * w * 0.9, by + ang * 2.6 - raise * 0.6], outer = [cx + side * w * 1.15, by - ang * 0.8 + 0.6];
      g.fillStyle = (o.hairCol || '#18181c'); g.beginPath(); g.moveTo(inner[0], inner[1] - 1.5); g.quadraticCurveTo((inner[0] + outer[0]) / 2, Math.min(inner[1], outer[1]) - 2.2 - raise, outer[0], outer[1] - 0.4); g.quadraticCurveTo((inner[0] + outer[0]) / 2, Math.min(inner[1], outer[1]) - 0.2 - raise * 0.6, inner[0], inner[1] + 1.2); g.closePath(); g.fill();
    }
    // nose
    g.strokeStyle = 'rgba(18,19,24,0.55)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(H[0] + fx + yaw * 3 + 0.5, H[1] + 2); g.quadraticCurveTo(H[0] + fx + yaw * 5 + 2.2, H[1] + 6.2, H[0] + fx + yaw * 2 - 0.8, H[1] + 7); g.stroke();
    // mouth
    const mx = H[0] + fx * 1.05, my = H[1] + 13.5, open = m.open || 0, sm = m.smile || 0, mw = 6.8 * (m.width ?? 1) * (1 - 0.15 * Math.abs(yaw)), sk = m.smirk || 0;
    const lY = my - sm * 2.2 - sk * 2.6, rY = my - sm * 2.2 + sk * 2.6 * -1 + (sk < 0 ? 0 : 0);
    const left = [mx - mw, my - sm * 2.2 - Math.max(0, -sk) * 2.8], right = [mx + mw, my - sm * 2.2 - Math.max(0, sk) * 2.8];
    if (open > 0.05) {
      const oh = 1.8 + open * 9.5;
      g.beginPath(); g.moveTo(left[0], left[1]); g.quadraticCurveTo(mx, my - 1 - sm * 0.5, right[0], right[1]); g.quadraticCurveTo(mx, my + oh + sm * 1.5, left[0], left[1]); g.closePath();
      g.fillStyle = '#3b0e14'; g.fill(); g.save(); g.clip();
      if ((m.teeth ?? 0.6) > 0) { g.fillStyle = '#f4f2ec'; g.fillRect(mx - mw - 2, my - 3, 2 * mw + 4, 2.4 + (m.teeth ?? 0.6) * 1.4); }
      g.fillStyle = '#b4434f'; g.beginPath(); g.ellipse(mx + sk, my + oh * 0.9, mw * 0.7, oh * 0.45, 0, 0, 6.283); g.fill();
      g.restore(); g.strokeStyle = OL; g.lineWidth = 1.5; g.stroke();
    } else {
      g.strokeStyle = OL; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(left[0], left[1]); g.quadraticCurveTo(mx, my + sm * 2.6, right[0], right[1]); g.stroke();
      if (Math.abs(sk) > 0.2) { const c = sk > 0 ? right : left; g.lineWidth = 1.1; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] + Math.sign(sk) * 1.6, c[1] - 1.6); g.stroke(); }
    }
  }

  function headShape(g, H, rx, ry) { g.beginPath(); g.moveTo(H[0], H[1] - ry); g.bezierCurveTo(H[0] + rx * 0.56, H[1] - ry, H[0] + rx, H[1] - ry * 0.56, H[0] + rx, H[1] - ry * 0.02); g.bezierCurveTo(H[0] + rx, H[1] + ry * 0.62, H[0] + rx * 0.5, H[1] + ry * 1.02, H[0], H[1] + ry * 1.04); g.bezierCurveTo(H[0] - rx * 0.5, H[1] + ry * 1.02, H[0] - rx, H[1] + ry * 0.62, H[0] - rx, H[1] - ry * 0.02); g.bezierCurveTo(H[0] - rx, H[1] - ry * 0.56, H[0] - rx * 0.56, H[1] - ry, H[0], H[1] - ry); g.closePath(); }

  V.drawCine = function (g, f) {
    const o = Object.assign({}, V.CINE_OUTFITS[f.outfit] || V.CINE_OUTFITS.extra, f.outfitOverride || {});
    const Lt = Object.assign({ key: [-0.7, -0.7], keyAmt: 0.45, rim: [0.9, -0.3], rimCol: '#9fb4ff', rimAmt: 0.6 }, f.light || {});
    const G = V.cineGeom(f), yaw = f.yaw || 0, k = 4 * (f.s || 1);
    g.save(); g.translate(f.x, f.y == null ? V.FLOOR : f.y); g.scale(k, k); if (f.alpha != null) g.globalAlpha = f.alpha;
    const lx = Lt.key[0];
    // legs + shoes
    if (f.legs !== false) {
      for (const [hip, kn, ft] of [[G.hipL, G.kL, G.fL], [G.hipR, G.kR, G.fR]]) {
        limb(g, [hip, kn, ft], 11, 9, o.pants, shade(o.pants, -0.45), lx);
        g.fillStyle = o.shoe; g.strokeStyle = OL; g.lineWidth = 1.5; g.beginPath(); g.ellipse(ft[0] + (ft[0] < 0 ? -2 : 2), ft[1] - 1, 8, 4, 0, 0, 6.283); g.fill(); g.stroke();
      }
    }
    // back arm (the one turned away) first
    const backSide = yaw >= 0 ? 'L' : 'R', frontSide = backSide === 'L' ? 'R' : 'L';
    const arm = (s) => { const S = G['s' + s], E = G['e' + s], Hh = G['h' + s]; limb(g, [S, E, Hh], 10.5, 8.5, o.jacket, shade(o.jacket, -0.4), lx);
      g.fillStyle = o.shirt; g.strokeStyle = OL; g.lineWidth = 1.2; const d = sub(Hh, E), l = len(d) || 1, u = mul(d, 1 / l), c = sub(Hh, mul(u, 3)); g.beginPath(); g.ellipse(c[0], c[1], 4.6, 2.2, Math.atan2(u[1], u[0]) + Math.PI / 2, 0, 6.283); g.fill(); g.stroke();
      hand(g, Hh, u, o.skin, 6.2, (f.finger && f.finger[s]) || 0); if (f.holdIn && f.holdIn[s]) f.holdIn[s](g, Hh, u); };
    arm(backSide);
    // torso: jacket with lapels, shirt V, tie
    const C = G.C, P = G.P, sL = G.sL, sR = G.sR, sx = 1 - 0.22 * Math.abs(yaw);
    const wx = 13.5 * sx, hx = 16 * sx, wy = (C[1] + P[1]) / 2 + 6;
    g.beginPath(); g.moveTo(G.N[0] - 6, C[1] - 3);
    g.quadraticCurveTo(sR[0] - 2, sR[1] - 5, sR[0] + 4, sR[1] + 2); g.quadraticCurveTo(sR[0] + 6, sR[1] + 10, sR[0] + 2, sR[1] + 16);
    g.quadraticCurveTo(P[0] + wx + 1, wy, P[0] + wx, wy + 4); g.quadraticCurveTo(P[0] + hx, P[1] - 2, P[0] + hx, P[1] + 7);
    g.quadraticCurveTo(P[0], P[1] + 10, P[0] - hx, P[1] + 7);
    g.quadraticCurveTo(P[0] - hx, P[1] - 2, P[0] - wx, wy + 4); g.quadraticCurveTo(P[0] - wx - 1, wy, sL[0] - 2, sL[1] + 16);
    g.quadraticCurveTo(sL[0] - 6, sL[1] + 10, sL[0] - 4, sL[1] + 2); g.quadraticCurveTo(sL[0] + 2, sL[1] - 5, G.N[0] + 6, C[1] - 3); g.closePath();
    g.fillStyle = o.jacket; g.fill(); g.lineWidth = 1.8; g.strokeStyle = OL; g.stroke();
    g.save(); g.clip(); const grd = g.createLinearGradient(C[0] - 30 * lx, 0, C[0] + 30 * lx, 0); grd.addColorStop(0, 'rgba(255,255,255,0.10)'); grd.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = grd; g.fillRect(-60, -140, 120, 90); g.restore();
    const vx = C[0] + yaw * 4, vy = C[1] + 26;
    if (!o.hoodie) {
      g.fillStyle = o.shirt; g.beginPath(); g.moveTo(vx - 9 * sx, C[1] - 1); g.lineTo(vx + 9 * sx, C[1] - 1); g.lineTo(vx, vy); g.closePath(); g.fill(); g.stroke();
      if (o.tie) { g.fillStyle = o.tie; g.beginPath(); g.moveTo(vx - 2.2, C[1] + 1); g.lineTo(vx + 2.2, C[1] + 1); g.lineTo(vx + 3.2, vy - 3); g.lineTo(vx, vy + 1); g.lineTo(vx - 3.2, vy - 3); g.closePath(); g.fill(); g.lineWidth = 1.1; g.stroke(); }
      g.fillStyle = o.jacket2; g.lineWidth = 1.4;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(vx + s * 9 * sx, C[1] - 1); g.lineTo(vx + s * 13 * sx, C[1] + 8); g.lineTo(vx + s * 5 * sx, C[1] + 10); g.lineTo(vx, vy + 1); g.closePath(); g.fill(); g.stroke(); }
      g.fillStyle = '#d9d6cf'; g.beginPath(); g.arc(vx, vy + 9, 1.3, 0, 6.283); g.fill(); g.beginPath(); g.arc(vx, vy + 17, 1.3, 0, 6.283); g.fill();
    } else {   // hoodie: kangaroo pocket + drawstrings
      g.strokeStyle = 'rgba(18,19,24,0.6)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(vx - 12, P[1] - 6); g.lineTo(vx - 8, P[1] - 20); g.lineTo(vx + 8, P[1] - 20); g.lineTo(vx + 12, P[1] - 6); g.stroke();
      g.beginPath(); g.moveTo(vx - 4, C[1] + 1); g.lineTo(vx - 5, C[1] + 16); g.moveTo(vx + 4, C[1] + 1); g.lineTo(vx + 5, C[1] + 16); g.stroke();
    }
    // neck
    g.fillStyle = shade(o.skin, -0.18); g.beginPath(); g.ellipse(G.N[0], G.N[1] + 1, 6, 5, 0, 0, 6.283); g.fill();
    // head
    const H = G.H, rx = 23, ry = 25;
    g.save(); g.translate(H[0], H[1]); g.rotate(f.tilt || 0); g.translate(-H[0], -H[1]);
    headShape(g, H, rx, ry); g.fillStyle = o.skin; g.fill();
    g.save(); g.clip();
    const kg = g.createLinearGradient(H[0] + Lt.key[0] * 30, H[1] + Lt.key[1] * 30, H[0] - Lt.key[0] * 30, H[1] - Lt.key[1] * 30); kg.addColorStop(0, 'rgba(255,255,255,0)'); kg.addColorStop(0.55, 'rgba(0,0,0,0)'); kg.addColorStop(1, `rgba(20,18,30,${Lt.keyAmt})`); g.fillStyle = kg; g.fillRect(H[0] - 40, H[1] - 40, 80, 80);
    if (Lt.warm) { const w = Lt.warm; const wg = g.createRadialGradient(H[0] + w.x, H[1] + w.y, 0, H[0] + w.x, H[1] + w.y, 50); wg.addColorStop(0, w.col.replace('A', w.amt)); wg.addColorStop(1, w.col.replace('A', 0)); g.fillStyle = wg; g.fillRect(H[0] - 50, H[1] - 50, 100, 100); }
    face(g, f, o, H, yaw);
    g.restore();
    headShape(g, H, rx, ry); g.lineWidth = 2.1; g.strokeStyle = OL; g.stroke();
    // rim light
    g.save(); headShape(g, H, rx, ry); g.clip(); g.globalAlpha = Lt.rimAmt * 0.55; g.strokeStyle = Lt.rimCol; g.lineWidth = 2.2; g.beginPath(); const ra = Math.atan2(Lt.rim[1], Lt.rim[0]); g.arc(H[0], H[1], rx - 1, ra - 0.9, ra + 0.9); g.stroke(); g.restore();
    // hair / cap
    if (o.hair === 'spiky') {
      g.fillStyle = o.hairCol; g.strokeStyle = OL; g.lineWidth = 1.4; g.beginPath();
      const t = H[1] - ry, sp = [[-22, 2], [-20, -8], [-13, -5], [-9, -14], [-3, -6], [3, -15], [7, -6], [14, -12], [16, -3], [22, -6], [21, 4]];
      g.moveTo(H[0] - rx, H[1] - 2); sp.forEach(([dx, dy]) => g.lineTo(H[0] + dx + yaw * 3, t + 9 + dy)); g.lineTo(H[0] + rx, H[1] - 2); g.quadraticCurveTo(H[0] + yaw * 4, H[1] - 14, H[0] - rx, H[1] - 2); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(H[0] - 10 + yaw * 3, t + 4); g.lineTo(H[0] - 2 + yaw * 3, t - 2); g.stroke();
    } else if (o.hair === 'slick') {
      g.fillStyle = o.hairCol; g.strokeStyle = OL; g.lineWidth = 1.4; g.beginPath(); g.moveTo(H[0] - rx, H[1] - 1); g.bezierCurveTo(H[0] - rx, H[1] - ry - 6, H[0] + rx, H[1] - ry - 8, H[0] + rx, H[1] - 3); g.quadraticCurveTo(H[0] + 6, H[1] - 16, H[0] - rx, H[1] - 1); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(H[0] - 12 + i * 6, H[1] - ry + 2); g.quadraticCurveTo(H[0] + i * 6, H[1] - ry - 2, H[0] + 10 + i * 4, H[1] - ry + 6); g.stroke(); }
    } else if (o.hair === 'cap') {
      const by2 = H[1] - 15;
      g.fillStyle = o.cap; g.strokeStyle = OL; g.lineWidth = 1.6; g.beginPath(); g.moveTo(H[0] - rx - 0.5, by2 + 1); g.bezierCurveTo(H[0] - rx, H[1] - ry - 9, H[0] + rx, H[1] - ry - 9, H[0] + rx + 0.5, by2 + 1); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(H[0] + yaw * 6, H[1] - ry - 6); g.quadraticCurveTo(H[0] + yaw * 8, by2 - 6, H[0] + yaw * 9, by2); g.stroke();
      g.fillStyle = shade(o.cap, -0.3); g.strokeStyle = OL; g.lineWidth = 1.5; g.beginPath(); g.moveTo(H[0] - rx * 0.75 + yaw * 10, by2); g.quadraticCurveTo(H[0] + yaw * 12, by2 + 7, H[0] + rx * 0.75 + yaw * 10, by2); g.quadraticCurveTo(H[0] + yaw * 11, by2 + 2.5, H[0] - rx * 0.75 + yaw * 10, by2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(H[0] - 7, H[1] - ry - 2, 7, 2.6, -0.3, 0, 6.283); g.fill();
    }
    g.restore();
    // front arm
    arm(frontSide);
    if (f.drawHeld) f.drawHeld(g, G);
    g.restore();
  };
})();
