/* Ep. 24 "The Quiet Part" — narrator style, full screen, everything centred. One scene per sentence, every object timed to its word.
   Brand: the signature dark open (his light comes on with the clack), restrained palette with a subtle lighting change per scene,
   weight / anticipation / follow-through on objects, the narrator presents the quiz + book at the end. */
(function () {
  const V = window.V;
  const { poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR, RED = '#E5212B', GOLD = '#F2C14E', WHITE = '#F4F5F7';
  const RX = V.POS.reactive, SX = V.POS.steady;
  const alive = (p, tl, ph = 0) => { const o = V.shift(p, Math.sin(tl * 0.9 + ph) * 0.8, -1.1 * (0.5 + 0.5 * Math.sin(tl * 2.6 + ph))); o.hd = [(o.hd || [0, 0])[0] + Math.sin(tl * 0.7 + ph) * 0.5, (o.hd || [0, 0])[1]]; return o; };
  const text = (g, s, x, y, size, color, o = {}) => { g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; g.fillText(s, x, y); g.restore(); };
  const glow = (g, x, y, r, c) => { const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, c); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

  // ── word clock: the absolute time of the n-th spoken occurrence of a word (from build.py's ep.words), as scene-local time
  function wordAt(sc, txt, n = 1) {
    const key = txt.toLowerCase(); let k = 0;
    for (const [w, t] of V.ep.words) if (w.toLowerCase().replace(/[.,!?;:]+$/, '') === key && ++k === n) return t - (sc.start || 0);
    return 99;
  }

  const on = (tl, t, d = 0.22) => V.pop(tl - t, d);
  const host = (tl, sc, o) => Object.assign({ kind: 'steady', front: true, jacked: true, x: 540, s: 1.0, beamW: 1.1, beam: 0.55 }, V.narratorLife(tl + sc.start), o);
  const land = (u) => { u = V.clamp(u); return u < 0.7 ? ease.in(u / 0.7) : 1 + 0.06 * Math.sin((u - 0.7) / 0.3 * Math.PI) * (1 - u) / 0.3; };   // falls with weight, tiny settle
  function sky(g, top, bot) { const gr = g.createLinearGradient(0, -400, 0, F); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(-600, -600, 2300, F + 600); }
  // ── soil cross-section + a root system that grows (deterministic branches)
  const ROOTS = (() => { const r = V.rng(24), segs = [];
    (function grow(x, y, a, len, w, d) { if (d > 5 || len < 14) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; segs.push([x, y, x2, y2, w, d]);
      const n = d < 2 ? 3 : 2; for (let i = 0; i < n; i++) grow(x2, y2, a + (r() - 0.5) * 1.9, len * (0.66 + r() * 0.2), w * 0.66, d + 1); })(540, F + 4, Math.PI / 2, 150, 13, 0);
    return segs.sort((p, q) => p[5] - q[5] || p[1] - q[1]); })();
  function soil(g, grow, glowK = 0) {
    const gr = g.createLinearGradient(0, F, 0, F + 560); gr.addColorStop(0, '#24180f'); gr.addColorStop(1, '#0a0705'); g.fillStyle = gr; g.fillRect(-600, F, 2300, 700);
    g.strokeStyle = 'rgba(120,90,60,0.18)'; g.lineWidth = 2; for (const y of [F + 120, F + 260, F + 420]) { g.beginPath(); g.moveTo(-600, y); for (let x = -600; x < 1700; x += 80) g.lineTo(x, y + Math.sin(x * 0.013 + y) * 8); g.stroke(); }
    const r = V.rng(9); g.fillStyle = 'rgba(150,120,90,0.25)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(r() * 1080, F + 40 + r() * 480, 6 + r() * 12, 4 + r() * 7, r(), 0, 6.283); g.fill(); }
    g.strokeStyle = '#6b5a45'; g.lineWidth = 4; g.beginPath(); g.moveTo(-600, F); g.lineTo(1700, F); g.stroke();
    const n = ROOTS.length * grow; g.lineCap = 'round';
    ROOTS.forEach(([x, y, x2, y2, w, d], i) => { if (i > n) return; const u = Math.min(1, n - i);
      g.strokeStyle = glowK > 0 ? `rgb(${Math.round(V.lerp(200, 242, glowK))},${Math.round(V.lerp(175, 193, glowK))},${Math.round(V.lerp(140, 78, glowK))})` : '#c8af8c'; g.lineWidth = w;
      g.beginPath(); g.moveTo(x, y); g.lineTo(V.lerp(x, x2, u), V.lerp(y, y2, u)); g.stroke(); });
  }

  // ─────────── 1 · "Most progress happens where nobody can see it." — pitch black; his light comes on (the clack). He stands on bare ground;
  // under it the roots spread, word by word. On "see" the roots warm to gold — the progress nobody above can see.
  V.actions.q_roots = function (tl, sc) {
    const MO = wordAt(sc, 'most'), PR = wordAt(sc, 'progress'), SE = wordAt(sc, 'see'), lit = V.clamp((tl - MO + 0.06) / 0.06);
    const n = host(tl, sc, { s: 0.92, beam: 0.55 * lit, gesture: V.frontGesture(tl, [[0, 'idle'], [PR + 0.3, 'explain'], [SE - 0.3, 'lowPalm']]), smile: false, firm: true });
    const grow = ease.inOut(seg(tl, PR, SE + 0.5)), gk = ease.out(seg(tl, SE, SE + 0.5)), push = ease.inOut(seg(tl, 0, sc.dur));
    return { figs: lit > 0 ? [n] : [], cam: { z: 0.94 + 0.05 * push, y: 60 },
      back(g) { sky(g, '#06080d', '#121722'); soil(g, grow, gk); g.save(); g.fillStyle = `rgba(0,0,0,${(1 - lit).toFixed(3)})`; g.fillRect(-600, -600, 2300, 3000); g.restore(); } };
  };

  // ─────────── 2 · "Months of work. The mirror looks the same." — a calendar riffles JAN → JUN beside a dumbbell; the mirror: his
  // reflection hasn't changed. DAY 180 under him, DAY 1 under the reflection, an = between them on "same"; he weighs it up.
  V.actions.q_mirror = function (tl, sc) {
    const MO = wordAt(sc, 'months'), WO = wordAt(sc, 'work'), MI = wordAt(sc, 'mirror'), SA = wordAt(sc, 'same');
    const n = host(tl, sc, { x: 330, s: 0.92, gesture: V.frontGesture(tl, [[0, 'idle'], [MI - 0.2, 'chin']]), smile: false, firm: true, headTilt: 0.06 * ease.inOut(seg(tl, SA, SA + 0.4)) });
    const refl = Object.assign({}, n, { x: 760, s: 0.8, beam: 0, tint: 0.2, alpha: 0.75 });
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN'], mi = Math.min(5, Math.floor(V.clamp((tl - MO) / (WO + 0.5 - MO)) * 6));
    return { figs: [n],
      back(g) { sky(g, '#0d0a0c', '#1a1416');
        const mk = on(tl, MI - 0.1, 0.26); if (mk > 0) { g.save(); g.translate(760, F - 330); g.scale(mk, mk);
          g.fillStyle = '#2a2c35'; V.roundRect(g, -175, -350, 350, 700, 20); g.fill(); g.fillStyle = '#0f1218'; V.roundRect(g, -158, -333, 316, 666, 14); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.moveTo(-150, -325); g.lineTo(-60, -325); g.lineTo(-150, -150); g.closePath(); g.fill(); g.restore(); } },
      mid(g) { if (on(tl, MI, 0.3) >= 1) { g.save(); g.beginPath(); g.rect(602, F - 663, 316, 666); g.clip(); V.drawFront(g, refl); g.restore(); } },
      front(g) {
        const ck = on(tl, MO); if (ck > 0) { g.save(); g.translate(540, 800); g.scale(ck, ck);
          g.fillStyle = '#e8eaee'; V.roundRect(g, -80, -80, 160, 170, 12); g.fill(); g.fillStyle = RED; V.roundRect(g, -80, -80, 160, 44, 12); g.fill(); g.fillRect(-80, -50, 160, 14);
          text(g, months[Math.max(0, mi)], 0, 22, 54, '#121318', { ls: '3px' });
          const fl = ((tl - MO) * 6 / (WO + 0.5 - MO)) % 1; if (tl > MO && mi < 5) { g.save(); g.globalAlpha = 1 - fl; g.translate(0, -36); g.scale(1, 1 - fl); g.fillStyle = '#d8d9de'; g.fillRect(-80, 0, 160, 120); g.restore(); }
          g.restore(); }
        const dk = land(seg(tl, WO - 0.15, WO + 0.25)); if (tl > WO - 0.15) { g.save(); g.translate(150, F - 30 - 400 * (1 - Math.min(1, dk))); g.fillStyle = '#3a3c48'; g.fillRect(-60, -8, 120, 16); g.fillStyle = '#16171d';
          for (const x of [-60, 60]) { V.roundRect(g, x - 16, -34, 32, 68, 8); g.fill(); } g.restore(); }
        if (tl > SA) { const a = ease.out(seg(tl, SA, SA + 0.3));
          text(g, '=', 560, F - 330, 90, WHITE, { alpha: a, weight: 300 });
          text(g, 'DAY 180', 330, F + 50, 28, '#E8EAEE', { ls: '6px', alpha: a }); text(g, 'DAY 1', 760, F + 50, 28, '#9a9da7', { ls: '6px', alpha: a }); }
      } };
  };

  // ─────────── 3 · "Results don't arrive in a straight line. They arrive late, and all at once." — the line he expected (dashed, straight)
  // draws on "straight line", then fades; the real one: flat for most of the way while he walks it, then it climbs, late and all at once.
  V.actions.q_curve = function (tl, sc) {
    const ST = wordAt(sc, 'straight'), LI = wordAt(sc, 'line'), TH = wordAt(sc, 'they'), LA = wordAt(sc, 'late'), AL = wordAt(sc, 'all'), ON = wordAt(sc, 'once');
    const x0 = 140, x1 = 940, yb = 1240, yt = 760, knee = 0.78;
    const curveY = (u) => u < knee ? yb - 6 * Math.sin(u * 40) * 0.3 : yb - (yb - yt) * Math.pow((u - knee) / (1 - knee), 2.4);
    const prog = tl < TH ? 0 : tl < AL ? knee * ease.inOut(seg(tl, TH, AL)) : knee + (1 - knee) * ease.in(seg(tl, AL, ON + 0.15));
    const walkU = Math.min(prog, knee - 0.02), wx = V.lerp(x0, x1, walkU);
    const walking = tl > TH && tl < AL, s = V.St({ x: wx, y: yb - 2, s: 0.42, face: 1, pose: walking ? gait(PO.stand, wx * Math.PI / 2 / (9 * 4.3 * 0.42)) : alive(PO.stand, tl, 1), expr: tl > ON ? 'assured' : 'focus', beam: 0 });
    const settle = tl > ON + 0.15 ? 1 + 0.03 * Math.sin((tl - ON - 0.15) * 14) * Math.exp(-(tl - ON - 0.15) * 5) : 1;
    return { figs: tl > TH - 0.2 ? [s] : [],
      back(g) { sky(g, '#070a10', '#0f141c');
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, yt - 60); g.lineTo(x0, yb); g.lineTo(x1 + 30, yb); g.stroke(); g.restore();
        text(g, 'TIME', x1 - 20, yb + 40, 22, '#9a9da7', { ls: '6px' }); text(g, 'RESULTS', x0 + 70, yt - 80, 22, '#9a9da7', { ls: '6px' });
        const d = ease.inOut(seg(tl, ST - 0.1, LI + 0.3)), fade = 1 - ease.inOut(seg(tl, TH - 0.3, TH + 0.2));
        if (d > 0 && fade > 0) { g.save(); g.globalAlpha = 0.8 * fade; g.setLineDash([16, 12]); g.strokeStyle = '#9fb3d6'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, yb); g.lineTo(V.lerp(x0, x1, d), V.lerp(yb, yt, d)); g.stroke(); g.restore();
          text(g, 'WHAT YOU EXPECT', 470, 900, 22, '#9fb3d6', { ls: '5px', alpha: 0.8 * fade * d }); }
        if (prog > 0) { g.save(); g.strokeStyle = GOLD; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, yb);
          for (let i = 1; i <= 120; i++) { const u = (i / 120) * prog; const y = curveY(u); g.lineTo(V.lerp(x0, x1, u), u > knee ? yb - (yb - y) * settle : y); } g.stroke(); g.restore();
          if (prog > knee) text(g, 'WHAT ACTUALLY HAPPENS', 600, yt - 30, 22, GOLD, { ls: '5px', alpha: ease.out(seg(tl, ON, ON + 0.3)) }); }
        if (tl > LA) { const k = on(tl, LA); g.save(); g.translate(x0 + (x1 - x0) * 0.4, yb - 140); g.scale(k, k); g.strokeStyle = '#E8EAEE'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 30, 0, 6.283); g.stroke();
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -18); g.moveTo(0, 0); g.lineTo(14, 6); g.stroke(); g.restore(); }
      } };
  };

  // ─────────── 4 · "That's why most people quit in the quiet part." — a progress bar stuck at 3 %; a line of people with him in the middle.
  // On "quit" they turn and walk off one by one (a small lean back first), he stays. On "quiet part" the bar is named: THE QUIET PART.
  V.actions.q_quit = function (tl, sc) {
    const PE = wordAt(sc, 'people'), QU = wordAt(sc, 'quit'), QT = wordAt(sc, 'quiet');
    const xs = [150, 330, 750, 930], figs = [];
    xs.forEach((x0, i) => { const t0 = QU + i * 0.13, dir = x0 < 540 ? -1 : 1, d = Math.max(0, tl - t0), walk = d > 0.12;
      const dist = walk ? 210 * (d - 0.12) * (1 + d) : 0, x = x0 + dir * dist;
      const pose = !walk ? (d > 0 ? V.shift(PO.stand, -dir * 2 * Math.sin(d / 0.12 * Math.PI), 0) : alive(PO.stand, tl, i)) : gait(PO.stand, dist * Math.PI / 2 / (9 * 4.3 * 0.8));
      figs.push(V.X({ x, s: 0.8, face: walk ? dir : (x0 < 540 ? 1 : -1), pose, tint: 0.35 })); });
    const me = V.St({ x: 540, s: 0.9, face: 1, pose: alive(PO.stand, tl, 1), expr: 'focus', beam: 0.55 });
    return { figs: [...figs, me],
      back(g) { sky(g, '#0a0c10', '#151a22'); },
      front(g) {
        const k = on(tl, PE - 0.3, 0.25); if (k <= 0) return; g.save(); g.translate(540, 830); g.scale(k, k);
        g.fillStyle = 'rgba(255,255,255,0.08)'; V.roundRect(g, -380, -22, 760, 44, 22); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; g.stroke();
        const qk = ease.out(seg(tl, QT, QT + 0.35)); g.fillStyle = qk > 0 ? `rgba(242,193,78,${0.6 + 0.4 * qk})` : '#E8EAEE'; V.roundRect(g, -376, -18, 26, 36, 18); g.fill();
        text(g, '3%', -300, 1, 26, WHITE, { ls: '2px' });
        if (qk > 0) text(g, 'THE QUIET PART', 0, 70, 28, GOLD, { ls: '8px', alpha: qk });
        g.restore();
      } };
  };

  // ─────────── 5 · "Maybe nothing is wrong. Maybe it's just early." — an hourglass, most of the sand still on top, a thin stream;
  // on "early" the sprout from the first scene breaks through the soil below it.
  V.actions.q_early = function (tl, sc) {
    const EA = wordAt(sc, 'early');
    const sprout = ease.out(seg(tl, EA - 0.05, EA + 0.6));
    return { figs: [],
      back(g) { sky(g, '#0b0a0e', '#231a18'); glow(g, 540, F - 40, 600, 'rgba(255,190,130,0.10)'); soil(g, 1, 0.6); },
      front(g) {
        const k = on(tl, 0.05, 0.3), cx = 540, cy = 960; if (k > 0) { g.save(); g.translate(cx, cy); g.scale(k, k);
          g.fillStyle = '#3b3e4a'; g.fillRect(-150, -250, 300, 22); g.fillRect(-150, 228, 300, 22);
          g.strokeStyle = 'rgba(220,235,255,0.7)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-120, -228); g.quadraticCurveTo(-120, -40, -10, 0); g.quadraticCurveTo(-120, 40, -120, 228);
          g.moveTo(120, -228); g.quadraticCurveTo(120, -40, 10, 0); g.quadraticCurveTo(120, 40, 120, 228); g.stroke();
          const top = 0.86 - 0.03 * V.clamp(tl / sc.dur);   // most of the sand still on top
          g.fillStyle = GOLD; g.beginPath(); g.moveTo(-110 * top, -228 + (1 - top) * 160); g.lineTo(110 * top, -228 + (1 - top) * 160); g.lineTo(8, -8); g.lineTo(-8, -8); g.closePath(); g.fill();
          g.fillRect(-2, -8, 4, 236); g.beginPath(); g.moveTo(-60, 228); g.quadraticCurveTo(0, 196, 60, 228); g.closePath(); g.fill();
          g.restore(); }
        if (sprout > 0) { g.save(); g.translate(540, F); g.strokeStyle = '#7fbf6a'; g.lineWidth = 7; g.lineCap = 'round'; const h = 90 * sprout;
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6, -h * 0.5, 0, -h); g.stroke();
          g.fillStyle = '#8fd27a'; for (const s of [-1, 1]) { g.save(); g.translate(0, -h * 0.8); g.rotate(s * (0.9 - 0.3 * sprout)); g.scale(sprout, sprout); g.beginPath(); g.ellipse(s * 20, 0, 22, 10, 0, 0, 6.283); g.fill(); g.restore(); }
          g.restore(); }
      } };
  };

  function gait(base, ph, A = 9) {   // planted-feet walk cycle (Ep. 17)
    const sn = Math.sin(ph), cs = Math.cos(ph), p = V.shift(base, 1.6, -1.6 * (1 - Math.abs(sn)) + 0.5);
    p.fF = [base.fF[0] + A * sn, -5 - 5 * Math.max(0, cs)]; p.fB = [base.fB[0] - A * sn, -5 - 5 * Math.max(0, -cs)];
    p.hF = [base.hF[0] + 1.6 - 8 * sn, base.hF[1] - 1.5 * Math.abs(sn)]; p.hB = [base.hB[0] + 1.6 + 8 * sn, base.hB[1] - 1.5 * Math.abs(sn)];
    p.hd = [(base.hd || [0, 0])[0] + 0.6, (base.hd || [0, 0])[1] + 0.6 * Math.abs(sn)]; return p;
  }
  const TYPES = [['NICE GUY', 'Liked by everyone,', 'respected by no one.'], ['OVERTHINKER', 'Sees every move,', 'makes none.'],
    ['HOTHEAD', 'Strong, and', 'easy to control.'], ['DREAMER', 'Big plans', 'every Monday.']];
  function quizCard4(g, x, y, k, tl, t0, scan, all = false) {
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
      const cx = (i % 2 ? 1 : -1) * (TW / 2 + GX / 2), cy = top + TH / 2 + Math.floor(i / 2) * (TH + GY), on = all || scan === i;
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


  // ─────────── 6 · "How you handle the quiet part says a lot about you. The free quiz and book in my bio shows you how." — the narrator alone
  // in his light; on "you" he points at the lens. On "The free quiz" he steps aside (a small weight shift first) and presents: the quiz card
  // lands in the centre, the book settles beside it on "book". Everything held to the end.
  V.actions.q_cta = function (tl, sc) {
    const HA = wordAt(sc, 'handle'), YOU = wordAt(sc, 'you', 2), FR = wordAt(sc, 'free'), QZ = wordAt(sc, 'quiz'), BK = wordAt(sc, 'book');
    const step = ease.inOut(seg(tl, FR - 0.35, FR + 0.25)), x = V.lerp(540, 250, step);
    const point = V.clamp((tl - YOU + 0.25) / 0.2) * (1 - V.clamp((tl - FR + 0.4) / 0.2));
    const gesture = V.frontGesture(tl, [[0, 'idle'], [HA - 0.25, 'explain'], [YOU - 0.3, 'point'], [FR - 0.3, 'present']]);
    const n = host(tl, sc, { x, s: 0.95, gesture, point, smile: false, firm: true });
    const ck = V.pop(tl - QZ + 0.08, 0.26), bk = land(seg(tl, BK - 0.1, BK + 0.3));
    return { figs: [n],
      back(g) { sky(g, '#07080c', '#12151c'); },
      fg(g) {
        if (ck > 0) quizCard4(g, 640, 1060, 0.8 * ck, tl, QZ, tl > QZ + 0.8 ? Math.floor((tl - QZ - 0.8) / 0.22) % 4 : -1);
        if (tl > BK - 0.1 && V.img.cover) { g.save(); g.imageSmoothingQuality = 'high'; V.bookCover(g, V.img.cover, 850, 1240 - 360 * (1 - Math.min(1, bk)), 290, 1, 0.06); g.restore(); }
      } };
  };
})();
