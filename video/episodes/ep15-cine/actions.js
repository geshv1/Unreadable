/* CINE TEST — sets painted in screen space (lens bokeh, practical lights, depth), characters with V.drawCine.
   Acting is timed per beat: anticipation → action → settle; blinks, eye darts, breathing never stop. */
(function () {
  const V = window.V;
  const { seg, ease, kf } = V;
  const F = V.FLOOR;
  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const glow = (g, x, y, r, color) => { if (r <= 0) return; const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, color); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const screen = (g, fn) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); fn(); g.restore(); };
  const text = (g, s, x, y, size, color, o = {}) => { g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; g.fillText(s, x, y); g.restore(); };
  const blink = (t, off = 0) => { const p = (t + off) % 3.4; return p < 0.07 ? p / 0.07 : p < 0.14 ? 1 - (p - 0.07) / 0.07 : 0; };
  const talk = (t, a, b) => (t > a && t < b ? 0.25 + 0.75 * Math.abs(Math.sin((t - a) * 17)) * (0.6 + 0.4 * Math.sin((t - a) * 5.3)) : 0);

  // ── lens bokeh plate (cached per key): soft discs with a brighter rim, like a fast lens wide open
  const BOKEH = {};
  function bokeh(key, w, h, n, palette, rmin, rmax, seed) {
    if (BOKEH[key]) return BOKEH[key];
    const c = V.makeCanvas(w, h), x = c.getContext('2d'), r = V.rng(seed);
    for (let i = 0; i < n; i++) {
      const px = r() * w, py = r() * h, rad = rmin + r() * (rmax - rmin), col = palette[Math.floor(r() * palette.length)], a = 0.25 + r() * 0.5;
      const gr = x.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, col.replace('A', a * 0.55)); gr.addColorStop(0.82, col.replace('A', a * 0.7)); gr.addColorStop(0.95, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0));
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, rad, 0, 6.283); x.fill();
    }
    return (BOKEH[key] = c);
  }

  // ── SET: the lounge (night, warm lamp left, city through glass)
  function lounge(g, tl, par = 0) {
    screen(g, () => {
      g.fillStyle = lin(g, 0, 0, 0, 1920, ['#120c0a', '#1a110d', '#0b0706']); g.fillRect(0, 0, 1080, 1920);
      // window onto the city (deep blue, defocused)
      g.save(); g.beginPath(); g.rect(-20, 260, 1120, 900); g.clip();
      g.fillStyle = lin(g, 0, 260, 0, 1160, ['#0a1426', '#132242', '#1b1c30']); g.fillRect(-20, 260, 1120, 900);
      const sky = bokeh('city-lounge', 1300, 900, 110, ['rgba(255,176,92,A)', 'rgba(255,214,150,A)', 'rgba(120,190,255,A)', 'rgba(255,120,80,A)'], 10, 46, 5);
      g.drawImage(sky, -110 + par * 30 - tl * 6, 260);
      g.fillStyle = 'rgba(6,8,14,0.55)'; for (const [x, w, h] of [[40, 120, 380], [190, 90, 300], [610, 140, 420], [800, 120, 330]]) { g.beginPath(); V.roundRect(g, x + par * 18, 1160 - h, w, h, 18); g.fill(); }
      g.restore();
      // mullions (soft, out of focus)
      g.fillStyle = 'rgba(14,10,9,0.92)'; for (const x of [300, 720]) { g.fillRect(x + par * 22 - 14, 240, 28, 940); }
      g.fillRect(-20, 240, 1120, 30); g.fillRect(-20, 1150, 1120, 40);
      // warm table lamp, left, and its spill on the wood panel
      glow(g, 150 + par * 10, 1040, 520, 'rgba(255,170,90,0.28)'); glow(g, 150 + par * 10, 1040, 160, 'rgba(255,214,160,0.55)');
      g.fillStyle = '#e8b97a'; g.beginPath(); g.moveTo(90 + par * 10, 980); g.lineTo(210 + par * 10, 980); g.lineTo(230 + par * 10, 1080); g.lineTo(70 + par * 10, 1080); g.closePath(); g.fill();
      // bottles on a back shelf (soft amber bokeh)
      g.drawImage(bokeh('bottles', 380, 340, 26, ['rgba(255,190,110,A)', 'rgba(170,120,60,A)', 'rgba(220,240,255,A)'], 6, 20, 9), 700 + par * 14, 1000);
    });
  }
  function counter(g, glassAt, tl) {
    screen(g, () => {
      g.fillStyle = lin(g, 0, 1290, 0, 1920, ['#2a1a12', '#140c08', '#070403']); g.fillRect(0, 1290, 1080, 630);
      g.fillStyle = lin(g, 0, 1270, 0, 1300, ['#5a3a26', '#2a1a12']); g.fillRect(0, 1270, 1080, 30);
      g.fillStyle = 'rgba(255,190,120,0.35)'; g.fillRect(0, 1270, 1080, 3);
      glow(g, 300, 1290, 420, 'rgba(255,170,90,0.10)');
    });
  }
  function tumbler(g, x, y, s, tilt, tl) {   // whiskey glass in hand (world units → px via s)
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s);
    g.fillStyle = 'rgba(200,220,255,0.10)'; g.strokeStyle = 'rgba(240,246,255,0.75)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-11, -16); g.lineTo(11, -16); g.lineTo(9.5, 10); g.quadraticCurveTo(0, 12.5, -9.5, 10); g.closePath(); g.fill(); g.stroke();
    g.save(); g.clip(); const lv = -3 + Math.sin(tl * 5) * 0.8; g.fillStyle = lin(g, 0, lv, 0, 12, ['rgba(214,128,40,0.85)', 'rgba(150,70,20,0.9)']); g.fillRect(-14, lv, 28, 30);
    g.fillStyle = 'rgba(235,245,255,0.55)'; g.save(); g.translate(Math.sin(tl * 3) * 2, lv - 1); g.rotate(0.3 + tl * 0.4); g.fillRect(-4, -4, 8, 8); g.restore();
    g.fillStyle = 'rgba(255,220,170,0.5)'; g.fillRect(-14, lv, 28, 1.2); g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-7, -13); g.lineTo(-6.2, 6); g.stroke();
    g.restore();
  }
  const NAR_LIGHT = { key: [-0.85, -0.3], keyAmt: 0.5, rim: [0.95, -0.2], rimCol: '#8fb8ff', rimAmt: 0.7, warm: { x: -26, y: 6, col: 'rgba(255,170,90,A)', amt: 0.35 } };

  // ─────────────────────────────── 1 · THE LOUNGE — he looks up from the glass, reads you, the smirk
  V.actions.c_lounge = function (tl, sc) {
    const up = ease.inOut(seg(tl, 1.15, 1.55)), smirk = ease.out(seg(tl, 2.6, 3.1)), brow = Math.sin(V.clamp((tl - 3.0) / 0.7) * Math.PI);
    const swirl = Math.sin(tl * 3.2) * (1 - up);
    const n = { outfit: 'narrator', x: 540, s: 1.0, yaw: V.lerp(0.18, 0.05, up), breath: 0.6 + 0.6 * Math.sin(tl * 2.2), lean: 0.5, nod: V.lerp(5, 0, up) + Math.sin(tl * 1.3) * 0.4, tilt: -0.04 * smirk + Math.sin(tl * 0.9) * 0.012,
      hands: { L: [-16, -74], R: [16 + swirl * 2, -80 + Math.cos(tl * 3.2) * (1 - up) * 1.5] }, elbows: { L: [-1, 0.6], R: [1, 0.6] },
      face: { lid: V.lerp(0.55, 0.32, up) + 0.6 * blink(tl, 0.6) + 0.08 * smirk, lower: 0.15 + 0.15 * smirk, brow: 0.1 + 0.6 * brow * 0.5, browR: 0.1 + brow * 0.9, look: [V.lerp(0.1, 0, up), V.lerp(0.9, 0, up)], mouth: { smirk: 0.9 * smirk, smile: 0.15 * smirk } },
      light: NAR_LIGHT, legs: false };
    n.holdIn = { R: (g, h) => tumbler(g, h[0] + 2, h[1] - 9, 1.05, 0.05 * swirl, tl) };
    return {
      figs: [n],
      back(g) { lounge(g, tl, 0); },
      front(g) { counter(g, null, tl); screen(g, () => { glow(g, 820, 1650, 420, 'rgba(255,190,120,0.05)'); }); },
    };
  };

  // ── SET: glass office at night
  function office(g, tl, tint) {
    screen(g, () => {
      g.fillStyle = lin(g, 0, 0, 0, 1920, ['#060a12', '#0b1322', '#05070c']); g.fillRect(0, 0, 1080, 1920);
      g.drawImage(bokeh('city-office', 1300, 760, 140, ['rgba(160,200,255,A)', 'rgba(255,255,255,A)', 'rgba(255,190,120,A)', 'rgba(110,150,255,A)'], 6, 30, 12), -110 - tl * 4, 330);
      g.fillStyle = 'rgba(4,7,14,0.6)'; for (const [x, w, h] of [[-20, 160, 520], [170, 110, 400], [330, 180, 600], [560, 120, 450], [720, 160, 560], [910, 180, 420]]) g.fillRect(x, 1100 - h, w, h);
      // glass mullions + ceiling light strips in perspective
      g.fillStyle = 'rgba(160,180,220,0.08)'; for (const x of [0, 270, 540, 810, 1080]) g.fillRect(x - 3, 240, 6, 880);
      for (let i = 0; i < 4; i++) { const y = 250 + i * 34, w = 300 + i * 260; g.fillStyle = `rgba(220,235,255,${0.5 - i * 0.08})`; g.fillRect(540 - w / 2, y, w, 6); glow(g, 540, y, w * 0.4, 'rgba(200,220,255,0.06)'); }
      g.fillStyle = lin(g, 0, 1100, 0, 1200, ['rgba(8,10,16,0)', '#06080e']); g.fillRect(0, 1100, 1080, 120);
      if (tint) { g.fillStyle = tint; g.fillRect(0, 0, 1080, 1920); }
    });
  }
  function chair(g, x) { screen(g, () => { g.fillStyle = '#0d0f15'; g.strokeStyle = 'rgba(170,185,220,0.18)'; g.lineWidth = 3; V.roundRect(g, x - 160, 640, 320, 600, 50); g.fill(); g.stroke(); }); }
  const TABLE_Y = 1182;
  function tableTop(g) { screen(g, () => { g.fillStyle = lin(g, 0, TABLE_Y - 30, 0, TABLE_Y + 14, ['#1a1d26', '#2a2e3a']); g.beginPath(); g.moveTo(-40, TABLE_Y + 14); g.lineTo(1120, TABLE_Y + 14); g.lineTo(1040, TABLE_Y - 30); g.lineTo(40, TABLE_Y - 30); g.closePath(); g.fill(); g.fillStyle = 'rgba(200,220,255,0.10)'; g.fillRect(40, TABLE_Y - 30, 1000, 2); }); }
  function tableFront(g, props) {
    screen(g, () => {
      g.fillStyle = lin(g, 0, TABLE_Y + 14, 0, 1920, ['#14161d', '#07080b']); g.fillRect(-40, TABLE_Y + 12, 1160, 900);
      g.fillStyle = 'rgba(200,220,255,0.22)'; g.fillRect(-40, TABLE_Y + 12, 1160, 3);
      props && props(g);
    });
  }
  function laptop(g, x, glowAmt = 1) { g.fillStyle = '#1c1f28'; g.strokeStyle = 'rgba(200,215,240,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 70, TABLE_Y - 8); g.lineTo(x + 70, TABLE_Y - 8); g.lineTo(x + 58, TABLE_Y - 96); g.lineTo(x - 58, TABLE_Y - 96); g.closePath(); g.fill(); g.stroke(); glow(g, x, TABLE_Y - 60, 110, `rgba(140,180,255,${0.12 * glowAmt})`); }
  function cup(g, x, y, lift = 0, tiltA = 0, spill = 0) {
    g.save(); g.translate(x, y - lift); g.rotate(tiltA);
    g.fillStyle = '#f1efe9'; g.strokeStyle = '#121318'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-18, -34); g.lineTo(18, -34); g.lineTo(14, 0); g.lineTo(-14, 0); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(22, -18, 9, -1.3, 1.3); g.stroke();
    g.fillStyle = '#3b2216'; g.beginPath(); g.ellipse(0, -34, 17, 4, 0, 0, 6.283); g.fill();
    g.restore();
    if (spill > 0) { g.save(); g.fillStyle = 'rgba(70,38,20,0.9)'; const r = V.rng(4); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.2, d = spill * (60 + r() * 120); g.beginPath(); g.arc(x + Math.cos(a) * d, y - 36 + Math.sin(a) * d + spill * spill * 140, 3 + r() * 5, 0, 6.283); g.fill(); }
      g.beginPath(); g.ellipse(x + 30, y + 2, 60 * Math.min(1, spill * 1.5), 9 * Math.min(1, spill * 1.5), 0, 0, 6.283); g.fill(); g.restore(); }
  }
  const OFFICE_LIGHT = (rimCol) => ({ key: [0.1, -1], keyAmt: 0.45, rim: [0, -1], rimCol: rimCol || '#bcd2ff', rimAmt: 0.6 });
  // the boss delivers the line (shared by both versions); after: reacts per version
  function boss(tl, after) {
    const sp = talk(tl, 0.15, 1.35);
    return Object.assign({ outfit: 'boss', x: 300, s: 1.0, yaw: 0.55, breath: 0.6 + 0.6 * Math.sin(tl * 2.1), lean: tl < 1.4 ? 0.6 : 0.2,
      hands: { L: [-12, -68], R: [24, -70 + (tl < 1.3 ? Math.sin(tl * 6) * 2 : 0)] }, elbows: { L: [-1, 0.8], R: [1, 0.8] },
      face: { lid: 0.42 + blink(tl, 1.2), lower: 0.2, brow: 0.3, browAng: 0.2, look: [0.8, 0], mouth: { open: sp * 0.7, smirk: 0.6, smile: 0.1 } },
      light: OFFICE_LIGHT(), legs: true, feet: { L: [-8, 0], R: [12, 0] } }, after || {});
  }

  // ─────────────────────────────── 2 · REACTIVE — the bait, the slam, the spill; the room tilts red
  V.actions.c_reactive = function (tl) {
    const SLAM = 1.55, anger = ease.inOut(seg(tl, 0.5, 1.4)), up = ease.out(seg(tl, SLAM - 0.05, SLAM + 0.25)), yell = talk(tl, SLAM + 0.05, 2.7);
    const antic = tl > 1.35 && tl < SLAM ? ease.in(seg(tl, 1.35, SLAM)) : 0;   // anticipation: hands lift before the slam
    const handY = tl < 1.35 ? -68 : tl < SLAM ? -68 - 22 * antic : -68 + (tl < SLAM + 0.08 ? 0 : 0);
    const r = { outfit: 'reactive', x: 780, y: F - 36 * up, s: 1.0, yaw: -0.55, breath: 0.6 + (0.6 + 1.2 * up) * Math.sin(tl * (2.1 + 3 * up)), lean: V.lerp(0, 1.2, up),
      hands: { L: [-26, handY], R: [6, handY + 2] }, elbows: { L: [-1, 0.6], R: [1, 0.6] },
      face: { lid: V.lerp(0.15, 0, anger) + blink(tl, 0.3) * (1 - up), lower: 0.1, brow: V.lerp(0, -0.3, anger), browAng: V.lerp(0, 1.2, anger), look: [-0.85, 0], mouth: { open: tl > SLAM ? 0.35 + yell * 0.65 : 0, smile: V.lerp(0, -0.7, anger), width: 1.15, teeth: 1 } },
      light: OFFICE_LIGHT('#ff9aa0'), legs: true };
    const b = boss(tl, tl > SLAM + 0.3 ? { lean: -0.2, face: { lid: 0.5 + blink(tl, 1.2), lower: 0.3, brow: 0.5, browAng: 0, look: [0.8, -0.1], mouth: { smile: 0.5, smirk: 0.9 } } } : null);
    const shake = tl > SLAM && tl < SLAM + 0.14 ? 9 : 0, red = ease.out(seg(tl, SLAM, SLAM + 0.5));
    const spill = tl < SLAM ? 0 : seg(tl, SLAM, SLAM + 0.6);
    return {
      figs: [b, r], shake,
      back(g) { office(g, tl, red > 0 ? `rgba(120,10,20,${0.22 * red})` : null); chair(g, 211); chair(g, 869); tableTop(g); },
      front(g) { tableFront(g, (g2) => { laptop(g2, 470, 1); cup(g2, 740, TABLE_Y - 4, tl > SLAM && tl < SLAM + 0.25 ? Math.sin((tl - SLAM) / 0.25 * Math.PI) * 26 : 0, tl > SLAM ? 0.35 * Math.min(1, (tl - SLAM) * 5) : 0, spill); });
        if (red > 0) screen(g, () => { g.fillStyle = `rgba(229,33,43,${0.10 * red})`; g.fillRect(0, 0, 1080, 1920); }); },
    };
  };

  // ─────────────────────────────── 3 · STEADY — same bait; a slow blink, a sip, one calm line; the boss loses the room
  V.actions.c_steady = function (tl) {
    const BL = 1.45, SIP0 = 1.75, SIP1 = 2.35, LINE = 2.45, sip = ease.inOut(seg(tl, SIP0, SIP0 + 0.3)) * (1 - ease.inOut(seg(tl, SIP1, SIP1 + 0.25)));
    const slowBlink = tl > BL && tl < BL + 0.32 ? Math.sin((tl - BL) / 0.32 * Math.PI) : 0, sp = talk(tl, LINE, LINE + 0.95);
    const st = { outfit: 'steady', x: 780, s: 1.0, yaw: -0.5, breath: 0.6 + 0.5 * Math.sin(tl * 1.8), lean: -0.2 + 0.3 * ease.inOut(seg(tl, LINE, LINE + 0.5)), tilt: 0.05 * ease.inOut(seg(tl, LINE - 0.2, LINE + 0.3)),
      hands: { L: [-28, -68], R: [V.lerp(-4, -8, sip), V.lerp(-70, -133, sip)] }, elbows: { L: [-1, 0.6], R: [1, 0.7] },
      face: { lid: 0.4 + slowBlink * 0.6 + blink(tl, 2.2) * (tl > 3 ? 1 : 0), lower: 0.2, brow: tl > LINE ? 0.25 : 0, look: [-0.8, sip > 0.5 ? 0.3 : 0], mouth: { open: sp * 0.45, smile: 0.12 + 0.1 * ease.out(seg(tl, LINE + 1, LINE + 1.3)), smirk: tl > LINE + 1 ? -0.35 : 0 } },
      light: OFFICE_LIGHT('#9fd0ff'), legs: true };
    st.holdIn = { R: (g, h) => { if (sip > 0.02 || tl > SIP0) { g.save(); g.translate(h[0] + 3, h[1] - 6); g.scale(0.22, 0.22); cup(g, 0, 30, 0, 0, 0); g.restore(); } } };
    const lose = ease.inOut(seg(tl, LINE + 0.3, LINE + 1.0));
    const b = boss(tl, tl > LINE ? { lean: V.lerp(0.6, 0.1, lose), yaw: V.lerp(0.55, 0.35, lose), hands: { L: [-12, -68], R: [V.lerp(24, 6, lose), V.lerp(-70, -118, lose)] },
      face: { lid: 0.15 + blink(tl, 0.4), lower: 0, brow: V.lerp(0.3, 0.8, lose), browAng: V.lerp(0.2, -0.6, lose), look: [V.lerp(0.8, -0.3, lose), 0.4 * lose], mouth: { smile: -0.2 * lose, smirk: 0.6 * (1 - lose), width: 0.8 } } } : null);
    const cool = ease.out(seg(tl, LINE + 1.0, LINE + 1.6));
    return {
      figs: [b, st],
      back(g) { office(g, tl, `rgba(20,60,120,${0.10 + 0.08 * cool})`); chair(g, 211); chair(g, 869); tableTop(g); },
      front(g) { tableFront(g, (g2) => { laptop(g2, 470, 1); if (sip <= 0.02 && tl < SIP0) cup(g2, 760, TABLE_Y - 4, 0, 0, 0); else if (tl > SIP1 + 0.25) cup(g2, 760, TABLE_Y - 4, 0, 0, 0); });
        if (cool > 0) screen(g, () => { glow(g, 869, 900, 520, `rgba(245,185,66,${0.07 * cool})`); }); },
    };
  };

  // ─────────────────────────────── 4 · THE QUESTION — back at the bar: he raises a finger, presents the quiz
  function quizCard(g, x, y, k, t) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(-0.04 + Math.sin(t * 1.4) * 0.01);
    g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 60; g.fillStyle = '#111217'; V.roundRect(g, -190, -250, 380, 500, 22); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = '#E5212B'; V.roundRect(g, -160, -222, 104, 42, 21); g.fill(); text(g, 'FREE', -108, -200, 24, '#fff', { ls: '5px' });
    g.fillStyle = 'rgba(255,255,255,0.12)'; V.roundRect(g, 60, -222, 100, 42, 21); g.fill(); text(g, '2 MIN', 110, -200, 20, '#E8EAEE', { ls: '3px' });
    text(g, 'PERSONALITY QUIZ', 0, -130, 20, '#9a9da7', { ls: '6px' });
    ['Reactive', 'or', 'Steady?'].forEach((l, i) => text(g, l, 0, -60 + i * 62, i === 1 ? 34 : 58, i === 1 ? '#9a9da7' : '#F4F5F7', { font: '"Cormorant Garamond", serif', weight: 'italic 600' }));
    g.fillStyle = '#F4F5F7'; V.roundRect(g, -150, 150, 300, 64, 32); g.fill(); text(g, 'LINK IN BIO  →', 0, 183, 24, '#0d0e12', { ls: '3px' });
    g.restore();
  }
  V.actions.c_question = function (tl) {
    const fin = ease.out(seg(tl, 0.15, 0.45)) * (1 - ease.inOut(seg(tl, 1.4, 1.7))), present = ease.inOut(seg(tl, 1.45, 1.9));
    const n = { outfit: 'narrator', x: 360, s: 1.0, yaw: V.lerp(0.05, 0.4, present), breath: 0.6 + 0.6 * Math.sin(tl * 2.2), lean: 0.6,
      hands: { L: [-16, -74], R: [V.lerp(V.lerp(16, 12, fin), 44, present), V.lerp(V.lerp(-80, -122, fin), -104, present)] }, elbows: { L: [-1, 0.6], R: [1, 0.7] }, finger: { R: fin },
      face: { lid: 0.3 + blink(tl, 1.0), lower: 0.15, brow: 0.2 + 0.5 * fin, browR: 0.3 + 0.7 * fin, look: [present > 0.5 ? 0.6 : 0, 0], mouth: { smirk: 0.6, smile: 0.25 } }, light: NAR_LIGHT, legs: false };
    return {
      figs: [n],
      back(g) { lounge(g, tl + 4, 0.6); },
      front(g) { counter(g, null, tl); screen(g, () => { const k = V.pop(tl - 1.55, 0.22); if (k > 0) { glow(g, 760, 900, 420, 'rgba(245,185,66,0.12)'); quizCard(g, 760, 900, 0.92 * k, tl); } }); },
    };
  };
})();
