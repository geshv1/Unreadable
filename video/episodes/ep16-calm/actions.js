/* "THE FIRST SECOND" — cinematic narrator cut. Classic stickmen, delivery first: anticipation → action → overshoot → settle.
   Sets are painted with depth (practicals, lens bokeh, haze in beams). Every scene ≤ 2.5 s; camera beats from the action. */
(function () {
  const V = window.V;
  const { kf, poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR;
  const RED = '#E5212B', GOLD = '#F5B942';
  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const glow = (g, x, y, r, color) => { if (r <= 0) return; const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, color); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const bg = (g, ...stops) => { g.fillStyle = lin(g, 0, 400, 0, F, stops); g.fillRect(-500, 300, 2100, F - 300); };
  const floor = (g, a, b, line) => { g.fillStyle = lin(g, 0, F, 0, F + 300, [a, b]); g.fillRect(-500, F, 2100, 500); if (line) { g.fillStyle = line; g.fillRect(-500, F, 2100, 3); } };
  const text = (g, s, x, y, size, color, o = {}) => { g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; g.fillText(s, x, y); g.restore(); };
  const pool = (g, x, color, r = 380) => { g.save(); g.translate(x, F + 6); g.scale(1, 0.18); glow(g, 0, 0, r, color); g.restore(); };
  const host = (tl, sc, o) => Object.assign({ kind: 'steady', front: true, jacked: true, x: 540, s: 1.15, beam: 0.6, beamW: 1.1 }, V.narratorLife(tl + sc.start), o);
  const ME = (kind, o) => Object.assign({ kind, x: 540, face: 1, pose: PO.stand, beam: 0.7, beamW: 0.8 }, o);
  const punch = (tl, at, amt = 0.07, d = 0.35) => (tl < at ? 1 : 1 + amt * Math.exp(-(tl - at) / d) * Math.min(1, (tl - at) / 0.06));

  // ── lens bokeh plate + drifting haze (cached)
  const CACHE = {};
  function bokeh(key, w, h, n, palette, rmin, rmax, seed) {
    if (CACHE[key]) return CACHE[key];
    const c = V.makeCanvas(w, h), x = c.getContext('2d'), r = V.rng(seed);
    for (let i = 0; i < n; i++) { const px = r() * w, py = r() * h, rad = rmin + r() * (rmax - rmin), col = palette[Math.floor(r() * palette.length)], a = 0.2 + r() * 0.45;
      const gr = x.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, col.replace('A', a * 0.5)); gr.addColorStop(0.85, col.replace('A', a * 0.7)); gr.addColorStop(0.96, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); x.fillStyle = gr; x.beginPath(); x.arc(px, py, rad, 0, 6.283); x.fill(); }
    return (CACHE[key] = c);
  }
  function haze() {
    if (CACHE.haze) return CACHE.haze;
    const c = V.makeCanvas(512, 512), x = c.getContext('2d'), r = V.rng(77);
    for (let i = 0; i < 240; i++) { const cx = r() * 512, cy = r() * 512, rad = 20 + r() * 90, a = 0.02 + r() * 0.05; for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { const p = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, rad); p.addColorStop(0, `rgba(255,255,255,${a})`); p.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = p; x.fillRect(cx + dx - rad, cy + dy - rad, rad * 2, rad * 2); } }
    return (CACHE.haze = c);
  }
  function beam(g, x, tl, col = '235,240,255', a = 0.16, w = 260) {   // volumetric spot with drifting haze
    g.save(); const b = new Path2D(); b.moveTo(x - 50, 420); b.lineTo(x + 50, 420); b.lineTo(x + w, F); b.lineTo(x - w, F); b.closePath();
    g.fillStyle = lin(g, 0, 420, 0, F, [`rgba(${col},${a})`, `rgba(${col},${a * 0.2})`]); g.fill(b); g.clip(b); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.35;
    const hz = haze(), oy = (tl * 22) % 820; for (let yy = -1; yy <= 2; yy++) for (let xx = -1; xx <= 1; xx++) g.drawImage(hz, x - 410 + xx * 820, 420 - oy + yy * 820, 820, 820);
    g.restore(); pool(g, x, `rgba(${col},${a * 1.6})`, w * 1.4);
  }
  // REACTIVE / STEADY tag under a figure (screen space, after the panel) — on for ~1.3 s
  function tag(g, f, label, tl, at = 0.2) {
    const u = tl - at; if (u < 0 || u > 1.5) return;
    const k = V.pop(u, 0.14), a = u > 1.25 ? 1 - (u - 1.25) / 0.25 : 1, cam = V.cam;
    const sx = 540 + (f.x - 540 - cam.px) * cam.z;
    g.save(); g.globalAlpha = a; g.translate(V.clamp(sx, 150, 930), 1300); g.scale(k, k);
    const red = label === 'REACTIVE'; g.font = `800 26px ${V.FONT.sans}`; g.letterSpacing = '6px'; const w = g.measureText(label).width + 40;
    g.fillStyle = red ? 'rgba(229,33,43,0.95)' : 'rgba(244,245,247,0.96)'; V.roundRect(g, -w / 2, -24, w, 48, 24); g.fill();
    g.fillStyle = red ? '#fff' : '#0d0e12'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 3, 2); g.restore();
  }

  // ─────────────────────────────── 1 · HOOK — "Your reaction gives you away." He finds the lens and points.
  V.actions.f_hook = function (tl, sc) {
    const PT = 0.3;
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'fold'], [PT - 0.12, 'point']]), point: kf(tl, [[0, 0], [PT, 0], [PT + 0.22, 1], [2.4, 1]], ease.out),
      firm: true, smile: false, calm: true, narrow: 0.3, browUp: tl > 1.3 ? 1 : 0, s: 1.18 });
    return {
      figs: [n], cam: { z: punch(tl, PT + 0.18, 0.06) },
      back(g) { bg(g, '#0a0709', '#160a0e', '#0a0607'); floor(g, '#120a0c', '#030202'); glow(g, 540, 900, 520, 'rgba(229,33,43,0.12)'); V.geo(g, 'ring', 540, 980, 330, tl * 0.4, 'rgba(229,33,43,1)', 0.3, 3); beam(g, 540, tl, '255,236,220', 0.14); },
    };
  };

  // ── SET: the coffee shop (warm pendants, chalk menu, counter, a queue)
  function cafe(g, tl) {
    bg(g, '#1a100a', '#22150d', '#120b07'); floor(g, '#2a1a10', '#0a0604', 'rgba(255,200,140,0.18)');
    g.save(); g.fillStyle = '#121212'; g.strokeStyle = '#5a4030'; g.lineWidth = 8; g.fillRect(620, 620, 380, 230); g.strokeRect(620, 620, 380, 230);
    ['ESPRESSO ····· 3', 'LATTE ········ 4', 'FLAT WHITE ··· 4'].forEach((s, i) => text(g, s, 810, 670 + i * 52, 26, 'rgba(240,236,226,0.75)', { font: '"Cormorant Garamond", serif', weight: 'italic 600' })); g.restore();
    for (const x of [200, 480, 760]) { g.strokeStyle = '#2a2420'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 400); g.lineTo(x, 560); g.stroke(); g.fillStyle = '#3a2a1e'; g.beginPath(); g.moveTo(x - 38, 600); g.lineTo(x + 38, 600); g.lineTo(x + 20, 560); g.lineTo(x - 20, 560); g.closePath(); g.fill(); glow(g, x, 610, 260, 'rgba(255,180,100,0.22)'); glow(g, x, 604, 40, 'rgba(255,230,180,0.9)'); }
    g.fillStyle = '#3a2618'; g.fillRect(700, F - 300, 500, 300); g.fillStyle = '#5a3c28'; g.fillRect(690, F - 312, 520, 22);
    g.fillStyle = '#9aa0aa'; g.fillRect(760, F - 420, 150, 110); g.fillStyle = '#c9cbd3'; g.fillRect(780, F - 440, 110, 24); glow(g, 835, F - 360, 120, 'rgba(255,255,255,0.08)');
  }
  const CUT_IN = (tl, a = 0.35, b = 0.85) => ease.out(seg(tl, a, b));
  V.actions.f_lineR = function (tl) {
    const IN = CUT_IN(tl), SNAP = 0.95;
    const cutter = V.X({ kind: 'other', x: V.lerp(-120, 560, IN), face: 1, pose: IN < 1 ? V.walkPose(tl * 13, PO.stand, 13) : V.breathe(PO.stand, tl, 1, 2), expr: tl > SNAP + 0.3 ? 'sneer' : 'neutral' });
    const r = ME('reactive', { x: 420, pose: tl < SNAP ? V.breathe(PO.phone, tl, 0.6, 2) : poseAt(tl, [[SNAP, PO.flinch], [SNAP + 0.15, PO.wild], [SNAP + 0.45, PO.shout], [SNAP + 0.75, PO.wild2], [2.4, PO.shout]]), expr: tl < SNAP ? 'neutral' : 'shout' });
    const q = [V.X({ kind: 'crowd', x: 200, face: 1, pose: V.breathe(PO.stand, tl, 0.8, 2), depth: 'back' }), V.X({ kind: 'crowd', x: 70, face: 1, pose: V.breathe(PO.phone, tl, 0.8, 2.3), depth: 'back' })];
    const barista = V.X({ kind: 'crowd', x: 880, face: -1, y: F - 40, pose: tl > SNAP + 0.3 ? PO.shrug : PO.stand, depth: 'back' });
    return {
      figs: [barista, ...q, cutter, r], shake: tl > SNAP + 0.1 && tl < SNAP + 0.3 ? 6 : 0, cam: { z: punch(tl, SNAP + 0.1, 0.08) },
      back(g) { cafe(g, tl); },
      overlay(g) { tag(g, r, 'REACTIVE', tl, 0.15); },
    };
  };
  V.actions.f_lineS = function (tl) {
    const IN = CUT_IN(tl, 0.15, 0.6), TAP = 0.85, BACK = 1.45;
    const leave = ease.inOut(seg(tl, BACK + 0.1, 2.2));
    const cutter = V.X({ kind: 'other', x: tl < BACK + 0.1 ? V.lerp(-120, 560, IN) : V.lerp(560, 60, leave), face: tl < BACK + 0.1 ? 1 : -1, pose: IN < 1 || (tl > BACK + 0.1 && leave < 1) ? V.walkPose(tl * 12, PO.stand, 12) : tl > TAP + 0.1 ? PO.shrug : PO.stand, expr: tl > TAP ? 'nervous' : 'neutral' });
    const st = ME('steady', { x: 420, pose: tl < TAP ? V.breathe(PO.stand, tl, 0.8, 2) : poseAt(tl, [[TAP, V.set(PO.stand, 'hF', [40, -86])], [BACK, PO.stand], [BACK + 0.15, V.set(PO.point, 'hF', [-44, -90])], [2.2, V.set(PO.point, 'hF', [-44, -90])]]), face: tl > BACK + 0.1 && tl < 2.0 ? -1 : 1, expr: 'neutral', headTilt: tl > 0.6 && tl < TAP ? 0.08 : 0 });
    const q = [V.X({ kind: 'crowd', x: 200, face: 1, pose: V.breathe(PO.stand, tl, 0.8, 2), depth: 'back' }), V.X({ kind: 'crowd', x: 70, face: 1, pose: V.breathe(PO.phone, tl, 0.8, 2.3), depth: 'back' })];
    return { figs: [...q, cutter, st], cam: { z: punch(tl, TAP, 0.04) }, back(g) { cafe(g, tl); }, overlay(g) { tag(g, st, 'STEADY', tl, 0.15); } };
  };

  // ── SET: apartment at night (window, city bokeh, couch, TV glow)
  function apartment(g, tl, warmth = 0) {
    bg(g, '#0a0c16', '#10142a', '#07080e'); floor(g, '#0e101a', '#030305', 'rgba(140,170,255,0.1)');
    g.save(); g.beginPath(); g.rect(120, 600, 520, 420); g.clip(); g.fillStyle = lin(g, 0, 600, 0, 1020, ['#0a1630', '#162448']); g.fillRect(120, 600, 520, 420);
    g.drawImage(bokeh('apt', 700, 420, 70, ['rgba(255,190,110,A)', 'rgba(150,200,255,A)', 'rgba(255,255,255,A)'], 6, 22, 21), 60 - tl * 5, 600); g.restore();
    g.strokeStyle = '#1c2030'; g.lineWidth = 12; g.strokeRect(120, 600, 520, 420); g.beginPath(); g.moveTo(380, 600); g.lineTo(380, 1020); g.stroke();
    glow(g, 900, 1100, 340, `rgba(255,190,120,${0.18 + warmth})`); g.fillStyle = '#e8c08a'; g.beginPath(); g.moveTo(860, 1000); g.lineTo(940, 1000); g.lineTo(955, 1060); g.lineTo(845, 1060); g.closePath(); g.fill(); g.fillStyle = '#2a2a30'; g.fillRect(896, 1060, 8, F - 1060);
  }
  function chat(g, x, y, msgs, tl) {   // a phone UI panel with bubbles
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(10,11,16,0.94)'; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; V.roundRect(g, -170, -250, 340, 500, 34); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.15)'; V.roundRect(g, -40, -236, 80, 10, 5); g.fill();
    let yy = -190;
    msgs.forEach((m) => { if (tl < m.at) return; const k = V.pop(tl - m.at, 0.12); g.save(); g.font = `${m.bold ? 800 : 600} 24px ${V.FONT.sans}`; const w = Math.min(260, g.measureText(m.t).width + 36), xx = m.me ? 150 - w : -150;
      g.translate(xx + w / 2, yy + 22); g.scale(k, k); g.fillStyle = m.me ? (m.col || RED) : '#2e3038'; V.roundRect(g, -w / 2, -22, w, 44, 18); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.t, 0, 1); g.restore(); yy += 56; });
    g.restore();
  }
  V.actions.f_textR = function (tl) {
    const BUZZ = 0.1, TYPE = 0.65;
    const r = ME('reactive', { x: 300, y: F - 70, pose: Object.assign({}, PO.sit, { hF: [22 + Math.sin(tl * 40) * (tl > TYPE ? 1.5 : 0), -78], hB: [16, -76] }), expr: tl < TYPE ? 'shock' : 'angry', beam: 0.4 });
    const bounce = tl > TYPE ? Math.abs(Math.sin(tl * 22)) * 6 : 0;
    return {
      figs: [Object.assign(r, { y: F - 70 - bounce * 0.3 })], shake: tl > TYPE ? 2 : 0,
      back(g) { apartment(g, tl); g.fillStyle = '#2a2230'; V.roundRect(g, 150, F - 160, 340, 110, 18); g.fill(); g.fillStyle = '#342a3c'; V.roundRect(g, 140, F - 240, 360, 90, 22); g.fill(); },
      front(g) { const h = V.figPoint(r, 'hF'); V.phone(g, h[0] + 4, h[1] - 26, 0.1, 80, 'on'); glow(g, h[0], h[1] - 30, 140, 'rgba(160,190,255,0.25)');
        chat(g, 740, 960, [{ at: BUZZ, t: 'we need to talk.' }, { at: 0.75, t: 'about WHAT??', me: true }, { at: 1.0, t: 'what did I do', me: true }, { at: 1.22, t: 'ANSWER ME', me: true, bold: true }, { at: 1.42, t: '????????', me: true }, { at: 1.62, t: 'fine. whatever.', me: true }, { at: 1.85, t: 'seen ✓', me: false }], tl); },
      overlay(g) { tag(g, r, 'REACTIVE', tl, 0.15); },
    };
  };
  V.actions.f_textS = function (tl) {
    const LOOK = 0.45, PICK = 0.75, SEND = 1.35, DOWN = 1.7;
    const st = ME('steady', { x: 330, pose: tl < PICK || tl > DOWN ? V.set(PO.stand, 'hF', [34 + Math.sin(tl * 7) * 6, -64 + Math.cos(tl * 7) * 3]) : PO.phone, expr: 'neutral', headTilt: tl > LOOK && tl < PICK ? 0.1 : 0, beam: 0.45 });
    return {
      figs: [st],
      back(g) { bg(g, '#120d0a', '#1a130e', '#0a0706'); floor(g, '#1a130d', '#050302', 'rgba(255,200,150,0.15)');
        g.fillStyle = '#2a2420'; g.fillRect(420, F - 250, 640, 250); g.fillStyle = '#3a322c'; g.fillRect(410, F - 262, 660, 18);
        g.fillStyle = '#16171c'; V.roundRect(g, 470, F - 300, 200, 40, 6); g.fill(); g.fillStyle = '#c9cbd3'; g.beginPath(); g.ellipse(560, F - 300, 80, 14, 0, 0, 6.283); g.fill();
        for (let i = 0; i < 4; i++) { const u = (tl * 0.6 + i / 4) % 1; g.save(); g.globalAlpha = 0.25 * Math.sin(u * Math.PI); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.moveTo(540 + i * 14, F - 320 - u * 220); g.quadraticCurveTo(520 + i * 14 + Math.sin(tl * 2 + i) * 30, F - 380 - u * 220, 548 + i * 14, F - 440 - u * 220); g.stroke(); g.restore(); }
        glow(g, 560, F - 320, 260, 'rgba(255,170,90,0.12)'); glow(g, 300, 720, 420, 'rgba(255,200,140,0.14)'); },
      front(g) { if (tl < PICK || tl > DOWN) { g.save(); g.translate(820, F - 268); g.fillStyle = '#0d0e12'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 3; V.roundRect(g, -40, -10, 80, 20, 5); g.fill(); g.stroke(); if (tl < PICK) glow(g, 0, -10, 70, `rgba(160,200,255,${0.4 + 0.3 * Math.sin(tl * 30)})`); g.restore(); }
        else { const h = V.figPoint(st, 'hF'); V.phone(g, h[0] + 4, h[1] - 26, 0.1, 80, 'on'); }
        chat(g, 760, 900, [{ at: 0.05, t: 'we need to talk.' }, { at: SEND, t: 'Sure. Call at 8?', me: true, col: '#3b6fd8' }, { at: SEND + 0.45, t: 'ok 🙂' }], tl); },
      overlay(g) { tag(g, st, 'STEADY', tl, 0.15); },
    };
  };

  // ─────────────────────────────── CALM ISN'T WEAKNESS. IT'S CONTROL. — still water; one drop on "control"
  V.actions.f_calm = function (tl, sc) {
    const DROP = 1.15;
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'palms'], [DROP - 0.15, 'steeple']]), smile: false, narrow: 0.2, s: 1.1, y: F - 10 });
    return {
      figs: [n],
      back(g) { bg(g, '#04121a', '#082028', '#030b10'); g.fillStyle = lin(g, 0, F - 40, 0, F + 300, ['#0a2a34', '#02080b']); g.fillRect(-500, F - 40, 2100, 400);
        glow(g, 540, 820, 520, 'rgba(120,220,230,0.10)'); beam(g, 540, tl, '200,240,255', 0.12);
        if (tl > DROP) { for (let i = 0; i < 3; i++) { const u = (tl - DROP - i * 0.18); if (u < 0) continue; g.save(); g.globalAlpha = Math.max(0, 0.6 - u * 0.4); g.strokeStyle = '#bfefff'; g.lineWidth = 3; g.beginPath(); g.ellipse(540, F + 60, 80 + u * 420, (80 + u * 420) * 0.12, 0, 0, 6.283); g.stroke(); g.restore(); } }
        else { const y = V.lerp(500, F + 60, ease.in(seg(tl, DROP - 0.4, DROP))); g.fillStyle = '#dff8ff'; g.beginPath(); g.ellipse(540, y, 6, 9, 0, 0, 6.283); g.fill(); } },
    };
  };

  // ── SET: boxing gym (ropes, haze in beams, crowd in the dark)
  function gym(g, tl) {
    bg(g, '#0c0a0e', '#140f14', '#070507'); floor(g, '#1c1a20', '#060508', 'rgba(255,255,255,0.12)');
    g.drawImage(bokeh('gym', 1300, 300, 60, ['rgba(255,220,170,A)', 'rgba(255,255,255,A)'], 4, 14, 33), -110, 640);
    for (let i = 0; i < 12; i++) { const x = -40 + i * 100; g.fillStyle = '#0a090c'; g.beginPath(); g.arc(x, 1060, 34, 0, 6.283); g.fill(); g.fillRect(x - 40, 1080, 80, 140); }
    beam(g, 380, tl, '255,236,214', 0.13, 220); beam(g, 700, tl + 3, '255,236,214', 0.13, 220);
    g.strokeStyle = RED; g.lineWidth = 7; for (const y of [F - 330, F - 230, F - 130]) { g.beginPath(); g.moveTo(-200, y); g.lineTo(1300, y); g.stroke(); }
  }
  V.actions.f_ringR = function (tl) {
    const TAUNT = 0.15, CHARGE = 0.55, HIT = 1.45;
    const cx = tl < CHARGE ? 340 : tl < HIT ? V.lerp(340, 520, ease.in(seg(tl, CHARGE, HIT - 0.1))) : V.lerp(520, 330, ease.out(seg(tl, HIT, HIT + 0.5)));
    const r = ME('reactive', { x: cx, pose: tl < CHARGE ? V.shift(PO.guard, 0, -Math.abs(Math.sin(tl * 8)) * 2) : tl < HIT ? (Math.floor(tl * 9) % 2 ? PO.wild : PO.wild2) : poseAt(tl, [[HIT, PO.stumble], [HIT + 0.5, PO.kneel]]), expr: tl < HIT ? 'shout' : 'dizzy', beam: 0 });
    const o = ME('other', { x: 760, face: -1, pose: tl < CHARGE ? poseAt(tl, [[TAUNT, PO.guard], [TAUNT + 0.15, PO.wave], [CHARGE, PO.wave]]) : tl < HIT - 0.12 ? PO.slip : poseAt(tl, [[HIT - 0.12, PO.cross2], [HIT + 0.35, PO.guard]]), expr: 'sneer', beam: 0 });
    return {
      figs: [o, r], shake: tl > HIT && tl < HIT + 0.16 ? 12 : 0, cam: { z: punch(tl, HIT, 0.1, 0.4) },
      back(g) { gym(g, tl); },
      front(g) { if (tl > HIT - 0.03 && tl < HIT + 0.3) { const h = V.figPoint(r, 'H'); g.save(); g.translate(h[0], h[1]); g.scale(0.7, 0.7); V.impact(g, 0, 0, (tl - HIT) / 0.3); g.restore(); } },
      overlay(g) { tag(g, r, 'REACTIVE', tl, 0.12); },
    };
  };
  V.actions.f_ringS = function (tl) {
    const JAB = 0.7, SLIP = 0.74, COUNTER = 1.05;
    const st = ME('steady', { x: 380, pose: tl < SLIP ? V.shift(PO.guard, 0, -Math.abs(Math.sin(tl * 7)) * 1.5) : poseAt(tl, [[SLIP, PO.slip], [COUNTER, PO.cross2], [COUNTER + 0.3, PO.guard]]), expr: 'focus', beam: 0 });
    const o = ME('other', { x: tl < COUNTER ? 640 : V.lerp(640, 800, ease.out(seg(tl, COUNTER, COUNTER + 0.4))), face: -1, pose: tl < JAB ? poseAt(tl, [[0, PO.wave], [0.4, PO.guard]]) : tl < COUNTER ? poseAt(tl, [[JAB, PO.jab], [JAB + 0.2, PO.guard]]) : poseAt(tl, [[COUNTER, PO.stumble], [COUNTER + 0.6, PO.stumble]]), expr: tl < COUNTER ? 'sneer' : 'dizzy', beam: 0 });
    return {
      figs: [o, st], shake: tl > COUNTER && tl < COUNTER + 0.12 ? 9 : 0, cam: { z: punch(tl, COUNTER, 0.08, 0.35) },
      back(g) { gym(g, tl + 2); },
      front(g) { if (tl > COUNTER - 0.02 && tl < COUNTER + 0.3) { const h = V.figPoint(o, 'H'); g.save(); g.translate(h[0], h[1]); g.scale(0.7, 0.7); V.impact(g, 0, 0, (tl - COUNTER) / 0.3); g.restore(); } },
      overlay(g) { tag(g, st, 'STEADY', tl, 0.12); },
    };
  };

  // ─────────────────────────────── SAME DAY. DIFFERENT LIFE. — split screen: alone in the dark vs. a rooftop at sunrise
  V.actions.f_outcome = function (tl) {
    const r = ME('reactive', { x: 270, y: F - 60, pose: V.breathe(PO.sit, tl, 0.6, 1.4), expr: 'tearful', tint: 0.1, beam: 0 });
    const st = ME('steady', { x: 800, pose: V.breathe(PO.cheer, tl, 1.2, 3), expr: 'laugh', beam: 0 });
    const friends = [ME('ally', { x: 630, face: 1, pose: V.breathe(PO.clap, tl, 1.2, 3.2, 1), beam: 0, depth: 'back' }), ME('ally', { x: 975, face: -1, pose: V.breathe(PO.cheer, tl, 1.2, 2.8, 2), beam: 0, depth: 'back' })];
    return {
      figs: [r, ...friends, st],
      back(g) {
        g.save(); g.beginPath(); g.rect(-500, 300, 1040, 1600); g.clip();
        bg(g, '#070910', '#0b0e18', '#05060a'); floor(g, '#0a0c12', '#020203'); g.strokeStyle = 'rgba(150,170,220,0.4)'; g.lineWidth = 2; for (let i = 0; i < 28; i++) { const r2 = V.rng(i); const x = r2() * 520, y = (r2() * 600 + tl * 600) % 600 + 600; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 22); g.stroke(); }
        g.fillStyle = '#20222c'; g.fillRect(90, F - 120, 360, 60); const h = V.figPoint(r, 'hF'); glow(g, h[0], h[1], 160, 'rgba(150,180,255,0.25)'); g.restore();
        g.save(); g.beginPath(); g.rect(540, 300, 1000, 1600); g.clip();
        bg(g, '#2a1a3a', '#a04a3a', '#f0a050'); V.sunrise(g, 800, 1150, 0.7); g.fillStyle = '#1e1426'; for (const [x, w, hh] of [[540, 90, 260], [640, 120, 380], [770, 80, 300], [860, 140, 420], [1000, 100, 280]]) g.fillRect(x, 1250 - hh, w, hh);
        floor(g, '#2a1a20', '#0a0608', 'rgba(255,210,160,0.4)'); g.fillStyle = '#3a2a30'; g.fillRect(540, F - 18, 600, 18); g.restore();
        g.fillStyle = '#000'; g.fillRect(536, 300, 8, 1600);
      },
      overlay(g) { tag(g, r, 'REACTIVE', tl, 0.1); tag(g, st, 'STEADY', tl, 0.1); },
    };
  };

  // ─────────────────────────────── WHICH ONE ARE YOU? — he points, then hands you the quiz
  function quizCard(g, x, y, k, t) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(0.04);
    g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 50; g.fillStyle = '#111217'; V.roundRect(g, -170, -230, 340, 460, 22); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = RED; V.roundRect(g, -145, -202, 100, 40, 20); g.fill(); text(g, 'FREE', -95, -181, 22, '#fff', { ls: '5px' });
    g.fillStyle = 'rgba(255,255,255,0.12)'; V.roundRect(g, 50, -202, 95, 40, 20); g.fill(); text(g, '2 MIN', 97, -181, 19, '#E8EAEE', { ls: '3px' });
    text(g, 'PERSONALITY QUIZ', 0, -118, 19, '#9a9da7', { ls: '6px' });
    ['Reactive', 'or', 'Steady?'].forEach((l, i) => text(g, l, 0, -52 + i * 58, i === 1 ? 32 : 56, i === 1 ? '#9a9da7' : '#F4F5F7', { font: '"Cormorant Garamond", serif', weight: 'italic 600' }));
    g.fillStyle = '#F4F5F7'; V.roundRect(g, -135, 138, 270, 60, 30); g.fill(); text(g, 'LINK IN BIO  →', 0, 169, 22, '#0d0e12', { ls: '3px' });
    g.restore();
  }
  V.actions.f_quiz = function (tl, sc) {
    const PT = 0.1, CARD = 1.35;
    const n = host(tl, sc, { x: V.lerp(540, 300, ease.inOut(seg(tl, CARD - 0.2, CARD + 0.25))), s: 1.08, gesture: V.frontGesture(tl, [[0, 'point'], [CARD - 0.1, 'present']]),
      point: kf(tl, [[0, 0.6], [PT + 0.15, 1], [CARD - 0.15, 1], [CARD + 0.1, 0]], ease.inOut), firm: tl < CARD, smile: tl > CARD + 0.3, look: tl > CARD + 0.2 && tl < CARD + 0.7 ? [0.5, 0] : [0, 0] });
    return {
      figs: [n], cam: { z: punch(tl, PT + 0.1, 0.05) },
      back(g) { bg(g, '#120a10', '#1c0c14', '#0a0508'); floor(g, '#160a10', '#040203'); V.geo(g, 'ring', 720, 960, 320, tl * 0.3, 'rgba(229,33,43,1)', 0.3, 3); beam(g, n.x, tl, '255,236,220', 0.13); },
      front(g) { const k = V.pop(tl - CARD, 0.2); if (k > 0) { glow(g, 760, 960, 380, 'rgba(245,185,66,0.12)'); quizCard(g, 760, 960, k, tl); } },
    };
  };
})();
