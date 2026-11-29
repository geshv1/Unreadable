/* "Underestimated" — narrator cut. White jacked narrator (front rig) = host; red cap = "you"; grey crowd = "they".
   World coordinates; cam.y = 207 keeps scenes inside the cinema panel (visible world ≈ y 680–1520 at zoom 0.9). */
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
  const text = (g, s, x, y, size, color, o = {}) => {
    g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
    if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; if (o.rot) { g.translate(x, y); g.rotate(o.rot); x = 0; y = 0; } g.fillText(s, x, y); g.restore();
  };
  const SERIF = '"Cormorant Garamond", serif';
  // a speech pill above someone's head (k = pop scale)
  function pill(g, s, x, y, k, o = {}) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(o.rot || 0); g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    g.font = `800 ${o.size || 30}px ${V.FONT.sans}`; g.letterSpacing = '2px'; const tw = g.measureText(s).width, h = (o.size || 30) * 1.9;
    g.fillStyle = o.bg || 'rgba(10,10,14,0.92)'; g.strokeStyle = o.line || 'rgba(255,255,255,0.6)'; g.lineWidth = 3;
    V.roundRect(g, -tw / 2 - 22, -h / 2, tw + 44, h, 12); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-10, h / 2 - 1); g.lineTo(0, h / 2 + 14); g.lineTo(10, h / 2 - 1); g.fill();
    g.fillStyle = o.color || '#F4F5F7'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 2, 2); g.restore();
  }
  const headOf = (f) => V.figPoint(f, 'H');
  // exact word timing (scene-relative) from the voiceover's per-word timestamps: W(sc, 'word', nth, end?)
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
  const W = (sc, word, n = 0, end = false) => {
    const ws = V.narrationWords(V.ep); let k = 0;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i]; if (w.t < sc.start - 0.3 || w.t > sc.start + sc.dur + 0.3) continue;
      if (norm(w.w) === word && k++ === n) { if (!end) return w.t - sc.start; const nx = ws[i + 1]; return (nx && nx.phrase === w.phrase ? nx.t : Math.min(w.end, w.t + 0.55)) - sc.start; }
    }
    throw new Error(`word '${word}' not found in scene ${sc.id}`);
  };

  // ── a dim lounge full of people talking (drawn soft, as depth of field)
  const LCACHE = {};
  const LOUNGE = [[60, 1, 'talkA'], [190, -1, 'sip'], [330, 1, 'talkB'], [760, -1, 'talkA'], [890, 1, 'sip'], [1010, -1, 'talkB']];
  function lounge(g, tl, blur) {
    bg(g, '#120e16', '#1a1218', '#0b080b'); ground(g, '#140e10', '#050304');
    for (const x of [140, 540, 940]) { glow(g, x, 640, 260, 'rgba(255,190,120,0.16)'); g.save(); g.strokeStyle = 'rgba(255,200,140,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 520); g.lineTo(x, 610); g.stroke(); g.fillStyle = 'rgba(255,210,150,0.8)'; g.beginPath(); g.arc(x, 622, 12, 0, 6.283); g.fill(); g.restore(); }
    // the crowd is soft-focus: blur it once into an offscreen layer (a per-frame canvas blur is far too slow)
    const key = 'lounge' + blur;
    if (!LCACHE[key]) {
      const c = V.makeCanvas(950, 430), x = c.getContext('2d');
      x.scale(0.5, 0.5); x.translate(400, -560); x.filter = `blur(${blur * 2}px)`;
      LOUNGE.forEach(([lx, face, p], i) => { const f = THEY({ x: lx, face, s: 0.78, y: F - 40, tint: 0.45, pose: PO[p] || PO.stand, noReflect: true }); V.drawFigure(x, f); if (p === 'sip') V.glass(x, V.figPoint(f, 'hF')); });
      LCACHE[key] = c;
    }
    g.drawImage(LCACHE[key], -400, 560 - Math.sin(tl * 2.2) * 1.5, 1900, 860);
    g.fillStyle = lin(g, 1100, F, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']); g.fillRect(-400, 1100, 1900, 320);
  }

  // ─────────────────────────────── 1 · THE MOST DANGEROUS PERSON IN THE ROOM… — arms folded, he takes the room in
  V.actions.u_hook = function (tl, sc) {
    const ROOM = W(sc, 'room'), PERSON = W(sc, 'person');
    const n = host(tl, sc, {
      gesture: V.frontGesture(tl, [[0, 'fold'], [PERSON, 'lowPalm']]),   // settled before the punch-in
      firm: true, smile: false, narrow: kf(tl, [[0, 0.5], [1.2, 0.2], [2.0, 0.35]], ease.inOut),
      yaw: kf(tl, [[0, -0.6], [0.5, -0.6], [0.9, 0], [2.9, 0]], ease.inOut),
      look: tl < 0.7 ? [-0.7, 0] : [0, 0], browUp: tl > ROOM - 0.1 ? 1 : 0,
      s: kf(tl, [[0, 1.16], [2.9, 1.22]], ease.inOut),
    });
    return { figs: [n], back(g) { lounge(g, tl, 3); pool(g, 540, 'rgba(255,214,170,0.3)'); } };
  };
  // ─────────────────────────────── 2 · …IS THE ONE THEY UNDERESTIMATE — punch-in close-up, the point, the smirk
  V.actions.u_hookClose = function (tl, sc) {
    const ONE = W(sc, 'one'), UE = W(sc, 'underestimate', 0, true);
    const gesture = V.frontGesture(tl, [[0, 'lowPalm'], [ONE - 0.22, 'point'], [UE - 0.08, 'idle']]);
    const point = kf(tl, [[0, 0], [ONE - 0.22, 0], [ONE + 0.04, 1], [UE - 0.2, 1], [UE + 0.08, 0]], ease.inOut);
    const smirk = ease.out(seg(tl, UE - 0.04, UE + 0.2));
    const n = host(tl, sc, { gesture, point, firm: true, smile: false, smirk, narrow: 0.35 + smirk * 0.2, browUp: smirk > 0.5 ? -1 : 0, headTilt: -0.05 * smirk });
    if (smirk > 0.3) n.mouth = 0;
    return { figs: [n], back(g) { lounge(g, tl + 2.5, 7); pool(g, 540, 'rgba(255,214,170,0.35)'); } };
  };

  // ─────────────────────────────── 3 · THEY LAUGH AT YOUR PLANS — the board, the room laughing
  V.actions.u_laugh = function (tl, sc) {
    const LAUGH = W(sc, 'laugh');
    const me = ME({ x: 610, face: -1, pose: poseAt(tl, [[0, PO.present], [1.1, PO.present], [1.4, PO.stand]]), expr: tl < 1.1 ? 'neutral' : 'focus' });
    const crew = [[70, 'laugh'], [200, 'laugh'], [350, 'point']].map(([x, e], i) => THEY({ x, face: 1, s: 0.92, expr: e === 'point' ? 'sneer' : 'laugh',
      pose: e === 'point' ? (tl < LAUGH ? PO.stand : PO.point) : V.shift(tl < LAUGH - 0.05 ? PO.stand : i ? PO.clap : PO.bend, 0, -Math.abs(Math.sin(tl * 9 + i)) * 2.4 * (tl > LAUGH ? 1 : 0)), depth: i === 1 ? 'back' : undefined }));
    return {
      figs: [...crew, me],
      back(g) {
        bg(g, '#141a22', '#10141b', '#090b0f'); ground(g, '#12161d', '#050608', 'rgba(255,255,255,0.08)');
        g.save(); g.fillStyle = 'rgba(255,255,255,0.03)'; for (let x = -100; x < 1200; x += 180) g.fillRect(x, 560, 90, F - 560); g.restore();
        const bx = 830, by = 900;
        g.save(); g.fillStyle = '#eef0f3'; g.strokeStyle = '#16171c'; g.lineWidth = 5; V.roundRect(g, bx - 170, by - 150, 340, 250, 8); g.fill(); g.stroke();
        g.strokeStyle = '#9a9da7'; g.lineWidth = 6; g.beginPath(); g.moveTo(bx - 20, by + 100); g.lineTo(bx - 40, F - 4); g.moveTo(bx + 20, by + 100); g.lineTo(bx + 40, F - 4); g.stroke();
        text(g, 'THE PLAN', bx, by - 115, 28, '#16171c', { ls: '4px' });
        g.strokeStyle = V.COL.red; g.lineWidth = 6; g.lineCap = 'round'; const u = ease.out(seg(tl, 0, 0.8));
        g.beginPath(); g.moveTo(bx - 140, by + 70); for (let i = 1; i <= 20; i++) { const q = i / 20 * u; g.lineTo(bx - 140 + 280 * q, by + 70 - 150 * Math.pow(q, 1.8) + Math.sin(q * 14) * 6); } g.stroke();
        g.strokeStyle = '#16171c'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx - 145, by - 80); g.lineTo(bx - 145, by + 80); g.lineTo(bx + 150, by + 80); g.stroke();
        g.restore();
        pool(g, 560, 'rgba(255,255,255,0.18)');
      },
      front(g) {
        crew.forEach((f, i) => { if (i === 2 || tl < LAUGH) return; const h = headOf(f); const ph = ((tl - LAUGH) * 3 + i * 0.5) % 1; text(g, 'HA', h[0] + 30 + ph * 40, h[1] - 60 - ph * 70, 34, '#F4F5F7', { alpha: Math.sin(ph * Math.PI) * 0.9, rot: -0.2 }); });
      },
    };
  };

  // ─────────────────────────────── 4 · THEY CALL YOU LUCKY — 777, and the whispers
  V.actions.u_lucky = function (tl, sc) {
    const CALL = W(sc, 'call'), LUCKY = W(sc, 'lucky'), LE = W(sc, 'lucky', 0, true);
    const me = ME({ x: 480, face: 1, pose: poseAt(tl, [[0, PO.stand], [0.4, PO.cross]]), expr: 'neutral' });
    const a = THEY({ x: 110, face: 1, s: 0.9, pose: PO.shrug, expr: 'sneer' }), b = THEY({ x: 290, face: -1, s: 0.86, pose: PO.talkA, depth: 'back', tint: 0.2 });
    const win = tl > CALL ? 0.6 + 0.4 * Math.sin(tl * 12) : 0;
    return {
      figs: [b, a, me],
      back(g) {
        bg(g, '#0d1f17', '#0a1712', '#050b08'); ground(g, '#0b1a12', '#030805');
        glow(g, 760, 900, 420, `rgba(242,193,78,${0.12 + 0.12 * win})`);
        g.save(); g.fillStyle = 'rgba(242,193,78,0.07)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-60 + i * 200, 620, 40, 0, 6.283); g.fill(); } g.restore();
      },
      mid(g) { V.slotMachine(g, 760, tl, tl < CALL, [0, 0, 0], win, 0); },
      front(g) {
        const h = headOf(a); pill(g, 'LUCKY.', h[0] + 30, h[1] - 120, V.pop(tl - LUCKY, 0.16), { line: V.COL.red, color: '#ff8090' });
        const h2 = headOf(b); pill(g, 'PURE LUCK.', h2[0] + 40, h2[1] - 210, V.pop(tl - LE, 0.16), { size: 24 });
      },
    };
  };

  // ─────────────────────────────── 5 · THEY THINK THEY'VE SEEN EVERYTHING YOU'VE GOT — the iceberg
  V.actions.u_iceberg = function (tl, sc) {
    const EV = W(sc, 'everything'), GOT = W(sc, 'got');
    const SEA = 900, reveal = ease.inOut(seg(tl, EV - 0.1, EV + 0.55));
    const me = ME({ x: 540, y: SEA - 118, s: 0.34, pose: V.breathe(PO.stand, tl, 1, 2), noReflect: true });
    return {
      figs: [me],
      back(g) {
        g.fillStyle = lin(g, 520, SEA, ['#0b1020', '#16223c']); g.fillRect(-400, 400, 1900, SEA - 400);
        g.fillStyle = lin(g, SEA, 1700, ['#0c2a44', '#061626', '#02070c']); g.fillRect(-400, SEA, 1900, 1300);
        // the part under the surface: huge, lit up as the line lands
        g.save(); g.globalAlpha = 0.12 + 0.75 * reveal;
        g.fillStyle = lin(g, SEA, 1500, ['#cfe6f5', '#6fa6cc', '#2a5878']);
        g.beginPath(); g.moveTo(430, SEA); g.lineTo(120, 1060); g.lineTo(60, 1260); g.lineTo(220, 1470); g.lineTo(560, 1530); g.lineTo(900, 1440); g.lineTo(1010, 1220); g.lineTo(920, 1040); g.lineTo(660, SEA); g.closePath(); g.fill();
        g.globalAlpha = 0.3 * reveal; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke();
        g.restore();
        // light shafts
        g.save(); g.globalAlpha = 0.08; g.fillStyle = '#bfe3ff'; for (let i = 0; i < 4; i++) { const x = 160 + i * 240 + Math.sin(tl + i) * 20; g.beginPath(); g.moveTo(x, SEA); g.lineTo(x + 60, SEA); g.lineTo(x + 160, 1520); g.lineTo(x + 40, 1520); g.closePath(); g.fill(); } g.restore();
        // the tip they see
        g.fillStyle = '#eef6fb'; g.strokeStyle = '#16171c'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(430, SEA); g.lineTo(490, SEA - 80); g.lineTo(530, SEA - 104); g.lineTo(580, SEA - 70); g.lineTo(660, SEA); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; g.beginPath();
        for (let x = -300; x < 1400; x += 8) { const y = SEA + Math.sin(x * 0.03 + tl * 3) * 4; x === -300 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
      },
      front(g) {
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(680, SEA - 50); g.lineTo(800, SEA - 110); g.stroke(); g.restore();
        text(g, 'WHAT THEY SEE', 870, SEA - 118, 24, '#C9CBD3', { ls: '5px', alpha: V.clamp(tl / 0.3) });
        const k = V.pop(tl - GOT, 0.18);
        if (k > 0) { g.save(); g.translate(540, 1270); g.scale(k, k); text(g, "WHAT YOU'VE GOT", 0, 0, 38, V.COL.red, { ls: '7px' }); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 6 · GOOD. STAY QUIET. — the smirk, then a finger to the lips
  V.actions.u_quiet = function (tl, sc) {
    const GOOD = W(sc, 'good'), GE = W(sc, 'good', 0, true), QU = W(sc, 'quiet');
    const gesture = V.frontGesture(tl, [[0, 'hips'], [QU - 0.32, 'shh']]);
    const smirk = tl < QU ? ease.out(seg(tl, GE - 0.05, GE + 0.15)) : 0.6;
    const finger = ease.out(seg(tl, QU - 0.12, QU + 0.12));
    const n = host(tl, sc, { gesture, finger, smirk, smile: false, narrow: 0.25 + 0.2 * finger, nod: Math.sin(seg(tl, GOOD, GOOD + 0.4) * Math.PI) * 2.2, s: 1.24 });
    if (finger > 0.5) n.mouth = 0;
    return {
      figs: [n],
      back(g) {
        bg(g, '#16100c', '#120c09', '#070504'); ground(g, '#140e0a', '#050302');
        g.save(); g.fillStyle = '#1e1610'; for (const x of [-60, 880]) { g.fillRect(x, 600, 260, F - 600); g.strokeStyle = 'rgba(255,200,140,0.12)'; g.lineWidth = 4; for (let y = 680; y < F; y += 120) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 260, y); g.stroke(); }
          const r = V.rng(x + 99); for (let y = 680; y < F - 40; y += 120) for (let bx = x + 10; bx < x + 250; bx += 22 + r() * 10) { g.fillStyle = `hsl(${10 + r() * 30},${30 + r() * 20}%,${18 + r() * 14}%)`; g.fillRect(bx, y - 70 - r() * 30, 16, 70 + r() * 30); } }
        g.restore();
        glow(g, 540, 820, 460, 'rgba(255,190,120,0.2)');
        pool(g, 540, 'rgba(255,214,170,0.32)');
      },
    };
  };

  // ─────────────────────────────── 7 · LEARN THEIR GAME. EVERY RULE. EVERY WEAKNESS. — the board, read in full
  const BOARD = { y0: 830, y1: 1390, w0: 520, w1: 900 };
  function bp(c, r) {    // board point: c,r in 0..8 (r = 0 far)
    const q = r / 8, y = V.lerp(BOARD.y0, BOARD.y1, Math.pow(q, 1.12)), w = V.lerp(BOARD.w0, BOARD.w1, q);
    return [540 - w / 2 + w * c / 8, y];
  }
  const cell = (c, r) => { const a = bp(c + 0.5, r + 0.5); return [a[0], a[1], V.lerp(0.62, 1.05, (r + 0.5) / 8)]; };
  function piece(g, c, r, kind, dark, o = {}) {
    const [x, y, s] = cell(c, r), k = 1.3 * s * (o.k == null ? 1 : o.k);
    g.save(); g.translate(x, y + 6 * s); g.rotate(o.rot || 0); g.scale(k, k); g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    g.fillStyle = dark ? '#22232b' : '#f2f3f6'; g.strokeStyle = dark ? '#9a9da7' : '#16171c'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(0, 0, 26, 9, 0, 0, 6.283); g.fill(); g.stroke();
    const h = { p: 40, k: 84, q: 76, r: 52, b: 64, n: 58 }[kind];
    g.beginPath(); g.moveTo(-15, -2); g.quadraticCurveTo(-8, -h * 0.5, -6, -h + 12); g.lineTo(6, -h + 12); g.quadraticCurveTo(8, -h * 0.5, 15, -2); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(0, -h + 6, kind === 'p' ? 11 : 12, 0, 6.283); g.fill(); g.stroke();
    if (kind === 'k') { g.lineWidth = 4; g.beginPath(); g.moveTo(0, -h - 18); g.lineTo(0, -h - 2); g.moveTo(-7, -h - 11); g.lineTo(7, -h - 11); g.stroke(); }
    if (kind === 'q') { g.beginPath(); g.arc(0, -h - 10, 5, 0, 6.283); g.fill(); g.stroke(); }
    g.restore();
  }
  function board(g, tl) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const a = bp(c, r), b = bp(c + 1, r), d = bp(c + 1, r + 1), e = bp(c, r + 1);
      g.fillStyle = (r + c) % 2 ? '#2b2f3a' : '#c9ccd4'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.closePath(); g.fill();
    }
    const A = bp(0, 0), B = bp(8, 0), C = bp(8, 8), D = bp(0, 8);
    g.strokeStyle = '#16171c'; g.lineWidth = 6; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.closePath(); g.stroke();
  }
  const THEIRS = [[4, 0, 'k'], [3, 0, 'q'], [2, 1, 'b'], [5, 1, 'p'], [6, 1, 'p'], [1, 2, 'n'], [7, 0, 'r']];
  const MINE = [[4, 7, 'k'], [6, 5, 'n'], [2, 6, 'p'], [3, 4, 'q'], [0, 7, 'r']];
  function arrow(g, from, to, u, col, dash = true) {
    if (u <= 0) return;
    const a = cell(...from), b = cell(...to), x = V.lerp(a[0], b[0], u), y = V.lerp(a[1], b[1], u);
    g.save(); g.strokeStyle = col; g.lineWidth = 6; g.lineCap = 'round'; if (dash) g.setLineDash([14, 10]); g.shadowColor = col; g.shadowBlur = 12;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
    if (u > 0.95) { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); g.fillStyle = col; g.beginPath(); g.moveTo(b[0] + Math.cos(ang) * 10, b[1] + Math.sin(ang) * 10); g.lineTo(b[0] + Math.cos(ang + 2.5) * 22, b[1] + Math.sin(ang + 2.5) * 22); g.lineTo(b[0] + Math.cos(ang - 2.5) * 22, b[1] + Math.sin(ang - 2.5) * 22); g.closePath(); g.fill(); }
    g.restore();
  }
  function hl(g, c, r, col, a) {
    const p = [bp(c, r), bp(c + 1, r), bp(c + 1, r + 1), bp(c, r + 1)];
    g.save(); g.globalAlpha = a; g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 20; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); g.restore();
  }
  V.actions.u_game = function (tl, sc) {
    const RULE = W(sc, 'rule'), WEAK = W(sc, 'weakness');
    const pieces = (g, extra) => {
      const all = [...THEIRS.map((p) => [...p, true]), ...MINE.map((p) => [...p, false])].sort((a, b) => a[1] - b[1]);
      all.forEach(([c, r, k, d], i) => piece(g, c, r, k, d, { k: V.pop(tl - 0.05 - i * 0.04, 0.14) }));
    };
    return {
      figs: [],
      back(g) { bg(g, '#0c0f1c', '#0a0c16', '#05060a'); ground(g, '#0a0c14', '#030305'); glow(g, 540, 1000, 600, 'rgba(160,180,255,0.14)'); },
      front(g) {
        board(g, tl);
        if (tl > WEAK) { const a = 0.35 + 0.3 * Math.sin(tl * 8); hl(g, 5, 0, V.COL.red, a); hl(g, 5, 1, V.COL.red, a * 0.8); hl(g, 3, 1, V.COL.red, a * 0.8); }
        pieces(g);
        arrow(g, [6, 5], [5, 3], ease.out(seg(tl, RULE, RULE + 0.3)), '#F4F5F7');
        arrow(g, [3, 4], [6, 1], ease.out(seg(tl, RULE + 0.2, RULE + 0.5)), '#F4F5F7');
        arrow(g, [0, 7], [0, 3], ease.out(seg(tl, RULE + 0.4, RULE + 0.7)), '#F4F5F7');
        if (tl > WEAK) { const [x, y, s] = cell(4, 0); g.save(); g.strokeStyle = V.COL.red; g.lineWidth = 5; g.shadowColor = V.COL.red; g.shadowBlur = 18; g.globalAlpha = V.clamp((tl - WEAK) / 0.2); g.beginPath(); g.ellipse(x, y + 4, 42 * s * (1 + 0.1 * Math.sin(tl * 10)), 16 * s, 0, 0, 6.283); g.stroke(); g.restore(); text(g, 'EXPOSED', x, y - 120 * s, 22, '#ff8090', { ls: '6px', alpha: V.clamp((tl - WEAK - 0.15) / 0.2) }); }
      },
    };
  };

  // ─────────────────────────────── 8 · THEN BEAT THEM AT IT… WITHOUT EVER RAISING YOUR VOICE — the quiet checkmate
  V.actions.u_beat = function (tl, sc) {
    const MOVE = W(sc, 'beat') - 0.15, MATE = W(sc, 'it', 0, true), CALM = W(sc, 'without');
    const reach = tl < MOVE ? 0 : tl < MATE ? ease.inOut(seg(tl, MOVE, MOVE + 0.3)) * (1 - ease.inOut(seg(tl, MATE - 0.1, MATE + 0.2))) : 0;
    const mePose = tl < CALM ? V.lerpPose(PO.stand, V.set(PO.place, 'hF', [40, -62]), reach) : V.lerpPose(PO.stand, PO.cross, ease.inOut(seg(tl, CALM, CALM + 0.3)));
    const me = ME({ x: 330, face: 1, pose: mePose, expr: tl < MATE ? 'focus' : 'neutral', beam: 0.4 });
    const opp = THEY({ x: 760, face: -1, pose: tl < MATE + 0.1 ? PO.stand : poseAt(tl, [[MATE + 0.1, PO.flinch], [MATE + 0.5, PO.facepalm]]), expr: tl < MATE ? 'sneer' : 'shock' });
    const qx = V.lerp(470, 600, ease.inOut(seg(tl, MOVE + 0.1, MATE - 0.1))), kingRot = ease.in(seg(tl, MATE, MATE + 0.3)) * 1.45;
    const TOP = F - 230;
    return {
      figs: [me, opp],
      back(g) { bg(g, '#141018', '#100c13', '#070509'); ground(g, '#110d12', '#040305'); glow(g, 545, 900, 360, 'rgba(255,214,170,0.22)'); g.save(); g.strokeStyle = 'rgba(255,214,170,0.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(545, 520); g.lineTo(545, 760); g.stroke(); g.fillStyle = '#ffd9a8'; g.beginPath(); g.arc(545, 772, 14, 0, 6.283); g.fill(); g.restore(); },
      mid(g) {
        g.save(); g.fillStyle = '#1e1a20'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 6; g.beginPath(); g.moveTo(545, TOP + 20); g.lineTo(545, F - 4); g.moveTo(480, F - 4); g.lineTo(610, F - 4); g.stroke();
        g.fillStyle = '#e8eaee'; g.strokeStyle = '#16171c'; g.lineWidth = 5; V.roundRect(g, 400, TOP, 290, 22, 6); g.fill(); g.stroke();
        g.fillStyle = '#2b2f3a'; g.fillRect(420, TOP - 10, 250, 10); g.restore();
        const side = (x, h, dark, rot = 0) => { g.save(); g.translate(x, TOP - 10); g.rotate(rot); g.fillStyle = dark ? '#22232b' : '#f2f3f6'; g.strokeStyle = dark ? '#9a9da7' : '#16171c'; g.lineWidth = 3; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-6, -h * 0.5, -5, -h + 10); g.lineTo(5, -h + 10); g.quadraticCurveTo(6, -h * 0.5, 12, 0); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -h + 5, 9, 0, 6.283); g.fill(); g.stroke(); g.restore(); };
        side(440, 34, false); side(520, 34, false); side(640, 70, true, kingRot); side(665, 34, true);
        side(qx, 60, false);
      },
      front(g) { if (tl > MATE + 0.05) { const k = V.pop(tl - MATE - 0.05, 0.16); g.save(); g.translate(545, 800); g.scale(k, k); text(g, 'CHECKMATE', 0, 0, 40, V.COL.red, { ls: '10px', alpha: 1 - seg(tl, 2.6, 3.2) }); g.restore(); } },
    };
  };

  // ─────────────────────────────── 9 · NEVER SHOW ALL YOUR CARDS — the fan held close, one glance down
  function cardFan(g, hand, t, peek) {
    g.save(); g.translate(hand[0] - 4, hand[1] - 34); g.rotate(-0.08); g.scale(1.45, 1.45);
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.16 - (i === 4 ? peek * 0.25 : 0);
      g.save(); g.rotate(a); g.translate(0, -50 - (i === 4 ? peek * 18 : 0));
      g.fillStyle = '#7d1422'; g.strokeStyle = '#f4f5f7'; g.lineWidth = 3; V.roundRect(g, -30, -44, 60, 88, 6); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; V.roundRect(g, -22, -36, 44, 72, 4); g.stroke();
      g.beginPath(); g.moveTo(-22, -36); g.lineTo(22, 36); g.moveTo(22, -36); g.lineTo(-22, 36); g.stroke();
      g.restore();
    }
    g.restore();
  }
  V.actions.u_cards = function (tl, sc) {
    const gesture = V.frontGesture(tl, [[0, 'hold']]);
    const SHOW = W(sc, 'show'), CARDS = W(sc, 'cards'), CE = W(sc, 'cards', 0, true);
    const glance = tl > SHOW && tl < CARDS + 0.1;
    const n = host(tl, sc, { gesture, look: glance ? [0.7, 0.9] : [0, 0], smirk: tl > CE - 0.05 ? ease.out(seg(tl, CE - 0.05, CE + 0.2)) : 0, smile: false, narrow: 0.3, headTilt: glance ? 0.06 : 0, nod: glance ? 1.5 : 0 });
    if (tl > 1.05) n.mouth = 0;
    return {
      figs: [n],
      back(g) {
        bg(g, '#0a1a12', '#0d2418', '#06120b'); ground(g, '#0a2015', '#020805');
        glow(g, 540, 850, 520, 'rgba(120,220,160,0.14)');
        g.save(); for (let i = 0; i < 4; i++) { const x = 150 + i * 30, y = F - 10 - i * 14; g.fillStyle = i % 2 ? '#e8eaee' : V.COL.red; g.beginPath(); g.ellipse(x - 40, y, 44, 12, 0, 0, 6.283); g.fill(); g.strokeStyle = '#16171c'; g.lineWidth = 3; g.stroke(); } g.restore();
        pool(g, 540, 'rgba(200,255,220,0.25)');
      },
      front(g) { cardFan(g, V.frontPoint(n, 'hR'), tl, ease.inOut(seg(tl, SHOW, SHOW + 0.25)) * (1 - ease.inOut(seg(tl, CARDS, CARDS + 0.2)))); },
    };
  };

  // ─────────────────────────────── 10 · NEVER EXPLAIN YOUR NEXT MOVE — the path draws itself only under your feet
  V.actions.u_nextMove = function (tl) {
    const x = V.lerp(260, 640, tl / 1.94);
    const me = ME({ x, face: 1, pose: V.walkPose(tl * 8.5, PO.stand, 10), expr: 'focus' });
    const crew = [[70, 0], [180, 1]].map(([cx, i]) => THEY({ x: cx, face: 1, s: 0.84, pose: i ? PO.shrug : V.set(PO.stand, 'hF', [10, -104]), expr: 'nervous', tint: 0.3 }));
    return {
      figs: [...crew, me],
      back(g) {
        bg(g, '#1b2230', '#2a3242', '#11151d'); ground(g, '#161b24', '#06080b');
        for (let i = 0; i < 4; i++) { g.save(); g.globalAlpha = 0.09; g.fillStyle = '#e8eef8'; const y = 760 + i * 150, off = ((tl * (30 + i * 15)) % 400); g.beginPath(); g.ellipse(200 + off, y, 600, 60, 0, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(-400 + off, y + 40, 500, 50, 0, 0, 6.283); g.fill(); g.restore(); }
      },
      front(g) {
        g.save(); g.lineCap = 'round';
        for (let d = 0; d < 14; d++) { const px = x + 40 + d * 40, a = d < 2 ? 1 : Math.max(0, 1 - (d - 1) * 0.45); if (a <= 0) continue; g.globalAlpha = a; g.fillStyle = V.COL.red; g.beginPath(); g.ellipse(px, F + 18, 12, 4, 0, 0, 6.283); g.fill(); }
        g.restore();
        crew.forEach((f, i) => { const h = headOf(f); text(g, '?', h[0] + 10, h[1] - 80 - Math.sin(tl * 4 + i) * 8, 70, '#F4F5F7', { font: SERIF, weight: 'italic 500', alpha: V.pop(tl - 0.2 - i * 0.2, 0.16) }); });
        g.save(); g.fillStyle = lin(g, 0, 0, ['#000', '#000']); const fg = g.createLinearGradient(x + 120, 0, x + 520, 0); fg.addColorStop(0, 'rgba(36,44,60,0)'); fg.addColorStop(1, 'rgba(36,44,60,0.95)'); g.fillStyle = fg; g.fillRect(x + 120, 560, 1200, 1000); g.restore();
      },
    };
  };

  // ─────────────────────────────── 11 · THE MOMENT THEY KNOW YOUR TRICKS… THEY KNOW HOW TO STOP YOU — they read your playbook
  V.actions.u_tricks = function (tl, sc) {
    const STOP = W(sc, 'stop'), JAB = STOP - 0.14, HIT = STOP + 0.12, KNOW = W(sc, 'they', 1);
    const me = V.R({ x: 380, face: 1, beam: 0.6, pose: tl < JAB ? V.shift(PO.guard, 0, -Math.abs(Math.sin(tl * 7)) * 2) : poseAt(tl, [[JAB, PO.jab], [HIT, PO.stumble], [2.9, PO.guard]]), expr: tl < HIT ? 'focus' : 'shock' });
    const opp = V.X({ kind: 'other', x: 710, face: -1, pose: tl < KNOW ? PO.read : poseAt(tl, [[KNOW, PO.guard], [JAB, PO.slip], [HIT - 0.05, PO.cross2], [2.6, PO.guard]]), expr: tl < KNOW ? 'focus' : 'sneer' });
    return {
      figs: [me, opp],
      shake: tl > HIT && tl < HIT + 0.14 ? 9 : 0,
      back(g) { bg(g, '#160c10', '#12090d', '#070406'); glow(g, 540, 860, 520, 'rgba(224,52,74,0.12)'); },
      front(g) {
        if (tl < KNOW + 0.05) {
          const h = V.figPoint(opp, 'hF');
          g.save(); g.translate(h[0] - 10, h[1] - 20); g.rotate(0.12); g.scale(1.15, 1.15);
          g.fillStyle = '#f4f5f7'; g.strokeStyle = '#16171c'; g.lineWidth = 4; V.roundRect(g, -70, -48, 140, 92, 6); g.fill(); g.stroke();
          g.beginPath(); g.moveTo(0, -48); g.lineTo(0, 44); g.stroke();
          text(g, 'YOUR', -36, -26, 14, '#16171c', { ls: '2px' }); text(g, 'MOVES', 36, -26, 14, V.COL.red, { ls: '2px' });
          g.strokeStyle = '#16171c'; g.lineWidth = 3; g.beginPath(); g.arc(-36, 10, 14, 0, 6.283); g.moveTo(-50, 26); g.lineTo(-22, 26); g.stroke();
          g.strokeStyle = V.COL.red; g.beginPath(); g.moveTo(14, 10); g.lineTo(58, 10); g.moveTo(48, 2); g.lineTo(58, 10); g.lineTo(48, 18); g.stroke();
          g.restore();
        }
        if (tl > HIT - 0.05) { const h = V.figPoint(me, 'H'); g.save(); g.translate(h[0] + 10, h[1]); g.scale(0.6, 0.6); V.impact(g, 0, 0, (tl - HIT) / 0.3); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── 12 · BELIEVE IN YOURSELF WHEN NO ONE ELSE DOES — the climb, their backs turned
  const STEPS = 5, SW = 130, SH2 = 70, SX = 300;
  V.actions.u_believe = function (tl, sc) {
    const u = ease.inOut(seg(tl, 0.05, W(sc, 'does', 0, true))), pos = u * (STEPS - 0.5), st = Math.floor(pos), frac = pos - st;
    const x = SX + 40 + pos * SW, y = F - SH2 * Math.min(STEPS, st + ease.inOut(V.clamp((frac - 0.55) / 0.45)));
    const me = ME({ x, y, face: 1, pose: V.walkPose(tl * 7, PO.stand, 9), expr: 'focus', noReflect: true });
    const crew = [[120, -1, PO.cross], [240, -1, PO.stand], [0, -1, PO.phone]].map(([cx, face, p]) => THEY({ x: cx, face, s: 0.86, pose: p, tint: 0.35 }));
    return {
      figs: [...crew, me],
      back(g) {
        bg(g, '#0e0d14', '#16121a', '#0a080c'); ground(g, '#100d12', '#040305');
        glow(g, 1000, 700, 520, 'rgba(255,200,130,0.32)');
        g.save(); g.fillStyle = '#1d1a22'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 5;
        for (let i = 0; i < STEPS; i++) { const sx = SX + i * SW; g.beginPath(); g.rect(sx, F - SH2 * (i + 1), 1200, SH2 * (i + 1)); g.fill(); g.beginPath(); g.moveTo(sx, F - SH2 * i); g.lineTo(sx, F - SH2 * (i + 1)); g.lineTo(sx + SW, F - SH2 * (i + 1)); g.stroke(); }
        g.restore();
        g.save(); g.fillStyle = lin(g, 0, 0, ['#000', '#000']); const lg = g.createLinearGradient(SX, 0, 1100, 0); lg.addColorStop(0, 'rgba(255,200,130,0)'); lg.addColorStop(1, 'rgba(255,200,130,0.14)'); g.fillStyle = lg; g.fillRect(SX, 560, 900, F - 560); g.restore();
      },
    };
  };

  // ─────────────────────────────── 13 · THAT'S NOT ARROGANCE. THAT'S STRATEGY. — palms down, then the finger to the temple
  V.actions.u_strategy = function (tl, sc) {
    const STR = W(sc, 'strategy'), NOT = W(sc, 'not'), ARR = W(sc, 'arrogance', 0, true);
    const gesture = V.frontGesture(tl, [[0, 'lowPalm'], [STR - 0.1, 'temple']]);
    const finger = ease.out(seg(tl, STR, STR + 0.25));
    const shake = tl > NOT && tl < ARR ? Math.sin((tl - NOT) * 12) * 0.05 * (1 - seg(tl, ARR - 0.3, ARR)) : 0;
    const n = host(tl, sc, { gesture, finger, headTilt: shake + finger * -0.05, browUp: finger > 0.5 ? 1 : 0, smirk: finger > 0.5 && n0mouth(tl) ? 0.6 : 0, narrow: finger * 0.3, s: kf(tl, [[0, 1.2], [2.7, 1.28]], ease.inOut) });
    return {
      figs: [n],
      back(g) {
        bg(g, '#0f1018', '#12131e', '#07080c'); ground(g, '#0d0e15', '#030305');
        glow(g, 540, 900, 520, 'rgba(180,190,255,0.12)');
        g.save(); g.globalAlpha = 0.22 + 0.2 * finger; g.translate(540, F - 40); g.scale(5.2, 5.2); g.fillStyle = '#20222c'; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 0.6;
        g.beginPath(); g.ellipse(0, 0, 40, 10, 0, 0, 6.283); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-26, -4); g.quadraticCurveTo(-12, -60, -10, -96); g.lineTo(10, -96); g.quadraticCurveTo(12, -60, 26, -4); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.arc(0, -106, 16, 0, 6.283); g.fill(); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(0, -140); g.lineTo(0, -122); g.moveTo(-8, -131); g.lineTo(8, -131); g.stroke(); g.restore();
        pool(g, 540, 'rgba(220,225,255,0.26)');
      },
    };
  };
  const n0mouth = (tl) => tl > 2.3;

  // ─────────────────────────────── 14 · LET THEM TALK. LET YOUR RESULTS ANSWER. — their noise, your podium
  V.actions.u_results = function (tl, sc) {
    const ANS = W(sc, 'results') - 0.05, rise = ease.out(seg(tl, ANS, ANS + 0.35)), PH = 170 * rise;
    const me = ME({ x: 760, y: F - PH, face: -1, pose: tl < ANS + 0.2 ? PO.stand : V.lerpPose(PO.stand, PO.cheer, ease.out(seg(tl, ANS + 0.2, ANS + 0.5))), expr: tl < ANS ? 'neutral' : 'proud', beam: 1, beamWarm: 0.8 });
    const crew = [[90, 'talkA'], [220, 'talkB'], [340, 'point']].map(([x, p], i) => THEY({ x, face: 1, s: 0.88, pose: tl < ANS + 0.3 ? V.breathe(PO[p], tl, 1.5, 9, i) : PO.stand, expr: tl < ANS + 0.3 ? 'sneer' : 'shock' }));
    const WORDS = ['blah blah', 'never', 'who?', 'lucky', 'give up'];
    return {
      figs: [...crew, me],
      back(g) {
        bg(g, '#0d0c12', '#12101a', '#07060a'); ground(g, '#0e0c12', '#030304');
        if (rise > 0) glow(g, 760, 900, 560, `rgba(242,193,78,${0.25 * rise})`);
      },
      mid(g) { if (PH > 2) { g.save(); g.fillStyle = '#e8eaee'; g.strokeStyle = '#16171c'; g.lineWidth = 5; V.roundRect(g, 660, F - PH, 200, PH + 4, 6); g.fill(); g.stroke(); text(g, '1', 760, F - PH / 2, 90 * rise, '#16171c', { font: SERIF, weight: 'italic 600' }); g.restore(); } },
      front(g) {
        crew.forEach((f, i) => { const h = headOf(f); for (let j = 0; j < 2; j++) { const at = 0.05 + (i * 2 + j) * 0.13, pop = V.pop(tl - at, 0.14), gone = ease.in(seg(tl, ANS + 0.25 + i * 0.05, ANS + 0.45 + i * 0.05)); if (gone >= 1) continue;
          pill(g, WORDS[(i * 2 + j) % WORDS.length], h[0] + 40 + j * 70, h[1] - 100 - j * 80 - (i % 2) * 30, pop * (1 - gone), { size: 22, alpha: 1 - gone }); } });
        if (tl > ANS + 0.3) { const h = V.figPoint(me, 'hF'); glow(g, h[0], h[1] - 30, 160, 'rgba(242,193,78,0.4)'); V.icon(g, 'trophy', h[0], h[1] - 30, 1.1); }
      },
    };
  };

  // ─────────────────────────────── 15 · YOU WONDER HOW TO ACHIEVE ALL OF THAT? — the whole video circles him, he asks you
  function glyph(g, kind, x, y, k) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = 'rgba(14,15,20,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 62, 0, 6.283); g.fill(); g.stroke();
    g.lineWidth = 4; g.strokeStyle = '#16171c';
    if (kind === 'ice') { g.fillStyle = '#cfe6f5'; g.beginPath(); g.moveTo(-34, 6); g.lineTo(-8, -26); g.lineTo(4, -32); g.lineTo(34, 6); g.closePath(); g.fill(); g.fillStyle = 'rgba(111,166,204,0.8)'; g.beginPath(); g.moveTo(-34, 6); g.lineTo(34, 6); g.lineTo(20, 34); g.lineTo(-22, 34); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-44, 6); g.lineTo(44, 6); g.stroke(); }
    else if (kind === 'king') { g.fillStyle = '#f2f3f6'; g.beginPath(); g.moveTo(-16, 32); g.quadraticCurveTo(-8, 0, -7, -14); g.lineTo(7, -14); g.quadraticCurveTo(8, 0, 16, 32); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -22, 10, 0, 6.283); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -44); g.lineTo(0, -32); g.moveTo(-6, -38); g.lineTo(6, -38); g.stroke(); }
    else if (kind === 'card') { g.rotate(-0.15); g.fillStyle = '#7d1422'; g.strokeStyle = '#f4f5f7'; g.lineWidth = 3; V.roundRect(g, -22, -32, 44, 64, 5); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-14, -24); g.lineTo(14, 24); g.moveTo(14, -24); g.lineTo(-14, 24); g.stroke(); }
    else if (kind === 'shh') { g.fillStyle = '#F4F5F7'; g.beginPath(); g.arc(0, 4, 26, 0, 6.283); g.fill(); g.stroke(); g.lineWidth = 6; g.strokeStyle = V.COL.red; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 22); g.stroke(); }
    else V.icon(g, kind, 0, 0, 0.62);
    g.restore();
  }
  const ORBIT = ['ice', 'king', 'card', 'trophy'], SPOTS = [[150, 880], [930, 880], [170, 1160], [910, 1160]];
  V.actions.u_wonder = function (tl, sc) {
    const ALL = W(sc, 'all'), THAT = W(sc, 'that', 0, true);
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'chin'], [ALL - 0.15, 'palms']]), browUp: 1, headTilt: 0.07 * Math.sin(seg(tl, 0, 0.5) * Math.PI / 2), yaw: kf(tl, [[0, 0.3], [0.6, 0]], ease.inOut), smile: false, s: kf(tl, [[0, 1.16], [2.1, 1.24]], ease.inOut) });
    if (tl > THAT) n.smirk = ease.out(seg(tl, THAT, THAT + 0.2));
    return {
      figs: [n],
      back(g) {
        bg(g, '#12101c', '#191526', '#0a0810'); ground(g, '#110e18', '#040306');
        glow(g, 540, 960, 560, 'rgba(200,180,255,0.14)');
        V.geo(g, 'ring', 540, 1000, 380, tl * 0.25, 'rgba(255,255,255,0.6)', 0.25, 3);
        pool(g, 540, 'rgba(230,220,255,0.28)');
      },
      front(g) {
        ORBIT.forEach((kind, i) => {
          const at = (i / ORBIT.length) * Math.max(0.6, ALL - 0.1), [x0, y0] = SPOTS[i];
          const x = x0 + Math.sin(tl * 1.3 + i) * 10, y = y0 + Math.cos(tl * 1.6 + i * 2) * 10;
          glyph(g, kind, x, y, 0.95 * V.pop(tl - at, 0.16) * (1 + (tl > ALL && tl < THAT ? 0.06 * Math.sin((tl - ALL) * 14) : 0)));
        });
      },
    };
  };

  // ─────────────────────────────── 15 · CTA — the book, then the free quiz, then the link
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
  V.actions.u_cta = function (tl, sc) {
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
