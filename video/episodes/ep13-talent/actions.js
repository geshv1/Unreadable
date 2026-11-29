/* "Talent" — one world per sentence. Red cap = you (the only main character); gray faceless crowd.
   GOLD only for talent / the light; RED for warnings. Every beat keyed to a spoken word: W(sc, 'word', nth, end?). */
(function () {
  const V = window.V;
  const { POSES: PO, seg, ease } = V;
  const F = V.FLOOR;
  const GOLD = '#F5B942', GOLD_HI = '#FFE2A6', RED = '#E5212B';
  const gold = (a) => `rgba(245,185,66,${a})`;
  const lin = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const glow = (g, x, y, r, color) => { if (r <= 0) return; const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, color); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const bg = (g, ...stops) => { g.fillStyle = lin(g, 520, F, stops); g.fillRect(-400, 300, 1900, F - 300); };
  const ground = (g, top, bottom, line) => { g.fillStyle = lin(g, F, F + 260, [top, bottom]); g.fillRect(-400, F, 1900, 400); if (line) { g.strokeStyle = line; g.lineWidth = 3; g.beginPath(); g.moveTo(-400, F); g.lineTo(1500, F); g.stroke(); } };
  const SERIF = '"Cormorant Garamond", serif';
  const text = (g, s, x, y, size, color, o = {}) => { g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; g.fillText(s, x, y); g.restore(); };
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
  const W = (sc, word, n = 0, end = false) => {
    const ws = V.narrationWords(V.ep); let k = 0;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i]; if (w.t < sc.start - 0.3 || w.t > sc.start + sc.dur + 0.3) continue;
      if (norm(w.w) === word && k++ === n) { if (!end) return w.t - sc.start; const nx = ws[i + 1]; return (nx && nx.phrase === w.phrase ? nx.t : Math.min(w.end, w.t + 0.55)) - sc.start; }
    }
    throw new Error(`word '${word}' not found in scene ${sc.id}`);
  };
  function spot(g, x, a = 1, warm = false) {
    g.save(); g.globalAlpha = a; const c = warm ? '255,236,214' : '235,240,255';
    g.fillStyle = lin(g, 520, F, [`rgba(${c},0.26)`, `rgba(${c},0.03)`]); g.beginPath(); g.moveTo(x - 60, 520); g.lineTo(x + 60, 520); g.lineTo(x + 250, F); g.lineTo(x - 250, F); g.closePath(); g.fill();
    g.translate(x, F + 8); g.scale(1, 0.2); glow(g, 0, 0, 300, `rgba(${c},0.45)`); g.restore();
  }
  function gift(g, x, y, k, t, seed = 0, flick = 0.12) {
    if (k <= 0.01) return;
    const f = 1 - flick + flick * (0.5 + 0.5 * Math.sin(t * 9 + seed * 2.3)) * (0.7 + 0.3 * Math.sin(t * 23 + seed)), kk = k * f;
    glow(g, x, y, 90 * kk, gold(0.55 * Math.min(1, kk))); glow(g, x, y, 32 * kk, `rgba(255,226,166,${0.9 * Math.min(1, kk)})`);
    g.fillStyle = GOLD_HI; g.globalAlpha = Math.min(1, kk * 1.4); g.beginPath(); g.arc(x, y, 7 * Math.min(1.6, kk), 0, 6.283); g.fill(); g.globalAlpha = 1;
  }
  function particles(g, x, y, t, k, n = 14, seed = 7) {
    const r = V.rng(seed);
    for (let i = 0; i < n; i++) { const sp = 60 + r() * 90, ph = r(), u = ((t * sp / 260 + ph) % 1), dx = (r() - 0.5) * 70 + Math.sin(t * 2 + i) * 12;
      g.globalAlpha = k * Math.sin(u * Math.PI) * 0.9; g.fillStyle = r() < 0.5 ? GOLD : GOLD_HI; g.beginPath(); g.arc(x + dx * (0.4 + u), y - u * 300, 2 + r() * 3, 0, 6.283); g.fill(); }
    g.globalAlpha = 1;
  }
  const CROWD = (o) => V.X(Object.assign({ kind: 'crowd', pose: PO.stand, noReflect: true }, o));
  const YOU = (o) => V.R(Object.assign({ x: 540, face: 1, pose: PO.stand, beam: 0, noReflect: true }, o));
  const YOUF = (tl, sc, o) => Object.assign({ kind: 'reactive', front: true, x: 510, s: 1.1, beam: 0, noReflect: true, calm: true, t: tl + sc.start, blink: ((tl + 0.4) % 3.3) < 0.1 ? 0.15 : 1, breath: 0.8 + 0.8 * Math.sin((tl + sc.start) * 2.2), sway: Math.sin((tl + sc.start) * 0.9) * 1.4 }, o);
  const chest = (f) => (f.front ? V.frontPoint(f, 'C') : V.figPoint(f, 'C'));
  const chestGlow = (f) => { const c = chest(f); return [c[0] + (f.front ? 0 : 6 * (f.face || 1) * (f.s || 1)), c[1] + 26 * (f.s || 1)]; };
  const ROWX = [130, 225, 320, 415, 510, 605, 700, 795, 890];
  const row = (tl, o = {}, s = 0.72) => ROWX.map((x, i) => CROWD(Object.assign({ x, s, face: i < 4 ? 1 : -1, pose: V.breathe(PO.stand, tl, 0.8, 2.1, i) }, o)));
  const ring = (g, x, y, r, rot, col, a, w = 3, dash = null) => { g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(dash); g.translate(x, y); g.rotate(rot); g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.stroke(); g.restore(); };
  const curtains = (g, open, x0 = 510) => { for (const sx of [-1, 1]) { const edge = open; g.save(); g.fillStyle = lin(g, 500, F, ['#4a0f18', '#2a070c']); if (sx < 0) g.fillRect(-400, 300, 400 + x0 - edge, 1600); else g.fillRect(x0 + edge, 300, 1200, 1600);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; for (let k = 0; k < 7; k++) { const xx = sx < 0 ? x0 - edge - 30 - k * 70 : x0 + edge + 30 + k * 70; g.beginPath(); g.moveTo(xx, 300); g.lineTo(xx, 1900); g.stroke(); } g.restore(); } };

  // ─────────────────────────────── 1 · EVERYONE HAS A GIFT. — a row of lights, joined like a constellation
  V.actions.x_gift = function (tl, sc) {
    const GIFT = W(sc, 'gift'); const figs = row(tl);
    return {
      figs,
      back(g) { bg(g, '#0a0a1c', '#141236', '#0a0918'); ground(g, '#0f0e22', '#030308', 'rgba(255,255,255,0.08)'); ring(g, 510, 980, 360, tl * 0.15, '#9aa4ff', 0.18, 2, [4, 10]); ring(g, 510, 980, 450, -tl * 0.1, '#9aa4ff', 0.1, 2); },
      front(g) {
        const pts = figs.map((f) => chestGlow(f));
        g.save(); g.strokeStyle = gold(0.35 * ease.out(seg(tl, GIFT - 0.2, GIFT + 0.3))); g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
        pts.forEach(([x, y], i) => gift(g, x, y, 0.95, tl, i));
      },
    };
  };

  // ─────────────────────────────── 2 · ALMOST NO ONE USES IT. — a warehouse of locked gifts; one box open
  V.actions.x_unopened = function (tl, sc) {
    const NO = W(sc, 'no');
    const boxes = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) boxes.push([140 + c * 123, 760 + r * 150, r * 7 + c]);
    const OPEN = 17, dim = ease.inOut(seg(tl, NO - 0.1, NO + 0.5));
    return {
      figs: [],
      back(g) { bg(g, '#141110', '#1a1612', '#0a0807'); ground(g, '#151210', '#050403'); g.save(); g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 6; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(60, 830 + r * 150); g.lineTo(960, 830 + r * 150); g.stroke(); } g.restore(); },
      front(g) {
        boxes.forEach(([x, y, i]) => {
          const open = i === OPEN;
          g.save(); g.translate(x, y);
          if (!open) { const leak = (1 - dim) * (0.5 + 0.5 * Math.sin(tl * 4 + i)); g.save(); g.shadowColor = GOLD; g.shadowBlur = 14 * leak; g.strokeStyle = gold(0.6 * leak); g.lineWidth = 3; g.strokeRect(-46, -50, 92, 70); g.restore(); }
          g.fillStyle = '#2a2724'; g.strokeStyle = '#6a6660'; g.lineWidth = 3; g.fillRect(-46, -50, 92, 70); g.strokeRect(-46, -50, 92, 70);
          g.fillStyle = '#3a3632';
          if (open) { g.save(); g.translate(30, -62); g.rotate(-0.9); g.fillRect(-50, -8, 100, 16); g.restore(); gift(g, 0, -44, 1.0, tl, 2); particles(g, 0, -50, tl, 0.8, 8, 4); }
          else { g.fillRect(-50, -60, 100, 16); g.strokeRect(-50, -60, 100, 16); g.strokeStyle = '#8a8680'; g.lineWidth = 3; g.beginPath(); g.arc(0, -8, 9, Math.PI, 2 * Math.PI); g.stroke(); g.fillStyle = '#8a8680'; g.fillRect(-11, -8, 22, 18); }
          g.restore();
        });
        const k = V.pop(tl - NO, 0.14); if (k > 0) { g.save(); g.translate(510, 1395); g.scale(k, k); g.fillStyle = 'rgba(10,10,12,0.9)'; g.strokeStyle = RED; g.lineWidth = 3; V.roundRect(g, -150, -34, 300, 68, 34); g.fill(); g.stroke(); text(g, 'USED: 1 / 28', 0, 2, 30, '#F4F5F7', { ls: '3px' }); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 3 · NOT BECAUSE THEY CAN'T. — the checklist: every box ticked
  V.actions.x_can = function (tl, sc) {
    const CANT = W(sc, "can't");
    const f = CROWD({ x: 280, s: 1.0, face: 1, pose: V.breathe(PO.stand, tl, 1, 2) });
    const items = ['ABILITY', 'IDEAS', 'TIME', 'DRIVE'];
    return {
      figs: [f],
      back(g) { bg(g, '#0b1418', '#10202a', '#060b0e'); ground(g, '#0c171c', '#030607', 'rgba(255,255,255,0.08)'); g.save(); g.strokeStyle = 'rgba(160,220,240,0.06)'; g.lineWidth = 2; for (let x = -100; x < 1200; x += 90) { g.beginPath(); g.moveTo(x, 520); g.lineTo(x + 240, F); g.stroke(); } g.restore(); },
      front(g) {
        const [x, y] = chestGlow(f); gift(g, x, y, 0.8, tl, 1);
        g.save(); g.translate(680, 990); g.fillStyle = 'rgba(12,16,20,0.92)'; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; V.roundRect(g, -200, -230, 400, 460, 18); g.fill(); g.stroke();
        text(g, 'CHECKLIST', 0, -186, 24, '#9aa7b0', { ls: '8px' });
        items.forEach((it, i) => { const yy = -110 + i * 90, at = 0.08 + i * 0.12, k = ease.out(seg(tl, at, at + 0.14));
          g.strokeStyle = '#F4F5F7'; g.lineWidth = 4; g.strokeRect(-160, yy - 26, 52, 52);
          if (k > 0) { g.lineWidth = 6; g.beginPath(); g.moveTo(-150, yy); g.lineTo(-138, yy + 14); if (k > 0.5) g.lineTo(-138 + 26 * (k - 0.5) * 2, yy + 14 - 34 * (k - 0.5) * 2); g.stroke(); }
          text(g, it, -80, yy + 2, 34, '#F4F5F7', { align: 'left' }); });
        if (tl > CANT) { const k = V.lerp(1.6, 1, ease.in(seg(tl, CANT, CANT + 0.1))); g.translate(0, 186); g.rotate(-0.12); g.scale(k, k); g.strokeStyle = '#F4F5F7'; g.lineWidth = 7; V.roundRect(g, -150, -36, 300, 72, 10); g.stroke(); text(g, 'CAPABLE', 0, 0, 44, '#F4F5F7', { ls: '8px' }); }
        g.restore();
      },
    };
  };

  // ─────────────────────────────── 4 · BECAUSE SHOWING IT MEANS PEOPLE CAN WATCH YOU FAIL. — the stage, the eyes, the phones
  V.actions.x_watched = function (tl, sc) {
    const SHOW = W(sc, 'showing'), PEOPLE = W(sc, 'people'), FAIL = W(sc, 'fail');
    const lift = ease.out(seg(tl, SHOW - 0.1, SHOW + 0.35)), shake = tl > FAIL ? Math.sin(tl * 50) * 3 * (1 - seg(tl, FAIL, FAIL + 0.5)) : 0;
    const hero = CROWD({ x: 510 + shake, s: 0.95, face: 1, pose: V.lerpPose(PO.stand, V.set(PO.stand, 'hF', [24, -104]), lift) });
    const phones = [[130, 1250], [240, 1300], [360, 1270], [660, 1280], [780, 1250], [890, 1300]];
    return {
      figs: [hero],
      shake: tl > FAIL && tl < FAIL + 0.12 ? 5 : 0,
      back(g) {
        bg(g, '#14060a', '#1e0a10', '#0a0305'); ground(g, '#1a0a0e', '#050102');
        spot(g, 510, 0.9); curtains(g, 430);
        V.eyes(g, tl * 2, 18, -40, 1060, 600, 900, 6, 0.8 * ease.out(seg(tl, PEOPLE - 0.2, PEOPLE + 0.3)));
      },
      front(g) {
        const h = V.figPoint(hero, 'hF'); gift(g, h[0], h[1], V.lerp(0.4, 1.1, lift) * (tl > FAIL ? 0.6 + 0.4 * Math.sin(tl * 30) : 1), tl, 3, 0.2);
        phones.forEach(([x, y], i) => { const k = V.pop(tl - PEOPLE - i * 0.06, 0.14); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.rotate((i - 2.5) * 0.06);
          g.fillStyle = '#16171c'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 3; V.roundRect(g, -30, -56, 60, 112, 9); g.fill(); g.stroke(); g.fillStyle = tl > FAIL && Math.sin(tl * 24 + i) > 0.6 ? '#ffffff' : '#2b3550'; g.fillRect(-24, -48, 48, 92);
          g.fillStyle = RED; g.beginPath(); g.arc(14, -38, 5, 0, 6.283); g.fill(); g.restore(); });
      },
    };
  };

  // ─────────────────────────────── 5 · SO THEY HIDE IT. — cupped hands, the curtains close
  V.actions.x_hide = function (tl, sc) {
    const HIDE = W(sc, 'hide');
    const cup = ease.inOut(seg(tl, HIDE - 0.25, HIDE + 0.12)), close = ease.inOut(seg(tl, HIDE, sc.dur + 0.1));
    const f = CROWD({ x: 510, s: 1.3, face: 1, pose: V.lerpPose(PO.stand, Object.assign({}, PO.stand, { hF: [10, -73], hB: [6, -70], eF: [0.3, 1], eB: [0.3, 1] }), cup) });
    return {
      figs: [f],
      back(g) { bg(g, '#0c0a0e', '#120e14', '#060507'); ground(g, '#0e0b10', '#030203'); },
      front(g) {
        const [x, y] = chestGlow(f);
        g.save(); g.globalCompositeOperation = 'lighter'; gift(g, x, y, V.lerp(1.3, 0.7, cup), tl, 1, 0.2); g.restore();
        if (cup > 0) { const d = V.lerp(110, 20, cup);
          for (const sx of [-1, 1]) { g.save(); g.globalAlpha = Math.min(1, cup * 2); g.fillStyle = '#4e505a'; g.strokeStyle = '#16171c'; g.lineWidth = 5; g.beginPath(); g.ellipse(x + sx * d, y + 4, 42, 48, sx * 0.25, 0, 6.283); g.fill(); g.stroke(); g.restore(); }
          if (cup > 0.6) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = GOLD; g.lineWidth = 4; g.shadowColor = GOLD; g.shadowBlur = 22; g.beginPath(); g.moveTo(x, y - 40); g.quadraticCurveTo(x + 4, y + 4, x, y + 48); g.stroke(); g.restore(); } }
        curtains(g, V.lerp(620, 0, close));
      },
    };
  };

  // ─────────────────────────────── 6 · PLAY IT SAFE. — the vault door swings shut on him
  V.actions.x_safe = function (tl, sc) {
    const SAFE = W(sc, 'safe');
    const shut = ease.inOut(seg(tl, 0.1, SAFE + 0.1));
    const f = CROWD({ x: 510, s: 0.85, face: 1, pose: Object.assign({}, PO.stand, { hF: [10, -73], hB: [6, -70] }) });
    return {
      figs: [f],
      shake: tl > SAFE + 0.1 && tl < SAFE + 0.2 ? 6 : 0,
      back(g) { bg(g, '#0e1216', '#141a20', '#07090b'); ground(g, '#10151a', '#040506'); g.save(); g.strokeStyle = 'rgba(200,220,240,0.06)'; g.lineWidth = 3; for (let y = 600; y < F; y += 80) { g.beginPath(); g.moveTo(-300, y); g.lineTo(1400, y); g.stroke(); } g.restore();
        g.save(); g.fillStyle = '#1b2128'; g.beginPath(); g.arc(510, 1050, 300, 0, 6.283); g.fill(); g.restore(); },
      front(g) {
        const [x, y] = chestGlow(f); gift(g, x, y, 0.5 * (1 - shut), tl, 6);
        g.save(); g.translate(210, 1050); g.scale(Math.max(0.02, shut), 1); g.translate(300, 0);
        g.fillStyle = lin(g, -300, 300, ['#8a929c', '#4a525c']); g.strokeStyle = '#16171c'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 290, 0, 6.283); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 230, 0, 6.283); g.stroke();
        for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; g.fillStyle = '#c9cbd3'; g.beginPath(); g.arc(Math.cos(a) * 262, Math.sin(a) * 262, 10, 0, 6.283); g.fill(); }
        g.save(); g.rotate(shut * 3); g.strokeStyle = '#E8EAEE'; g.lineWidth = 12; for (let k = 0; k < 3; k++) { const a = k * 2.094; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); g.stroke(); } g.fillStyle = '#E8EAEE'; g.beginPath(); g.arc(0, 0, 34, 0, 6.283); g.fill(); g.restore();
        g.restore();
      },
    };
  };

  // ─────────────────────────────── 7 · BLEND IN. — he dissolves into the pattern
  V.actions.x_blend = function (tl, sc) {
    const fade = ease.inOut(seg(tl, 0.1, sc.dur - 0.05));
    return {
      figs: [],
      back(g) {
        bg(g, '#121214', '#18181b', '#0b0b0c'); ground(g, '#141416', '#050505');
        g.save(); for (let r = 0; r < 9; r++) for (let c = 0; c < 12; c++) { const x = -60 + c * 100 + (r % 2) * 50, y = 560 + r * 100; g.fillStyle = (r + c) % 3 ? '#1f1f23' : '#26262b'; g.beginPath(); g.moveTo(x, y - 46); g.lineTo(x + 46, y); g.lineTo(x, y + 46); g.lineTo(x - 46, y); g.closePath(); g.fill(); } g.restore();
      },
      front(g) { row(tl, {}, 0.78).forEach((f, i) => { g.save(); g.globalAlpha = i === 4 ? 1 - 0.65 * fade : 0.55; V.drawFigure(g, f); g.restore(); }); },
    };
  };

  // ─────────────────────────────── 8 · YEARS PASS. — hourglass, a spinning clock ring, calendar pages flying
  V.actions.x_years = function (tl, sc) {
    const u = seg(tl, 0, sc.dur);
    return {
      figs: [],
      back(g) { bg(g, '#100e16', '#17141f', '#08070b'); ground(g, '#120f18', '#040305'); },
      front(g) {
        const cx = 510, cy = 980;
        ring(g, cx, cy, 330, 0, '#9a95b0', 0.35, 3);
        for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; g.save(); g.strokeStyle = 'rgba(200,195,220,0.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * 300, cy + Math.sin(a) * 300); g.lineTo(cx + Math.cos(a) * 325, cy + Math.sin(a) * 325); g.stroke(); g.restore(); }
        g.save(); g.strokeStyle = '#E8EAEE'; g.lineWidth = 8; g.lineCap = 'round'; g.translate(cx, cy); g.rotate(tl * 30); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -280); g.stroke(); g.rotate(-tl * 27.5); g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -180); g.stroke(); g.restore();
        g.save(); g.translate(cx, cy); g.strokeStyle = '#c9cbd3'; g.lineWidth = 6; g.fillStyle = 'rgba(200,220,255,0.06)';
        g.beginPath(); g.moveTo(-90, -150); g.lineTo(90, -150); g.lineTo(10, 0); g.lineTo(90, 150); g.lineTo(-90, 150); g.lineTo(-10, 0); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#b8b2c8'; const top = 1 - u; g.beginPath(); g.moveTo(-80 * top, -140 + 130 * (1 - top)); g.lineTo(80 * top, -140 + 130 * (1 - top)); g.lineTo(0, -6); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(-82, 142); g.lineTo(82, 142); g.lineTo(82 * (1 - u * 0.7), 142 - 110 * u); g.lineTo(-82 * (1 - u * 0.7), 142 - 110 * u); g.closePath(); g.fill(); g.fillRect(-2, -4, 4, 146); g.restore();
        for (let k = 0; k < 7; k++) { const t0 = k * 0.13, v = seg(tl, t0, t0 + 0.7); if (v <= 0 || v >= 1) continue; const px = V.lerp(850, -80, ease.in(v)), py = 760 - 160 * Math.sin(v * Math.PI) + k * 10;
          g.save(); g.translate(px, py); g.rotate(v * 5 + k); g.fillStyle = '#d9dbe1'; g.fillRect(-55, -60, 110, 120); g.fillStyle = '#3a3c46'; g.fillRect(-55, -60, 110, 26); text(g, String(2019 + k), 0, 10, 28, '#16171c'); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 9 · AND THE LIGHT JUST GOES OUT. — the lamp clicks off, the ember dies
  V.actions.x_out = function (tl, sc) {
    const LIGHT = W(sc, 'light'), OUT = W(sc, 'out');
    const f = CROWD({ x: 440, face: 1, s: 1.0, pose: V.lerpPose(PO.type, Object.assign({}, PO.type, { C: [6, -80], hd: [4, 7] }), ease.inOut(seg(tl, 0, OUT))) });
    const glowK = tl < OUT ? V.lerp(0.6, 0.15, ease.inOut(seg(tl, LIGHT, OUT))) : 0, dark = ease.inOut(seg(tl, OUT + 0.05, OUT + 0.4)), lampOn = tl < OUT ? 1 : 0;
    return {
      figs: [f],
      back(g) { bg(g, '#0d0c10', '#121016', '#060508'); ground(g, '#0f0d12', '#030203'); if (lampOn) glow(g, 720, 960, 360, 'rgba(255,236,214,0.18)'); },
      mid(g) { V.desk(g, 610, true, 0.3 * lampOn); g.save(); g.strokeStyle = '#c9cbd3'; g.lineWidth = 6; g.beginPath(); g.moveTo(700, F - 238); g.lineTo(730, F - 340); g.lineTo(690, F - 380); g.stroke(); g.fillStyle = '#c9cbd3'; g.beginPath(); g.moveTo(660, F - 400); g.lineTo(720, F - 370); g.lineTo(700, F - 345); g.closePath(); g.fill();
        if (lampOn) { g.fillStyle = 'rgba(255,236,214,0.12)'; g.beginPath(); g.moveTo(690, F - 370); g.lineTo(560, F - 238); g.lineTo(760, F - 238); g.closePath(); g.fill(); } g.restore(); },
      front(g) {
        const [x, y] = chestGlow(f); gift(g, x, y, glowK, tl, 2, 0.35);
        if (tl > OUT - 0.02) { const u = seg(tl, OUT - 0.02, OUT + 1.0); g.save(); g.strokeStyle = `rgba(200,200,210,${0.5 * (1 - u)})`; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) { const q = i / 20; const px = x + Math.sin(q * 6 + tl * 3) * 10 * q, py = y - q * 160 * (0.4 + u); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); }
        if (dark > 0) { g.save(); g.globalAlpha = 0.9 * dark; g.fillStyle = '#000'; g.fillRect(-400, 300, 1900, 1600); g.restore(); }
      },
    };
  };
  V.actions.x_dark = function () { return { figs: [], back(g) { g.fillStyle = '#020203'; g.fillRect(-400, 300, 1900, 1600); } }; };

  // ─────────────────────────────── 10 · BUT YOU'RE STILL WATCHING. — you, framed like the phone in your hand
  V.actions.x_watching = function (tl, sc) {
    const n = YOUF(tl, sc, { gesture: V.FRONT.idle, look: [0, 0], smile: false, s: 1.12 });
    const k = ease.out(seg(tl, 0, 0.35));
    return {
      figs: [n],
      back(g) { g.fillStyle = '#040405'; g.fillRect(-400, 300, 1900, 1600); spot(g, 510); },
      front(g) { g.save(); g.globalAlpha = 0.85 * k; g.strokeStyle = '#E8EAEE'; g.lineWidth = 5; const w = 520 * (1.1 - 0.1 * k), h = 860 * (1.1 - 0.1 * k); V.roundRect(g, 510 - w / 2, 1010 - h / 2 + 40, w, h, 56); g.stroke();
        g.fillStyle = '#E8EAEE'; V.roundRect(g, 450, 1010 - h / 2 + 58, 120, 18, 9); g.fill(); g.restore(); },
    };
  };
  // ─────────────────────────────── 11 · WHICH MEANS YOURS IS STILL BURNING. — the light ignites; gold geometry forms around it
  V.actions.x_burning = function (tl, sc) {
    const YOURS = W(sc, 'yours'), BURN = W(sc, 'burning');
    const n = YOUF(tl, sc, { gesture: V.FRONT.idle, smile: false, s: 1.12, look: tl > YOURS && tl < BURN ? [0, 0.6] : [0, 0] });
    const k = tl < YOURS ? 0 : ease.out(seg(tl, YOURS - 0.05, YOURS + 0.3)) * (1 + 0.25 * ease.out(seg(tl, BURN, BURN + 0.3)));
    return {
      figs: [n],
      back(g) { g.fillStyle = '#050405'; g.fillRect(-400, 300, 1900, 1600); spot(g, 510, 0.7, true); },
      front(g) {
        const [x, y] = chestGlow(n);
        if (tl > BURN - 0.1) { const r = ease.out(seg(tl, BURN - 0.1, BURN + 0.5)); ring(g, x, y, 60 + 120 * r, tl * 0.6, GOLD, 0.6 * r, 3); ring(g, x, y, 90 + 190 * r, -tl * 0.4, GOLD, 0.35 * r, 2, [6, 10]);
          g.save(); g.globalAlpha = 0.5 * r; g.strokeStyle = GOLD; g.lineWidth = 2; g.translate(x, y); g.rotate(tl * 0.3); g.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 2.094 - Math.PI / 2; i ? g.lineTo(Math.cos(a) * 150 * r, Math.sin(a) * 150 * r) : g.moveTo(Math.cos(a) * 150 * r, Math.sin(a) * 150 * r); } g.closePath(); g.stroke(); g.restore(); }
        gift(g, x, y, k, tl, 5, 0.18); particles(g, x, y, tl, k, 18);
      },
    };
  };

  // ─────────────────────────────── 12 · YOU ALREADY KNOW WHAT IT IS. — the light throws your gift onto the wall
  const SIL = {
    guitar(g) { g.beginPath(); g.ellipse(0, 60, 70, 80, 0, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(0, -40, 52, 58, 0, 0, 6.283); g.fill(); g.fillRect(-10, -260, 20, 200); g.fillRect(-20, -290, 40, 40); },
    pen(g) { g.rotate(-0.55); V.roundRect(g, -26, -190, 52, 250, 14); g.fill(); g.beginPath(); g.moveTo(-26, 60); g.lineTo(26, 60); g.lineTo(0, 170); g.closePath(); g.fill(); g.fillRect(24, -170, 12, 120); },
    glove(g) { g.beginPath(); g.ellipse(0, -30, 95, 110, 0, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(-80, 10, 40, 55, -0.5, 0, 6.283); g.fill(); g.fillRect(-60, 60, 120, 90); },
    camera(g) { g.fillRect(-140, -70, 280, 170); g.fillRect(-50, -110, 100, 50); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 15, 55, 0, 6.283); g.fill(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(0, 15, 36, 0, 6.283); g.fill(); },
    sketchbook(g) { g.rotate(0.12); g.fillRect(-120, -150, 240, 300); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-120, -120 + i * 50, 9, 0, 6.283); g.fill(); } },
    laptop(g) { g.fillRect(-150, -150, 300, 190); g.beginPath(); g.moveTo(-190, 50); g.lineTo(190, 50); g.lineTo(160, 90); g.lineTo(-160, 90); g.closePath(); g.fill(); },
    microphone(g) { g.beginPath(); g.ellipse(0, -120, 60, 80, 0, 0, 6.283); g.fill(); g.fillRect(-14, -40, 28, 170); g.fillRect(-70, 130, 140, 22); },
  };
  const SIL_ORDER = ['guitar', 'pen', 'glove', 'camera', 'sketchbook', 'laptop', 'microphone'];
  V.actions.x_know = function (tl, sc) {
    const n = YOUF(tl, sc, { gesture: V.frontGesture(tl, [[0, 'idle'], [W(sc, 'know') - 0.2, 'chest']]), smile: false, s: 1.05 });
    const per = 0.4, idx = Math.floor(tl / per) % SIL_ORDER.length, ph = (tl % per) / per;
    return {
      figs: [n],
      back(g) {
        bg(g, '#0d0a08', '#14100c', '#070504'); g.fillStyle = '#050403'; g.fillRect(-400, F, 1900, 400);
        const [x, y] = chestGlow(n); glow(g, x, y - 60, 620, gold(0.16));
        g.save(); g.translate(510, 760); const s = 1.55 + 0.08 * ph; g.scale(s, s); g.globalAlpha = 0.62 * Math.min(1, ph * 5) * Math.min(1, (1 - ph) * 5); g.fillStyle = GOLD; g.shadowColor = GOLD; g.shadowBlur = 40; SIL[SIL_ORDER[idx]](g); g.restore();
      },
      front(g) { const [x, y] = chestGlow(n); gift(g, x, y, 1.0, tl, 6, 0.15); particles(g, x, y, tl, 0.7, 10, 11); },
    };
  };

  // ─────────────────────────────── 13 · THE THING YOU'D DO EVEN IF NOBODY PAID YOU. — painting gold at 3 a.m., tip jar empty
  V.actions.x_unpaid = function (tl, sc) {
    const NOBODY = W(sc, 'nobody');
    const me = YOU({ x: 330, s: 1.0, face: 1, pose: V.set(V.set(PO.stand, 'hF', [34 + Math.sin(tl * 5) * 6, -84 + Math.cos(tl * 5) * 8]), 'hB', [10, -60]), expr: 'smile' });
    const strokes = Math.min(9, Math.floor(tl / 0.25));
    return {
      figs: [me],
      back(g) {
        bg(g, '#0b0e18', '#111628', '#06070c'); ground(g, '#0d1020', '#030305', 'rgba(255,255,255,0.06)');
        g.save(); g.fillStyle = '#0e1426'; g.fillRect(720, 620, 200, 240); g.strokeStyle = '#c9cbd3'; g.lineWidth = 6; g.strokeRect(720, 620, 200, 240); g.beginPath(); g.moveTo(820, 620); g.lineTo(820, 860); g.moveTo(720, 740); g.lineTo(920, 740); g.stroke();
        g.fillStyle = '#e8eef8'; g.beginPath(); g.arc(870, 670, 22, 0, 6.283); g.fill(); g.fillStyle = '#0e1426'; g.beginPath(); g.arc(880, 664, 20, 0, 6.283); g.fill(); g.restore();
        text(g, '3:07 AM', 820, 900, 26, '#9aa4c0', { ls: '4px' });
      },
      mid(g) {
        g.save(); g.strokeStyle = '#8a6a4a'; g.lineWidth = 7; g.beginPath(); g.moveTo(520, F); g.lineTo(560, 830); g.lineTo(600, F); g.moveTo(560, 830); g.lineTo(560, F); g.stroke();
        g.fillStyle = '#efe8da'; g.strokeStyle = '#16171c'; g.lineWidth = 5; g.fillRect(450, 820, 230, 300); g.strokeRect(450, 820, 230, 300);
        g.lineCap = 'round'; for (let k = 0; k < strokes; k++) { const r = V.rng(70 + k); g.strokeStyle = GOLD; g.lineWidth = 10 + r() * 10; g.beginPath(); g.moveTo(470 + r() * 180, 850 + r() * 240); g.quadraticCurveTo(470 + r() * 180, 850 + r() * 240, 470 + r() * 180, 850 + r() * 240); g.stroke(); }
        g.restore();
        g.save(); g.fillStyle = 'rgba(200,220,255,0.12)'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 4; g.fillRect(760, F - 130, 110, 130); g.strokeRect(760, F - 130, 110, 130); g.restore();
        const k = V.pop(tl - NOBODY, 0.14); if (k > 0) { g.save(); g.translate(815, F - 175); g.scale(k, k); g.fillStyle = '#F4F5F7'; V.roundRect(g, -70, -26, 140, 52, 8); g.fill(); text(g, '$0.00', 0, 2, 30, RED); g.restore(); }
      },
      front(g) { const h = V.figPoint(me, 'hF'); g.save(); g.strokeStyle = '#8a6a4a'; g.lineWidth = 6; g.beginPath(); g.moveTo(h[0], h[1]); g.lineTo(h[0] + 60, h[1] - 30); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.arc(h[0] + 62, h[1] - 31, 7, 0, 6.283); g.fill(); g.restore(); const [x, y] = chestGlow(me); gift(g, x, y, 0.8, tl, 7); },
    };
  };

  // ─────────────────────────────── 14 · STOP PROTECTING IT. — the museum dome lifts off your light
  V.actions.x_protect = function (tl, sc) {
    const PROT = W(sc, 'protecting');
    const lift = ease.inOut(seg(tl, PROT + 0.2, sc.dur));
    return {
      figs: [],
      back(g) { bg(g, '#0c100e', '#121814', '#060807'); ground(g, '#0e1310', '#030403'); spot(g, 510, 0.8);
        g.save(); g.strokeStyle = RED; g.lineWidth = 6; g.beginPath(); g.moveTo(200, F - 120); g.quadraticCurveTo(355, F - 50, 510, F - 120); g.quadraticCurveTo(665, F - 50, 820, F - 120); g.stroke();
        g.fillStyle = '#c9a36b'; for (const x of [200, 510, 820]) { g.fillRect(x - 6, F - 170, 12, 170); g.beginPath(); g.arc(x, F - 176, 14, 0, 6.283); g.fill(); } g.restore(); },
      front(g) {
        g.save(); g.fillStyle = '#e8eaee'; g.strokeStyle = '#16171c'; g.lineWidth = 5; g.fillRect(410, F - 330, 200, 330); g.strokeRect(410, F - 330, 200, 330); g.fillRect(390, F - 350, 240, 26); g.strokeRect(390, F - 350, 240, 26); g.restore();
        g.save(); g.fillStyle = '#16171c'; g.fillRect(440, F - 220, 140, 50); text(g, 'DO NOT TOUCH', 510, F - 195, 15, '#c9cbd3', { ls: '2px' }); g.restore();
        gift(g, 510, F - 430, 1.1, tl, 9);
        g.save(); g.translate(510 + lift * 200, F - 440 - 420 * lift); g.rotate(lift * 0.3); g.fillStyle = 'rgba(200,225,255,0.12)'; g.strokeStyle = 'rgba(230,240,255,0.8)'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(-130, 100); g.lineTo(-130, -40); g.quadraticCurveTo(-130, -170, 0, -170); g.quadraticCurveTo(130, -170, 130, -40); g.lineTo(130, 100); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-100, -40); g.quadraticCurveTo(-100, -130, -30, -145); g.stroke(); g.restore();
      },
    };
  };

  // ─────────────────────────────── 15 · SHOW IT. — curtains open, rays, the flare fills the stage
  V.actions.x_show = function (tl, sc) {
    const SHOW = W(sc, 'show');
    const open = ease.out(seg(tl, SHOW - 0.1, SHOW + 0.2));
    const gesture = { L: [V.lerp(-5, -40, open), V.lerp(-76, -88, open)], R: [V.lerp(5, 40, open), V.lerp(-76, -88, open)], up: 2 * open };
    const n = YOUF(tl, sc, { gesture, smile: open > 0.5, s: 1.1 });
    const flare = tl < SHOW ? 0 : Math.exp(-(tl - SHOW) * 1.6) * ease.out(seg(tl, SHOW, SHOW + 0.12));
    return {
      figs: [n],
      back(g) { g.fillStyle = '#050405'; g.fillRect(-400, 300, 1900, 1600);
        if (open > 0) { g.save(); g.translate(510, 980); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + tl * 0.2; g.fillStyle = gold(0.08 * open); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.08) * 1400, Math.sin(a - 0.08) * 1400); g.lineTo(Math.cos(a + 0.08) * 1400, Math.sin(a + 0.08) * 1400); g.closePath(); g.fill(); } g.restore(); glow(g, 510, 980, 900 * open, gold(0.3 * open)); } },
      front(g) { curtains(g, V.lerp(90, 700, open)); const [x, y] = chestGlow(n); gift(g, x, y, V.lerp(0.5, 1.6, open), tl, 8, 0.12); particles(g, x, y, tl, open, 24, 3);
        if (flare > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 1300, gold(0.75 * flare)); g.restore(); } },
    };
  };

  // ─────────────────────────────── 16 · THE WORLD HAS ENOUGH PEOPLE BLENDING IN. — a wireframe planet tiled with identical people
  V.actions.x_world = function (tl, sc) {
    const BL = W(sc, 'blending');
    const R = 360, cx = 510, cy = 1010, rot = tl * 0.35;
    return {
      figs: [],
      back(g) { bg(g, '#070a12', '#0b1020', '#04060b'); g.fillStyle = '#04060b'; g.fillRect(-400, F, 1900, 400); },
      front(g) {
        g.save(); g.fillStyle = 'rgba(30,40,60,0.6)'; g.beginPath(); g.arc(cx, cy, R, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(160,180,220,0.4)'; g.lineWidth = 2;
        for (let k = -3; k <= 3; k++) { const q = Math.sqrt(1 - (k / 4) ** 2); g.beginPath(); g.ellipse(cx, cy + k * R / 4, q * R, 12 * q, 0, 0, 6.283); g.stroke(); }
        for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI + (rot % (Math.PI / 6)); g.beginPath(); g.ellipse(cx, cy, Math.abs(Math.cos(a)) * R, R, 0, 0, 6.283); g.stroke(); }
        g.beginPath(); g.arc(cx, cy, R, 0, 6.283); g.lineWidth = 3; g.stroke(); g.restore();
        for (let la = -3; la <= 3; la++) for (let lo = 0; lo < 14; lo++) { const lat = la / 4 * 1.2, lon = lo / 14 * 6.283 + rot, z = Math.cos(lat) * Math.cos(lon); if (z < 0.1) continue;
          const x = cx + R * Math.cos(lat) * Math.sin(lon), y = cy - R * Math.sin(lat) * 0.98, k = 0.5 + 0.5 * z;
          g.save(); g.globalAlpha = 0.5 + 0.5 * z; g.fillStyle = tl > BL ? '#8a8d96' : '#a9acb5'; g.beginPath(); g.arc(x, y - 16 * k, 6 * k, 0, 6.283); g.fill(); g.fillRect(x - 4 * k, y - 10 * k, 8 * k, 16 * k); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 17 · IT'S MISSING YOURS. — one piece missing from the puzzle; your gold piece slides in
  function pieceShape(g, x, y, s) {
    g.beginPath(); g.moveTo(x - s / 2, y - s / 2); g.lineTo(x - 10, y - s / 2); g.arc(x, y - s / 2, 12, Math.PI, 0, false); g.lineTo(x + s / 2, y - s / 2); g.lineTo(x + s / 2, y - 10); g.arc(x + s / 2, y, 12, -Math.PI / 2, Math.PI / 2, false);
    g.lineTo(x + s / 2, y + s / 2); g.lineTo(x - s / 2, y + s / 2); g.closePath();
  }
  V.actions.x_missing = function (tl, sc) {
    const YOURS = W(sc, 'yours');
    const S = 118, cols = 7, rows = 5, ox = 510 - (cols - 1) * S / 2, oy = 760, HOLE = [3, 2];
    const fly = ease.out(seg(tl, YOURS - 0.15, YOURS + 0.25));
    return {
      figs: [],
      back(g) { bg(g, '#0c0e12', '#12151b', '#06070a'); g.fillStyle = '#06070a'; g.fillRect(-400, F, 1900, 400); },
      front(g) {
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = ox + c * S, y = oy + r * S;
          if (c === HOLE[0] && r === HOLE[1]) { g.save(); g.fillStyle = '#050608'; pieceShape(g, x, y, S - 6); g.fill(); g.strokeStyle = gold(0.4 + 0.3 * Math.sin(tl * 6)); g.lineWidth = 3; g.setLineDash([8, 6]); g.stroke(); g.restore(); continue; }
          g.save(); g.fillStyle = (r + c) % 2 ? '#2a2c33' : '#31333b'; g.strokeStyle = '#16171c'; g.lineWidth = 3; pieceShape(g, x, y, S - 6); g.fill(); g.stroke();
          g.fillStyle = '#4a4c55'; g.beginPath(); g.arc(x, y - 12, 9, 0, 6.283); g.fill(); g.fillRect(x - 7, y - 3, 14, 22); g.restore(); }
        if (tl > YOURS - 0.15) { const tx = ox + HOLE[0] * S, ty = oy + HOLE[1] * S, x = V.lerp(tx + 420, tx, fly), y = V.lerp(ty + 380, ty, fly);
          g.save(); g.translate(x, y); g.rotate((1 - fly) * 0.8); g.translate(-x, -y); glow(g, x, y, 160, gold(0.35)); g.fillStyle = GOLD; g.strokeStyle = '#16171c'; g.lineWidth = 3; pieceShape(g, x, y, S - 6); g.fill(); g.stroke();
          g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(x, y - 12, 9, 0, 6.283); g.fill(); g.fillRect(x - 7, y - 3, 14, 22); g.restore(); if (fly >= 1) particles(g, x, y, tl, 0.8, 10, 13); }
      },
    };
  };

  // ─────────────────────────────── 18 · NOT SURE WHAT YOURS IS YET? — three doors in the dark
  V.actions.x_notSure = function (tl, sc) {
    const YET = W(sc, 'yet');
    const me = YOU({ x: 510, s: 0.9, face: tl < YET ? (Math.floor(tl * 1.6) % 2 ? 1 : -1) : 1, pose: V.breathe(PO.stand, tl, 1, 2), expr: 'neutral' });
    return {
      figs: [me],
      back(g) { bg(g, '#0a0a10', '#101018', '#050508'); ground(g, '#0c0c12', '#030304', 'rgba(255,255,255,0.08)');
        [200, 510, 820].forEach((x, i) => { g.save(); g.fillStyle = '#16171f'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 5; g.fillRect(x - 80, F - 360, 160, 360); g.strokeRect(x - 80, F - 360, 160, 360); g.fillStyle = '#c9cbd3'; g.beginPath(); g.arc(x + 52, F - 180, 7, 0, 6.283); g.fill(); g.restore();
          text(g, '?', x, F - 430 - Math.sin(tl * 3 + i) * 8, 90, '#F4F5F7', { font: SERIF, weight: 'italic 600', alpha: V.pop(tl - 0.1 - i * 0.12, 0.16) }); }); },
      front(g) { const [x, y] = chestGlow(me); gift(g, x, y, 0.55, tl, 3); },
    };
  };

  // ─────────────────────────────── 19 · TAKE THE FREE QUIZ … LINK IN BIO. — the card is the hero
  function quizCard(g, x, y, k) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(-0.025);
    g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 50; g.fillStyle = '#121318'; V.roundRect(g, -230, -290, 460, 580, 24); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.stroke();
    g.fillStyle = RED; V.roundRect(g, -200, -258, 120, 46, 23); g.fill(); text(g, 'FREE', -140, -234, 26, '#fff', { ls: '5px' });
    g.fillStyle = 'rgba(255,255,255,0.12)'; V.roundRect(g, 90, -258, 110, 46, 23); g.fill(); text(g, '2 MIN', 145, -234, 22, '#E8EAEE', { ls: '3px' });
    text(g, 'PERSONALITY QUIZ', 0, -160, 22, '#9a9da7', { ls: '6px' });
    ['Who are you', "when you're", 'by yourself?'].forEach((l, i) => text(g, l, 0, -80 + i * 70, 62, '#F4F5F7', { font: SERIF, weight: 'italic 600' }));
    g.fillStyle = '#F4F5F7'; V.roundRect(g, -170, 180, 340, 70, 35); g.fill(); text(g, 'START  →', 0, 216, 28, '#0d0e12', { ls: '4px' });
    g.restore();
  }
  V.actions.x_quiz = function (tl, sc) {
    const WHO = W(sc, 'who'), LINK = W(sc, 'link');
    const n = YOUF(tl, sc, { x: 205, s: 1.0, gesture: V.frontGesture(tl, [[0, 'hold']]), smile: true, look: tl < WHO ? [0.6, 0] : [0, 0] });
    const ck = V.pop(tl - 0.02, 0.2);
    return {
      figs: [n],
      back(g) { bg(g, '#0e080c', '#160a10', '#08040a'); ground(g, '#12080c', '#040203'); ring(g, 600, 990, 380, tl * 0.2, RED, 0.25, 3); ring(g, 600, 990, 450, -tl * 0.12, '#ffffff', 0.08, 2, [3, 12]); spot(g, 205, 0.7); },
      front(g) {
        const [x, y] = chestGlow(n); gift(g, x, y, 0.8, tl, 4, 0.15);
        V.bookCover(g, V.img.cover, 790, 880, 330, ck, 0.08);
        quizCard(g, 560, 990, 0.98 * ck);
        if (tl > LINK - 0.05) { const k = V.pop(tl - LINK + 0.05, 0.16), p = 1 + 0.045 * Math.sin((tl - LINK) * 6.5);
          g.save(); g.translate(560, 1365); g.scale(k * p, k * p); g.shadowColor = 'rgba(229,33,43,0.55)'; g.shadowBlur = 40; g.fillStyle = RED; V.roundRect(g, -250, -46, 500, 92, 46); g.fill(); g.shadowBlur = 0; text(g, 'LINK IN BIO  →', 0, 3, 48, '#ffffff', { ls: '3px' }); g.restore(); }
      },
    };
  };
})();
