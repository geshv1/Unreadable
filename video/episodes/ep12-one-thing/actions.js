/* "One thing" — narrator cut. Ten things at ten percent vs one thing at a hundred.
   White jacked narrator (front rig) = host; red cap = "you"; grey crowd = "everyone average".
   Every beat is keyed to a spoken word with W(sc, 'word', nth, end?) — the timing follows the voiceover automatically. */
(function () {
  const V = window.V;
  const { kf, poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR;
  const ME = (o) => V.R(Object.assign({ x: 540, face: 1, pose: PO.stand, beam: 0, noReflect: true }, o));
  const THEY = (o) => V.X(Object.assign({ kind: 'crowd', pose: PO.stand, noReflect: true }, o));
  const host = (tl, sc, o) => Object.assign({ kind: 'steady', front: true, jacked: true, x: 540, s: 1.2, beamW: 1.15, beam: 0.55 }, V.narratorLife(tl + sc.start), o);
  const lin = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const bg = (g, ...stops) => { g.fillStyle = lin(g, 520, F, stops); g.fillRect(-400, 400, 1900, F - 400); };
  const ground = (g, top, bottom, line = null) => { g.fillStyle = lin(g, F, F + 260, [top, bottom]); g.fillRect(-400, F, 1900, 400); if (line) { g.strokeStyle = line; g.lineWidth = 3; g.beginPath(); g.moveTo(-400, F); g.lineTo(1500, F); g.stroke(); } };
  const glow = (g, x, y, r, color) => { const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, color); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const pool = (g, x, color, r = 420) => { g.save(); g.translate(x, F + 10); g.scale(1, 0.18); glow(g, 0, 0, r, color); g.restore(); };
  const SERIF = '"Cormorant Garamond", serif';
  const text = (g, s, x, y, size, color, o = {}) => {
    g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
    if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; if (o.rot) { g.translate(x, y); g.rotate(o.rot); x = 0; y = 0; } g.fillText(s, x, y); g.restore();
  };
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
  const W = (sc, word, n = 0, end = false) => {
    const ws = V.narrationWords(V.ep); let k = 0;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i]; if (w.t < sc.start - 0.3 || w.t > sc.start + sc.dur + 0.3) continue;
      if (norm(w.w) === word && k++ === n) { if (!end) return w.t - sc.start; const nx = ws[i + 1]; return (nx && nx.phrase === w.phrase ? nx.t : Math.min(w.end, w.t + 0.55)) - sc.start; }
    }
    throw new Error(`word '${word}' not found in scene ${sc.id}`);
  };
  // a clean studio for the narrator: deep gradient, one soft key light behind him, a slow thin ring
  function studio(g, tl, top, mid, bot, ringCol, x = 540) {
    bg(g, top, mid, bot); ground(g, mid, '#030304');
    g.save(); g.fillStyle = lin(g, 520, F, ['rgba(255,255,255,0.07)', 'rgba(255,255,255,0)']); g.beginPath(); g.moveTo(x - 90, 520); g.lineTo(x + 90, 520); g.lineTo(x + 260, F); g.lineTo(x - 260, F); g.closePath(); g.fill(); g.restore();
    V.geo(g, 'ring', x, 990, 340, tl * 0.18, ringCol, 0.28, 3);
    pool(g, x, 'rgba(255,230,200,0.3)');
  }

  // ─────────────────────────────── 1 · YOU WANNA BE THE BEST AT WHAT YOU DO? — slow push-in, finger on the viewer, dead serious
  V.actions.o_hook = function (tl, sc) {
    const YOU = W(sc, 'you'), BEST = W(sc, 'best'), DO = W(sc, 'do', 0, true);
    const point = kf(tl, [[0, 0.85], [YOU + 0.12, 1], [DO + 0.4, 1]], ease.out);   // already on you from frame one
    const n = host(tl, sc, {
      gesture: V.frontGesture(tl, [[0, 'point']]), point, firm: true, smile: false, calm: true,
      narrow: kf(tl, [[0, 0.15], [BEST, 0.3], [BEST + 0.5, 0.2]], ease.inOut), brow: 0.15 + 0.4 * Math.sin(V.clamp((tl - BEST) / 0.5) * Math.PI),
      headTilt: -0.02, look: [0, 0], s: 1.2,
    });
    return { figs: [n], back(g) { studio(g, tl, '#0b0d14', '#121522', '#06070b', 'rgba(200,210,255,1)'); } };
  };
  // ─────────────────────────────── 2 · YOU NEED TO KNOW THIS FIRST. — hard cut tighter, one finger up on "first"
  V.actions.o_hookClose = function (tl, sc) {
    const KNOW = W(sc, 'know'), FIRST = W(sc, 'first');
    const gesture = V.frontGesture(tl, [[0, 'point'], [0.05, 'idle'], [FIRST - 0.32, 'one']]);
    const n = host(tl, sc, { gesture, point: kf(tl, [[0, 1], [0.3, 0]], ease.inOut), finger: ease.out(seg(tl, FIRST - 0.12, FIRST + 0.1)),
      firm: true, smile: false, calm: true, narrow: 0.22, nod: 1.6 * Math.sin(V.clamp((tl - KNOW) / 0.45) * Math.PI), headTilt: -0.02 });
    return { figs: [n], back(g) { studio(g, tl + 3, '#0b0d14', '#121522', '#06070b', 'rgba(200,210,255,1)'); } };
  };

  // ── a lab vessel (world px): x centre, base y, w, h, level 0..1, colour
  function vessel(g, x, base, w, h, level, col, o = {}) {
    const top = base - h;
    g.save();
    if (o.glow) glow(g, x, base - h * level * 0.6, w * 1.6, o.glow);
    g.beginPath(); V.roundRect(g, x - w / 2, top, w, h, Math.min(18, w * 0.25)); g.fillStyle = 'rgba(200,220,255,0.07)'; g.fill();
    g.save(); g.clip();
    const ly = base - h * V.clamp(level), wave = Math.sin((o.t || 0) * 6 + x * 0.01) * Math.min(6, w * 0.06) * (level > 0.02 && level < 0.98 ? 1 : 0);
    g.fillStyle = lin(g, ly, base, [col, o.deep || col]); g.beginPath(); g.moveTo(x - w, ly + wave); g.quadraticCurveTo(x, ly - wave, x + w, ly + wave); g.lineTo(x + w, base + 4); g.lineTo(x - w, base + 4); g.closePath(); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(230,236,245,0.85)'; g.lineWidth = o.lw || 4; g.beginPath(); V.roundRect(g, x - w / 2, top, w, h, Math.min(18, w * 0.25)); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - w / 2 + 9, top + 14); g.lineTo(x - w / 2 + 9, base - 14); g.stroke();
    g.restore();
  }
  const AMBER = '#F2B84E', AMBER2 = '#b8741f';

  // ─────────────────────────────── 3 · YOUR FOCUS IS A BUDGET. — one tank, full, priced
  V.actions.o_budget = function (tl, sc) {
    const BUD = W(sc, 'budget');
    const me = ME({ x: 330, face: 1, pose: V.lerpPose(PO.stand, V.set(PO.stand, 'hF', [26, -70]), ease.out(seg(tl, 0.1, 0.5))), expr: 'focus' });
    return {
      figs: [me],
      back(g) { bg(g, '#0d1018', '#131826', '#07080c'); ground(g, '#10131c', '#030305', 'rgba(255,255,255,0.08)'); glow(g, 640, 960, 460, 'rgba(242,184,78,0.14)'); },
      front(g) {
        vessel(g, 640, F - 10, 230, 480, ease.out(seg(tl, 0, 0.5)), AMBER, { deep: AMBER2, glow: 'rgba(242,184,78,0.25)', t: tl, lw: 6 });
        text(g, 'FOCUS', 640, F - 540, 30, '#E8EAEE', { ls: '10px' });
        text(g, Math.round(100 * ease.out(seg(tl, 0, 0.5))) + '%', 640, F - 250, 70, '#16171c', { font: SERIF, weight: 'italic 700' });
        if (tl > BUD) {   // a price tag swings onto the tank
          const k = V.pop(tl - BUD, 0.16), sw = Math.sin((tl - BUD) * 7) * 0.12 * Math.exp(-(tl - BUD) * 2);
          g.save(); g.translate(790, F - 430); g.rotate(0.25 + sw); g.scale(k, k);
          g.strokeStyle = '#c9cbd3'; g.lineWidth = 3; g.beginPath(); g.moveTo(-40, -50); g.lineTo(0, 0); g.stroke();
          g.fillStyle = '#F4F5F7'; g.strokeStyle = '#16171c'; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, -4); g.lineTo(150, -4); g.lineTo(150, 70); g.lineTo(-6, 70); g.lineTo(-30, 33); g.closePath(); g.fill(); g.stroke();
          text(g, 'BUDGET', 66, 33, 30, V.COL.red, { ls: '4px' }); g.restore();
        }
      },
    };
  };

  // ─────────────────────────────── 4 · SPLIT IT TEN WAYS — the tank drains into ten vials, ten percent each
  const GOALS = ['GYM', 'BUSINESS', 'GUITAR', 'CODING', 'SPANISH', 'CRYPTO', 'DRAWING', 'BOOK', 'PODCAST', 'CHESS'];
  const VIAL = (i) => [400 + (i % 5) * 135, i < 5 ? 1060 : F - 20];
  V.actions.o_split = function (tl, sc) {
    const SPLIT = W(sc, 'split'), PCT = W(sc, 'percent');
    const u = ease.inOut(seg(tl, SPLIT + 0.1, PCT));
    return {
      figs: [],
      back(g) { bg(g, '#0d1018', '#131826', '#07080c'); ground(g, '#10131c', '#030305', 'rgba(255,255,255,0.08)'); },
      front(g) {
        vessel(g, 170, F - 10, 170, 420, 1 - u, AMBER, { deep: AMBER2, t: tl, lw: 5 });
        text(g, 'FOCUS', 170, F - 470, 24, '#E8EAEE', { ls: '8px' });
        g.save(); g.lineWidth = 4; g.strokeStyle = 'rgba(230,236,245,0.35)';
        GOALS.forEach((_, i) => { const [x, b] = VIAL(i); g.beginPath(); g.moveTo(255, F - 380 + i * 6); g.bezierCurveTo(300, F - 380 + i * 6, x - 40, b - 200, x, b - 150); g.stroke(); });
        g.restore();
        if (u > 0 && u < 1) GOALS.forEach((_, i) => { const [x, b] = VIAL(i); for (let d = 0; d < 3; d++) { const q = ((tl * 1.6 + d / 3 + i * 0.07) % 1); const p0 = [255, F - 380 + i * 6], p3 = [x, b - 150];
          const bx = (1 - q) ** 3 * p0[0] + 3 * (1 - q) ** 2 * q * 300 + 3 * (1 - q) * q * q * (x - 40) + q ** 3 * p3[0], by = (1 - q) ** 3 * p0[1] + 3 * (1 - q) ** 2 * q * p0[1] + 3 * (1 - q) * q * q * (b - 200) + q ** 3 * p3[1];
          g.fillStyle = AMBER; g.beginPath(); g.arc(bx, by, 5, 0, 6.283); g.fill(); } });
        GOALS.forEach((name, i) => {
          const [x, b] = VIAL(i), lv = 0.1 * ease.out(seg(tl, SPLIT + 0.1 + i * 0.05, PCT));
          vessel(g, x, b, 70, 150, lv, AMBER, { deep: AMBER2, t: tl, lw: 3 });
          text(g, name, x, b + 22, 17, '#9a9da7', { ls: '2px' });
          if (tl > PCT) text(g, '10%', x, b - 172, 26, '#ff6070', { alpha: V.pop(tl - PCT - i * 0.02, 0.12) });
        });
      },
    };
  };

  // ─────────────────────────────── 5 · EVERY SWITCH LEAVES PART OF YOUR ATTENTION BEHIND — a ghost of you stays at every station
  const STATIONS = [[190, 'WORK'], [540, 'MUSIC'], [890, 'GYM']];
  function station(g, x, kind) {
    if (kind === 'WORK') V.desk(g, x, true, 0.8);
    else if (kind === 'MUSIC') { g.save(); g.translate(x, F - 4); g.strokeStyle = '#c9cbd3'; g.lineWidth = 5; g.beginPath(); g.moveTo(-30, 0); g.lineTo(0, -80); g.lineTo(30, 0); g.stroke();
      g.rotate(-0.15); g.fillStyle = '#8a4a22'; g.strokeStyle = '#16171c'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, -130, 46, 56, 0, 0, 6.283); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, -200, 34, 40, 0, 0, 6.283); g.fill(); g.stroke();
      g.fillStyle = '#16171c'; g.beginPath(); g.arc(0, -150, 13, 0, 6.283); g.fill(); g.fillStyle = '#3a2a1c'; g.fillRect(-7, -360, 14, 140); g.strokeRect(-7, -360, 14, 140); g.restore(); }
    else { g.save(); g.strokeStyle = '#c9cbd3'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 80, F - 4); g.lineTo(x - 80, F - 170); g.moveTo(x + 80, F - 4); g.lineTo(x + 80, F - 170); g.moveTo(x - 90, F - 90); g.lineTo(x + 90, F - 90); g.moveTo(x - 90, F - 170); g.lineTo(x + 90, F - 170); g.stroke();
      for (const [dx, dy] of [[-40, -105], [30, -105], [-40, -185], [30, -185]]) { g.fillStyle = '#2b2d36'; g.strokeStyle = '#e8eaee'; g.lineWidth = 3; g.beginPath(); g.arc(x + dx, F + dy, 13, 0, 6.283); g.fill(); g.stroke(); g.beginPath(); g.arc(x + dx + 30, F + dy, 13, 0, 6.283); g.fill(); g.stroke(); } g.restore(); }
  }
  V.actions.o_switch = function (tl, sc) {
    const SW = W(sc, 'switch'), BEH = W(sc, 'behind');
    // three stays, two runs, timed across the sentence
    const legs = [SW, V.lerp(SW, BEH, 0.42), V.lerp(SW, BEH, 0.84)];
    let x = STATIONS[0][0], at = 0, run = false;
    for (let i = 0; i < 2; i++) { const a = legs[i] + 0.12, b = a + 0.34; if (tl >= a && tl < b) { x = V.lerp(STATIONS[i][0], STATIONS[i + 1][0], ease.inOut((tl - a) / 0.34)); run = true; at = i; } else if (tl >= b) { x = STATIONS[i + 1][0]; at = i + 1; } }
    const fade = 1 - 0.18 * at;
    const me = ME({ x: x + (run ? 0 : -60), face: 1, pose: run ? V.walkPose(tl * 16, PO.stand, 14) : at === 0 ? PO.type : at === 1 ? V.set(PO.stand, 'hF', [24, -66]) : PO.liftChest, expr: 'focus', beam: 0 });
    const ghosts = [];
    for (let i = 0; i < 2; i++) if (tl > legs[i] + 0.12) ghosts.push(ME({ x: STATIONS[i][0] - 60, face: 1, pose: i === 0 ? PO.type : V.set(PO.stand, 'hF', [24, -66]) }));
    const red = ease.out(seg(tl, BEH, BEH + 0.25));
    return {
      figs: [],
      back(g) { bg(g, '#0e0f16', '#151724', '#08090d'); ground(g, '#11121a', '#040405', 'rgba(255,255,255,0.08)'); STATIONS.forEach(([sx, k]) => { glow(g, sx, 1000, 220, 'rgba(180,200,255,0.08)'); text(g, k, sx, 760, 24, '#9a9da7', { ls: '8px' }); }); },
      mid(g) { STATIONS.forEach(([sx, k]) => station(g, sx + 40, k)); },
      front(g) {
        ghosts.forEach((f, i) => { const born = legs[i] + 0.12; g.save(); g.globalAlpha = 0.18 + 0.22 * (1 - seg(tl, born, born + 0.4)); g.filter = 'blur(1.5px)'; V.drawFigure(g, f); g.restore();
          if (red > 0) { const h = V.figPoint(f, 'H'); g.save(); g.globalAlpha = red; g.strokeStyle = V.COL.red; g.lineWidth = 4; g.setLineDash([8, 7]); g.beginPath(); g.ellipse(h[0], (h[1] + F) / 2, 85, (F - h[1]) / 2 + 40, 0, 0, 6.283); g.stroke(); g.restore(); } });
        g.save(); g.globalAlpha = fade; V.drawFigure(g, me); g.restore();
        text(g, Math.round(100 * fade) + '%', me.x, V.figPoint(me, 'H')[1] - 90, 30, fade < 0.9 ? '#ff6070' : '#E8EAEE');
      },
    };
  };

  // ─────────────────────────────── 6 · PSYCHOLOGISTS CALL IT ATTENTION RESIDUE — the narrator, a definition card
  V.actions.o_residue = function (tl, sc) {
    const PSY = W(sc, 'psychologists'), RES = W(sc, 'residue');
    const n = host(tl, sc, { x: 290, s: 1.1, gesture: V.frontGesture(tl, [[0, 'idle'], [PSY + 0.1, 'explain'], [RES - 0.1, 'present']]), look: tl > RES && tl < RES + 0.5 ? [0.6, 0] : [0, 0], firm: true, smile: false });
    const k = V.pop(tl - PSY - 0.1, 0.2), typed = seg(tl, PSY + 0.2, RES + 0.6);
    return {
      figs: [n],
      back(g) { studio(g, tl, '#14110d', '#1b1712', '#08070a', 'rgba(242,193,78,1)', 290); },
      front(g) {
        if (k <= 0) return;
        g.save(); g.translate(745, 980); g.scale(k, k); g.rotate(-0.02);
        g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40; g.fillStyle = '#f3efe6'; V.roundRect(g, -205, -200, 410, 400, 10); g.fill(); g.shadowBlur = 0;
        text(g, 'attention residue', -175, -140, 46, '#16171c', { font: SERIF, weight: 'italic 600', align: 'left' });
        text(g, '/əˈtɛnʃən ˈrɛzɪˌdjuː/   noun', -175, -95, 20, '#6b6e78', { align: 'left', weight: 500 });
        g.strokeStyle = 'rgba(22,23,28,0.2)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-175, -70); g.lineTo(175, -70); g.stroke();
        const lines = ['When you switch tasks, part of', 'your mind stays on the last one,', 'so the next task gets less of you.'];
        const total = lines.join('').length; let shown = Math.floor(typed * total);
        lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, shown)); shown -= l.length; text(g, s, -175, -32 + i * 40, 24, '#16171c', { align: 'left', weight: 500 }); });
        text(g, 'Sophie Leroy · organizational psychology, 2009', -175, 150, 16, '#8a8d96', { align: 'left', weight: 600, ls: '1px', alpha: seg(tl, RES, RES + 0.3) });
        g.fillStyle = V.COL.red; g.fillRect(-205, -200, 8, 400);
        g.restore();
      },
    };
  };

  // ─────────────────────────────── 7 · YOU FEEL BUSY, BUT YOU'RE RUNNING AT HALF POWER — treadmill, the gauge drops
  V.actions.o_halfPower = function (tl, sc) {
    const BUSY = W(sc, 'busy'), HALF = W(sc, 'half');
    const me = ME({ x: 380, face: 1, pose: V.walkPose(tl * 15, PO.stand, 15), expr: tl < HALF ? 'pant' : 'strain' });
    const pw = tl < HALF ? 1 : V.lerp(1, 0.5, ease.out(seg(tl, HALF, HALF + 0.4)));
    return {
      figs: [me],
      back(g) { bg(g, '#0b1322', '#0f1a2e', '#060a12'); ground(g, '#0c1424', '#03050a'); glow(g, 600, 900, 500, `rgba(120,170,255,${0.16 * pw})`); },
      mid(g) {
        g.save(); g.fillStyle = '#20232c'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 5; V.roundRect(g, 200, F - 34, 420, 34, 10); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = 210 + ((i * 48 - tl * 420) % 400 + 400) % 400; g.beginPath(); g.moveTo(x, F - 26); g.lineTo(x + 18, F - 26); g.stroke(); }
        g.strokeStyle = '#c9cbd3'; g.lineWidth = 7; g.beginPath(); g.moveTo(640, F - 30); g.lineTo(600, F - 300); g.stroke();
        g.fillStyle = '#0d0e12'; g.lineWidth = 4; V.roundRect(g, 540, F - 350, 150, 70, 8); g.fill(); g.stroke(); g.restore();
        text(g, 'DIST 0.0', 615, F - 315, 22, '#7fe0a0', { ls: '2px' });
      },
      front(g) {
        // power gauge
        const gx = 830, gy = 1000, r = 120, a = Math.PI + Math.PI * pw;
        g.save(); g.lineWidth = 18; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(gx, gy, r, Math.PI, 2 * Math.PI); g.stroke();
        g.strokeStyle = pw < 0.6 ? V.COL.red : '#7fe0a0'; g.shadowColor = g.strokeStyle; g.shadowBlur = 16; g.beginPath(); g.arc(gx, gy, r, Math.PI, a); g.stroke(); g.restore();
        g.save(); g.strokeStyle = '#F4F5F7'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + Math.cos(a) * (r - 30), gy + Math.sin(a) * (r - 30)); g.stroke(); g.fillStyle = '#F4F5F7'; g.beginPath(); g.arc(gx, gy, 10, 0, 6.283); g.fill(); g.restore();
        text(g, 'POWER', gx, gy + 40, 22, '#9a9da7', { ls: '6px' });
        text(g, Math.round(pw * 100) + '%', gx, gy - r - 42, 44, pw < 0.6 ? '#ff6070' : '#F4F5F7', { font: SERIF, weight: 'italic 700' });
        if (tl > BUSY) { const h = V.figPoint(me, 'H'); text(g, 'BUSY', h[0], h[1] - 95, 28, '#E8EAEE', { ls: '6px', alpha: V.pop(tl - BUSY, 0.14) }); }
        if (tl > HALF) { g.save(); g.globalAlpha = 0.35 * ease.out(seg(tl, HALF, HALF + 0.4)); g.fillStyle = '#000'; g.fillRect(-400, 400, 1900, 1400); g.restore(); }
        V.sweat(g, ...V.figPoint(me, 'H'), tl, 1, 3);
      },
    };
  };

  // ─────────────────────────────── 8 · NOW PUT EVERYTHING INTO ONE THING — ten vials pour back into one, it fills to the top
  V.actions.o_oneThing = function (tl, sc) {
    const PUT = W(sc, 'put'), ONE = W(sc, 'one'), END = W(sc, 'thing', 0, true);
    const fly = ease.inOut(seg(tl, PUT, ONE)), fill = ease.inOut(seg(tl, ONE - 0.1, END + 0.3));
    return {
      figs: [],
      back(g) { bg(g, '#16100a', '#1e150c', '#0a0705'); ground(g, '#1a120a', '#050302'); glow(g, 540, 950, 520, `rgba(242,184,78,${0.12 + 0.2 * fill})`); },
      front(g) {
        GOALS.forEach((_, i) => { if (fly >= 1) return; const [x0, b0] = VIAL(i), x = V.lerp(x0, 540, fly), b = V.lerp(b0, 700, fly); g.save(); g.translate(x, b - 75); g.rotate(fly * (i % 2 ? 1.9 : -1.9)); vessel(g, 0, 75, 70, 150, 0.1 * (1 - fly), AMBER, { deep: AMBER2, t: tl, lw: 3 }); g.restore(); });
        vessel(g, 540, F - 10, 300, 520, fill, AMBER, { deep: AMBER2, glow: `rgba(242,184,78,${0.35 * fill})`, t: tl, lw: 7 });
        if (fill > 0) text(g, Math.round(fill * 100) + '%', 540, F - 260, 92, '#16171c', { font: SERIF, weight: 'italic 700', alpha: V.clamp(fill * 3) });
        text(g, 'ONE THING', 540, F - 580, 32, '#F2B84E', { ls: '10px', alpha: seg(tl, ONE, ONE + 0.2) });
      },
    };
  };

  // ─────────────────────────────── 9 · EVERY REP LANDS ON THE SAME TARGET — arrows stack in the bull
  V.actions.o_target = function (tl, sc) {
    const REP = W(sc, 'rep'), TGT = W(sc, 'target');
    const tx = 690, ty = 990, R = 230;
    const shots = []; for (let t0 = REP - 0.15; t0 < sc.dur; t0 += 0.16) shots.push(t0);
    const me = ME({ x: 170, face: 1, pose: V.set(PO.point, 'hB', [30, -92]), expr: 'focus' });
    return {
      figs: [me],
      back(g) { bg(g, '#0f1410', '#141c15', '#070a07'); ground(g, '#101610', '#030403'); glow(g, tx, ty, 420, 'rgba(255,255,255,0.08)'); },
      front(g) {
        g.save(); g.strokeStyle = '#3a2a1c'; g.lineWidth = 12; g.beginPath(); g.moveTo(tx - 120, F - 4); g.lineTo(tx, ty + 120); g.lineTo(tx + 120, F - 4); g.stroke(); g.restore();
        [['#F4F5F7', 1], ['#16171c', 0.8], ['#3a7bd5', 0.6], [V.COL.red, 0.4], ['#F2C14E', 0.2]].forEach(([c, k]) => { g.fillStyle = c; g.beginPath(); g.arc(tx, ty, R * k, 0, 6.283); g.fill(); });
        if (tl > TGT) glow(g, tx, ty, 120, `rgba(242,193,78,${0.6 * (0.6 + 0.4 * Math.sin(tl * 9))})`);
        shots.forEach((t0, i) => {
          const u = seg(tl, t0, t0 + 0.14); if (u <= 0) return;
          const r = V.rng(50 + i); const ex = tx + (r() - 0.5) * 34, ey = ty + (r() - 0.5) * 34;
          const x = V.lerp(-200, ex, ease.in(u)), y = V.lerp(ey - 60, ey, u);
          g.save(); g.translate(x, y); g.rotate(0.03); g.strokeStyle = '#e8eaee'; g.lineWidth = 5; g.beginPath(); g.moveTo(-150, 0); g.lineTo(0, 0); g.stroke();
          g.fillStyle = V.COL.red; g.beginPath(); g.moveTo(-150, 0); g.lineTo(-172, -12); g.lineTo(-160, 0); g.lineTo(-172, 12); g.closePath(); g.fill(); g.restore();
        });
        const n = shots.filter((t0) => tl > t0 + 0.14).length;
        text(g, 'REPS', 180, 770, 22, '#9a9da7', { ls: '6px' }); text(g, String(n * 7), 180, 830, 64, '#F4F5F7', { font: SERIF, weight: 'italic 700' });
      },
    };
  };

  // ─────────────────────────────── 10 · SKILLS STACK. PROGRESS COMPOUNDS. — blocks stack, then the curve takes off
  V.actions.o_compound = function (tl, sc) {
    const STK = W(sc, 'stack'), CMP = W(sc, 'compounds');
    return {
      figs: [],
      back(g) { bg(g, '#0c0f1a', '#121626', '#06070c'); ground(g, '#0e1120', '#030305', 'rgba(255,255,255,0.08)'); },
      front(g) {
        // axis
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(120, 720); g.lineTo(120, F - 20); g.lineTo(980, F - 20); g.stroke(); g.restore();
        for (let i = 0; i < 4; i++) {
          const at = STK - 0.25 + i * 0.13, u = seg(tl, at, at + 0.22); if (u <= 0) continue;
          const y = F - 20 - 70 * (i + 1) + 70, yy = V.lerp(700, y - 70, ease.in(u)) + (u >= 1 ? 0 : 0);
          g.save(); g.fillStyle = '#E8EAEE'; g.strokeStyle = '#16171c'; g.lineWidth = 4; V.roundRect(g, 160, yy, 150, 66, 6); g.fill(); g.stroke(); g.restore();
          text(g, 'SKILL', 235, yy + 33, 20, '#16171c', { ls: '4px' });
        }
        const u = ease.inOut(seg(tl, CMP - 0.2, CMP + 0.9));
        if (u > 0) {
          g.save(); g.strokeStyle = V.COL.red; g.lineWidth = 8; g.lineCap = 'round'; g.shadowColor = V.COL.red; g.shadowBlur = 18; g.beginPath();
          for (let i = 0; i <= 60; i++) { const q = i / 60 * u, x = 310 + 640 * q, y = F - 300 - 420 * (Math.pow(2, q * 5) - 1) / 31; i ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke(); g.restore();
          ['×2', '×4', '×8', '×16'].forEach((m, i) => { const q = (i + 2) / 5; if (u < q) return; const x = 310 + 640 * q, y = F - 300 - 420 * (Math.pow(2, q * 5) - 1) / 31; g.fillStyle = '#F4F5F7'; g.beginPath(); g.arc(x, y, 9, 0, 6.283); g.fill(); text(g, m, x - 10, y - 38, 30, '#F4F5F7', { font: SERIF, weight: 'italic 700' }); });
        }
      },
    };
  };

  // ─────────────────────────────── 11 · THE WORLD DOESN'T PAY FOR AVERAGE AT TEN THINGS — ten interchangeable people, one stamp
  V.actions.o_average = function (tl, sc) {
    const AVG = W(sc, 'average'), TEN = W(sc, 'ten');
    const row = Array.from({ length: 9 }, (_, i) => THEY({ x: 110 + i * 105, face: 1, s: 0.62, pose: V.breathe(PO.stand, tl, 1, 2, i), tint: 0.2, expr: 'neutral' }));
    const stamp = tl > AVG ? V.lerp(1.8, 1, ease.in(seg(tl, AVG, AVG + 0.12))) : 0;
    return {
      figs: row,
      shake: tl > AVG + 0.12 && tl < AVG + 0.24 ? 6 : 0,
      back(g) { bg(g, '#17181c', '#1d1e23', '#0b0b0d'); ground(g, '#16171b', '#050506', 'rgba(255,255,255,0.1)'); },
      front(g) {
        row.forEach((f, i) => { const h = V.figPoint(f, 'H'); const k = V.pop(tl - 0.05 - i * 0.04, 0.12); if (k <= 0) return;
          g.save(); g.translate(h[0], h[1] - 70); g.scale(k, k); g.fillStyle = '#c9cbd3'; g.strokeStyle = '#16171c'; g.lineWidth = 3; V.roundRect(g, -30, -18, 60, 36, 6); g.fill(); g.stroke(); g.restore();
          text(g, '$', h[0], h[1] - 70, 24 * k, '#16171c'); });
        if (tl > TEN) text(g, '×10 SKILLS · 10% EACH', 540, 1460, 24, '#9a9da7', { ls: '5px', alpha: seg(tl, TEN, TEN + 0.2) });
        if (stamp > 0) { g.save(); g.translate(540, 930); g.rotate(-0.12); g.scale(stamp, stamp); g.globalAlpha = 0.9; g.strokeStyle = V.COL.red; g.lineWidth = 10; V.roundRect(g, -330, -70, 660, 140, 14); g.stroke(); text(g, 'AVERAGE', 0, 6, 104, V.COL.red, { ls: '14px' }); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 12 · IT PAYS FOR RARE. — one stone under one light
  function diamond(g, x, y, s, t) {
    g.save(); g.translate(x, y); g.scale(s, s);
    const top = [[-90, -40], [-50, -80], [50, -80], [90, -40]], bot = [0, 110];
    g.fillStyle = '#bfe8ff'; g.strokeStyle = '#16171c'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-90, -40); top.forEach(([a, b]) => g.lineTo(a, b)); g.lineTo(0, 110); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(22,23,28,0.5)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-90, -40); g.lineTo(90, -40); g.moveTo(-50, -80); g.lineTo(-30, -40); g.lineTo(0, 110); g.moveTo(50, -80); g.lineTo(30, -40); g.lineTo(0, 110); g.moveTo(0, -80); g.lineTo(-30, -40); g.moveTo(0, -80); g.lineTo(30, -40); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.moveTo(-50, -78); g.lineTo(-30, -42); g.lineTo(-70, -42); g.closePath(); g.fill();
    g.restore();
    for (let i = 0; i < 5; i++) { const a = t * 1.3 + i * 1.26, r = 150 * s, sx = x + Math.cos(a) * r, sy = y - 10 + Math.sin(a) * r * 0.5; g.save(); g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 + i); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(sx, sy - 14); g.lineTo(sx + 4, sy); g.lineTo(sx, sy + 14); g.lineTo(sx - 4, sy); g.closePath(); g.fill(); g.restore(); }
  }
  V.actions.o_rare = function (tl, sc) {
    const RARE = W(sc, 'rare');
    return {
      figs: [],
      back(g) {
        bg(g, '#14070c', '#1d0a12', '#090306'); ground(g, '#180810', '#050103');
        g.save(); g.fillStyle = lin(g, 520, F, ['rgba(255,240,220,0.22)', 'rgba(255,240,220,0.03)']); g.beginPath(); g.moveTo(490, 520); g.lineTo(590, 520); g.lineTo(760, F); g.lineTo(320, F); g.closePath(); g.fill(); g.restore();
        pool(g, 540, 'rgba(255,240,220,0.45)', 380);
      },
      front(g) {
        g.save(); g.fillStyle = '#e8eaee'; g.strokeStyle = '#16171c'; g.lineWidth = 5; g.fillRect(450, F - 230, 180, 230); g.strokeRect(450, F - 230, 180, 230); g.fillRect(430, F - 250, 220, 24); g.strokeRect(430, F - 250, 220, 24); g.restore();
        glow(g, 540, 1010, 260, `rgba(191,232,255,${0.3 + 0.15 * Math.sin(tl * 4)})`);
        diamond(g, 540, 1020 + Math.sin(tl * 2) * 8, 1.15, tl);
        if (tl > RARE) { const k = V.pop(tl - RARE, 0.16), sw = Math.sin((tl - RARE) * 6) * 0.15 * Math.exp(-(tl - RARE) * 2);
          g.save(); g.translate(720, 900); g.rotate(0.2 + sw); g.scale(k, k); g.strokeStyle = '#F2C14E'; g.lineWidth = 3; g.beginPath(); g.moveTo(-70, -40); g.lineTo(0, 0); g.stroke();
          g.fillStyle = '#F2C14E'; g.strokeStyle = '#16171c'; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, -4); g.lineTo(170, -4); g.lineTo(170, 70); g.lineTo(-6, 70); g.lineTo(-30, 33); g.closePath(); g.fill(); g.stroke();
          text(g, '$$$$', 82, 34, 40, '#16171c', { ls: '4px' }); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 13 · TOP ONE PERCENT AT ONE SKILL BEATS TOP THIRTY AT TEN — the bell curve
  V.actions.o_percentile = function (tl, sc) {
    const ONE = W(sc, 'one'), THIRTY = W(sc, 'thirty'), BEATS = W(sc, 'beats');
    const x0 = 110, x1 = 970, base = 1330, H = 470;
    const bell = (q) => Math.exp(-Math.pow((q - 0.45) / 0.17, 2) / 2);
    const P = (q) => [V.lerp(x0, x1, q), base - H * bell(q)];
    const draw = ease.inOut(seg(tl, 0, 0.6));
    return {
      figs: [],
      back(g) { bg(g, '#0c0e16', '#111420', '#06070b'); ground(g, '#0d0f18', '#030304'); },
      front(g) {
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, base); g.lineTo(x1, base); g.stroke();
        g.fillStyle = 'rgba(180,190,220,0.08)'; g.beginPath(); g.moveTo(x0, base); for (let i = 0; i <= 100 * draw; i++) { const [x, y] = P(i / 100); g.lineTo(x, y); } g.lineTo(P(draw)[0], base); g.closePath(); g.fill();
        g.strokeStyle = '#E8EAEE'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 100 * draw; i++) { const [x, y] = P(i / 100); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
        text(g, 'SKILL LEVEL →', x1 - 110, base + 34, 18, '#9a9da7', { ls: '4px' });
        // ten "top 30%" dots
        if (tl > THIRTY - 0.1) for (let i = 0; i < 10; i++) { const q = 0.6 + (i % 5) * 0.012, k = V.pop(tl - THIRTY + 0.1 - i * 0.03, 0.12); const [x, y] = P(q); g.save(); g.globalAlpha = 0.9; g.fillStyle = '#9a9da7'; g.beginPath(); g.arc(x - 4 + (i % 2) * 8, y - 12 - Math.floor(i / 2) * 22, 10 * k, 0, 6.283); g.fill(); g.restore(); }
        if (tl > THIRTY) text(g, 'TOP 30% · ×10', P(0.61)[0], P(0.61)[1] - 150, 22, '#C9CBD3', { ls: '4px', alpha: seg(tl, THIRTY, THIRTY + 0.2) });
        // the one red dot in the tail
        if (tl > ONE - 0.1) { const [x, y] = P(0.93), pulse = tl > BEATS ? 1 + 0.25 * Math.sin((tl - BEATS) * 10) * Math.exp(-(tl - BEATS) * 1.5) : 1, k = V.pop(tl - ONE + 0.1, 0.14);
          glow(g, x, y - 16, 110 * k, 'rgba(224,52,74,0.5)'); g.fillStyle = V.COL.red; g.beginPath(); g.arc(x, y - 16, 18 * k * pulse, 0, 6.283); g.fill();
          g.save(); g.strokeStyle = 'rgba(224,52,74,0.6)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x, 760); g.stroke(); g.restore();
          text(g, 'TOP 1% · ONE SKILL', x - 70, 730, 24, '#ff6070', { ls: '4px', alpha: seg(tl, ONE, ONE + 0.2) }); }
      },
    };
  };

  // ─────────────────────────────── 14 · MASTER ONE. THEN USE IT AS LEVERAGE FOR THE NEXT. — the lever
  V.actions.o_leverage = function (tl, sc) {
    const MASTER = W(sc, 'master'), LEV = W(sc, 'leverage'), NEXT = W(sc, 'next');
    const px = 600, py = F - 120, L = 340;
    const drop = ease.in(seg(tl, LEV - 0.35, LEV)), tilt = tl < LEV ? -0.22 : V.lerp(-0.22, 0.22, 1 - Math.exp(-(tl - LEV) * 10) * Math.cos((tl - LEV) * 14));
    const ex = (side) => [px + side * Math.cos(tilt) * L, py + side * Math.sin(tilt) * L];
    const R = ex(1), Lp = ex(-1);
    const launch = ease.out(seg(tl, LEV + 0.05, NEXT + 0.2));
    return {
      figs: [],
      shake: tl > LEV && tl < LEV + 0.12 ? 8 : 0,
      back(g) { bg(g, '#0f0d16', '#16131f', '#07060a'); ground(g, '#110f18', '#040305', 'rgba(255,255,255,0.08)'); g.save(); g.fillStyle = '#22202c'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 5; g.fillRect(-200, 820, 330, F - 820); g.strokeRect(-200, 820, 330, F - 820); g.restore(); glow(g, 60, 780, 260, 'rgba(242,193,78,0.16)'); },
      front(g) {
        g.save(); g.fillStyle = '#c9cbd3'; g.strokeStyle = '#16171c'; g.lineWidth = 4; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 60, F); g.lineTo(px + 60, F); g.closePath(); g.fill(); g.stroke();
        g.translate(px, py); g.rotate(tilt); g.fillStyle = '#e8eaee'; V.roundRect(g, -L - 20, -14, 2 * L + 40, 22, 6); g.fill(); g.stroke(); g.restore();
        // the mastered block: appears on "master", drops onto the high end on "leverage"
        const mk = V.pop(tl - MASTER, 0.18);
        if (mk > 0) { const bx = tl < LEV - 0.35 ? R[0] : R[0], by = V.lerp(700, R[1] - 60, drop);
          g.save(); g.translate(bx, by); g.rotate(tl > LEV ? tilt : 0); g.scale(mk, mk); glow(g, 0, 0, 160, 'rgba(242,193,78,0.35)'); g.fillStyle = '#F2C14E'; g.strokeStyle = '#16171c'; g.lineWidth = 5; V.roundRect(g, -80, -60, 160, 120, 10); g.fill(); g.stroke();
          text(g, '1', 0, -8, 70, '#16171c', { font: SERIF, weight: 'italic 700' }); text(g, 'MASTERED', 0, 42, 16, '#16171c', { ls: '3px' }); g.restore(); }
        // the next skill: launched up onto the ledge
        const nx = V.lerp(Lp[0], 30, launch), ny = launch > 0 ? V.lerp(Lp[1] - 45, 775, launch) - Math.sin(launch * Math.PI) * 220 : Lp[1] - 45;
        g.save(); g.translate(nx, ny); g.rotate((launch > 0 && launch < 1 ? launch * 6.28 : 0) + (launch === 0 ? tilt : 0)); g.fillStyle = '#E8EAEE'; g.strokeStyle = '#16171c'; g.lineWidth = 4; V.roundRect(g, -60, -45, 120, 90, 8); g.fill(); g.stroke(); text(g, 'NEXT', 0, 2, 26, '#16171c', { ls: '4px' }); g.restore();
      },
    };
  };

  // ─────────────────────────────── 15 · ONE AT A TIME. NOT ONE FOREVER. — the narrator, one finger, then open hands; three lights in turn
  V.actions.o_sequence = function (tl, sc) {
    const ONE = W(sc, 'one'), NOT = W(sc, 'not'), FOR = W(sc, 'forever');
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'idle'], [ONE - 0.3, 'one'], [NOT - 0.1, 'chop'], [FOR, 'palms']]), finger: tl < NOT ? ease.out(seg(tl, ONE - 0.15, ONE + 0.1)) : 0,
      firm: tl < FOR, smile: tl > FOR + 0.3, nod: Math.sin(V.clamp((tl - ONE) / 0.4) * Math.PI) * 1.6, s: kf(tl, [[0, 1.16], [2.8, 1.24]], ease.inOut) });
    const lit = [ONE - 0.1, FOR, FOR + 0.35];
    return {
      figs: [n],
      back(g) {
        studio(g, tl, '#0c0f14', '#121820', '#06070a', 'rgba(200,220,255,1)');
        [[165, 790], [165, 960], [165, 1130]].forEach(([x, y], i) => { const on = tl > lit[i] ? ease.out(seg(tl, lit[i], lit[i] + 0.25)) : 0, done = i === 0 && tl > FOR ? 0.5 : 1;
          g.save(); g.globalAlpha = 0.25 + 0.75 * on * done; g.strokeStyle = on > 0 ? '#F2C14E' : 'rgba(255,255,255,0.4)'; g.lineWidth = 4; g.shadowColor = '#F2C14E'; g.shadowBlur = 20 * on; g.beginPath(); g.arc(x, y, 46, 0, 6.283); g.stroke(); g.restore();
          text(g, ['I', 'II', 'III'][i], x, y + 2, 36, on > 0 ? '#F2C14E' : '#9a9da7', { font: SERIF, weight: 'italic 600', alpha: 0.4 + 0.6 * on }); });
      },
    };
  };

  // ─────────────────────────────── 16 · YOU WONDER HOW TO ACHIEVE ALL OF THAT? — the video's symbols around him
  function glyph(g, kind, x, y, k, t) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = 'rgba(14,15,20,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 62, 0, 6.283); g.fill(); g.stroke();
    if (kind === 'vessel') vessel(g, 0, 36, 44, 70, 0.95, AMBER, { deep: AMBER2, t, lw: 3 });
    else if (kind === 'target') [['#F4F5F7', 1], [V.COL.red, 0.6], ['#F2C14E', 0.25]].forEach(([c, s]) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 36 * s, 0, 6.283); g.fill(); });
    else if (kind === 'diamond') diamond(g, 0, -6, 0.34, 0);
    else if (kind === 'one') text(g, '1', 0, 4, 76, '#F2C14E', { font: SERIF, weight: 'italic 700' });
    g.restore();
  }
  const ORBIT = ['vessel', 'target', 'diamond', 'one'], SPOTS = [[150, 880], [930, 880], [170, 1160], [910, 1160]];
  V.actions.o_wonder = function (tl, sc) {
    const ALL = W(sc, 'all'), THAT = W(sc, 'that', 0, true);
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'chin'], [ALL - 0.15, 'palms']]), browUp: 1, headTilt: 0.07 * Math.sin(seg(tl, 0, 0.5) * Math.PI / 2), yaw: kf(tl, [[0, 0.3], [0.6, 0]], ease.inOut), smile: false, s: kf(tl, [[0, 1.16], [2.1, 1.24]], ease.inOut) });
    if (tl > THAT) n.smirk = ease.out(seg(tl, THAT, THAT + 0.2));
    return {
      figs: [n],
      back(g) { studio(g, tl, '#12101c', '#191526', '#0a0810', 'rgba(255,255,255,0.8)'); },
      front(g) { ORBIT.forEach((kind, i) => { const at = (i / ORBIT.length) * Math.max(0.6, ALL - 0.1), [x0, y0] = SPOTS[i]; glyph(g, kind, x0 + Math.sin(tl * 1.3 + i) * 10, y0 + Math.cos(tl * 1.6 + i * 2) * 10, 0.95 * V.pop(tl - at, 0.16), tl); }); },
    };
  };

  // ─────────────────────────────── 17 · CTA — the book, then the free quiz, then the link
  function quizCard(g, x, y, k, t) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(0.035);
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40; g.fillStyle = '#121318'; V.roundRect(g, -140, -200, 280, 400, 18); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3; g.stroke();
    g.save(); g.beginPath(); V.roundRect(g, -140, -200, 280, 400, 18); g.clip(); g.fillStyle = V.COL.red; g.fillRect(-140, -200, 280, 58); g.restore();
    text(g, 'FREE', 0, -170, 26, '#fff', { ls: '8px' });
    text(g, 'Personality', 0, -110, 40, '#F4F5F7', { font: SERIF, weight: 'italic 600' });
    text(g, 'Quiz', 0, -70, 40, '#F4F5F7', { font: SERIF, weight: 'italic 600' });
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
  V.actions.o_cta = function (tl, sc) {
    const QUIZ = W(sc, 'plus'), LINK = W(sc, 'link');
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
})();
