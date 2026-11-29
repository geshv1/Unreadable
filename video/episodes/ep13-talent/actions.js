/* "Talent" — red cap = you (the only main character), gray faceless crowd, near-black stage.
   GOLD is reserved for talent / the light. RED for warning words. Every beat keyed to a spoken word: W(sc, 'word', nth). */
(function () {
  const V = window.V;
  const { kf, poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR;
  const GOLD = '#F5B942', GOLD_HI = '#FFE2A6', RED = '#E5212B';
  const gold = (a) => `rgba(245,185,66,${a})`;
  const lin = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const glow = (g, x, y, r, color) => { if (r <= 0) return; const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, color); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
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

  // ── the stage: near-black, a floor line, soft top light
  function stage(g, light = 0.1, x = 540) {
    g.fillStyle = lin(g, 520, F, ['#060608', '#0b0b0f', '#09090c']); g.fillRect(-400, 400, 1900, F - 400);
    g.fillStyle = lin(g, F, F + 260, ['#101015', '#030304']); g.fillRect(-400, F, 1900, 400);
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-400, F); g.lineTo(1500, F); g.stroke();
    if (light > 0) { g.save(); g.globalAlpha = light; g.fillStyle = lin(g, 520, F, ['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.1)']); g.beginPath(); g.moveTo(x - 70, 520); g.lineTo(x + 70, 520); g.lineTo(x + 230, F); g.lineTo(x - 230, F); g.closePath(); g.fill(); g.restore();
      g.save(); g.translate(x, F + 8); g.scale(1, 0.18); glow(g, 0, 0, 330, `rgba(255,255,255,${0.35 * light / 0.1 * 0.4})`); g.restore(); }
  }
  function spot(g, x, a = 1) {   // a single white spotlight cone (no gold)
    g.save(); g.globalAlpha = a; g.fillStyle = lin(g, 520, F, ['rgba(235,240,255,0.28)', 'rgba(235,240,255,0.04)']);
    g.beginPath(); g.moveTo(x - 60, 520); g.lineTo(x + 60, 520); g.lineTo(x + 250, F); g.lineTo(x - 250, F); g.closePath(); g.fill();
    g.translate(x, F + 8); g.scale(1, 0.2); glow(g, 0, 0, 300, 'rgba(235,240,255,0.5)'); g.restore();
  }
  // ── the gift: a pulsing gold light (k = size/intensity 0..1+, flick = flicker 0..1)
  function gift(g, x, y, k, t, seed = 0, flick = 0.12) {
    if (k <= 0.01) return;
    const f = 1 - flick + flick * (0.5 + 0.5 * Math.sin(t * 9 + seed * 2.3)) * (0.7 + 0.3 * Math.sin(t * 23 + seed));
    const kk = k * f;
    glow(g, x, y, 90 * kk, gold(0.55 * Math.min(1, kk)));
    glow(g, x, y, 32 * kk, `rgba(255,226,166,${0.9 * Math.min(1, kk)})`);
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
  const YOUF = (tl, sc, o) => Object.assign({ kind: 'reactive', front: true, x: 540, s: 1.08, beam: 0, noReflect: true, calm: true, t: tl + sc.start, blink: ((tl + 0.4) % 3.3) < 0.1 ? 0.15 : 1, breath: 0.8 + 0.8 * Math.sin((tl + sc.start) * 2.2), sway: Math.sin((tl + sc.start) * 0.9) * 1.4 }, o);
  const chest = (f) => (f.front ? V.frontPoint(f, 'C') : V.figPoint(f, 'C'));
  const chestGlow = (f) => { const c = chest(f); return [c[0] + (f.front ? 0 : 6 * (f.face || 1) * (f.s || 1)), c[1] + 26 * (f.s || 1)]; };
  // the row: identical gray figures on one line (S1, S3c, S10 share it so S10 mirrors S1)
  const ROWX = [110, 212, 315, 418, 520, 622, 725, 828, 930];
  const row = (tl, skip = -1, o = {}) => ROWX.map((x, i) => i === skip ? null : CROWD(Object.assign({ x, s: 0.74, face: i < 4 ? 1 : -1, pose: V.breathe(PO.stand, tl, 0.8, 2.1, i) }, o))).filter(Boolean);

  // ─────────────────────────────── S1 · EVERYONE HAS A GIFT. ALMOST NO ONE USES IT. — the row of lights dims left → right
  V.actions.t_row = function (tl, sc) {
    const A = W(sc, 'almost');
    const figs = row(tl);
    return {
      figs,
      back(g) { stage(g, 0.06); },
      front(g) { figs.forEach((f, i) => { const d = ease.inOut(seg(tl, A + i * 0.09, A + i * 0.09 + 0.28)); const [x, y] = chestGlow(f); gift(g, x, y, V.lerp(0.95, 0.15, d), tl, i); }); },
    };
  };

  // ─────────────────────────────── S2 · NOT BECAUSE THEY CAN'T. BECAUSE SHOWING IT MEANS PEOPLE CAN WATCH YOU FAIL.
  const WATCHERS = [[150, 1], [270, 1], [810, -1], [930, -1], [210, 1], [870, -1]];
  V.actions.t_scared = function (tl, sc) {
    const SHOW = W(sc, 'showing'), PEOPLE = W(sc, 'people'), FAIL = W(sc, 'fail');
    const lift = ease.out(seg(tl, 0.15, 0.6)), back = ease.inOut(seg(tl, FAIL - 0.05, FAIL + 0.35));
    const handUp = V.set(PO.stand, 'hF', [24, -100]);
    const atChest = Object.assign({}, PO.stand, { hF: [12, -72], hB: [8, -70], eF: [0.4, 1], eB: [0.4, 1] });
    const hero = CROWD({ x: 540, s: 0.9, face: 1, pose: back > 0 ? V.lerpPose(handUp, atChest, back) : V.lerpPose(PO.stand, handUp, lift) });
    const ws = WATCHERS.map(([x, away], i) => { const turnAt = PEOPLE - 0.2 + i * 0.07; return { f: V.X({ kind: 'shadow', x, s: i > 3 ? 0.7 : 0.82, y: i > 3 ? F - 40 : F, face: tl > turnAt ? (x < 540 ? 1 : -1) : -(x < 540 ? 1 : -1), pose: V.breathe(PO.stand, tl, 0.6, 2, i), noReflect: true, depth: i > 3 ? 'back' : undefined }), on: tl > turnAt, at: turnAt }; });
    return {
      figs: [...ws.map((w) => w.f), hero],
      back(g) { stage(g, 0.08); },
      front(g) {
        ws.forEach(({ f, on, at }) => { if (!on) return; const h = V.figPoint(f, 'H'), a = ease.out(seg(tl, at, at + 0.2)) * 0.85, dir = f.face, s = f.s || 1;
          g.save(); g.globalAlpha = a; g.fillStyle = '#f4f6ff'; g.shadowColor = '#fff'; g.shadowBlur = 8; g.beginPath(); g.ellipse(h[0] + dir * 10 * s * 4.3 / 4.3 * 1.6, h[1] - 2, 4.5 * s, 3 * s, 0, 0, 6.283); g.fill(); g.restore(); });
        const hand = V.figPoint(hero, 'hF'), c = chestGlow(hero);
        const at = back > 0 ? [V.lerp(hand[0], c[0], back), V.lerp(hand[1], c[1], back)] : hand;
        gift(g, at[0], at[1], V.lerp(0.25, 1.05, lift) * (1 - 0.55 * back), tl, 3);
      },
    };
  };

  // ─────────────────────────────── S3a · SO THEY HIDE IT. — close: hands cup over the glow, light leaks between the fingers
  V.actions.t_hide = function (tl, sc) {
    const HIDE = W(sc, 'hide');
    const cup = ease.inOut(seg(tl, HIDE - 0.25, HIDE + 0.12));
    const pose = V.lerpPose(PO.stand, Object.assign({}, PO.stand, { hF: [10, -73], hB: [6, -70], eF: [0.3, 1], eB: [0.3, 1] }), cup);
    const f = CROWD({ x: 520, s: 1.5, face: 1, pose });
    return {
      figs: [f],
      back(g) { stage(g, 0.05, 520); },
      front(g) {
        const [x, y] = chestGlow(f);
        g.save(); g.globalCompositeOperation = 'lighter'; gift(g, x, y, V.lerp(1.3, 0.75, cup), tl, 1, 0.2); g.restore();
        if (cup > 0) {   // two cupped hands close over the light; gold leaks through the seam
          const d = V.lerp(120, 22, cup), r = 46;
          for (const sx of [-1, 1]) { g.save(); g.globalAlpha = Math.min(1, cup * 2); g.fillStyle = '#4e505a'; g.strokeStyle = '#16171c'; g.lineWidth = 5; g.beginPath(); g.ellipse(x + sx * d, y + 4, r, r * 1.15, sx * 0.25, 0, 6.283); g.fill(); g.stroke();
            g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + sx * (d - 14 + k * 3), y - 30 + k * 16); g.lineTo(x + sx * (d + 22), y - 26 + k * 16); g.stroke(); } g.restore(); }
          if (cup > 0.6) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = GOLD; g.lineWidth = 4; g.shadowColor = GOLD; g.shadowBlur = 22; g.globalAlpha = 0.8 + 0.2 * Math.sin(tl * 12);
            g.beginPath(); g.moveTo(x, y - 40); g.quadraticCurveTo(x + 4, y + 4, x, y + 48); g.stroke(); glow(g, x, y - 46, 40, gold(0.6)); g.restore(); }
        }
      },
    };
  };
  // ─────────────────────────────── S3b · PLAY IT SAFE. — he steps back into the line
  V.actions.t_safe = function (tl, sc) {
    const u = ease.inOut(seg(tl, 0.05, W(sc, 'safe') + 0.15));
    const cupped = Object.assign({}, PO.stand, { hF: [10, -73], hB: [6, -70], eF: [0.3, 1], eB: [0.3, 1] });
    const figs = [315, 418, 622, 725].map((x, i) => CROWD({ x, s: 0.78, face: x < 520 ? 1 : -1, pose: V.breathe(PO.stand, tl, 0.8, 2, i) }));
    const he = CROWD({ x: 520, y: V.lerp(F + 70, F, u), s: V.lerp(0.95, 0.78, u), face: -1, pose: V.walkPose(tl * 9 * (1 - u * 0.9), cupped, 6 * (1 - u)) });
    return { figs: [...figs, he], back(g) { stage(g, 0.05); } };
  };
  // ─────────────────────────────── S3c · BLEND IN. — the uniform row, no light anywhere
  V.actions.t_blend = function (tl) { return { figs: row(tl), back(g) { stage(g, 0.04); } }; };

  // ─────────────────────────────── S4 · YEARS PASS. AND THE LIGHT JUST GOES OUT. — the desk, the calendar, the ember
  V.actions.t_years = function (tl, sc) {
    const YP = W(sc, 'years'), AND = W(sc, 'and'), OUT = W(sc, 'out');
    const slump = ease.inOut(seg(tl, 0.2, OUT));
    const f = CROWD({ x: 470, face: 1, s: 0.95, pose: V.lerpPose(V.set(PO.type, 'hF', [36, -60 + Math.sin(tl * 6) * 1.2 * (1 - slump)]), Object.assign({}, PO.type, { C: [6, -82], hd: [4, 6] }), slump) });
    const flips = Math.floor(V.clamp((tl - YP) / Math.max(0.1, AND - YP)) * 14);
    const glowK = tl < OUT ? V.lerp(0.85, 0.18, ease.inOut(seg(tl, YP, OUT - 0.05))) : 0;
    const dark = ease.inOut(seg(tl, OUT + 0.05, OUT + 0.45));
    return {
      figs: [f],
      back(g) {
        stage(g, 0.05 * (1 - dark), 470);
        // wall calendar
        g.save(); g.globalAlpha = 1 - 0.8 * dark; g.translate(820, 830);
        g.fillStyle = '#d9dbe1'; g.strokeStyle = '#16171c'; g.lineWidth = 4; V.roundRect(g, -90, -100, 180, 200, 8); g.fill(); g.stroke();
        g.fillStyle = '#3a3c46'; g.fillRect(-90, -100, 180, 46);
        const y = 2019 + Math.floor(flips / 2), mo = ['JAN', 'JUL'][flips % 2];
        text(g, String(y), 0, -77, 26, '#e8eaee', { ls: '3px' }); text(g, mo, 0, 18, 64, '#16171c');
        if (tl > YP && tl < AND) { const fl = ((tl - YP) / Math.max(0.1, AND - YP) * 14) % 1; g.save(); g.translate(0, -54); g.scale(1, Math.max(0.02, 1 - fl)); g.fillStyle = '#eceef2'; g.fillRect(-88, 0, 176, 150); g.restore(); }
        g.restore();
      },
      mid(g) { g.save(); g.globalAlpha = 1 - 0.7 * dark; V.desk(g, 640, true, 0.35 * (1 - dark)); g.restore(); },
      front(g) {
        const [x, y] = chestGlow(f);
        gift(g, x, y, glowK, tl, 2, 0.3);
        if (tl > OUT - 0.02) { const u = seg(tl, OUT - 0.02, OUT + 1.0); g.save(); g.strokeStyle = `rgba(200,200,210,${0.5 * (1 - u)})`; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) { const q = i / 20; const px = x + Math.sin(q * 6 + tl * 3) * 10 * q, py = y - q * 160 * (0.4 + u); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); }
        if (dark > 0) { g.save(); g.globalAlpha = 0.85 * dark; g.fillStyle = '#000'; g.fillRect(-400, 400, 1900, 1400); g.restore(); }
      },
    };
  };
  // ─────────────────────────────── S5 · [pause] — near-black, silence, nothing on screen
  V.actions.t_dark = function () { return { figs: [], back(g) { g.fillStyle = '#030304'; g.fillRect(-400, 300, 1900, 1600); } }; };

  // ─────────────────────────────── S6 · BUT YOU'RE STILL WATCHING. — you, alone, one spotlight, facing the lens
  V.actions.t_watching = function (tl, sc) {
    const n = YOUF(tl, sc, { gesture: V.FRONT.idle, look: [0, 0], smile: false, s: 1.12 });
    return { figs: [n], back(g) { g.fillStyle = '#040405'; g.fillRect(-400, 400, 1900, 1400); spot(g, 540); } };
  };
  // ─────────────────────────────── S7 · WHICH MEANS YOURS IS STILL BURNING. — the light ignites in your chest
  V.actions.t_burning = function (tl, sc) {
    const YOURS = W(sc, 'yours'), BURN = W(sc, 'burning');
    const n = YOUF(tl, sc, { gesture: V.FRONT.idle, smile: false, s: 1.14, look: tl > YOURS && tl < BURN ? [0, 0.6] : [0, 0] });
    const k = tl < YOURS ? 0 : ease.out(seg(tl, YOURS - 0.05, YOURS + 0.3)) * (1 + 0.25 * ease.out(seg(tl, BURN, BURN + 0.3)));
    return {
      figs: [n],
      back(g) { g.fillStyle = '#040405'; g.fillRect(-400, 400, 1900, 1400); spot(g, 540, 0.85); },
      front(g) { const [x, y] = chestGlow(n); gift(g, x, y, k, tl, 5, 0.18); particles(g, x, y, tl, k, 16); },
    };
  };

  // ── gold silhouettes thrown on the back wall (S8)
  const SIL = {
    guitar(g) { g.beginPath(); g.ellipse(0, 60, 70, 80, 0, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(0, -40, 52, 58, 0, 0, 6.283); g.fill(); g.fillRect(-10, -260, 20, 200); g.fillRect(-20, -290, 40, 40); },
    pen(g) { g.rotate(-0.55); V.roundRect(g, -26, -190, 52, 250, 14); g.fill(); g.beginPath(); g.moveTo(-26, 60); g.lineTo(26, 60); g.lineTo(0, 170); g.closePath(); g.fill(); g.fillRect(24, -170, 12, 120); g.globalCompositeOperation = 'destination-out'; g.fillRect(-2, 80, 4, 60); g.globalCompositeOperation = 'source-over'; },
    glove(g) { g.beginPath(); g.ellipse(0, -30, 95, 110, 0, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(-80, 10, 40, 55, -0.5, 0, 6.283); g.fill(); g.fillRect(-60, 60, 120, 90); },
    camera(g) { g.fillRect(-140, -70, 280, 170); g.fillRect(-50, -110, 100, 50); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 15, 55, 0, 6.283); g.fill(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(0, 15, 36, 0, 6.283); g.fill(); },
    sketchbook(g) { g.rotate(0.12); g.fillRect(-120, -150, 240, 300); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 8; g.beginPath(); g.moveTo(-80, 40); g.quadraticCurveTo(-20, -90, 70, -40); g.stroke(); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-120, -120 + i * 50, 9, 0, 6.283); g.fill(); } },
    laptop(g) { g.fillRect(-150, -150, 300, 190); g.beginPath(); g.moveTo(-190, 50); g.lineTo(190, 50); g.lineTo(160, 90); g.lineTo(-160, 90); g.closePath(); g.fill(); },
    microphone(g) { g.beginPath(); g.ellipse(0, -120, 60, 80, 0, 0, 6.283); g.fill(); g.fillRect(-14, -40, 28, 170); g.fillRect(-70, 130, 140, 22); g.lineWidth = 14; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(0, -70, 85, 0.2, Math.PI - 0.2); g.stroke(); },
  };
  const SIL_ORDER = ['guitar', 'pen', 'glove', 'camera', 'sketchbook', 'laptop', 'microphone'];
  V.actions.t_know = function (tl, sc) {
    const EVEN = W(sc, 'even');
    const n = YOUF(tl, sc, { gesture: V.frontGesture(tl, [[0, 'idle'], [EVEN - 0.3, 'chest']]), smile: false, s: 1.08, x: 540 });
    const k = 1 + 0.08 * Math.sin(tl * 5);
    const per = 0.4, startAt = 0.25, idx = Math.floor(Math.max(0, tl - startAt) / per) % SIL_ORDER.length, ph = (Math.max(0, tl - startAt) % per) / per;
    return {
      figs: [n],
      back(g) {
        g.fillStyle = lin(g, 520, F, ['#09080a', '#0d0b0d', '#070607']); g.fillRect(-400, 400, 1900, F - 400);
        g.fillStyle = '#050405'; g.fillRect(-400, F, 1900, 400);
        const [x, y] = chestGlow(n); glow(g, x, y - 60, 620, gold(0.16));
        if (tl > startAt) { g.save(); g.translate(540, 760); const s = 1.55 + 0.08 * ph; g.scale(s, s); g.globalAlpha = 0.62 * Math.min(1, ph * 5) * Math.min(1, (1 - ph) * 5); g.fillStyle = GOLD; g.shadowColor = GOLD; g.shadowBlur = 40; SIL[SIL_ORDER[idx]](g); g.restore(); }
      },
      front(g) { const [x, y] = chestGlow(n); gift(g, x, y, k, tl, 6, 0.15); particles(g, x, y, tl, 0.7, 10, 11); },
    };
  };

  // ─────────────────────────────── S9 · STOP PROTECTING IT. SHOW IT. — cupped hands open, the flare fills the stage
  V.actions.t_show = function (tl, sc) {
    const SHOW = W(sc, 'show');
    const open = ease.out(seg(tl, SHOW - 0.12, SHOW + 0.15));
    const gesture = { L: [V.lerp(-5, -40, open), V.lerp(-76, -86, open)], R: [V.lerp(5, 40, open), V.lerp(-76, -86, open)], up: 2 * open };
    const n = YOUF(tl, sc, { gesture, smile: open > 0.5, s: 1.1 });
    const flare = tl < SHOW ? 0 : Math.exp(-(tl - SHOW) * 1.6) * ease.out(seg(tl, SHOW, SHOW + 0.12));
    return {
      figs: [n],
      back(g) { g.fillStyle = '#050405'; g.fillRect(-400, 400, 1900, 1400); spot(g, 540, 0.6); if (open > 0) glow(g, 540, 980, 900 * open, gold(0.28 * open)); },
      front(g) {
        const [x, y] = chestGlow(n);
        gift(g, x, y, V.lerp(0.45, 1.6, open), tl, 8, 0.12); particles(g, x, y, tl, open, 22, 3);
        if (open < 0.6) { for (const h of [V.frontPoint(n, 'hL'), V.frontPoint(n, 'hR')]) { g.fillStyle = '#5a5c66'; g.strokeStyle = '#16171c'; g.lineWidth = 4; g.beginPath(); g.arc(h[0], h[1], 26, 0, 6.283); g.fill(); g.stroke(); } }
        if (flare > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 1300, gold(0.75 * flare)); g.restore(); }
      },
    };
  };

  // ─────────────────────────────── S10 · THE WORLD HAS ENOUGH PEOPLE BLENDING IN. IT'S MISSING YOURS. — mirrors S1
  V.actions.t_missing = function (tl, sc) {
    const YOURS = W(sc, 'yours'), MISS = W(sc, 'missing');
    const step = ease.inOut(seg(tl, 0.15, MISS));
    const me = YOU({ x: 520, y: V.lerp(F, F + 70, step), s: V.lerp(0.74, 0.96, step), face: 1, pose: step < 1 && step > 0 ? V.walkPose(tl * 7, PO.stand, 8) : V.breathe(PO.stand, tl, 0.8, 2), expr: 'focus' });
    const TURN = [3, 5, 6];   // the ones who turn toward him and light back up
    const figs = ROWX.map((x, i) => i === 4 ? null : CROWD({ x, s: 0.74, face: TURN.includes(i) && tl > YOURS - 0.1 + TURN.indexOf(i) * 0.1 ? (x < 520 ? 1 : -1) : (x < 520 ? -1 : 1), pose: V.breathe(PO.stand, tl, 0.8, 2.1, i) })).filter(Boolean);
    return {
      figs: [...figs, me],
      back(g) { stage(g, 0.06); },
      front(g) {
        const [x, y] = chestGlow(me);
        g.save(); g.translate(me.x, me.y + 8); g.scale(1, 0.18); glow(g, 0, 0, 360, gold(0.5)); g.restore();
        gift(g, x, y, 1.1, tl, 9, 0.12);
        figs.forEach((f) => { const i = ROWX.indexOf(f.x); if (!TURN.includes(i)) return; const at = YOURS + TURN.indexOf(i) * 0.12; if (tl < at) return;
          const u = seg(tl, at, at + 0.35), fl = u < 1 ? (Math.sin((tl - at) * 60) > 0 ? 1 : 0.3) * u : 1; const [cx, cy] = chestGlow(f); gift(g, cx, cy, 0.55 * fl, tl, i); });
      },
    };
  };

  // ─────────────────────────────── S11 · NOT SURE WHAT YOURS IS YET? TAKE THE FREE QUIZ … LINK IN BIO. — the quiz card is the hero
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
  V.actions.t_quiz = function (tl, sc) {
    const TAKE = W(sc, 'take'), WHO = W(sc, 'who'), LINK = W(sc, 'link');
    const n = YOUF(tl, sc, { x: 205, s: 1.0, gesture: V.frontGesture(tl, [[0, 'idle'], [TAKE - 0.2, 'hold']]), smile: true, look: tl > TAKE && tl < WHO ? [0.6, 0] : [0, 0] });
    const ck = V.pop(tl - TAKE + 0.15, 0.2);
    return {
      figs: [n],
      back(g) { g.fillStyle = lin(g, 520, F, ['#09090c', '#0e0d12', '#060608']); g.fillRect(-400, 400, 1900, 1400); spot(g, 205, 0.7); },
      front(g) {
        const [x, y] = chestGlow(n); gift(g, x, y, 0.8, tl, 4, 0.15);
        if (ck > 0) { V.bookCover(g, V.img.cover, 790, 880, 330, ck, 0.08); }
        quizCard(g, 560, 990, 0.98 * (ck > 0 ? ck : 0) + (ck > 0 ? 0 : 0));
        if (tl > LINK - 0.07) {   // the pulsing button takes the caption spot (screen space)
          // drawn in overlay below
        }
      },
      overlay(g) {
        if (tl < LINK - 0.07) return;
        const k = V.clamp((tl - LINK + 0.07) / (4 / 30)), p = 1 + 0.045 * Math.sin((tl - LINK) * 6.5);
        g.save(); g.translate(510, 410); g.scale((0.92 + 0.08 * k) * p, (0.92 + 0.08 * k) * p); g.globalAlpha = k;
        g.shadowColor = 'rgba(229,33,43,0.55)'; g.shadowBlur = 40; g.fillStyle = RED; V.roundRect(g, -330, -62, 660, 124, 62); g.fill(); g.shadowBlur = 0;
        text(g, 'LINK IN BIO  →', 0, 4, 72, '#ffffff', { ls: '3px' }); g.restore();
      },
    };
  };
})();
