/* Ep. 30 "Their Best Fifteen Seconds" — narrator style. Fast punch-in open; every object lands on its word; hard cuts. */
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
  const host = (tl, sc, o) => { const t = tl + sc.start, life = V.narratorLife(t);
    life.look = [0.18 * Math.sin(t * 0.6), 0.08 * Math.sin(t * 0.45 + 1)];            // eyes drift, never jump
    life.nod = 0.5 * Math.sin(t * 1.7) + 0.35 * Math.sin(t * 0.9 + 0.5);               // a calm head motion, not driven by every syllable
    life.headTilt = 0.03 * Math.sin(t * 0.8);
    life.sway = 1.2 * Math.sin(t * 0.7); life.breath = 0.6 + 0.6 * Math.sin(t * 1.9);
    return Object.assign({ kind: 'steady', front: true, jacked: true, x: 540, s: 1.0, beamW: 1.1, beam: 0.55 }, life, o); };
  const land = (u) => { u = V.clamp(u); return u < 0.7 ? ease.in(u / 0.7) : 1 + 0.06 * Math.sin((u - 0.7) / 0.3 * Math.PI) * (1 - u) / 0.3; };   // falls with weight, tiny settle
  function sky(g, top, bot) { const gr = g.createLinearGradient(0, -400, 0, F); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(-600, -600, 2300, F + 600); }
  function gait(base, ph, A = 9) {   // planted-feet walk cycle (Ep. 17)
    const sn = Math.sin(ph), cs = Math.cos(ph), p = V.shift(base, 1.6, -1.6 * (1 - Math.abs(sn)) + 0.5);
    p.fF = [base.fF[0] + A * sn, -5 - 5 * Math.max(0, cs)]; p.fB = [base.fB[0] - A * sn, -5 - 5 * Math.max(0, -cs)];
    p.hF = [base.hF[0] + 1.6 - 8 * sn, base.hF[1] - 1.5 * Math.abs(sn)]; p.hB = [base.hB[0] + 1.6 + 8 * sn, base.hB[1] - 1.5 * Math.abs(sn)];
    p.hd = [(base.hd || [0, 0])[0] + 0.6, (base.hd || [0, 0])[1] + 0.6 * Math.abs(sn)]; return p;
  }

  // a phone post card (screen space-ish, world px): frame, a picture drawn by fn, a like counter
  function post(g, x, y, k, rot, draw, likes, glowRed) {
    if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 30; g.fillStyle = '#121318'; V.roundRect(g, -150, -200, 300, 400, 26); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3; g.stroke();
    g.save(); g.beginPath(); V.roundRect(g, -134, -170, 268, 268, 14); g.clip(); g.fillStyle = '#1c1d24'; g.fillRect(-134, -170, 268, 268); draw(g); g.restore();
    if (likes != null) { g.fillStyle = glowRed ? RED : '#E8EAEE'; g.beginPath(); g.moveTo(-110, 150); g.bezierCurveTo(-130, 132, -120, 116, -110, 128); g.bezierCurveTo(-100, 116, -90, 132, -110, 150); g.fill();
      text(g, likes, -30, 138, 28, '#E8EAEE'); }
    g.restore();
  }
  const kfmt = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(Math.round(n)));
  // the four pictures
  const PIC = {
    car(g) { g.fillStyle = '#2a0b10'; g.fillRect(-134, -170, 268, 268); g.fillStyle = RED; V.roundRect(g, -100, -20, 200, 52, 18); g.fill(); g.beginPath(); g.moveTo(-60, -20); g.lineTo(-30, -56); g.lineTo(40, -56); g.lineTo(70, -20); g.fill();
      g.fillStyle = '#0d0e12'; for (const x of [-60, 60]) { g.beginPath(); g.arc(x, 34, 18, 0, 6.283); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(-20, -48, 50, 22); },
    body(g) { g.fillStyle = '#1a1c24'; g.fillRect(-134, -170, 268, 268); g.fillStyle = '#d9dbe2'; g.beginPath(); g.arc(0, -90, 24, 0, 6.283); g.fill();
      g.beginPath(); g.moveTo(-70, -60); g.lineTo(70, -60); g.lineTo(34, 40); g.lineTo(-34, 40); g.closePath(); g.fill(); g.strokeStyle = '#d9dbe2'; g.lineWidth = 22; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-70, -55); g.lineTo(-96, -10); g.lineTo(-74, -40); g.moveTo(70, -55); g.lineTo(96, -10); g.lineTo(74, -40); g.stroke(); },
    girl(g) { const gr = g.createLinearGradient(0, -170, 0, 98); gr.addColorStop(0, '#f2a65a'); gr.addColorStop(1, '#7a2c3c'); g.fillStyle = gr; g.fillRect(-134, -170, 268, 268);
      g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(0, 0, 40, Math.PI, 0); g.fill(); g.fillStyle = '#1a0c12';
      for (const [x, s] of [[-26, 1], [26, 0.9]]) { g.beginPath(); g.arc(x, -40 + (1 - s) * 20, 16 * s, 0, 6.283); g.fill(); g.fillRect(x - 18 * s, -24, 36 * s, 120); } },
    life(g) { g.fillStyle = '#120a1a'; g.fillRect(-134, -170, 268, 268); const r = V.rng(4); for (let i = 0; i < 22; i++) { g.fillStyle = ['#E5212B', '#F2C14E', '#9fd3ff', '#fff'][i % 4]; g.globalAlpha = 0.8; g.beginPath(); g.arc(-120 + r() * 240, -160 + r() * 240, 3 + r() * 6, 0, 6.283); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = '#0a0a0e'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-100 + i * 50, 40, 20, 0, 6.283); g.fill(); g.fillRect(-120 + i * 50, 56, 40, 50); } },
  };

  // ─────────── 1 · HOOK "You're not behind. You're comparing." — black; a FAST punch-in (0.75 → 1.12 in 0.28 s) lands on the narrator in his light.
  // He holds his phone, looks up at you. Above: two progress bars, YOU stuck behind HIM. On "comparing" the HIM bar turns out to be a phone screen.
  V.actions.c_hook = function (tl, sc) {
    const CO = wordAt(sc, 'comparing'), lit = V.clamp((tl - 0.06) / 0.05);
    const z = tl < 0.06 ? 0.72 : V.lerp(0.72, 1.12, ease.out(seg(tl, 0.06, 0.34))) + 0.03 * ease.inOut(seg(tl, 0.34, sc.dur));
    const n = host(tl, sc, { s: 1.0, beam: 0.55 * lit, gesture: V.frontGesture(tl, [[0, 'idle'], [CO - 0.45, 'lowPalm']]), smile: false, firm: true });
    return { figs: lit > 0 ? [n] : [], cam: { z, y: -30 },
      back(g) { sky(g, '#07080c', '#13151c'); },
      front(g) {
        const k = on(tl, 0.45, 0.22); if (k <= 0) return; g.save(); g.translate(540, 1500); g.scale(k, k);
        const bar = (y, lab, fill, col) => { g.fillStyle = 'rgba(255,255,255,0.08)'; V.roundRect(g, -300, y - 16, 600, 32, 16); g.fill(); g.fillStyle = col; V.roundRect(g, -300, y - 16, 600 * fill, 32, 16); g.fill();
          text(g, lab, -360, y, 22, '#C9CBD3', { ls: '4px' }); };
        bar(0, 'HIM', 0.86, '#E8EAEE'); bar(64, 'YOU', 0.3 + 0.02 * Math.sin(tl * 3), RED);
        if (tl > CO) { const u = ease.out(seg(tl, CO, CO + 0.3)); g.strokeStyle = `rgba(242,193,78,${u})`; g.lineWidth = 3; g.setLineDash([10, 8]); V.roundRect(g, -310, -26, 620, 52, 20); g.stroke(); g.setLineDash([]);
          text(g, 'his highlights', 0, 120, 40, GOLD, { font: V.FONT.serif, weight: 'italic 500', alpha: u }); }
        g.restore();
      } };
  };

  // ─────────── 2 · "His car. His body. His girl. His whole life." — the narrator scrolls; on each word one post slaps onto the stack in front
  // of him (car, physique, couple, party), likes racing up; on "life" all four fan out like a hand of cards.
  V.actions.c_posts = function (tl, sc) {
    const T = [wordAt(sc, 'car'), wordAt(sc, 'body'), wordAt(sc, 'girl'), wordAt(sc, 'life')], fan = ease.out(seg(tl, T[3], T[3] + 0.4));
    const n = host(tl, sc, { s: 0.95, gesture: V.frontGesture(tl, [[0, 'hold']]), smile: false });
    const pics = ['car', 'body', 'girl', 'life'], L = [48200, 31700, 92400, 128000];
    return { figs: [n],
      back(g) { sky(g, '#0b0a10', '#17131c'); },
      front(g) {
        pics.forEach((p, i) => { const t0 = T[i] - 0.06; if (tl < t0) return; const k = on(tl, t0, 0.16), fx = (i - 1.5) * 160 * fan, rot = (i - 1.5) * 0.14 * fan + (1 - fan) * (i % 2 ? 0.04 : -0.04);
          post(g, 540 + fx, 1280 + Math.abs(i - 1.5) * 30 * fan, k * (0.7 + 0.08 * (1 - fan)), rot, PIC[p], kfmt(L[i] * ease.out(seg(tl, t0, t0 + 0.6))), false); });
      } };
  };

  // ─────────── 3 · "You're measuring your entire life against his best fifteen seconds." — a balance scale. On "your entire life" a long dark
  // film strip of his whole year piles onto the left pan; on "fifteen seconds" one bright 0:15 clip lands on the right — and outweighs it.
  V.actions.c_fifteen = function (tl, sc) {
    const EN = wordAt(sc, 'entire'), FI = wordAt(sc, 'fifteen'), tip = ease.out(seg(tl, FI + 0.1, FI + 0.55)), wob = tl > FI + 0.55 ? 0.03 * Math.sin((tl - FI - 0.55) * 12) * Math.exp(-(tl - FI - 0.55) * 4) : 0;
    const n = host(tl, sc, { x: 230, s: 0.85, gesture: V.frontGesture(tl, [[0, 'idle'], [FI - 0.5, 'lowPalm']]), smile: false, firm: true });
    const ang = -0.06 * (1 - tip) + 0.26 * tip + wob;   // + = right pan goes down
    return { figs: [n],
      back(g) { sky(g, '#08090e', '#12141b'); },
      front(g) {
        const cx = 640, cy = 860; g.save(); g.strokeStyle = '#8a8e9c'; g.lineWidth = 8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, F - 10); g.stroke(); g.fillStyle = '#4a4d5a'; g.fillRect(cx - 80, F - 14, 160, 14);
        g.translate(cx, cy); g.rotate(ang); g.strokeStyle = '#c9ccd4'; g.lineWidth = 7; g.beginPath(); g.moveTo(-260, 0); g.lineTo(260, 0); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, 12, 0, 6.283); g.fill();
        for (const sx of [-1, 1]) { g.save(); g.translate(sx * 240, 0); g.rotate(-ang); g.strokeStyle = 'rgba(200,205,215,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, 140); g.moveTo(0, 0); g.lineTo(70, 140); g.stroke();
          g.fillStyle = '#3a3c46'; g.beginPath(); g.ellipse(0, 140, 90, 14, 0, 0, 6.283); g.fill();
          if (sx < 0 && tl > EN) { const k = ease.out(seg(tl, EN, EN + 0.6)); for (let i = 0; i < Math.ceil(8 * k); i++) { g.fillStyle = '#16171c'; g.fillRect(-80, 120 - i * 14, 160, 12); g.fillStyle = '#4a4d5a'; for (let j = 0; j < 8; j++) g.fillRect(-74 + j * 20, 122 - i * 14, 8, 3); }
            text(g, '365 DAYS', 0, 160 - 8 * 14 - 30, 18, '#9a9da7', { ls: '4px', alpha: k }); }
          if (sx > 0 && tl > FI - 0.05) { const k = land(seg(tl, FI - 0.05, FI + 0.3)); g.save(); g.translate(0, 80 - 200 * (1 - Math.min(1, k))); g.fillStyle = '#121318'; V.roundRect(g, -46, -40, 92, 100, 14); g.fill();
            g.fillStyle = '#f2a65a'; V.roundRect(g, -38, -32, 76, 70, 8); g.fill(); text(g, '0:15', 0, 48, 18, '#E8EAEE'); g.restore(); }
          g.restore(); }
        g.restore();
      } };
  };

  // ─────────── 4 · "Nobody posts the debt. The doubt. The three a.m." — the same posts flip over, one per word: the back of each is the part
  // nobody uploads: an overdue bill, a man on the edge of his bed, a phone clock at 3:04 in the dark.
  V.actions.c_behind = function (tl, sc) {
    const T = [wordAt(sc, 'debt'), wordAt(sc, 'doubt'), wordAt(sc, 'three')];
    const n = host(tl, sc, { s: 0.85, x: 540, gesture: V.frontGesture(tl, [[0, 'lowPalm']]), smile: false, firm: true, beam: 0.4 });
    const BACK = [
      (g) => { g.fillStyle = '#ecebe6'; g.fillRect(-100, -150, 200, 230); g.fillStyle = '#b9bbc2'; for (let i = 0; i < 6; i++) g.fillRect(-80, -120 + i * 24, i % 2 ? 100 : 150, 6); g.save(); g.translate(0, 20); g.rotate(-0.25); g.strokeStyle = RED; g.lineWidth = 6; V.roundRect(g, -80, -26, 160, 52, 6); g.stroke(); text(g, 'OVERDUE', 0, 1, 26, RED, { ls: '3px' }); g.restore(); },
      (g) => { g.fillStyle = '#0b0c12'; g.fillRect(-134, -170, 268, 268); g.fillStyle = '#2a2c35'; g.fillRect(-120, 20, 240, 50); g.fillStyle = '#8a8e9c'; g.beginPath(); g.arc(-10, -40, 20, 0, 6.283); g.fill(); g.fillRect(-30, -18, 40, 60); g.fillRect(-30, 30, 70, 14); },
      (g) => { g.fillStyle = '#05060a'; g.fillRect(-134, -170, 268, 268); text(g, '3:04', 0, -40, 72, '#C9CBD3', { weight: 300 }); text(g, 'AM', 0, 14, 22, '#6a6e7c', { ls: '6px' }); },
    ];
    return { figs: [n],
      back(g) { sky(g, '#050609', '#0d0f15'); },
      front(g) {
        [0, 1, 2].forEach((i) => { const x = 270 + i * 270, y = 1250, f = ease.inOut(seg(tl, T[i] - 0.12, T[i] + 0.18)), sx = Math.cos(f * Math.PI);
          const front0 = ['car', 'body', 'girl'][i];
          g.save(); g.translate(x, y); g.scale(Math.abs(sx) || 0.001, 1); g.translate(-x, -y);
          if (sx > 0) post(g, x, y, 0.72, 0, PIC[front0], null, false); else post(g, x, y, 0.72, 0, BACK[i], null, false);
          g.restore(); });
      } };
  };

  // ─────────── 5 · "Run your own race. Nobody else knows your distance." — a track seen from above-behind: three lanes; on "race" he steps into
  // the centre one; on "nobody" the outer lanes and their runners dim away; on "distance" his lane runs on far into the dark, a finish line
  // far out, and a quiet gold edge on it.
  V.actions.c_race = function (tl, sc) {
    const RA = wordAt(sc, 'race'), NO = wordAt(sc, 'nobody'), DI = wordAt(sc, 'distance');
    const dim = 1 - ease.inOut(seg(tl, NO, NO + 0.5)), far = ease.out(seg(tl, DI - 0.1, DI + 0.5));
    const s = V.St({ x: 540, s: 0.95, face: 1, pose: alive(PO.stand, tl, 1), expr: 'assured', beam: 0.5 });
    const others = [V.X({ x: 250, s: 0.7, y: F - 100, face: 1, pose: gait(PO.stand, tl * 9), tint: 0.3, alpha: dim }), V.X({ x: 830, s: 0.7, y: F - 100, face: -1, pose: gait(PO.stand, tl * 9 + 2), tint: 0.3, alpha: dim })];
    return { figs: [...(dim > 0.02 ? others : []), s],
      back(g) { sky(g, '#07080c', '#11131a');
        const vp = [540, 620 - 120 * far];
        g.save(); for (const [x0, a] of [[60, dim], [380, 1], [700, 1], [1020, dim]]) { g.strokeStyle = `rgba(230,232,240,${0.6 * a})`; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, F + 300); g.lineTo(V.lerp(x0, vp[0], 0.94), vp[1]); g.stroke(); }
        g.fillStyle = `rgba(229,33,43,${0.12 * dim})`; g.beginPath(); g.moveTo(60, F + 300); g.lineTo(380, F + 300); g.lineTo(vp[0] - 10, vp[1]); g.lineTo(vp[0] - 30, vp[1]); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(700, F + 300); g.lineTo(1020, F + 300); g.lineTo(vp[0] + 30, vp[1]); g.lineTo(vp[0] + 10, vp[1]); g.closePath(); g.fill();
        if (far > 0) { g.strokeStyle = `rgba(242,193,78,${far})`; g.lineWidth = 4; g.beginPath(); g.moveTo(vp[0] - 18, vp[1] + 18); g.lineTo(vp[0] + 18, vp[1] + 18); g.stroke(); text(g, 'yours', vp[0], vp[1] - 10, 30, GOLD, { font: V.FONT.serif, weight: 'italic 600', alpha: far }); }
        g.restore();
        const k = on(tl, RA - 0.1, 0.2); if (k > 0) text(g, 'Lane 1 of 1', 540, F + 70, 40, '#C9CBD3', { font: V.FONT.serif, weight: 'italic 500', alpha: Math.min(1, k) * (0.4 + 0.6 * (1 - dim)) }); },
    };
  };

  // ─────────── 6 · CTA "Which one are you? Take the free quiz in my bio." — the narrator in his light, the caption carries it; on "you" he
  // points at the lens, then settles, arms folded. A small line: Find out now — free quiz in bio.
  V.actions.c_cta = function (tl, sc) {
    const YO = wordAt(sc, 'you');
    const n = host(tl, sc, { s: 1.0, gesture: V.frontGesture(tl, [[0, 'idle'], [YO - 0.1, 'fold']]), smile: false, firm: true });
    return { figs: [n], cam: { z: 1 + 0.05 * ease.inOut(seg(tl, 0, sc.dur)) },
      back(g) { sky(g, '#07080c', '#12141b'); },
      overlay(g) { text(g, 'Find out now — free quiz in bio.', 540, 1560, 46, '#E8EAEE', { font: V.FONT.serif, weight: 'italic 500', alpha: ease.out(seg(tl, YO + 0.6, YO + 1.0)) }); } };
  };
})();
