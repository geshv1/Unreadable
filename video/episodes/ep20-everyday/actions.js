/* Ep. 20 "EVERYDAY LIFE" — in the visual style of Ep. 10 "Health" (helpers below are Ep. 10's). No narrator.
   "Health is the one" — narrator cut. White jacked narrator (front rig) = host; red cap = "you".
   Every line gets its own illustrated world. World coordinates; cam.y = 207 keeps scenes inside the cinema panel
   (visible world ≈ y 680–1520 at zoom 0.9, x −60–1140; keep key content x 100–960). */
(function () {
  const V = window.V;
  const { kf, poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR;
  const ME = (o) => V.R(Object.assign({ x: 540, face: 1, pose: PO.stand, beam: 0, noReflect: true }, o));
  const host = (tl, sc, o) => Object.assign({ kind: 'steady', front: true, jacked: true, x: 540, s: 1.2, beamW: 1.15, beam: 0.55 }, V.narratorLife(tl + sc.start), o);
  const lin = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const bg = (g, ...stops) => { g.fillStyle = lin(g, 520, F, stops); g.fillRect(-400, 400, 1900, F - 400); };
  const ground = (g, top, bottom, line = null) => { g.fillStyle = lin(g, F, F + 260, [top, bottom]); g.fillRect(-400, F, 1900, 400); if (line) { g.strokeStyle = line; g.lineWidth = 3; g.beginPath(); g.moveTo(-400, F); g.lineTo(1500, F); g.stroke(); } };
  const glow = (g, x, y, r, color) => { const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, color); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const pool = (g, x, color, r = 420) => { g.save(); g.translate(x, F + 10); g.scale(1, 0.18); glow(g, 0, 0, r, color); g.restore(); };
  const text = (g, s, x, y, size, color, o = {}) => {
    g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
    if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; g.fillText(s, x, y); g.restore();
  };
  const DEG = Math.PI / 180;

  // ── shared set pieces
  const BED_TOP = F - 150;
  const lying = (o) => ME(Object.assign({ y: BED_TOP - 36, s: 0.76, rot: -Math.PI / 2 }, o));
  function window_(g, x, y, w, h, sky, inner) {
    g.save(); g.fillStyle = sky; g.fillRect(x - w / 2, y - h / 2, w, h);
    g.beginPath(); g.rect(x - w / 2, y - h / 2, w, h); g.clip(); if (inner) inner(); g.restore();
    g.save(); g.strokeStyle = '#c9cbd3'; g.lineWidth = 10; g.strokeRect(x - w / 2, y - h / 2, w, h);
    g.lineWidth = 6; g.beginPath(); g.moveTo(x, y - h / 2); g.lineTo(x, y + h / 2); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.stroke(); g.restore();
  }
  function rainIn(g, x, y, w, h, t, n = 26, col = 'rgba(180,200,230,0.5)') {
    const r = V.rng(5); g.save(); g.strokeStyle = col; g.lineWidth = 2.5;
    for (let i = 0; i < n; i++) { const rx = x - w / 2 + r() * w, sp = 700 + r() * 300, ry = y - h / 2 + ((r() * h + t * sp) % (h + 60)) - 30; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 6, ry + 26); g.stroke(); }
    g.restore();
  }
  function zzz(g, x, y, t) {
    for (let i = 0; i < 3; i++) { const u = ((t * 0.9 + i / 3) % 1); text(g, 'z', x + u * 70 + i * 6, y - u * 150, 30 + u * 34, '#e8eaee', { font: V.FONT.serif, weight: 400, alpha: Math.sin(u * Math.PI) * 0.9 }); }
  }
  function bill(g, x, y, rot, k = 1) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
    g.fillStyle = '#8fd49a'; g.strokeStyle = '#1d4a28'; g.lineWidth = 3; V.roundRect(g, -38, -18, 76, 36, 4); g.fill(); g.stroke();
    g.beginPath(); g.arc(0, 0, 11, 0, 6.283); g.stroke(); text(g, '$', 0, 1, 16, '#1d4a28');
    g.restore();
  }
  // tile icons for the four basics (outline glyphs)
  function basicIcon(g, kind, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'sleep') { g.beginPath(); g.arc(0, 0, 26, 0.6, 5.7); g.arc(12, -6, 20, 5.2, 1.2, true); g.closePath(); g.fill(); }
    else if (kind === 'water') { g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(18, -6, 24, 6, 24, 12); g.arc(0, 12, 24, 0, Math.PI); g.bezierCurveTo(-24, 6, -18, -6, 0, -30); g.fill(); }
    else if (kind === 'sun') { g.beginPath(); g.arc(0, 0, 14, 0, 6.283); g.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * 21, Math.sin(a) * 21); g.lineTo(Math.cos(a) * 31, Math.sin(a) * 31); g.stroke(); } }
    else if (kind === 'move') { g.beginPath(); g.arc(6, -26, 7, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(2, -16); g.lineTo(-4, 6); g.moveTo(0, -12); g.lineTo(16, -4); g.moveTo(0, -12); g.lineTo(-16, -6); g.moveTo(-4, 6); g.lineTo(10, 16); g.lineTo(8, 30); g.moveTo(-4, 6); g.lineTo(-16, 20); g.lineTo(-28, 18); g.stroke(); }
    g.restore();
  }
  const BASICS = ['sleep', 'water', 'sun', 'move'];
  function tile(g, kind, x, y, k, lit, size = 130) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = lit ? 'rgba(127,224,160,0.18)' : 'rgba(14,15,20,0.85)'; g.strokeStyle = lit ? '#7fe0a0' : 'rgba(255,255,255,0.35)'; g.lineWidth = 4;
    if (lit) { g.shadowColor = '#7fe0a0'; g.shadowBlur = 24; }
    V.roundRect(g, -size / 2, -size / 2, size, size, 24); g.fill(); g.stroke(); g.shadowBlur = 0;
    basicIcon(g, kind, 0, 0, size / 130, lit ? '#7fe0a0' : 'rgba(255,255,255,0.45)');
    g.restore();
  }

  // ─────────────────────────────── 1 · A HEALTHY MAN WANTS A THOUSAND THINGS — wishes orbit the narrator
  const WISH6 = [[175, 790, 'car'], [905, 790, 'money'], [135, 1030, 'followers'], [945, 1030, 'plane'], [215, 1260, 'trophy'], [865, 1260, 'watch']];
  const MINI = ['car', 'money', 'followers', 'plane', 'trophy', 'watch', 'heart'];
  V.actions.h_healthy = function (tl, sc) {
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'idle'], [0.5, 'explain'], [2.05, 'palms']]), s: kf(tl, [[0, 1.18], [3.3, 1.24]], ease.inOut) });
    return {
      figs: [n],
      back(g) {
        bg(g, '#14213f', '#3a2440', '#6a3326'); ground(g, '#2a1714', '#0c0807');
        glow(g, 540, 1000, 520, 'rgba(255,190,120,0.30)');
        V.geo(g, 'ring', 540, 1010, 330, tl * 0.2, 'rgba(255,220,170,0.7)', 0.35, 4);
        V.geo(g, 'ring', 540, 1010, 420, -tl * 0.12, 'rgba(255,220,170,0.5)', 0.18, 3);
        pool(g, 540, 'rgba(255,214,170,0.35)');
      },
      front(g) {
        WISH6.forEach(([x, y, kind], i) => { const at = 0.35 + i * 0.2; V.wish(g, kind, x + Math.sin(tl * 1.4 + i) * 8, y + Math.cos(tl * 1.7 + i) * 8, 0.9 * V.pop(tl - at, 0.18)); });
        if (tl > 2.15) {           // "…a THOUSAND things": the sky fills with small wishes
          for (let i = 0; i < 22; i++) {
            const a = i / 22 * 6.283 + tl * 0.35, r = 380 + (i % 3) * 55, x = 540 + Math.cos(a) * r * 1.05, y = 1010 + Math.sin(a) * r * 0.62;
            if (Math.abs(x - 540) < 210 && y > 740) continue;
            V.icon(g, MINI[i % MINI.length], x, y, 0.36 * V.pop(tl - 2.15 - i * 0.025, 0.14), 0.85);
          }
        }
      },
    };
  };

  // ─────────────────────────────── 2 · A SICK MAN WANTS ONLY ONE — hospital bed, the list falls, one wish
  function hospital(g, tl) {
    bg(g, '#173640', '#0f262d', '#0a171b'); ground(g, '#1d3036', '#0b1316', 'rgba(255,255,255,0.12)');
    g.save(); g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 2; for (let x = -100; x < 1200; x += 120) { g.beginPath(); g.moveTo(x, 1120); g.lineTo(x, F); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-300, 1120); g.lineTo(1400, 1120); g.stroke(); g.restore();
    window_(g, 610, 830, 260, 200, '#0c1a2a', () => { rainIn(g, 610, 830, 260, 200, tl, 22); });
    g.save(); g.strokeStyle = 'rgba(220,230,240,0.5)'; g.lineWidth = 3; for (let y = 740; y < 930; y += 22) { g.beginPath(); g.moveTo(482, y); g.lineTo(738, y); g.stroke(); } g.restore();
    g.save(); g.fillStyle = 'rgba(224,52,74,0.85)'; g.fillRect(140, 760, 70, 22); g.fillRect(164, 736, 22, 70); g.restore();   // wall cross
    glow(g, 540, 700, 600, 'rgba(160,220,230,0.10)');
  }
  V.actions.h_sick = function (tl) {
    const me = lying({ x: 690, pose: V.shift(PO.lie, 0, Math.sin(tl * 1.6) * 0.8), expr: tl < 1.1 ? 'sleepy' : 'tearful' });
    return {
      figs: [me],
      back(g) {
        hospital(g, tl);
        g.save(); g.translate(360, 0); g.scale(-1, 1); V.ivStand(g, 180, tl); g.restore();
        g.save(); g.strokeStyle = '#c9cbd3'; g.lineWidth = 7; g.beginPath(); g.moveTo(900, 980); g.lineTo(900, F - 4); g.moveTo(850, F - 4); g.lineTo(950, F - 4); g.stroke(); g.restore();
        V.heartMonitor(g, 900, 910, tl, 96, '#7fe0a0');
      },
      mid(g) { V.bed(g, 280, 730, BED_TOP, true, '#5a6b7a'); V.pillow(g, 340, BED_TOP - 4); },
      front(g) {
        V.bedBlanket(g, 470, 730, BED_TOP, '#8aa2b4');
        // last scene's wishes drop away, greyed
        if (tl < 0.8) WISH6.forEach(([x, y, kind], i) => { const u = seg(tl, i * 0.05, 0.55 + i * 0.05); V.icon(g, kind, x, y + 520 * u * u, 0.75, (1 - u) * 0.8); });
        const k = V.pop(tl - 1.2, 0.2);
        if (k > 0) {
          const h = V.figPoint(me, 'H');
          g.save(); g.fillStyle = 'rgba(18,19,26,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3;
          [[h[0] + 40, h[1] - 70, 9], [h[0] + 70, h[1] - 120, 14]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r * k, 0, 6.283); g.fill(); g.stroke(); });
          g.restore();
          const bx = h[0] + 130, by = h[1] - 250;
          V.wish(g, 'heart', bx, by, 1.15 * k);
          glow(g, bx, by, 200 * k, `rgba(224,52,74,${0.25 * k})`);
          text(g, 'HEALTHY AGAIN', bx, by + 105, 22, '#F4F5F7', { ls: '4px', alpha: seg(tl, 1.4, 1.6) });
        }
      },
    };
  };

  // ─────────────────────────────── 3 · RIGHT NOW, YOU WANT MORE MONEY — neon city, money rain, he points at you
  function skyline(g, seed, col, win, y0 = F, hMin = 220, hMax = 520) {
    const r = V.rng(seed); let x = -260;
    while (x < 1340) { const w = 80 + r() * 120, h = hMin + r() * (hMax - hMin), top = y0 - h;
      g.fillStyle = col; g.fillRect(x, top, w, h);
      for (let wy = top + 24; wy < y0 - 30; wy += 38) for (let wx = x + 14; wx < x + w - 18; wx += 28) { const v = r(); if (v > 0.72) { g.fillStyle = win[Math.floor(v * 10) % win.length]; g.fillRect(wx, wy, 12, 18); } }
      x += w + 8; }
  }
  const BILLS = Array.from({ length: 34 }, (_, i) => { const r = V.rng(100 + i); return [r() * 1300 - 120, r(), 0.7 + r() * 0.6, r() * 6, r() < 0.14]; });
  V.actions.h_money = function (tl, sc) {
    const gesture = V.frontGesture(tl, [[0, 'explain'], [0.78, 'point']]);
    const point = kf(tl, [[0, 0], [0.8, 0], [1.05, 1], [2.3, 1]], ease.inOut);
    const n = host(tl, sc, { gesture, point, firm: point > 0.5, s: kf(tl, [[0, 1.18], [1.0, 1.2], [2.3, 1.3]], ease.inOut), beam: 0.4 });
    const drawBills = (g, front) => BILLS.forEach(([x, r, k, ph, fr]) => { if (fr !== front) return; const y = 560 + ((r * 1000 + tl * (260 + k * 120)) % 1000); bill(g, x + Math.sin(tl * 2 + ph) * 20, y, Math.sin(tl * 3 + ph) * 0.8, k * (front ? 1.15 : 0.9)); });
    return {
      figs: [n],
      back(g) {
        bg(g, '#090b20', '#1a0d33', '#3a0f33'); ground(g, '#140a1c', '#050308', 'rgba(255,80,180,0.35)');
        glow(g, 540, 1200, 700, 'rgba(255,60,160,0.12)');
        skyline(g, 7, '#0c0a18', ['rgba(255,80,180,0.6)', 'rgba(80,220,255,0.55)', 'rgba(255,214,150,0.35)'], F, 260, 560);
        const fl = Math.sin(tl * 23) > -0.85 ? 1 : 0.4;
        g.save(); g.globalAlpha = fl; g.shadowColor = '#4cf2a0'; g.shadowBlur = 30; text(g, '$', 870, 840, 150, '#7dffbf', { font: V.FONT.serif, weight: 400 }); g.restore();
        drawBills(g, false);
        pool(g, 540, 'rgba(255,120,200,0.30)');
      },
      front(g) { drawBills(g, true); },
    };
  };

  // ─────────────────────────────── 4 · MORE FOLLOWERS — the counter runs, hearts rise from the phone
  V.actions.h_followers = function (tl) {
    const me = ME({ x: 330, pose: V.breathe(PO.phone, tl, 0.8, 4), expr: 'grin', headTilt: 0.05 });
    const u = ease.inOut(seg(tl, 0.05, 1.05));
    const val = Math.round(1240 + (98700 - 1240) * Math.pow(u, 1.6));
    const h = V.figPoint(me, 'hF');
    return {
      figs: [me],
      back(g) {
        bg(g, '#1a0b36', '#2c0f4f', '#120626'); ground(g, '#1a0c2c', '#07040c');
        glow(g, 700, 900, 520, 'rgba(170,90,255,0.22)');
        for (let i = 0; i < 6; i++) V.geo(g, 'circle', 120 + i * 180, 760 + Math.sin(tl * 2 + i) * 20, 8, 0, 'rgba(255,255,255,0.35)', 1, 3);
      },
      front(g) {
        V.phone(g, h[0] + 6, h[1] - 30, 0.15, 96, 'on');
        for (let i = 0; i < 9; i++) { const v = ((tl * 1.3 + i / 9) % 1); V.heart(g, h[0] + 20 + Math.sin(i * 2.3 + tl * 3) * 50 + v * 120, h[1] - 60 - v * 460, 1.2 + (i % 3) * 0.4, Math.sin(v * Math.PI)); }
        g.save(); g.translate(760, 930); const k = V.pop(tl, 0.16); g.scale(1.25 * k, 1.25 * k); V.counterPanel(g, 0, 0, 'FOLLOWERS', val.toLocaleString('en-US'), true); g.restore();
        V.notification && tl > 0.35 && V.icon(g, 'followers', 760, 1110 + (1 - V.pop(tl - 0.35, 0.16)) * 30, 1.1, V.pop(tl - 0.35, 0.16));
      },
    };
  };

  // ─────────────────────────────── 5 · A BETTER CAR — red car slides into the showroom
  V.actions.h_car = function (tl) {
    const u = ease.out(seg(tl, 0, 0.5)), cx = V.lerp(-420, 620, u), moving = 1 - seg(tl, 0.35, 0.55);
    const me = ME({ x: 220, pose: poseAt(tl, [[0, PO.stand], [0.45, PO.stand], [0.7, PO.present]]), expr: tl > 0.5 ? 'grin' : 'shock' });
    const CS = 3.9, cy = F - 25 * CS;
    return {
      figs: [me],
      back(g) {
        bg(g, '#0b0b10', '#15151d', '#1d1d27'); ground(g, '#24242e', '#0b0b10', 'rgba(255,255,255,0.25)');
        g.save(); g.fillStyle = lin(g, 560, F, ['rgba(255,240,220,0.25)', 'rgba(255,240,220,0.02)']);
        g.beginPath(); g.moveTo(560, 560); g.lineTo(680, 560); g.lineTo(980, F); g.lineTo(260, F); g.closePath(); g.fill(); g.restore();
        pool(g, 620, 'rgba(255,240,220,0.4)', 460);
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-200, 700 + i * 130); g.lineTo(1300, 700 + i * 130); g.stroke(); } g.restore();
      },
      front(g) {
        if (moving > 0) { g.save(); g.globalAlpha = 0.5 * moving; g.strokeStyle = '#ffffff'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { const y = cy - 70 + i * 22; g.beginPath(); g.moveTo(cx - 240 - i * 30, y); g.lineTo(cx - 200 - 160 * moving, y); g.stroke(); } g.restore(); }
        g.save(); g.translate(cx, F); g.scale(1, -0.5); g.globalAlpha = 0.25; V.icon(g, 'car', 0, -25 * CS, CS); g.restore();   // floor reflection
        V.icon(g, 'car', cx, cy, CS);
        if (tl > 0.5) { const k = V.pop(tl - 0.5, 0.15); g.save(); g.globalAlpha = 0.8 * (1 - seg(tl, 0.5, 1.2)); V.geo(g, 'ring', cx, cy - 20, 240 * k, 0, '#F2C14E', 0.6, 4); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 6 · BUT GET SICK FOR ONE WEEK… — rain, fever, the calendar flips
  const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  V.actions.h_sickWeek = function (tl) {
    const me = lying({ x: 770, pose: V.shift(PO.lie, Math.sin(tl * 40) * 0.35, 0), expr: 'sleepy', tint: 0.15 });
    const per = 0.25, d = Math.min(6, Math.floor(Math.max(0, tl - 0.2) / per)), flip = (Math.max(0, tl - 0.2) % per) / per;
    return {
      figs: [me],
      back(g) {
        bg(g, '#0e1526', '#0a0f1c', '#06080e'); ground(g, '#101522', '#05070b', 'rgba(255,255,255,0.1)');
        window_(g, 780, 820, 280, 240, '#0b1424', () => { rainIn(g, 780, 820, 280, 240, tl, 34); if (Math.sin(tl * 6) > 0.97) { g.fillStyle = 'rgba(200,220,255,0.25)'; g.fillRect(600, 650, 400, 400); } });
        glow(g, 780, 820, 360, 'rgba(120,160,230,0.12)');
        // wall calendar
        g.save(); g.translate(270, 830);
        g.fillStyle = '#f4f5f7'; g.strokeStyle = '#16171c'; g.lineWidth = 4; V.roundRect(g, -95, -105, 190, 210, 10); g.fill(); g.stroke();
        g.fillStyle = V.COL.red; g.fillRect(-95, -105, 190, 52); g.restore();
        text(g, 'DAY ' + (d + 1), 270, 752, 26, '#fff', { ls: '3px' });
        g.save(); g.translate(270, 790); g.scale(1, 1 - (d < 6 ? ease.in(flip) * 0.95 : 0)); text(g, DAYS[d], 0, 60, 58, '#16171c'); g.restore();
        for (let i = 0; i <= d; i++) { g.save(); g.strokeStyle = V.COL.red; g.lineWidth = 4; const x = 200 + i * 23; g.beginPath(); g.moveTo(x - 7, 912); g.lineTo(x + 7, 926); g.moveTo(x + 7, 912); g.lineTo(x - 7, 926); g.stroke(); g.restore(); }
      },
      mid(g) { V.bed(g, 360, 810, BED_TOP, true, '#3a4256'); V.pillow(g, 420, BED_TOP - 4); },
      front(g) {
        V.bedBlanket(g, 550, 810, BED_TOP, '#3a4660');
        const h = V.figPoint(me, 'H');
        V.sweat(g, h[0], h[1], tl, 1, 4);
        V.thermometer(g, 560, 1010, 0.35 + 0.6 * ease.inOut(seg(tl, 0.1, 1.9)));
        text(g, (37.1 + 2.4 * ease.inOut(seg(tl, 0.1, 1.9))).toFixed(1) + '°', 640, 900, 40, '#ff4660', { align: 'left' });
      },
    };
  };

  // ─────────────────────────────── 7 · AND THE WHOLE LIST DISAPPEARS — strike, strike, gone
  const LIST = [['MORE MONEY', 'money'], ['FOLLOWERS', 'followers'], ['NEW CAR', 'car'], ['TRAVEL', 'plane'], ['PROMOTION', 'trophy'], ['NICE WATCH', 'watch']];
  V.actions.h_list = function (tl) {
    const gone = ease.in(seg(tl, 1.2, 1.8));
    return {
      figs: [],
      back(g) {
        bg(g, '#1c140c', '#120d08', '#080604'); ground(g, '#2a1e14', '#0a0705');
        glow(g, 540, 760, 640, 'rgba(255,190,120,0.18)');
        g.save(); g.fillStyle = '#3a2a1c'; g.fillRect(-300, 1290, 1700, 110); g.restore();   // desk top
      },
      front(g) {
        g.save(); g.translate(540, 1010 - gone * 40); g.rotate(-0.03 + gone * 0.1); g.globalAlpha = 1 - gone;
        g.fillStyle = '#efe7d3'; g.strokeStyle = '#16171c'; g.lineWidth = 4; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30;
        V.roundRect(g, -270, -300, 540, 600, 14); g.fill(); g.shadowBlur = 0; g.stroke();
        text(g, 'Things I want', 0, -240, 52, '#16171c', { font: '"Cormorant Garamond", serif', weight: 'italic 600' });
        LIST.forEach(([s, ic], i) => {
          const y = -150 + i * 78, at = 0.15 + i * 0.13, st = ease.out(seg(tl, at, at + 0.14));
          V.icon(g, ic, -190, y, 0.42, 1 - st * 0.6);
          text(g, s, -140, y, 32, st > 0.5 ? 'rgba(22,23,28,0.45)' : '#16171c', { align: 'left' });
          if (st > 0) { g.strokeStyle = V.COL.red; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-230, y + 2); g.lineTo(-230 + 460 * st, y - 4); g.stroke(); }
        });
        g.restore();
        if (gone > 0) {               // paper turns to drifting flakes
          const r = V.rng(77);
          for (let i = 0; i < 70; i++) { const x0 = 280 + r() * 520, y0 = 720 + r() * 580, v = gone * (0.6 + r() * 0.8);
            g.save(); g.globalAlpha = (1 - gone) * 0.9 + 0.1 * (1 - v); g.fillStyle = r() < 0.15 ? V.COL.red : '#efe7d3';
            g.translate(x0 + v * (180 + r() * 300), y0 - v * (260 + r() * 300)); g.rotate(v * 6 + r()); g.fillRect(-7, -5, 14, 10); g.restore(); }
        }
      },
    };
  };

  // ─────────────────────────────── 8 · SUDDENLY YOU'D TRADE EVERYTHING — the heart outweighs it all
  V.actions.h_trade = function (tl) {
    const LAND = 0.95;
    const tilt = tl < LAND ? -0.85 : V.lerp(-0.85, 1, 1 - Math.exp(-(tl - LAND) * 9) * Math.cos((tl - LAND) * 16));
    const sx = 540, sy = 930, a = tilt * 0.32, rx = sx + Math.cos(a) * 300, ry = sy + Math.sin(a) * 300;
    const jolt = tl > LAND && tl < LAND + 0.3 ? Math.sin((tl - LAND) / 0.3 * Math.PI) * 30 : 0;
    return {
      figs: [],
      shake: tl > LAND && tl < LAND + 0.14 ? 9 : 0,
      back(g) {
        bg(g, '#1e1b17', '#14120f', '#0b0a08'); ground(g, '#2c2823', '#0c0b09', 'rgba(242,193,78,0.35)');
        for (const x of [20, 1060]) { g.save(); g.fillStyle = lin(g, 640, F, ['#3a352d', '#1d1a15']); g.fillRect(x - 55, 660, 110, F - 660); g.fillStyle = '#F2C14E'; g.globalAlpha = 0.7; g.fillRect(x - 70, 640, 140, 22); g.fillRect(x - 70, F - 26, 140, 22); g.restore(); }
        glow(g, 540, 900, 520, 'rgba(242,193,78,0.14)');
        pool(g, 540, 'rgba(242,193,78,0.3)');
      },
      front(g) {
        V.scale(g, sx, sy, tilt,
          (px, py) => { const j = -jolt; V.icon(g, 'money', px - 50, py - 26 + j, 0.85); V.icon(g, 'car', px + 40, py - 22 + j * 1.2, 0.75); V.icon(g, 'trophy', px - 20, py - 92 + j * 1.4, 0.8); V.icon(g, 'watch', px + 62, py - 84 + j * 1.1, 0.6); },
          (px, py) => { if (tl >= LAND) { glow(g, px, py - 40, 200, 'rgba(224,52,74,0.35)'); V.heart(g, px, py - 38, 3.4 * (1 + 0.06 * Math.sin(tl * 9))); } });
        if (tl < LAND) { const u = ease.in(seg(tl, 0.35, LAND)); const hy = V.lerp(560, ry + 112 - 38, u); if (tl > 0.3) { glow(g, rx, hy, 180, 'rgba(224,52,74,0.3)'); V.heart(g, rx, hy, 3.4 * V.pop(tl - 0.3, 0.12)); } }
      },
    };
  };

  // ─────────────────────────────── 9 · JUST TO BREATHE EASY — open sky, lungs fill
  V.actions.h_breathe = function (tl) {
    const k = 0.5 - 0.5 * Math.cos(tl * 3.6);
    const me = ME({ x: 800, s: 0.62, pose: V.lerpPose(PO.stand, PO.inhale, k), expr: 'smile' });
    return {
      figs: [me],
      back(g) {
        bg(g, '#3d7fb8', '#78b6df', '#cfe9f6');
        const r = V.rng(9); for (let i = 0; i < 6; i++) { const x = ((r() * 1500 + tl * (30 + r() * 30)) % 1600) - 300, y = 690 + r() * 260; g.save(); g.globalAlpha = 0.75; g.fillStyle = '#ffffff'; for (const [dx, dy, rr] of [[0, 0, 46], [44, 8, 36], [-44, 10, 34], [16, -24, 34]]) { g.beginPath(); g.arc(x + dx, y + dy, rr, 0, 6.283); g.fill(); } g.restore(); }
        g.fillStyle = '#5fa65a'; g.beginPath(); g.moveTo(-400, F + 10); g.quadraticCurveTo(300, F - 150, 1500, F - 20); g.lineTo(1500, 1800); g.lineTo(-400, 1800); g.closePath(); g.fill();
        g.fillStyle = '#3f8445'; g.beginPath(); g.moveTo(-400, F + 60); g.quadraticCurveTo(700, F - 60, 1500, F + 40); g.lineTo(1500, 1800); g.lineTo(-400, 1800); g.closePath(); g.fill();
      },
      front(g) {
        const lx = 430, ly = 960;
        glow(g, lx, ly, 330, `rgba(255,255,255,${0.3 + 0.3 * k})`);
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.lineCap = 'round';
        for (let i = 0; i < 5; i++) { const u = (tl * 0.9 + i / 5) % 1, x = V.lerp(-60 + i * 30, lx - 10, u), y = V.lerp(700 + i * 40, ly - 170, u); g.globalAlpha = Math.sin(u * Math.PI) * 0.8; g.beginPath(); g.moveTo(x - 50, y); g.quadraticCurveTo(x - 25, y - 16, x, y); g.stroke(); }
        g.restore();
        V.lungs(g, lx, ly, k, 2.1);
      },
    };
  };

  // ─────────────────────────────── 10 · TO SLEEP THROUGH THE NIGHT — moonlit room, the clock runs to morning
  function bedroom(g, tl, warm) {
    bg(g, '#101a3a', '#0b1230', '#070a18'); ground(g, '#0e1430', '#05070f', 'rgba(255,255,255,0.08)');
    window_(g, 800, 820, 250, 250, warm > 0 ? `rgb(${V.lerp(14, 240, warm)},${V.lerp(26, 150, warm)},${V.lerp(64, 90, warm)})` : '#0e1a40', () => {
      g.fillStyle = '#f4f1e0'; g.shadowColor = '#f4f1e0'; g.shadowBlur = 40; g.globalAlpha = 1 - warm; g.beginPath(); g.arc(850, 770, 46, 0, 6.283); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#0e1a40'; g.globalAlpha = 1 - warm; g.beginPath(); g.arc(868, 760, 40, 0, 6.283); g.fill(); g.globalAlpha = 1; g.shadowBlur = 0;
      if (warm > 0) { g.fillStyle = '#ffd38a'; g.beginPath(); g.arc(800, 945 - warm * 70, 50, 0, 6.283); g.fill(); }
    });
    g.save(); g.fillStyle = warm > 0 ? `rgba(255,200,120,${0.10 + 0.12 * warm})` : 'rgba(170,190,255,0.10)';
    g.beginPath(); g.moveTo(675, 945); g.lineTo(925, 945); g.lineTo(760, F); g.lineTo(380, F); g.closePath(); g.fill(); g.restore();
    if (warm > 0) glow(g, 540, 1000, 700, `rgba(255,170,90,${0.18 * warm})`);
  }
  V.actions.h_sleep = function (tl) {
    const me = lying({ x: 700, pose: V.shift(PO.lie, 0, -Math.sin(tl * 1.5) * 0.7), expr: 'sleepy' });
    const warm = ease.inOut(seg(tl, 1.15, 1.65));
    return {
      figs: [me],
      back(g) { bedroom(g, tl, warm); V.wallClock(g, 300, 820, 78, 23 + 8 * ease.inOut(seg(tl, 0.05, 1.5))); },
      mid(g) { V.bed(g, 290, 740, BED_TOP, true, '#2b3f6b'); V.pillow(g, 350, BED_TOP - 4); },
      front(g) { V.bedBlanket(g, 480, 740, BED_TOP, '#2f4a80'); const h = V.figPoint(me, 'H'); zzz(g, h[0] + 30, h[1] - 50, tl); },
    };
  };

  // ─────────────────────────────── 11 · TO WALK WITHOUT PAIN — dawn park, the limp fades into a stride
  V.actions.h_walk = function (tl) {
    const heal = ease.inOut(seg(tl, 0.45, 1.25));
    const ph = tl * 9.5, x = V.lerp(170, 800, tl / 1.77);
    const limp = (1 - heal) * Math.max(0, Math.sin(ph)) * 5;
    const me = ME({ x, s: 0.9, pose: V.shift(V.walkPose(ph, PO.stand, V.lerp(5, 12, heal)), 0, limp), expr: heal < 0.5 ? 'strain' : 'smile' });
    const knee = V.figPoint(me, 'kF');
    return {
      figs: [me],
      back(g) {
        bg(g, '#2a2452', '#7a4a6a', '#f2955c');
        V.sunrise(g, 720, 1230, 0.45 + 0.35 * tl / 1.77);
        g.fillStyle = '#3a2848'; g.beginPath(); g.moveTo(-400, 1240); g.quadraticCurveTo(200, 1120, 600, 1220); g.quadraticCurveTo(900, 1290, 1500, 1180); g.lineTo(1500, F); g.lineTo(-400, F); g.closePath(); g.fill();
        g.fillStyle = '#261a32';
        for (const [tx, h] of [[60 - tl * 20, 330], [1010 - tl * 20, 380], [880 - tl * 12, 250]]) { g.fillRect(tx - 10, F - h, 20, h); g.beginPath(); g.arc(tx, F - h, 90, 0, 6.283); g.arc(tx - 60, F - h + 50, 70, 0, 6.283); g.arc(tx + 60, F - h + 50, 70, 0, 6.283); g.fill(); }
        ground(g, '#3a2a30', '#120c10');
        g.save(); g.strokeStyle = 'rgba(255,210,170,0.35)'; g.lineWidth = 4; g.setLineDash([40, 30]); g.lineDashOffset = tl * 200; g.beginPath(); g.moveTo(-300, F + 40); g.lineTo(1400, F + 40); g.stroke(); g.restore();
      },
      front(g) {
        if (heal < 1) { const p = 0.6 + 0.4 * Math.sin(tl * 14); glow(g, knee[0], knee[1], 70, `rgba(224,52,74,${0.75 * (1 - heal) * p})`); }
      },
    };
  };

  // ─────────────────────────────── 12 · HEALTH IS THE ONE — the narrator presents a giant 1
  V.actions.h_one = function (tl, sc) {
    const n = host(tl, sc, { x: 300, s: 1.1, gesture: V.frontGesture(tl, [[0, 'explain'], [0.25, 'present']]), look: tl > 0.25 && tl < 0.9 ? [0.6, 0] : [0, 0] });
    const k = V.pop(tl - 0.1, 0.2);
    return {
      figs: [n],
      back(g) {
        bg(g, '#06261e', '#05190f', '#020a07'); ground(g, '#082018', '#020806');
        glow(g, 760, 1000, 560, 'rgba(127,224,160,0.18)');
        V.geo(g, 'ring', 760, 1020, 330, tl * 0.25, 'rgba(127,224,160,1)', 0.35, 4);
        pool(g, 300, 'rgba(200,255,220,0.25)');
      },
      front(g) {
        g.save(); g.translate(760, 1340); g.scale(k, k); V.bigDigit(g, '1', 0, 0, 760, '#F4F5F7'); g.restore();
        if (tl > 0.4) { const kk = V.pop(tl - 0.4, 0.15); V.heart(g, 760, 1385, 2.2 * kk * (1 + 0.08 * Math.sin(tl * 10))); }
      },
    };
  };

  // ─────────────────────────────── 13 · EVERYTHING ELSE IS THE ZEROS BEHIND IT — 1 0 0 0 0 0
  const ZX = [140, 290, 440, 590, 740, 890], ZICON = ['money', 'car', 'followers', 'plane', 'trophy'];
  const ZY = 1170, ZS = 300;
  function zeroRow(g, tl, o = {}) {
    const grey = o.grey || 0;
    const col = (a) => `rgba(${Math.round(V.lerp(244, 120, grey))},${Math.round(V.lerp(245, 122, grey))},${Math.round(V.lerp(247, 130, grey))},${a})`;
    for (let i = 1; i < 6; i++) {
      const at = o.all ? -1 : 0.15 + (i - 1) * 0.2, k = V.pop(tl - at, 0.16);
      if (k <= 0) continue;
      const x = o.zx ? o.zx(i) : ZX[i];
      g.save(); g.translate(x, ZY); g.scale(k, k); V.bigDigit(g, '0', 0, 0, ZS, col(1), o.zAlpha != null ? o.zAlpha : 1); g.restore();
      if (o.icons !== false) V.icon(g, ZICON[i - 1], x, ZY + 90, 0.55 * k, (1 - grey * 0.75) * (o.iconAlpha != null ? o.iconAlpha : 1));
    }
  }
  function zeroSet(g, tl, desat = 0) {
    bg(g, `rgb(${V.lerp(8, 22, desat)},${V.lerp(32, 24, desat)},${V.lerp(42, 28, desat)})`, `rgb(${V.lerp(4, 12, desat)},${V.lerp(14, 12, desat)},${V.lerp(18, 14, desat)})`, '#030505');
    ground(g, '#081418', '#020405');
    g.save(); g.strokeStyle = `rgba(127,224,220,${0.08 * (1 - desat)})`; g.lineWidth = 2; for (let y = 760; y < F; y += 70) { g.beginPath(); g.moveTo(-300, y); g.lineTo(1400, y); g.stroke(); } g.restore();
    glow(g, 140, 1060, 300, `rgba(127,224,160,${0.2 * (1 - desat)})`);
  }
  V.actions.h_zeros = function (tl) {
    return {
      figs: [],
      back(g) { zeroSet(g, tl); },
      front(g) {
        V.bigDigit(g, '1', ZX[0], ZY, ZS + 40, '#7fe0a0');
        V.heart(g, ZX[0], ZY + 90, 1.6 * (1 + 0.08 * Math.sin(tl * 9)));
        text(g, 'HEALTH', ZX[0], ZY + 160, 22, '#7fe0a0', { ls: '4px' });
        zeroRow(g, tl);
        if (tl > 1.35) { const k = V.pop(tl - 1.35, 0.16); g.save(); g.translate(540, 790); g.scale(k, k); text(g, '= 100,000', 0, 0, 104, '#F4F5F7', { font: '"Cormorant Garamond", serif', weight: 'italic 500' }); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 14 · LOSE THE ONE, AND IT'S ALL WORTH NOTHING — the 1 cracks and falls
  V.actions.h_lose = function (tl) {
    const FALL0 = 0.45, LAND = 0.86, SLAM = 2.2;
    const desat = ease.inOut(seg(tl, 0.7, 1.6));
    const grey = ease.inOut(seg(tl, 1.15, 1.7));
    const merge = ease.in(seg(tl, 1.75, SLAM));
    const z = tl - SLAM, bk = z < 0 ? 0 : z < 0.12 ? V.lerp(2.4, 1, ease.in(z / 0.12)) : 1 + 0.03 * Math.sin(tl * 6);
    return {
      figs: [],
      shake: (tl > LAND && tl < LAND + 0.12 ? 7 : 0) + (z > 0 && z < 0.2 ? 12 : 0),
      back(g) { zeroSet(g, tl, desat); },
      front(g) {
        // the one: tremble, crack, topple off the edge
        const f = ease.in(seg(tl, FALL0, LAND));
        if (tl < LAND + 0.3) {
          const tr = tl < FALL0 ? Math.sin(tl * 60) * 3 * seg(tl, 0.05, 0.3) : 0;
          g.save(); g.translate(ZX[0] + 60 + tr - f * 40, ZY + f * 380); g.rotate(-f * 1.3); g.globalAlpha = 1 - seg(tl, LAND, LAND + 0.3);
          V.bigDigit(g, '1', -60, 0, ZS + 40, '#7fe0a0');
          if (tl > 0.25) { g.strokeStyle = '#0a1a12'; g.lineWidth = 5; g.beginPath(); g.moveTo(-70, -230); g.lineTo(-52, -160); g.lineTo(-74, -110); g.lineTo(-56, -40); g.stroke(); }
          g.restore();
          V.heart(g, ZX[0], ZY + 90 + f * 300, 1.6, 1 - seg(tl, LAND - 0.2, LAND + 0.1));
        }
        if (tl < SLAM) zeroRow(g, tl, { all: true, grey, zx: (i) => V.lerp(ZX[i], 540, merge), zAlpha: 1 - merge * 0.6, iconAlpha: 1 - seg(tl, 1.4, 1.9) });
        if (tl < 1.3) text(g, '= 100,000', 540, 790, 104, '#F4F5F7', { font: '"Cormorant Garamond", serif', weight: 'italic 500', alpha: 1 - seg(tl, 0.6, 1.0) });
        if (bk > 0) {
          g.save(); g.translate(540, 1010); g.scale(bk, bk);
          g.strokeStyle = V.COL.red; g.lineWidth = 42; g.shadowColor = V.COL.red; g.shadowBlur = 50;
          g.beginPath(); g.ellipse(0, 0, 140, 200, 0, 0, 6.283); g.stroke(); g.shadowBlur = 0; g.strokeStyle = '#ffd0d5'; g.lineWidth = 8; g.stroke(); g.restore();
          text(g, 'WORTH', 540, 1290, 26, '#9a9da7', { ls: '6px', alpha: seg(tl, SLAM + 0.15, SLAM + 0.35) });
        }
        if (z > 0 && z < 0.4) { g.save(); g.globalAlpha = 1 - z / 0.4; g.fillStyle = '#fff'; g.fillRect(-400, 400, 1900, 1200); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 15 · YOU DON'T NEED A MIRACLE — a glowing cure, crossed out
  V.actions.h_miracle = function (tl, sc) {
    const shakeHead = tl > 0.35 && tl < 1.1 ? Math.sin((tl - 0.35) * 14) * 0.07 * (1 - seg(tl, 0.8, 1.1)) : 0;
    const n = host(tl, sc, { x: 320, s: 1.12, gesture: V.frontGesture(tl, [[0, 'explain'], [0.5, 'palms']]), headTilt: shakeHead, smile: false });
    const xk = ease.out(seg(tl, 0.85, 1.05)), xk2 = ease.out(seg(tl, 0.98, 1.18));
    const bx = 790, by = 1060 + Math.sin(tl * 2.2) * 12;
    return {
      figs: [n],
      back(g) {
        bg(g, '#1e0f36', '#160a28', '#0a0512'); ground(g, '#140a20', '#05030a');
        glow(g, bx, by, 360, `rgba(120,230,255,${0.22 * (1 - xk2 * 0.6)})`);
        pool(g, 320, 'rgba(220,200,255,0.25)');
      },
      front(g) {
        g.save(); g.translate(bx, by); g.globalAlpha = 1 - xk2 * 0.45;
        g.fillStyle = 'rgba(150,240,255,0.25)'; g.strokeStyle = '#e8eaee'; g.lineWidth = 6;
        g.beginPath(); g.moveTo(-28, -170); g.lineTo(28, -170); g.lineTo(28, -100); g.quadraticCurveTo(110, -60, 110, 30); g.quadraticCurveTo(110, 120, 0, 120); g.quadraticCurveTo(-110, 120, -110, 30); g.quadraticCurveTo(-110, -60, -28, -100); g.closePath(); g.fill(); g.stroke();
        g.save(); g.clip(); g.fillStyle = '#5ef0ff'; g.shadowColor = '#5ef0ff'; g.shadowBlur = 30; g.beginPath(); g.moveTo(-120, -10 + Math.sin(tl * 5) * 6); g.quadraticCurveTo(0, -30 - Math.sin(tl * 5) * 6, 120, -10); g.lineTo(120, 130); g.lineTo(-120, 130); g.closePath(); g.fill(); g.restore();
        g.fillStyle = '#c9a36b'; g.fillRect(-34, -198, 68, 30); g.strokeRect(-34, -198, 68, 30);
        for (let i = 0; i < 7; i++) { const a = tl * 1.6 + i * 0.9, r = 150 + (i % 3) * 30; const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.7 - 20; g.fillStyle = '#ffffff'; g.globalAlpha = (0.5 + 0.5 * Math.sin(tl * 6 + i)) * (1 - xk2); g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 4, y); g.lineTo(x, y + 12); g.lineTo(x - 4, y); g.closePath(); g.fill(); }
        g.restore();
        text(g, 'MIRACLE CURE', bx, by + 165, 24, '#c8f6ff', { ls: '5px', alpha: 1 - xk2 * 0.5 });
        g.save(); g.strokeStyle = V.COL.red; g.lineWidth = 18; g.lineCap = 'round'; g.shadowColor = V.COL.red; g.shadowBlur = 20;
        if (xk > 0) { g.beginPath(); g.moveTo(bx - 150, by - 180); g.lineTo(bx - 150 + 300 * xk, by - 180 + 340 * xk); g.stroke(); }
        if (xk2 > 0) { g.beginPath(); g.moveTo(bx + 150, by - 180); g.lineTo(bx + 150 - 300 * xk2, by - 180 + 340 * xk2); g.stroke(); }
        g.restore();
      },
    };
  };

  // ─────────────────────────────── 16 · YOU NEED THE BORING BASICS — plain concrete, four tiles
  const TILE4 = [[175, 920], [175, 1170], [905, 920], [905, 1170]];
  V.actions.h_basics = function (tl, sc) {
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'explain'], [0.75, 'count']]), s: kf(tl, [[0, 1.14], [1.7, 1.2]], ease.inOut), beam: 0.4 });
    return {
      figs: [n],
      back(g) {
        bg(g, '#2b2b2e', '#222224', '#151516'); ground(g, '#262628', '#0d0d0e', 'rgba(255,255,255,0.12)');
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 3; for (let x = -120; x < 1300; x += 240) { g.beginPath(); g.moveTo(x, 600); g.lineTo(x, F); g.stroke(); } g.restore();
        pool(g, 540, 'rgba(255,255,255,0.18)');
      },
      front(g) {
        TILE4.forEach(([x, y], i) => { tile(g, BASICS[i], x, y, V.pop(tl - (0.35 + i * 0.14), 0.16), false); });
      },
    };
  };

  // ─────────────────────────────── 17 · SLEEP. WATER. SUNLIGHT. MOVEMENT. — four worlds, one per word
  const BEATS = [0, 1.055, 1.872, 2.93];
  function pushup(t) {
    const down = 0.5 - 0.5 * Math.cos(2 * Math.PI * (t / 0.5));
    const hx = V.lerp(54, 35, down);
    return [Object.assign({}, PO.stand, { hB: [hx - 2, -86], hF: [hx, -87], fB: [0, -4], fF: [3, -4], hd: [2, -1], eB: [0.4, 1], eF: [0.4, 1] }), (58 + 10 * down) * DEG];
  }
  V.actions.h_four = function (tl) {
    const b = tl < BEATS[1] ? 0 : tl < BEATS[2] ? 1 : tl < BEATS[3] ? 2 : 3, bt = tl - BEATS[b];
    let figs = [], back, mid, front;
    if (b === 0) {
      const me = lying({ x: 700, pose: V.shift(PO.lie, 0, -Math.sin(tl * 1.5) * 0.7), expr: 'sleepy' });
      figs = [me];
      back = (g) => bedroom(g, tl, 0);
      mid = (g) => { V.bed(g, 290, 740, BED_TOP, true, '#2b3f6b'); V.pillow(g, 350, BED_TOP - 4); };
      front = (g) => { V.bedBlanket(g, 480, 740, BED_TOP, '#2f4a80'); const h = V.figPoint(me, 'H'); zzz(g, h[0] + 30, h[1] - 50, tl); };
    } else if (b === 1) {
      const me = ME({ x: 330, face: 1, pose: V.lerpPose(PO.stand, PO.drink, ease.out(seg(bt, 0, 0.3))), expr: 'smile' });
      figs = [me];
      const lvl = ease.out(seg(bt, 0.05, 0.75));
      back = (g) => { bg(g, '#0c4a6a', '#08344c', '#041a26'); ground(g, '#0a2a3a', '#03101a', 'rgba(140,220,255,0.3)'); glow(g, 720, 1050, 460, 'rgba(120,220,255,0.2)'); };
      front = (g) => {
        V.glass(g, V.figPoint(me, 'hF'));
        const gx = 720, top = 840, bot = 1330, w0 = 140, w1 = 115;
        g.save(); g.beginPath(); g.moveTo(gx - w0, top); g.lineTo(gx + w0, top); g.lineTo(gx + w1, bot); g.lineTo(gx - w1, bot); g.closePath();
        g.fillStyle = 'rgba(200,235,255,0.12)'; g.fill(); g.save(); g.clip();
        const wy = V.lerp(bot, top + 60, lvl);
        g.fillStyle = 'rgba(90,200,255,0.75)'; g.beginPath(); g.moveTo(gx - 200, wy); for (let x = -200; x <= 200; x += 20) g.lineTo(gx + x, wy + Math.sin(x * 0.05 + bt * 10) * 8); g.lineTo(gx + 200, bot + 10); g.lineTo(gx - 200, bot + 10); g.closePath(); g.fill();
        for (let i = 0; i < 8; i++) { const u = (bt * 1.2 + i / 8) % 1; g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(gx - 80 + i * 22, V.lerp(bot - 10, wy + 10, u), 5, 0, 6.283); g.fill(); }
        g.restore();
        g.strokeStyle = '#e8eaee'; g.lineWidth = 7; g.beginPath(); g.moveTo(gx - w0, top); g.lineTo(gx - w1, bot); g.lineTo(gx + w1, bot); g.lineTo(gx + w0, top); g.stroke(); g.restore();
        if (bt < 0.6) { g.save(); g.fillStyle = 'rgba(120,210,255,0.9)'; g.fillRect(gx - 9, 560, 18, V.lerp(0, 1, seg(bt, 0, 0.15)) * (V.lerp(bot, top + 60, lvl) - 560)); g.restore(); }
      };
    } else if (b === 2) {
      const me = ME({ x: 340, face: 1, pose: V.lerpPose(PO.stand, PO.armsUp, ease.out(seg(bt, 0.05, 0.35))), expr: 'smile' });
      figs = [me];
      back = (g) => { bg(g, '#3a1d4a', '#b0503a', '#f6a24e'); V.sunrise(g, 720, 1260, 0.55 + 0.45 * ease.out(seg(bt, 0, 0.8))); glow(g, 720, 1100, 700, 'rgba(255,200,120,0.25)'); ground(g, '#5a2e22', '#1a0c08'); };
      front = (g) => { g.save(); g.globalAlpha = 0.5; g.strokeStyle = '#ffd38a'; g.lineWidth = 6; for (let i = 0; i < 10; i++) { const a = -Math.PI + i * Math.PI / 9 + bt * 0.2; g.beginPath(); g.moveTo(720 + Math.cos(a) * 160, 1150 + Math.sin(a) * 160); g.lineTo(720 + Math.cos(a) * 240, 1150 + Math.sin(a) * 240); g.stroke(); } g.restore(); };
    } else {
      const [p, rot] = pushup(bt + 0.25);
      const me = ME({ x: 280, s: 1.0, rot, pose: p, expr: 'focus' });
      figs = [me];
      back = (g) => { bg(g, '#0f3a24', '#0b2a1a', '#06160d'); ground(g, '#143220', '#04100a', 'rgba(127,224,160,0.35)'); glow(g, 540, 1200, 600, 'rgba(127,224,160,0.14)');
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-300, F + 30 + i * 40); g.lineTo(1400, F + 30 + i * 40); g.stroke(); } g.restore(); };
      front = (g) => { const v = Math.round(1 + bt * 4); text(g, 'REPS', 800, 950, 30, '#9a9da7', { ls: '6px' }); text(g, String(v), 800, 1060, 170, '#7fe0a0', { font: '"Cormorant Garamond", serif', weight: 'italic 600' }); };
    }
    const flash = 1 - seg(bt, 0, 0.12);
    return {
      figs,
      back, mid,
      front(g) {
        if (front) front(g);
        BASICS.forEach((kind, i) => tile(g, kind, 540 + (i - 1.5) * 165, 735, 1, i <= b, 110));
        if (b > 0 && flash > 0) { g.save(); g.globalAlpha = flash * 0.5; g.fillStyle = '#fff'; g.fillRect(-400, 400, 1900, 1200); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 18 · EVERY SINGLE DAY — sun and moon wheel round, the streak fills
  V.actions.h_daily = function (tl) {
    const u = seg(tl, 0.1, 1.35), days = u * 7, n = Math.min(7, Math.floor(days + 0.5));
    const day = 0.5 - 0.5 * Math.cos(days * 2 * Math.PI);
    const ang = Math.PI + days * 2 * Math.PI;
    const mix = (a, b2) => a.map((v, i) => Math.round(V.lerp(v, b2[i], day)));
    const sky1 = mix([10, 16, 40], [70, 140, 200]), sky2 = mix([6, 10, 24], [180, 210, 230]);
    return {
      figs: [],
      back(g) {
        bg(g, `rgb(${sky1})`, `rgb(${sky2})`);
        const cx = 540, cy = 1330, R = 460;
        g.save(); g.fillStyle = '#FFC46B'; g.shadowColor = '#FFB347'; g.shadowBlur = 40; g.beginPath(); g.arc(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R * 0.9, 56, 0, 6.283); g.fill();
        g.fillStyle = '#f4f1e0'; g.shadowColor = '#f4f1e0'; g.beginPath(); g.arc(cx - Math.cos(ang) * R, cy - Math.sin(ang) * R * 0.9, 40, 0, 6.283); g.fill(); g.restore();
        g.fillStyle = '#123020'; g.beginPath(); g.moveTo(-400, 1300); g.quadraticCurveTo(540, 1200, 1500, 1300); g.lineTo(1500, 1800); g.lineTo(-400, 1800); g.closePath(); g.fill();
      },
      front(g) {
        const k = V.pop(tl, 0.16); g.save(); g.translate(540, 1200); g.scale(1.3 * k, 1.3 * k); V.streak(g, 0, 0, n); g.restore();
        if (n >= 7) text(g, '7 / 7', 540, 1370, 34, '#7fe0a0', { ls: '6px', alpha: seg(tl, 1.3, 1.45) });
      },
    };
  };

  // ─────────────────────────────── 19 · YOU DON'T NOTICE HEALTH… UNTIL IT'S GONE — the battery drains behind your back
  V.actions.h_notice = function (tl) {
    const GONE = 1.92;
    const lvl = tl < GONE ? V.lerp(1, 0.04, ease.in(seg(tl, 0.15, GONE))) : 0;
    const turned = tl > GONE + 0.05;
    const me = ME({ x: 600, face: turned ? -1 : 1,
      pose: turned ? poseAt(tl, [[GONE + 0.05, PO.flinch], [GONE + 0.5, PO.stand]]) : V.set(PO.type, 'hF', [36, -60 + Math.sin(tl * 7) * 1.2]),
      expr: turned ? 'shock' : 'focus' });
    const blink = tl > GONE ? (Math.sin(tl * 16) > 0 ? 1 : 0.35) : 1;
    return {
      figs: [me],
      back(g) {
        bg(g, '#0d1322', '#0a0e19', '#06080d'); ground(g, '#0e1220', '#04060a', 'rgba(255,255,255,0.08)');
        window_(g, 720, 800, 480, 250, '#0a1020', () => { skyline(g, 31, '#060912', ['rgba(255,214,150,0.4)', 'rgba(170,190,230,0.3)'], 935, 80, 210); });
        glow(g, 780, 1120, 300, 'rgba(159,195,255,0.18)');
        if (tl > GONE) glow(g, 300, 1000, 600, `rgba(224,52,74,${0.18 * blink})`);
      },
      mid(g) { V.desk(g, 770, true, 1); },
      front(g) {
        g.save(); g.globalAlpha = blink; V.battery(g, 250, 930, lvl, 0.78); g.restore();
        text(g, 'HEALTH', 242, 845, 24, '#9a9da7', { ls: '6px' });
        text(g, Math.round(lvl * 100) + '%', 242, 1020, 40, lvl > 0.2 ? '#F4F5F7' : '#ff4660', { alpha: blink });
        if (turned) { const h = V.figPoint(me, 'H'); text(g, '!', h[0] + 10, h[1] - 120, 90, '#ff4660', { font: V.FONT.serif, weight: 400, alpha: V.pop(tl - GONE - 0.05, 0.12) }); }
      },
    };
  };

  // ─────────────────────────────── 20 · PROTECT IT WHILE YOU STILL HAVE IT — hand on heart, then the point
  V.actions.h_protect = function (tl, sc) {
    const gesture = V.frontGesture(tl, [[0, 'chest'], [0.72, 'point']]);
    const point = kf(tl, [[0, 0], [0.72, 0], [0.98, 1], [2.1, 1]], ease.inOut);
    const n = host(tl, sc, { x: 600, gesture, point, firm: true, smile: false, s: kf(tl, [[0, 1.2], [2.0, 1.32]], ease.inOut), beamWarm: 0.6 });
    const k = V.pop(tl - 0.15, 0.2);
    return {
      figs: [n],
      back(g) {
        bg(g, '#241632', '#6a2a36', '#c0603a'); V.sunrise(g, 600, 1240, 0.5 + 0.3 * tl / 2);
        ground(g, '#3a1c1a', '#0e0606');
        pool(g, 600, 'rgba(255,200,150,0.35)');
      },
      front(g) {
        if (k <= 0) return;
        const x = 200, y = 930;
        glow(g, x, y, 220 * k, 'rgba(224,52,74,0.3)');
        g.save(); g.translate(x, y); g.scale(k, k);
        g.fillStyle = 'rgba(14,15,20,0.85)'; g.strokeStyle = '#F4F5F7'; g.lineWidth = 6;
        g.beginPath(); g.moveTo(0, -130); g.quadraticCurveTo(70, -100, 110, -100); g.quadraticCurveTo(115, 40, 0, 130); g.quadraticCurveTo(-115, 40, -110, -100); g.quadraticCurveTo(-70, -100, 0, -130); g.closePath(); g.fill(); g.stroke();
        g.restore();
        V.heart(g, x, y - 4, 3 * k * (1 + 0.07 * Math.sin(tl * 9)));
      },
    };
  };

  // ─────────────────────────────── 21 · AND WHAT BETTER WAY TO BE HEALTHY — the narrator, warm and open
  V.actions.h_better = function (tl, sc) {
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'explain'], [0.95, 'palms']]), s: kf(tl, [[0, 1.16], [1.8, 1.24]], ease.inOut), beamWarm: 0.4 });
    return {
      figs: [n],
      back(g) {
        bg(g, '#0c2a2a', '#103a30', '#0a1e18'); ground(g, '#0c221c', '#030a08');
        glow(g, 540, 980, 560, 'rgba(127,224,160,0.16)');
        V.geo(g, 'ring', 540, 1010, 330, tl * 0.2, 'rgba(127,224,160,1)', 0.3, 4);
        V.geo(g, 'triangle', 170 + Math.sin(tl * 1.3) * 10, 800, 34, tl * 0.5, '#7fe0a0', 0.6);
        V.geo(g, 'circle', 900, 860 + Math.sin(tl * 1.6) * 10, 18, 0, '#F2C14E', 0.7, 5);
        pool(g, 540, 'rgba(200,255,220,0.28)');
      },
    };
  };

  // ─────────────────────────────── 22 · …FIRST STRENGTHENING YOUR MIND — the brain lights up, the meter fills
  function brain(g, x, y, s, t, k) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.shadowColor = '#c08cff'; g.shadowBlur = 30 * k;
    g.fillStyle = '#f2b7c8'; g.strokeStyle = '#16171c'; g.lineWidth = 5;
    for (const sx of [-1, 1]) {
      g.beginPath(); g.moveTo(0, -78); g.bezierCurveTo(sx * 60, -96, sx * 118, -60, sx * 112, -6); g.bezierCurveTo(sx * 124, 40, sx * 86, 78, sx * 40, 72); g.bezierCurveTo(sx * 18, 84, 0, 70, 0, 60); g.closePath(); g.fill(); g.stroke();
    }
    g.shadowBlur = 0; g.strokeStyle = 'rgba(22,23,28,0.7)'; g.lineWidth = 4; g.lineCap = 'round';
    for (const sx of [-1, 1]) for (const [a, b2, c, d] of [[20, -50, 70, -40], [30, -10, 90, 0], [24, 30, 70, 40], [60, -70, 90, -30]]) { g.beginPath(); g.moveTo(sx * a, b2); g.quadraticCurveTo(sx * (a + c) / 2, b2 - 16, sx * c, d); g.stroke(); }
    g.restore();
    // firing synapses
    const r = V.rng(12);
    for (let i = 0; i < 14; i++) { const px = x + (r() - 0.5) * 220 * s, py = y + (r() - 0.6) * 150 * s, on = Math.sin(t * 7 + i * 1.7) > 0.4; if (on && k > 0.3) glow(g, px, py, 26, 'rgba(255,240,200,0.9)'); }
  }
  const MINDWORDS = [['FOCUS', 200, 820], ['DISCIPLINE', 880, 860], ['CALM', 230, 1180]];
  V.actions.h_mind = function (tl) {
    const k = ease.out(seg(tl, 0.05, 0.4)), lift = Math.sin(tl * 2.4) * 10;
    return {
      figs: [],
      back(g) {
        bg(g, '#120c34', '#1c1048', '#0a0620'); ground(g, '#120a2c', '#040210');
        glow(g, 540, 980, 560, `rgba(192,140,255,${0.24 * k})`);
        for (let i = 0; i < 3; i++) { const u = ((tl * 0.8 + i / 3) % 1); g.save(); g.globalAlpha = (1 - u) * 0.5 * k; g.strokeStyle = '#c08cff'; g.lineWidth = 4; g.beginPath(); g.ellipse(540, 990, 160 + u * 380, (160 + u * 380) * 0.8, 0, 0, 6.283); g.stroke(); g.restore(); }
      },
      front(g) {
        brain(g, 540, 990 + lift, 1.9 * (0.8 + 0.2 * V.pop(tl, 0.2)), tl, k);
        MINDWORDS.forEach(([w, x, y], i) => { const kk = V.pop(tl - 0.35 - i * 0.22, 0.16); if (kk <= 0) return;
          g.save(); g.translate(x, y + Math.sin(tl * 2 + i) * 8); g.scale(kk, kk); g.font = `700 26px ${V.FONT.sans}`; g.letterSpacing = '5px'; const tw = g.measureText(w).width;
          g.fillStyle = 'rgba(14,10,30,0.9)'; g.strokeStyle = '#c08cff'; g.lineWidth = 3; V.roundRect(g, -tw / 2 - 22, -28, tw + 44, 56, 28); g.fill(); g.stroke(); g.restore();
          text(g, w, x + 3, y + Math.sin(tl * 2 + i) * 8, 26 * kk, '#F4F5F7', { ls: '5px', weight: 700 }); });
        V.labelMeter(g, 330, 1330, 420, 'MIND', 0.12 + 0.86 * ease.inOut(seg(tl, 0.2, 1.8)), '#c08cff');
      },
    };
  };

  // ─────────────────────────────── 23 · YOUR BODY — one clean overhead press
  V.actions.h_body = function (tl) {
    const me = ME({ x: 470, face: 1, s: 1.05, pose: V.shift(poseAt(tl, [[0, PO.liftChest], [0.42, PO.press]]), tl < 0.42 ? Math.sin(tl * 40) * 0.8 : 0, 0), expr: tl < 0.4 ? 'strain' : 'focus' });
    return {
      figs: [me],
      back(g) {
        bg(g, '#2a0d12', '#1c090d', '#0a0406'); ground(g, '#22100f', '#070303', 'rgba(224,52,74,0.35)');
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 10; for (const x of [140, 860]) { g.beginPath(); g.moveTo(x, 700); g.lineTo(x, F); g.stroke(); } g.beginPath(); g.moveTo(140, 760); g.lineTo(860, 760); g.stroke(); g.restore();
        glow(g, 470, 1000, 480, 'rgba(224,52,74,0.18)');
        pool(g, 470, 'rgba(255,200,180,0.3)');
      },
      front(g) { V.barbell(g, V.figPoint(me, 'hF'), 0.4, tl); V.labelMeter(g, 330, 1330, 420, 'BODY', 0.15 + 0.8 * ease.out(seg(tl, 0.05, 0.8)), V.COL.red); },
    };
  };

  // ─────────────────────────────── 24 · PROTECTING YOURSELF FROM PEOPLE THAT PULL YOU DOWN — the leashes burn off
  const PULLER = Object.assign({}, PO.stand, { C: [-9, -85], P: [-4, -55], hB: [20, -72], hF: [26, -74], fB: [-20, -5], fF: [12, -5], hd: [-2, 0] });
  const DOUBTS = [["YOU CAN'T.", 150, 800], ['BE REALISTIC.', 900, 840], ['WHO DO YOU THINK YOU ARE?', 540, 720]];
  V.actions.h_pull = function (tl) {
    const FREE = 0.55, BACK = 2.25;
    const rise = ease.inOut(seg(tl, FREE, FREE + 0.4));
    const mePose = tl < FREE ? V.lerpPose(PO.stand, PO.kneel, ease.out(seg(tl, 0, 0.3))) : tl < FREE + 0.4 ? V.lerpPose(PO.kneel, PO.stand, rise) : V.lerpPose(PO.stand, PO.cross, ease.inOut(seg(tl, 1.0, 1.3)));
    const me = ME({ x: 540, pose: V.shift(mePose, tl < FREE ? Math.sin(tl * 30) * 0.6 : 0, 0), expr: tl < FREE ? 'strain' : 'focus', beam: 0.8 });
    const back = ease.inOut(seg(tl, BACK, BACK + 0.5));
    const SH = [[170, 1], [300, 1], [900, -1]].map(([x, face], i) => V.X({ kind: 'shadow', x: x - face * back * 60, face, s: 0.9 - (i === 1 ? 0.1 : 0), depth: i === 1 ? 'back' : undefined,
      pose: tl < FREE + 0.1 ? V.shift(PULLER, Math.sin(tl * 9 + i) * 1.2, 0) : V.lerpPose(PULLER, PO.stumble, ease.out(seg(tl, FREE + 0.1, FREE + 0.4)) * (1 - seg(tl, 1.2, 1.6)) ), tint: 0, noReflect: true }));
    const neck = V.figPoint(me, 'neck');
    const shieldK = V.pop(tl - FREE, 0.2);
    return {
      figs: [...SH, me],
      shake: tl > FREE && tl < FREE + 0.1 ? 6 : 0,
      back(g) {
        bg(g, '#16101a', '#120a12', '#070407'); ground(g, '#140c12', '#050204');
        glow(g, 540, 1050, 500, `rgba(224,52,74,${0.16 * (1 - rise)})`);
        if (rise > 0) glow(g, 540, 1050, 520, `rgba(255,240,220,${0.16 * rise})`);
      },
      front(g) {
        SH.forEach((f, i) => { const h = V.figPoint(f, 'hF');
          if (tl < FREE) V.leash(g, h, neck, 40, 1, 16);
          else if (tl < FREE + 0.7) V.leashDissolve(g, h, neck, ease.out(seg(tl, FREE, FREE + 0.7)), 4 + i); });
        if (shieldK > 0) {
          g.save(); g.globalAlpha = 0.9 * (1 - back * 0.4); g.strokeStyle = '#F4F5F7'; g.lineWidth = 5; g.shadowColor = '#ffffff'; g.shadowBlur = 24;
          g.beginPath(); g.ellipse(540, F - 10, 230 * shieldK, 520 * shieldK, 0, Math.PI, 2 * Math.PI); g.stroke(); g.restore();
          g.save(); g.globalAlpha = 0.07; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(540, F - 10, 230 * shieldK, 520 * shieldK, 0, Math.PI, 2 * Math.PI); g.fill(); g.restore();
        }
        // their words bounce off the shield
        DOUBTS.forEach(([w, x, y], i) => {
          const at = 0.95 + i * 0.32, u = seg(tl, at, at + 0.75); if (u <= 0) return;
          const kk = V.pop(tl - at, 0.14), hit = ease.out(seg(u, 0.35, 1)), dir = x < 540 ? -1 : x > 540 ? 1 : 0;
          const px = V.lerp(x, x + dir * 60, hit), py = y - hit * 40 + (dir === 0 ? -hit * 10 : 0);
          g.save(); g.globalAlpha = 1 - ease.in(seg(u, 0.55, 1)); g.translate(px, py); g.scale(kk, kk); g.rotate(dir * hit * 0.2);
          g.font = `800 34px ${V.FONT.sans}`; g.letterSpacing = '2px'; const tw = g.measureText(w).width;
          g.fillStyle = 'rgba(8,8,10,0.92)'; g.strokeStyle = V.COL.red; g.lineWidth = 3; V.roundRect(g, -tw / 2 - 22, -34, tw + 44, 68, 12); g.fill(); g.stroke();
          g.fillStyle = '#ff8090'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, 2, 2); g.restore();
        });
      },
    };
  };

  // ─────────────────────────────── 25 · CTA — the book, then the free quiz, then the link
  function quizCard(g, x, y, k, t) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(0.035);
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40; g.fillStyle = '#121318'; V.roundRect(g, -140, -200, 280, 400, 18); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3; g.stroke();
    g.save(); g.beginPath(); V.roundRect(g, -140, -200, 280, 400, 18); g.clip(); g.fillStyle = V.COL.red; g.fillRect(-140, -200, 280, 58); g.restore();
    text(g, 'FREE', 0, -170, 26, '#fff', { ls: '8px' });
    text(g, 'Personality', 0, -110, 40, '#F4F5F7', { font: '"Cormorant Garamond", serif', weight: 'italic 600' });
    text(g, 'Quiz', 0, -70, 40, '#F4F5F7', { font: '"Cormorant Garamond", serif', weight: 'italic 600' });
    const pick = Math.floor(t * 1.4) % 3;
    ['Reactive', 'Steady', 'Unreadable'].forEach((o, i) => {
      const yy = -10 + i * 58, on = i === pick;
      g.fillStyle = on ? 'rgba(224,52,74,0.16)' : 'rgba(255,255,255,0.05)'; g.strokeStyle = on ? V.COL.red : 'rgba(255,255,255,0.25)'; g.lineWidth = 2.5;
      V.roundRect(g, -112, yy - 22, 224, 44, 10); g.fill(); g.stroke();
      g.beginPath(); g.arc(-86, yy, 9, 0, 6.283); g.stroke(); if (on) { g.fillStyle = V.COL.red; g.beginPath(); g.arc(-86, yy, 5, 0, 6.283); g.fill(); }
      text(g, o, -64, yy + 1, 22, '#E8EAEE', { align: 'left', weight: 600 });
    });
    g.fillStyle = 'rgba(255,255,255,0.12)'; V.roundRect(g, -56, 160, 112, 30, 15); g.fill();
    text(g, '2 MIN', 0, 176, 18, '#C9CBD3', { ls: '4px', weight: 700 });
    g.restore();
  }
  V.actions.h_cta = function (tl, sc) {
    const QUIZ = 1.9, LINK = 4.1;
    const slide = ease.inOut(seg(tl, QUIZ - 0.1, QUIZ + 0.3));
    const n = host(tl, sc, { x: V.lerp(230, 180, slide), s: V.lerp(1.08, 1.0, slide), gesture: V.frontGesture(tl, [[0, 'present'], [LINK - 0.05, 'point']]), point: kf(tl, [[0, 0], [LINK - 0.05, 0], [LINK + 0.2, 1]], ease.inOut), look: tl < LINK ? [0.4, 0] : [0, 0], beam: 0.9 });
    return {
      figs: [n],
      back(g) { bg(g, '#120c14', '#1e0c16', '#2a0c14'); ground(g, '#1a0a10', '#060204'); V.geo(g, 'ring', V.lerp(640, 660, slide), 930, 330, tl * 0.2, 'rgba(224,52,74,1)', 0.35, 4); },
      front(g) {
        V.bookCover(g, V.img.cover, V.lerp(640, 500, slide), V.lerp(930, 940, slide), V.lerp(560, 470, slide), V.pop(tl, 0.2), -0.04 + Math.sin(tl * 1.5) * 0.01);
        if (tl > QUIZ) { const kk = V.pop(tl - QUIZ, 0.2); text(g, '+', 676, 940, 70 * kk, V.COL.red, { font: V.FONT.serif, weight: 400 }); quizCard(g, 840, 950, 0.92 * kk, tl - QUIZ); }
        if (tl > LINK) {
          const k = V.pop(tl - LINK, 0.16);
          g.save(); g.translate(640, 1300); g.scale(k, k);
          g.fillStyle = '#F4F5F7'; V.roundRect(g, -190, -38, 380, 76, 38); g.fill();
          g.fillStyle = '#0d0e12'; g.font = `800 32px ${V.FONT.sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '5px';
          g.fillText('LINK IN BIO →', 4, 2); g.restore();
        }
      },
    };
  };

  // ══════════════════════════════════════════════ EP. 20 · EVERYDAY LIFE (Ep. 10 style) ══════════════════════════════════════════════
  const MARKER = '"Permanent Marker", "Archivo", sans-serif';
  const RED = '#E5212B', GOLD = '#F2C14E';
  // the title: big handwritten letters slammed onto black — no fade, just there
  V.actions.z20_title = function (tl) {
    return { figs: [], overlay(g) {
      g.fillStyle = '#000'; g.fillRect(0, 0, V.W, V.H);
      const k = ease.out(V.clamp(tl / 0.18)), s2 = 1.1 - 0.1 * k;
      g.save(); g.translate(540, 930); g.rotate(-0.05); g.scale(s2, s2);
      g.font = `400 215px ${MARKER}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      for (const [txt, x, y] of [['EVERYDAY', 0, -115], ['LIFE', 40, 110]]) {   // big and bold: a thick stroke under a solid fill
        g.strokeStyle = '#F4F5F7'; g.lineWidth = 14; g.strokeText(txt, x, y); g.fillStyle = '#F4F5F7'; g.fillText(txt, x, y); }
      g.strokeStyle = RED; g.lineWidth = 16; g.lineCap = 'round';
      const u = ease.out(V.clamp((tl - 0.2) / 0.3)); g.beginPath(); g.moveTo(-150, 245); g.quadraticCurveTo(40, 262, -150 + 400 * u, 236 - 8 * u); g.stroke();
      g.restore();
    } };
  };
  // a twin-bell alarm clock on the nightstand, rattling while it rings
  function alarmClock(g, x, y, tl, ringing) {
    const j = ringing ? Math.sin(tl * 70) * 3 : 0, r2 = ringing ? Math.sin(tl * 70) * 0.06 : 0;
    g.save(); g.translate(x + j, y); g.rotate(r2);
    g.fillStyle = '#e8eaee'; g.strokeStyle = '#16171c'; g.lineWidth = 4;
    for (const dx of [-26, 26]) { g.beginPath(); g.arc(dx, -46, 14, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); }
    g.beginPath(); g.arc(0, 0, 44, 0, 6.283); g.fillStyle = RED; g.fill(); g.stroke();
    g.beginPath(); g.arc(0, 0, 34, 0, 6.283); g.fillStyle = '#f4f5f7'; g.fill(); g.stroke();
    g.strokeStyle = '#16171c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -24); g.moveTo(0, 0); g.lineTo(0, 22); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(-24, 40); g.lineTo(-32, 54); g.moveTo(24, 40); g.lineTo(32, 54); g.stroke();
    g.restore();
    if (ringing) { g.save(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; g.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const R = 64 + i * 18; g.beginPath(); g.arc(x, y - 6, R, s > 0 ? -0.6 : Math.PI - 0.4, s > 0 ? 0.4 : Math.PI + 0.6); g.stroke(); } g.restore(); }
  }
  // the dream: a soft thought cloud with the things he wants cycling through it — cash, the car, the plane, the watch
  function dream(g, hx, hy, k, tl, pop, side = 0) {   // side 1 = beside the head (for a standing man), not above it
    if (k <= 0) return;
    g.save(); if (pop > 0) g.globalAlpha = 1 - pop;
    [[hx + 30, hy - 40, 10], [hx + 64, hy - 92, 17], [hx + 100, hy - 152, 25]].forEach(([x, y, rr], i) => { if (k > 0.2 + i * 0.2) { g.fillStyle = '#f4f5f7'; g.beginPath(); g.arc(x, y, rr, 0, 6.283); g.fill(); } });
    const cx = hx + 200 + 90 * side, cy = hy - 300 + 210 * side, r = (150 - 25 * side) * k * (1 + pop * 0.3);
    g.translate(cx, cy);
    g.fillStyle = '#f4f5f7'; g.shadowColor = 'rgba(242,193,78,0.55)'; g.shadowBlur = 40;
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.2, lr = r * (0.36 + 0.06 * Math.sin(i * 2.3)), px = Math.cos(a) * r * 0.97, py = Math.sin(a) * r * 0.74; g.moveTo(px + lr, py); g.arc(px, py, lr, 0, 6.283); }
    g.fill(); g.beginPath(); g.ellipse(0, 0, r * 1.15, r * 0.85, 0, 0, 6.283); g.fill(); g.shadowBlur = 0;
    const kinds = ['money', 'car', 'plane', 'watch'], kind = kinds[Math.floor(tl / 0.5) % 4];
    const ik = ease.out(V.clamp(((tl % 0.5)) / 0.15));
    glow(g, 0, 0, r * 0.9, 'rgba(242,193,78,0.35)');
    V.icon(g, kind, 0, 6, (kind === 'car' ? 1.6 : 1.9) * (1 - 0.15 * side) * k * (0.85 + 0.15 * ik), 1 - pop);
    g.restore();
  }
  const dayLabel = (g, txt, a = 1) => { g.save(); g.globalAlpha = a; g.translate(540, 1395); g.rotate(-0.03); text(g, txt, 0, 0, 66, '#F4F5F7', { font: MARKER, weight: 400 }); g.restore(); };

  // 7:00. The alarm → he lies there, eyes open, dreaming of more → it rings again: the dream pops → the edge of the bed. Day 1.
  V.actions.z20_wake = function (tl) {
    const POP = 2.45, SIT = 2.7;
    const ringing = tl < 0.75 || (tl > POP - 0.12 && tl < SIT);
    const me = lying({ x: 700, pose: V.shift(PO.lie, 0, -Math.sin(tl * 1.5) * 0.6), expr: tl > POP - 0.1 ? 'shock' : tl < 0.75 ? 'sleepy' : 'neutral' });
    const slump = Object.assign({}, PO.sitHigh, { C: [8, -62], hd: [4, 8], hF: [24, -40], hB: [20, -38] });
    const sitting = ME({ x: 700, pose: V.breathe(slump, tl, 1, 1.4), expr: 'sleepy' });
    const dk = ease.out(seg(tl, 0.9, 1.4)), pop = ease.out(seg(tl, POP, POP + 0.18));
    return {
      figs: [tl < SIT ? me : sitting],
      cam: { z: tl < SIT ? 1 : 1.06 },
      back(g) { bedroom(g, tl, 0.75); V.wallClock(g, 300, 820, 78, 7); },
      mid(g) { V.bed(g, 290, 740, BED_TOP, true, '#2b3f6b'); V.pillow(g, 350, BED_TOP - 4);
        g.fillStyle = '#1d2440'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 6; g.fillRect(150, F - 170, 120, 170); g.strokeRect(150, F - 170, 120, 170); alarmClock(g, 210, F - 226, tl, ringing); },
      front(g) { if (tl < SIT) { V.bedBlanket(g, 480, 740, BED_TOP, '#2f4a80'); const h = V.figPoint(me, 'H'); dream(g, h[0], h[1], dk * (1 - pop) + (pop > 0 ? 1 - pop : 0) * 0, tl - 0.9, pop); } },
      overlay(g) { if (tl >= SIT) dayLabel(g, 'Day 1', ease.out(V.clamp((tl - SIT - 0.1) / 0.2))); },
    };
  };

  // ── the four-types quiz card (from Ep. 17)
  const WHITE = '#F4F5F7';
  const TYPES = [['NICE GUY', 'Liked by everyone,', 'respected by no one.'], ['OVERTHINKER', 'Sees every move,', 'makes none.'],
    ['HOTHEAD', 'Strong, and', 'easy to control.'], ['DREAMER', 'Big plans', 'every Monday.']];
  function quizCard4(g, x, y, k, tl, t0, scan) {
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
      const cx = (i % 2 ? 1 : -1) * (TW / 2 + GX / 2), cy = top + TH / 2 + Math.floor(i / 2) * (TH + GY), on = scan === i;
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

  // ─────────────────────────────── 3 · the tram in the rain: the neon city slides past, he hangs from the strap, dreaming of a plane
  V.actions.z20_bus = function (tl) {
    const me = ME({ x: 470, pose: V.breathe(V.set(PO.reachUp || PO.stand, 'hF', [10, -128]), tl, 1, 2.2), expr: 'neutral', headTilt: 0.08 * Math.sin(tl * 2) });
    const sway = Math.sin(tl * 3.2) * 6;
    return {
      figs: [Object.assign(me, { x: 470 + sway })], cam: { z: 1.02 },
      back(g) {
        bg(g, '#120a24', '#1c0f36', '#0a0614'); ground(g, '#1a1426', '#06040a', 'rgba(255,255,255,0.1)');
        g.save(); g.beginPath(); V.roundRect(g, 90, 660, 900, 420, 26); g.clip();   // the long tram window, the city sliding by
        g.fillStyle = '#0d0a1e'; g.fillRect(90, 660, 900, 420);
        g.translate(-((tl * 420) % 700), 0); skyline(g, 11, '#0a0816', ['rgba(255,80,180,0.6)', 'rgba(80,220,255,0.55)', 'rgba(255,214,150,0.4)'], 1080, 160, 380); g.translate(700, 0); skyline(g, 11, '#0a0816', ['rgba(255,80,180,0.6)', 'rgba(80,220,255,0.55)', 'rgba(255,214,150,0.4)'], 1080, 160, 380);
        g.restore(); rainIn(g, 540, 870, 900, 420, tl, 40, 'rgba(190,210,255,0.45)');
        g.strokeStyle = '#c9cbd3'; g.lineWidth = 10; g.beginPath(); V.roundRect(g, 90, 660, 900, 420, 26); g.stroke();
        g.strokeStyle = '#8a8d96'; g.lineWidth = 6; g.beginPath(); g.moveTo(-100, 600); g.lineTo(1200, 600); g.stroke();   // the rail + straps
        for (const x of [230, 470, 710, 950]) { g.beginPath(); g.moveTo(x, 600); g.lineTo(x, 640); g.stroke(); g.beginPath(); g.arc(x, 655, 15, 0, 6.283); g.stroke(); }
        glow(g, 540, 900, 600, 'rgba(255,80,180,0.10)');
      },
      front(g) { const h = V.figPoint(me, 'H'); dream(g, h[0], h[1], ease.out(seg(tl, 0.5, 0.9)), 0.5, 0, 1); },
    };
  };

  // ─────────────────────────────── 4 · the office: endless rows, a clock whose hands race, the paper stack grows
  V.actions.z20_desk = function (tl) {
    const me = ME({ x: 380, pose: V.set(PO.type, 'hF', [36, -60 + Math.sin(tl * 9) * 1.2]), expr: 'sleepy' });
    return {
      figs: [me], cam: { z: 1.0 + 0.04 * V.clamp(tl / 2.6) },
      back(g) {
        bg(g, '#0f1a22', '#0b141b', '#060a0e'); ground(g, '#0e161d', '#04070a', 'rgba(255,255,255,0.08)');
        V.wallClock(g, 820, 760, 90, 9 + tl * 4);
        g.save(); g.translate(540, 700); g.strokeStyle = 'rgba(127,224,160,0.12)'; g.lineWidth = 2;   // the spreadsheet on the wall, row after row
        for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) g.strokeRect(-430 + c * 70, -40 + r * 34 + ((tl * 60) % 34), 66, 30);
        g.restore();
      },
      mid(g) { V.desk(g, 560, true, 1);
        const n = 3 + Math.floor(tl * 6); g.fillStyle = '#e8eaee'; g.strokeStyle = '#16171c'; g.lineWidth = 2;
        for (let i = 0; i < n; i++) { g.fillRect(620 + (i % 2) * 2, F - 250 - i * 7, 70, 6); g.strokeRect(620 + (i % 2) * 2, F - 250 - i * 7, 70, 6); } },
      front(g) { const h = V.figPoint(me, 'H'); dream(g, h[0], h[1], ease.out(seg(tl, 0.7, 1.1)), 1.0, 0, 1); },
    };
  };

  // ─────────────────────────────── 5 · the wheel: a giant ring, he runs inside it and the world doesn't move
  V.actions.z20_wheel = function (tl) {
    const cx = 540, cy = F - 330, R = 330, rot = tl * 3.2;
    const me = ME({ x: cx, pose: V.walkPose(tl * 16, PO.stand, 16), expr: 'strain', y: F - 2 });
    return {
      figs: [me], cam: { z: 0.98 },
      back(g) {
        bg(g, '#16082a', '#22103e', '#0c0418'); ground(g, '#180a28', '#05020a');
        glow(g, cx, cy, 600, 'rgba(170,90,255,0.18)');
        g.save(); g.translate(cx, cy); g.rotate(rot); g.strokeStyle = 'rgba(200,170,255,0.9)'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, R, 0, 6.283); g.stroke();
        g.lineWidth = 4; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke(); }
        g.fillStyle = '#c8aaff'; g.beginPath(); g.arc(0, 0, 26, 0, 6.283); g.fill(); g.restore();
        g.strokeStyle = 'rgba(200,170,255,0.6)'; g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 60, F); g.lineTo(cx, cy); g.lineTo(cx + 60, F); g.stroke();
      },
    };
  };

  // ─────────────────────────────── 6 · the couch at night: the phone glows, other people's wins scroll past, he double-taps
  V.actions.z20_scroll = function (tl) {
    const me = ME({ x: 340, y: F - 70, pose: V.breathe(PO.sit, tl, 0.6, 1.4), expr: 'neutral' });
    const h = V.figPoint(me, 'hF');
    return {
      figs: [me], cam: { z: 1.0 },
      back(g) {
        bg(g, '#0a0a14', '#0e0e1c', '#06060c'); ground(g, '#0e0e18', '#030306');
        g.fillStyle = '#2a2234'; V.roundRect(g, 150, F - 160, 380, 110, 18); g.fill(); g.fillStyle = '#342a40'; V.roundRect(g, 140, F - 250, 400, 100, 22); g.fill();   // the couch
        glow(g, h[0], h[1], 260, 'rgba(160,190,255,0.25)');
      },
      front(g) {
        V.phone(g, h[0] + 6, h[1] - 30, 0.15, 90, 'on');
        g.save(); g.beginPath(); V.roundRect(g, 600, 640, 380, 560, 30); g.clip(); g.fillStyle = 'rgba(12,13,18,0.92)'; g.fillRect(600, 640, 380, 560);   // his feed, other people's lives
        const kinds = ['car', 'plane', 'trophy', 'watch', 'money', 'car'];
        kinds.forEach((k, i) => { const y = 760 + i * 200 - (tl * 300) % 1200; if (y < 560 || y > 1300) return; g.fillStyle = 'rgba(255,255,255,0.06)'; V.roundRect(g, 620, y - 80, 340, 170, 18); g.fill();
          V.icon(g, k, 760, y, k === 'car' ? 1.1 : 1.3); V.heart(g, 920, y + 55, 1.2, 1); });
        g.restore(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 4; V.roundRect(g, 600, 640, 380, 560, 30); g.stroke();
      },
    };
  };

  // ─────────────────────────────── 7 · the stairs: a glowing staircase to a star; he sits on the first step, looking up
  V.actions.z20_stairs = function (tl) {
    const me = ME({ x: 250, y: F - 50, pose: V.breathe(PO.sit, tl, 0.6, 1.4), expr: 'neutral', look: 0.6, headTilt: -0.12 });
    return {
      figs: [me], cam: { z: 0.96 },
      back(g) {
        bg(g, '#0a0d1e', '#101634', '#05060f'); ground(g, '#0d1128', '#03040a');
        for (let i = 0; i < 8; i++) { const x = 220 + i * 95, y = F - 50 - i * 80, lit = 0.35 + 0.65 * Math.max(0, Math.sin(tl * 2.4 - i * 0.5));
          g.fillStyle = `rgba(242,193,78,${0.12 + 0.3 * lit})`; g.strokeStyle = `rgba(242,193,78,${0.5 + 0.4 * lit})`; g.lineWidth = 3; g.fillRect(x - 10, y, 105, 50); g.strokeRect(x - 10, y, 105, 50); }
        const sx = 220 + 8 * 95 + 30, sy = F - 50 - 8 * 80 - 30; glow(g, sx, sy, 160, 'rgba(242,193,78,0.45)'); V.icon(g, 'star', sx, sy, 1.4);
      },
    };
  };

  // ─────────────────────────────── 8 · the calendar storm: the days fly off — Day 2 … Day 365 … Day 3,650
  V.actions.z20_days = function (tl, sc) {
    const STEPS = [[0, 2], [0.28, 3], [0.5, 47], [0.78, 365], [1.25, 1000], [1.5, 3650]];   // readable stops, each held
    const n = STEPS.filter(([t0]) => tl >= t0).pop()[1];
    return {
      figs: [], cam: { z: 1 },
      back(g) {
        bg(g, '#0c0c12', '#121218', '#08080c'); ground(g, '#101016', '#040406');
        for (let i = 0; i < 26; i++) { const r = V.rng(i + 40), u = (tl * (0.9 + r()) + r()) % 1, x = 100 + r() * 880 + u * 260 * (r() - 0.5), y = 620 + u * 700;
          g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 3 * u); g.globalAlpha = 0.9 * (1 - u); g.fillStyle = '#e8e9ee'; g.fillRect(-46, -54, 92, 108); g.fillStyle = RED; g.fillRect(-46, -54, 92, 22); g.restore(); }
      },
      overlay(g) { g.save(); g.translate(540, 960); g.rotate(-0.04); text(g, `Day ${n.toLocaleString('en-US')}`, 0, 0, 120, '#F4F5F7', { font: MARKER, weight: 400 }); g.restore(); },
    };
  };

  // ─────────────────────────────── 9 · ten years later: the same room, the same alarm. The dream comes up once more — and pops into nothing.
  V.actions.z20_final = function (tl) {
    const POP = 1.2;
    const me = lying({ x: 700, pose: V.shift(PO.lie, 0, -Math.sin(tl * 1.5) * 0.6), expr: tl > POP ? 'tearful' : 'neutral', tint: 0.3 });
    const pop = ease.out(seg(tl, POP, POP + 0.25));
    return {
      figs: [me], cam: { z: 1 + 0.04 * V.clamp(tl / 2.2) },
      back(g) { bedroom(g, tl, 0.75); V.wallClock(g, 300, 820, 78, 7); },
      mid(g) { V.bed(g, 290, 740, BED_TOP, true, '#2b3f6b'); V.pillow(g, 350, BED_TOP - 4);
        g.fillStyle = '#1d2440'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 6; g.fillRect(150, F - 170, 120, 170); g.strokeRect(150, F - 170, 120, 170); alarmClock(g, 210, F - 226, tl, tl < 0.6); },
      front(g) { V.bedBlanket(g, 480, 740, BED_TOP, '#2f4a80'); const h = V.figPoint(me, 'H'); dream(g, h[0], h[1], ease.out(seg(tl, 0.45, 0.85)), tl, pop); },
      overlay(g) { dayLabel(g, 'Day 3,650'); const d = seg(tl, POP, POP + 0.6); if (d > 0) { g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.7 * d; g.fillStyle = '#808080'; g.fillRect(0, 540, V.W, 810); g.restore(); } },
    };
  };

  // ─────────────────────────────── 10 · CTA — the four-types quiz card, alone (no narrator)
  V.actions.z20_cta = function (tl) {
    const k = V.pop(tl - 0.1, 0.22), scan = tl > 1.6 ? Math.floor((tl - 1.6) / 0.16) % 4 : -1;
    return {
      figs: [], cam: { z: 1 },
      back(g) { bg(g, '#0c0a10', '#120c16', '#060508'); ground(g, '#100c14', '#040305'); glow(g, 540, 960, 520, 'rgba(242,193,78,0.14)'); },
      front(g) { quizCard4(g, 540, 960, 1.15 * k, tl, 0.1, scan); },
    };
  };

  // walking (from Ep. 17): planted feet, phase from distance travelled
  function gait(base, ph, A = 9) {
    const sn = Math.sin(ph), cs = Math.cos(ph);
    const p = V.shift(base, 1.6, -1.6 * (1 - Math.abs(sn)) + 0.5);
    p.fF = [base.fF[0] + A * sn, -5 - 5 * Math.max(0, cs)]; p.fB = [base.fB[0] - A * sn, -5 - 5 * Math.max(0, -cs)];
    p.hF = [base.hF[0] + 1.6 - 8 * sn, base.hF[1] - 1.5 * Math.abs(sn)]; p.hB = [base.hB[0] + 1.6 + 8 * sn, base.hB[1] - 1.5 * Math.abs(sn)];
    p.hd = [(base.hd || [0, 0])[0] + 0.6, (base.hd || [0, 0])[1] + 0.6 * Math.abs(sn)];
    return p;
  }
  const ramp = (u, a) => (u <= 0 ? 0 : u < a ? (u * u) / (2 * a) : u - a / 2);   // distance under a smooth start, unit speed
  // ══════════════════════════════ EP. 20 v2 · ONE CONTINUOUS TAKE — the camera follows him through his day, room to room ══════════════════════════════
  // Rooms sit side by side (a cut-away house), each 1300 px wide; local x 0..1080 is what the lens frames. Rooms connect: he walks out
  // of one, the camera glides with him into the next. No cuts, no zoom moves, no captions.
  const RW = 1300, X = (i) => i * RW;
  const ROOMS = [   // [start, end] of the time he spends in each room (seconds into the take), and where he stands
    { id: 'bed', t0: 0.0, t1: 2.7 }, { id: 'bath', t0: 3.2, t1: 5.4 }, { id: 'bus', t0: 5.9, t1: 8.2 }, { id: 'office', t0: 8.7, t1: 11.0 },
    { id: 'gym', t0: 11.5, t1: 13.4 }, { id: 'couch', t0: 13.9, t1: 16.1 }, { id: 'stairs', t0: 16.6, t1: 18.8 }, { id: 'loop', t0: 19.3, t1: 22.2 }, { id: 'cta', t0: 22.7, t1: 25 },
  ];
  // camera: holds on a room, then glides (eased) to the next while he walks across the threshold
  function camX(T) {
    for (let i = 0; i < ROOMS.length; i++) { const r = ROOMS[i], n = ROOMS[i + 1];
      if (T <= r.t1 || !n) return X(i) + 540 - 540;
      if (T < n.t0) return V.lerp(X(i), X(i + 1), ease.inOut((T - r.t1) / (n.t0 - r.t1))); }
    return X(ROOMS.length - 1);
  }
  const roomAt = (T) => { let k = 0; ROOMS.forEach((r, i) => { if (T >= r.t0 - 0.25) k = i; }); return k; };
  function inRoom(g, i, draw) { g.save(); g.translate(X(i), 0); g.beginPath(); g.rect(-110, 300, RW, 1700); g.clip(); draw(); g.restore();
    g.save(); g.fillStyle = '#07080c'; g.fillRect(X(i) + 1180, 300, 20, F - 300); g.restore(); }   // the wall between rooms

  // ── the rooms
  function roomBed(g, tl, calendar, cycle = 0) {
    const warm = cycle ? 0.5 + 0.5 * Math.sin(tl * 9) : 0.75;
    bedroom(g, tl, warm); V.wallClock(g, 300, 820, 78, cycle ? 7 + tl * 20 : 7);
    g.save(); g.translate(560, 760); g.fillStyle = '#e8e9ee'; g.fillRect(-60, -64, 120, 128); g.fillStyle = RED; g.fillRect(-60, -64, 120, 28);   // the wall calendar
    text(g, 'DAY', 0, -50, 16, '#fff', { ls: '4px' }); text(g, calendar, 0, 14, calendar.length > 3 ? 34 : 50, '#16171c', { font: MARKER, weight: 400 }); g.restore();
  }
  function roomBath(g, tl) {
    bg(g, '#0e2228', '#0a1a20', '#061014'); ground(g, '#0d1e24', '#040a0c', 'rgba(255,255,255,0.1)');
    g.save(); g.strokeStyle = 'rgba(160,220,230,0.14)'; g.lineWidth = 2; for (let x = -100; x < 1200; x += 70) { g.beginPath(); g.moveTo(x, 600); g.lineTo(x, F); g.stroke(); } for (let y = 600; y < F; y += 70) { g.beginPath(); g.moveTo(-100, y); g.lineTo(1200, y); g.stroke(); } g.restore();   // tiles
    g.fillStyle = '#0c1418'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 8; g.fillRect(560, 700, 300, 330); g.strokeRect(560, 700, 300, 330); glow(g, 710, 760, 260, 'rgba(200,240,255,0.10)');   // mirror
    g.fillStyle = '#e8eaee'; g.fillRect(540, F - 270, 340, 26); g.fillStyle = '#16171c'; g.fillRect(560, F - 244, 300, 244);   // sink
    g.fillStyle = '#c9cbd3'; g.fillRect(700, F - 300, 14, 32);
  }
  function roomBus(g, tl, busX) {
    bg(g, '#141a2a', '#1b2238', '#0b0e18'); ground(g, '#1a1f2c', '#06080c', 'rgba(255,255,255,0.2)');
    skyline(g, 21, '#0c0f1a', ['rgba(255,214,150,0.35)', 'rgba(170,190,230,0.3)'], F - 120, 160, 360);
    g.fillStyle = '#2a3040'; g.fillRect(-110, F - 40, 1300, 40);   // kerb
    g.strokeStyle = '#c9cbd3'; g.lineWidth = 8; g.beginPath(); g.moveTo(180, F); g.lineTo(180, F - 420); g.lineTo(560, F - 440); g.stroke();   // the shelter
    g.fillStyle = 'rgba(160,190,230,0.12)'; g.fillRect(180, F - 420, 380, 380);
    g.fillStyle = '#F2C14E'; g.beginPath(); g.arc(640, F - 470, 34, 0, 6.283); g.fill(); text(g, 'BUS', 640, F - 470, 18, '#16171c');
    rainIn(g, 540, 960, 1300, 800, tl, 60, 'rgba(190,210,255,0.4)');
  }
  function busDraw(g, busX) {
    if (busX != null) { g.save(); g.translate(busX, F - 30); g.fillStyle = '#c8262f'; g.strokeStyle = '#16171c'; g.lineWidth = 6; V.roundRect(g, -20, -330, 820, 300, 26); g.fill(); g.stroke();
      g.fillStyle = '#ffe9b0'; for (let k = 0; k < 6; k++) g.fillRect(20 + k * 128, -300, 104, 110); g.fillStyle = '#16171c'; for (const w of [120, 640]) { g.beginPath(); g.arc(w, -30, 46, 0, 6.283); g.fill(); } g.restore(); }
  }
  function roomOffice(g, tl) {
    bg(g, '#0f1a22', '#0b141b', '#060a0e'); ground(g, '#0e161d', '#04070a', 'rgba(255,255,255,0.08)');
    V.wallClock(g, 860, 760, 90, 9 + tl * 4);
    g.save(); g.strokeStyle = 'rgba(127,224,160,0.13)'; g.lineWidth = 2; for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) g.strokeRect(60 + c * 76, 660 + r * 36 + ((tl * 60) % 36), 70, 32); g.restore();   // the spreadsheet wall
    // a bar chart that never grows
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(500, 640, 220, 150); [[520, 40], [565, 42], [610, 40], [655, 41]].forEach(([x, h]) => { g.fillStyle = 'rgba(244,245,247,0.5)'; g.fillRect(x, 780 - h, 30, h); });
  }
  function roomGym(g, tl) {
    bg(g, '#0a0a10', '#101018', '#06060a'); ground(g, '#121218', '#040406', 'rgba(255,255,255,0.12)');
    g.fillStyle = '#16161e'; g.fillRect(380, 640, 620, 420); g.save(); g.beginPath(); g.rect(400, 660, 580, 380); g.clip();   // the lit gym window
    g.fillStyle = lin(g, 660, 1040, ['#3a2a1a', '#1a120c']); g.fillRect(400, 660, 580, 380); glow(g, 690, 760, 360, 'rgba(255,200,120,0.35)');
    for (const [x, ph] of [[500, 0], [690, 1.3], [880, 2.4]]) { const f = { kind: 'ally', x, y: 1040, s: 0.55, face: 1, pose: poseAt((tl + ph) % 1.2, [[0, PO.liftChest || PO.armsUp], [0.6, PO.press || PO.armsUp], [1.2, PO.liftChest || PO.armsUp]]) }; V.drawFigure(g, f); }
    g.restore(); g.strokeStyle = '#c9cbd3'; g.lineWidth = 8; g.strokeRect(400, 660, 580, 380);
    g.save(); g.translate(690, 600); g.fillStyle = '#F2C14E'; g.fillRect(-90, -10, 180, 20); g.fillRect(-110, -34, 26, 68); g.fillRect(84, -34, 26, 68); g.restore();   // the dumbbell sign
  }
  function roomCouch(g, tl, h) {
    bg(g, '#0a0a14', '#0e0e1c', '#06060c'); ground(g, '#0e0e18', '#030306');
    g.fillStyle = '#2a2234'; V.roundRect(g, 150, F - 160, 380, 110, 18); g.fill(); g.fillStyle = '#342a40'; V.roundRect(g, 140, F - 250, 400, 100, 22); g.fill();
    g.save(); g.beginPath(); V.roundRect(g, 640, 640, 360, 540, 30); g.clip(); g.fillStyle = 'rgba(12,13,18,0.92)'; g.fillRect(640, 640, 360, 540);   // his feed: other people's lives
    ['car', 'plane', 'trophy', 'watch', 'money', 'car'].forEach((k, i) => { const y = 760 + i * 200 - (tl * 300) % 1200; if (y < 560 || y > 1300) return; g.fillStyle = 'rgba(255,255,255,0.06)'; V.roundRect(g, 660, y - 80, 320, 170, 18); g.fill(); V.icon(g, k, 790, y, k === 'car' ? 1.0 : 1.2); V.heart(g, 950, y + 55, 1.2, 1); });
    g.restore(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 4; V.roundRect(g, 640, 640, 360, 540, 30); g.stroke();
  }
  function roomStairs(g, tl) {
    bedroom(g, tl, 0);
    for (let i = 0; i < 7; i++) { const x = 140 + i * 95, y = F - 260 - i * 70, lit = 0.35 + 0.65 * Math.max(0, Math.sin(tl * 2.4 - i * 0.5));
      g.fillStyle = `rgba(242,193,78,${0.1 + 0.3 * lit})`; g.strokeStyle = `rgba(242,193,78,${0.45 + 0.4 * lit})`; g.lineWidth = 3; g.fillRect(x, y, 100, 46); g.strokeRect(x, y, 100, 46); }
    glow(g, 900, 620, 140, 'rgba(242,193,78,0.5)'); V.icon(g, 'star', 900, 620, 1.2);
  }
  function roomCTA(g) { bg(g, '#0c0a10', '#120c16', '#060508'); ground(g, '#100c14', '#040305'); glow(g, 540, 960, 520, 'rgba(242,193,78,0.14)'); }

  // ── him, through the whole day (world x; walking uses the gait so his feet never slide)
  function him(T) {
    const R = ROOMS, slump = Object.assign({}, PO.sitHigh, { C: [8, -62], hd: [4, 8], hF: [24, -40], hB: [20, -38] });
    const walkTo = (x0, x1, a, b, face = 1) => { const d = (x1 - x0) * ease.inOut(seg(T, a, b)); return { x: x0 + d, pose: gait(PO.stand, Math.abs(d) / (4.3 * 9), 9), face }; };
    const rest = (o) => Object.assign({ face: 1, expr: 'neutral' }, o);
    if (T < R[0].t1 + 0.25) { const tl = T;   // bedroom: lying → sits up → stands → walks out
      if (tl < 1.0) return rest({ x: 700, y: BED_TOP - 36, s: 0.76, rot: -Math.PI / 2, noReflect: true, pose: V.shift(PO.lie, 0, -Math.sin(tl * 1.5) * 0.6), expr: tl < 0.6 ? 'sleepy' : 'neutral' });
      if (tl < 1.9) return rest({ x: 720, pose: V.breathe(slump, tl, 1, 1.4), expr: 'sleepy' });
      return rest(Object.assign(walkTo(720, X(1) + 300, 1.9, R[1].t0 + 0.2), { expr: 'sleepy' })); }
    if (T < R[1].t1) { const tl = T - R[1].t0;   // bathroom: brushing his teeth at the mirror, the dream comes up
      return rest({ x: X(1) + 300 + (tl < 0.2 ? 0 : 0), pose: V.set(PO.stand, 'hF', [16, -100 + Math.sin(tl * 22) * 3]), expr: 'neutral' }); }
    if (T < R[2].t0 + 0.4) return rest(Object.assign(walkTo(X(1) + 300, X(2) + 360, R[1].t1, R[2].t0 + 0.4), { expr: 'neutral' }));
    if (T < R[2].t1) { const tl = T - R[2].t0;   // bus stop: waits, the bus comes, he steps in
      if (tl < 1.3) return rest({ x: X(2) + 360, pose: V.breathe(PO.stand, tl, 1, 2), expr: 'neutral' });
      return rest(Object.assign(walkTo(X(2) + 360, X(2) + 700, 1.3 + R[2].t0, 2.0 + R[2].t0), { alpha: 1 - seg(tl, 1.8, 2.0) })); }
    if (T < R[3].t0) return rest({ x: X(3) - 400, pose: PO.stand, alpha: 0 });
    if (T < R[3].t1) { const tl = T - R[3].t0;   // office: typing, the clock races
      return rest({ x: X(3) + 380, pose: V.set(PO.type, 'hF', [36, -60 + Math.sin(tl * 9) * 1.2]), expr: 'sleepy' }); }
    if (T < R[4].t1 + 0.4) { const a = R[3].t1;   // walks home past the gym — looks in, keeps walking
      const w = walkTo(X(3) + 380, X(4) + 1000, a, R[4].t1 + 0.4); const look = seg(T, R[4].t0 + 0.4, R[4].t0 + 0.8) * (1 - seg(T, R[4].t1 - 0.5, R[4].t1 - 0.1));
      w.pose.hd = [-2 * look, -1 * look]; return rest(Object.assign(w, { expr: look > 0.5 ? 'nervous' : 'neutral' })); }
    if (T < R[5].t0 + 0.3) return rest(Object.assign(walkTo(X(5) - 200, X(5) + 340, R[4].t1 + 0.4, R[5].t0 + 0.3), {}));
    if (T < R[5].t1) { const tl = T - R[5].t0; return rest({ x: X(5) + 340, y: F - 70, pose: V.breathe(PO.sit, tl, 0.6, 1.4), expr: 'neutral' }); }
    if (T < R[6].t1 + 0.3) { const tl = T - R[6].t0;   // bed under the stairs: scrolling, the dream again
      return rest({ x: X(6) + 700, y: BED_TOP - 36, s: 0.76, rot: -Math.PI / 2, noReflect: true, pose: V.shift(PO.lieScroll, 0, Math.sin(tl * 3) * 0.6), expr: 'neutral' }); }
    if (T < R[7].t1 + 0.3) { const tl = T - R[7].t0;   // the loop: days flicker past; at the end he lies there again
      const flick = Math.floor(tl * 6) % 3;
      if (tl < 2.0 && flick === 1) return rest({ x: X(7) + 720, pose: slump, expr: 'sleepy' });
      if (tl < 2.0 && flick === 2) return rest({ x: X(7) + 950, pose: gait(PO.stand, tl * 9, 9), expr: 'sleepy' });
      return rest({ x: X(7) + 700, y: BED_TOP - 36, s: 0.76, rot: -Math.PI / 2, noReflect: true, pose: V.shift(PO.lie, 0, -Math.sin(tl * 1.5) * 0.6), expr: tl > 2.5 ? 'tearful' : 'neutral', tint: 0.25 * seg(tl, 0, 2) }); }
    return rest({ x: X(8) - 400, pose: PO.stand, alpha: 0 });
  }

  V.actions.z20_day = function (T) {
    const cx = camX(T), r = roomAt(T);
    const p = him(T), me = ME(Object.assign({ beam: 0 }, p));
    const busX = T < ROOMS[2].t0 + 0.6 ? null : T < ROOMS[2].t0 + 1.4 ? V.lerp(X(2) + 1400, X(2) + 480, ease.out(seg(T, ROOMS[2].t0 + 0.6, ROOMS[2].t0 + 1.4))) - X(2)
      : T < ROOMS[2].t0 + 2.1 ? 480 : V.lerp(480, -1100, ease.in(seg(T, ROOMS[2].t0 + 2.1, ROOMS[2].t1 + 0.5)));
    const loopT = T - ROOMS[7].t0, days = loopT < 0 ? 1 : Math.min(3650, Math.round(1 + 3649 * Math.pow(V.clamp(loopT / 2.0), 2.2)));
    return {
      figs: p.alpha === 0 ? [] : [me], cam: { x: cx, z: 1 },
      back(g) {
        for (let i = Math.max(0, r - 1); i <= Math.min(ROOMS.length - 1, r + 1); i++) inRoom(g, i, () => {
          const tl = T - ROOMS[i].t0;
          if (i === 0) roomBed(g, tl, '1'); if (i === 1) roomBath(g, tl); if (i === 2) roomBus(g, tl, null); if (i === 3) roomOffice(g, tl);
          if (i === 4) roomGym(g, tl); if (i === 5) roomCouch(g, tl); if (i === 6) roomStairs(g, tl);
          if (i === 7) roomBed(g, tl, days.toLocaleString('en-US'), loopT > 0 && loopT < 2.0 ? 1 : 0);
          if (i === 8) { roomCTA(g); const ct = T - ROOMS[8].t0; quizCard4(g, 540, 1060, 1.3 * (ct > -0.6 ? 1 : 0), Math.max(0, ct), 0, ct > 1.0 ? Math.floor((ct - 1.0) / 0.16) % 4 : -1); }
        });
      },
      mid(g) {
        for (const i of [0, 6, 7]) { g.save(); g.translate(X(i), 0); V.bed(g, 290, 740, BED_TOP, true, '#2b3f6b'); V.pillow(g, 350, BED_TOP - 4);
          if (i !== 6) { g.fillStyle = '#1d2440'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 6; g.fillRect(150, F - 170, 120, 170); g.strokeRect(150, F - 170, 120, 170);
            const lt = T - ROOMS[i].t0; alarmClock(g, 210, F - 226, lt, i === 0 ? lt < 0.6 : (lt > 0 && lt < 2.0 && Math.floor(lt * 6) % 3 === 0)); } g.restore(); }
        g.save(); g.translate(X(3), 0); V.desk(g, 560, true, 1); const n = 3 + Math.floor(Math.max(0, T - ROOMS[3].t0) * 5); g.fillStyle = '#e8eaee'; g.strokeStyle = '#16171c'; g.lineWidth = 2;
        for (let i = 0; i < Math.min(n, 16); i++) { g.fillRect(620, F - 250 - i * 7, 70, 6); g.strokeRect(620, F - 250 - i * 7, 70, 6); } g.restore();
        if (r >= 1 && r <= 3) { g.save(); g.translate(X(2), 0); g.beginPath(); g.rect(-110, 300, RW, 1700); g.clip(); busDraw(g, busX); g.restore(); }   // the bus
      },
      front(g) {
        for (const i of [0, 6, 7]) { if (Math.abs(i - r) > 1) continue; g.save(); g.translate(X(i), 0); if (!(i === 7 && Math.floor((T - ROOMS[7].t0) * 6) % 3 !== 0 && T - ROOMS[7].t0 < 2)) V.bedBlanket(g, 480, 740, BED_TOP, '#2f4a80'); g.restore(); }
        if (r === 5) { const h = V.figPoint(me, 'hF'); V.phone(g, h[0] + 6, h[1] - 30, 0.15, 90, 'on'); glow(g, h[0], h[1], 200, 'rgba(160,190,255,0.25)'); }
        if (r === 6) { const h = V.figPoint(me, 'hF'); V.phone(g, h[0] - 6, h[1] + 14, 1.4, 60, 'on'); }
        // the dream, at the moments he stops and wants: bed, mirror, desk, bed under the stairs, and the last one, which pops
        const D = [[0, 1.0, 2.0, 0], [1, 0.4, 2.0, 1], [3, 0.6, 2.0, 1], [6, 0.5, 2.0, 0], [7, 2.2, 2.75, 0]];
        for (const [i, a, b, side] of D) { const tl = T - ROOMS[i].t0; if (tl < a || tl > b + 0.3) continue; const h = V.figPoint(me, 'H'); const pop = i === 7 ? ease.out(seg(tl, 2.6, 2.85)) : ease.out(seg(tl, b, b + 0.25)); dream(g, h[0], h[1], ease.out(seg(tl, a, a + 0.4)), tl, pop, side); }
      },
      overlay(g) {
        const lt = T - ROOMS[7].t0; if (lt > 2.6 && lt < 3.4) { g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.75 * seg(lt, 2.6, 3.0); g.fillStyle = '#808080'; g.fillRect(0, 540, V.W, 810); g.restore(); }

      },
    };
  };
})();
