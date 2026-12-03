/* Ep. 25 "One Sentence" — workflow E. Every explanation is an invitation to negotiate.
   Objects, each landing on its word: a falling ?, speech bubbles, a clock / a door / a NO sign with a page of excuses each, pages that grow
   handles the others pull, one short bubble and a heavy full stop, a RUDE tag struck out, a pen capped and set down, a negotiating table
   that fills with chairs on his side only, the quiz card, the book. */
(function () {
  const V = window.V;
  const { poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR, RED = '#E5212B', GOLD = '#F2C14E', WHITE = '#F4F5F7';
  const RX = V.POS.reactive, SX = V.POS.steady;
  const alive = (p, tl, ph = 0) => { const o = V.shift(p, Math.sin(tl * 0.9 + ph) * 0.8, -1.1 * (0.5 + 0.5 * Math.sin(tl * 2.6 + ph))); o.hd = [(o.hd || [0, 0])[0] + Math.sin(tl * 0.7 + ph) * 0.5, (o.hd || [0, 0])[1]]; return o; };
  const text = (g, s, x, y, size, color, o = {}) => { g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; g.fillText(s, x, y); g.restore(); };
  const glow = (g, x, y, r, c) => { const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, c); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  function edges(g, a) {   // screen space: black closing in from the edges
    g.save(); const r = g.createRadialGradient(540, 980, 240, 540, 980, 1050);
    r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.45, `rgba(0,0,0,${0.5 * a})`); r.addColorStop(1, `rgba(0,0,0,${a})`);
    g.translate(540, 980); g.scale(0.72, 1.05); g.translate(-540, -980); g.fillStyle = r; g.fillRect(-600, -600, 2400, 3200); g.restore();
  }

  // ── an arcade button: dark rim, glossy dome, label; press = dome sinks + flash ring
  function scan(g, f, u, readout, col = '#9fd3ff', alpha = 1) {
    const top = F - 640, bot = F, y = top + (bot - top) * (0.5 - 0.5 * Math.cos(u * Math.PI * 2));
    g.save(); g.globalAlpha = alpha;
    const x0 = f.x - 190, x1 = f.x + 190;
    g.strokeStyle = col; g.lineWidth = 2; g.globalAlpha = 0.5 * alpha;
    for (const [cx, cy, sx, sy] of [[x0, top, 1, 1], [x1, top, -1, 1], [x0, bot, 1, -1], [x1, bot, -1, -1]]) { g.beginPath(); g.moveTo(cx, cy + 34 * sy); g.lineTo(cx, cy); g.lineTo(cx + 34 * sx, cy); g.stroke(); }
    g.globalAlpha = alpha; const lg = g.createLinearGradient(0, y - 40, 0, y + 4); lg.addColorStop(0, 'rgba(159,211,255,0)'); lg.addColorStop(1, 'rgba(159,211,255,0.35)');
    g.fillStyle = lg; g.fillRect(x0, y - 40, x1 - x0, 44); g.fillStyle = col; g.fillRect(x0, y, x1 - x0, 3);
    if (readout) { g.fillStyle = 'rgba(8,10,16,0.85)'; V.roundRect(g, f.x - 170, top - 96, 340, 66, 12); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
      text(g, readout, f.x, top - 63, 30, col, { ls: '5px' }); }
    g.restore();
  }
  // ── a geometric hand (index finger) for the press
  const coin = (g, x, y, r = 22, a = 1, rot = 0) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(1, Math.max(0.15, Math.abs(Math.cos(rot))));
    g.fillStyle = '#c9952b'; g.beginPath(); g.arc(0, 4, r, 0, 6.283); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(120,80,10,0.8)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 0.7, 0, 6.283); g.stroke();
    g.fillStyle = 'rgba(120,80,10,0.9)'; g.font = `800 ${Math.round(r * 0.9)}px ${V.FONT.sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 1); g.restore(); };
  function tag(g, x, y, label, k, sw, col = '#e8eaee') {   // a price tag on a string
    if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(sw); g.scale(k, k);
    g.strokeStyle = '#c9ccd4'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26); g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(-34, 36); g.lineTo(-22, 26); g.lineTo(34, 26); g.lineTo(34, 62); g.lineTo(-22, 62); g.lineTo(-34, 52); g.closePath(); g.fill();
    g.fillStyle = '#121318'; g.beginPath(); g.arc(-20, 44, 4, 0, 6.283); g.fill();
    text(g, label, 6, 45, 20, col === RED ? WHITE : '#121318', { ls: '1px' }); g.restore();
  }
  function bag(g, x, y, w, h, col, k) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = col; g.beginPath(); g.moveTo(-w / 2, -h); g.lineTo(w / 2, -h); g.lineTo(w / 2 + 6, 0); g.lineTo(-w / 2 - 6, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-w / 2, -h, w, 10); g.strokeStyle = '#121318'; g.lineWidth = 4; g.beginPath(); g.arc(0, -h, w * 0.22, Math.PI, 0); g.stroke(); g.restore(); }
  function heart(g, x, y, s, a) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); g.fillStyle = '#ff4d6d'; g.beginPath(); g.moveTo(0, 6);
    g.bezierCurveTo(-14, -4, -8, -16, 0, -8); g.bezierCurveTo(8, -16, 14, -4, 0, 6); g.fill(); g.restore(); }
  // ── word clock: the absolute time of the n-th spoken occurrence of a word (from build.py's ep.words), as scene-local time
  function wordAt(sc, txt, n = 1) {
    const key = txt.toLowerCase(); let k = 0;
    for (const [w, t] of V.ep.words) if (w.toLowerCase().replace(/[.,!?;:]+$/, '') === key && ++k === n) return t - (sc.start || 0);
    return 99;
  }
  const on = (tl, t, d = 0.2) => V.pop(tl - t, d);          // pop in on a word
  const lampAt = (tl, t0) => V.clamp((tl - t0) / 0.05);    // a projector: clean on, no flicker


  const land = (u) => { u = V.clamp(u); return u < 0.62 ? ease.in(u / 0.62) : 1 - 0.07 * Math.sin((u - 0.62) / 0.38 * Math.PI) * (1 - u) / 0.38; };   // falls with weight, a small rebound, settles
  function bubble(g, x, y, w, h, k, lines, tailX) {   // a speech bubble with grey text lines
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = 'rgba(244,245,247,0.95)'; V.roundRect(g, -w / 2, -h / 2, w, h, 22); g.fill();
    g.beginPath(); g.moveTo(tailX - 14, h / 2 - 2); g.lineTo(tailX - 30, h / 2 + 26); g.lineTo(tailX + 10, h / 2 - 2); g.closePath(); g.fill();
    g.fillStyle = '#9a9da7'; for (let i = 0; i < lines; i++) { const lw = (w - 50) * (i === lines - 1 ? 0.55 : 1); g.fillRect(-w / 2 + 25, -h / 2 + 22 + i * 22, lw, 8); }
    g.restore();
  }
  function page(g, x, y, rot, k, hook) {   // a sheet of excuses (and optionally the handle it grows)
    if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
    g.fillStyle = '#ecebe6'; g.fillRect(-46, -58, 92, 116); g.fillStyle = '#b9bbc2'; for (let i = 0; i < 6; i++) g.fillRect(-34, -42 + i * 16, i % 3 === 2 ? 40 : 68, 5);
    if (hook > 0) { g.strokeStyle = RED; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -58); g.lineTo(0, -58 - 30 * hook); g.arc(-14 * hook, -88 * hook - 58 * (1 - hook) , 14 * hook, 0, Math.PI, true); g.stroke(); }
    g.restore();
  }
  function hand(g, x, y, ang, k) {   // a grey, geometric hand reaching in
    if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = Math.min(1, k);
    g.fillStyle = '#4a4d58'; g.strokeStyle = '#6a6e7c'; g.lineWidth = 3; V.roundRect(g, -300, -22, 300, 44, 22); g.fill(); g.stroke();
    V.roundRect(g, -18, -34, 52, 68, 22); g.fill(); g.stroke(); g.restore();
  }
  function chair(g, x, y, s, k, face = 1) {
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(s * face, s); g.globalAlpha = Math.min(1, k);
    g.fillStyle = '#4a4d58'; g.strokeStyle = '#8a8e9c'; g.lineWidth = 3;
    g.fillRect(-40, -96, 80, 14); g.strokeRect(-40, -96, 80, 14); g.fillRect(-40, -210, 14, 128); g.strokeRect(-40, -210, 14, 128);
    g.fillRect(-36, -82, 8, 82); g.fillRect(28, -82, 8, 82); g.restore();
  }
  function bars(g, k) {   // a simple stop sign
    g.save(); g.fillStyle = RED; g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(Math.cos(a) * 70, Math.sin(a) * 70); } g.closePath(); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); text(g, 'NO', 0, 2, 52, '#fff'); g.restore();
  }

  // ─────────── 1 · HOOK "Two men. Same question." — pitch black. "Two": red projector → the Reactive; "men.": white → the Unreadable.
  // Both squared up, on their toes. On "question" a large ? drops between them with weight, rebounds once and settles. Slow push.
  V.actions.o_hook = function (tl, sc) {
    const onR = lampAt(tl, wordAt(sc, 'two') - 0.02), onW = lampAt(tl, wordAt(sc, 'men') - 0.02), amb = 0.45 * onR + 0.55 * onW, Q = wordAt(sc, 'question');
    const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;
    const rG = Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hF: [30, -88], hB: [12, -92], hd: [3, 1] });
    const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hF: [28, -88], hB: [12, -92] });
    const look = ease.inOut(seg(tl, Q + 0.15, Q + 0.5));   // both glance up at the ? as it lands
    const rp = V.shift(rG, Math.sin(tl * 19) * 1.2, hop(tl, 3.0, 6), true); rp.hd = [rp.hd[0], rp.hd[1] - 3 * look];
    const sp = V.shift(sG, 0, hop(tl + 0.2, 1.9, 3), true); sp.hd = [(sp.hd || [0, 0])[0], (sp.hd || [0, 0])[1] - 2 * look];
    const r = V.R({ x: RX - 30 + 8 * Math.sin(tl * 4.4), pose: rp, expr: 'angry', beam: onR, tint: 1 - onR });
    const st = V.St({ x: SX + 30, pose: sp, expr: 'focus', beam: onW, tint: 1 - onW });
    const push = ease.inOut(V.seg(tl, 0, sc.dur)), drop = land(seg(tl, Q - 0.12, Q + 0.45));
    return { figs: [onR > 0 ? r : null, onW > 0 ? st : null].filter(Boolean), cam: { z: 0.86 + 0.14 * push, x: -20 + 30 * push, y: -10 * push },
      back(g) { g.save(); g.fillStyle = `rgba(0,0,0,${(1 - amb).toFixed(3)})`; g.fillRect(-2000, -2000, 5100, 5500); g.restore();
        glow(g, RX, F - 420, 520, `rgba(229,33,43,${(0.07 * onR).toFixed(3)})`); glow(g, SX, F - 420, 520, `rgba(235,240,255,${(0.06 * onW).toFixed(3)})`); },
      front(g) { if (tl > Q - 0.12) { const y = V.lerp(-500, 930, drop); g.save(); g.font = `italic 600 300px "Cormorant Garamond"`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillStyle = '#F4F5F7'; g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 24; g.fillText('?', 520, y); g.restore(); } },
      fg: (g) => edges(g, 0.3 + 0.2 * push),
      overlay(g) { const a = ease.inOut(seg(tl, Q + 0.4, Q + 0.8)); if (a > 0) { g.save(); g.globalAlpha = a; V.drawLabels(g, V.cam.z, V.cam.px, null, V.ep.labelY, V.ep.labelNames); g.restore(); } },
    };
  };

  // ─────────── 2 · "The first one explains himself." — the Reactive talking with both hands; on "explains" the bubbles start stacking above him
  V.actions.o_explains = function (tl, sc) {
    const EX = wordAt(sc, 'explains'), HI = wordAt(sc, 'himself');
    const talk = Math.floor(tl * 3.4) % 2 ? PO.talkA : PO.talkB;
    const r = V.R({ x: 420, s: 1.1, pose: alive(tl < EX ? PO.stand : talk, tl), expr: tl < EX ? 'neutral' : 'talk', mouth: 0.5 + 0.5 * Math.abs(Math.sin(tl * 11)) });
    const n = tl < EX ? 0 : Math.min(5, 1 + Math.floor((tl - EX) / 0.26));
    return { figs: [r],
      front(g) { for (let i = 0; i < n; i++) bubble(g, 640 + (i % 2 ? 90 : -10), 1010 - i * 96, 300 - (i % 3) * 30, 74, on(tl, EX + i * 0.26, 0.16), 2, -100); } };
  };

  // ─────────── 3 · "Why he's late. Why he left. Why he said no." — each "why" lands an object (clock, a door that swings shut, a NO sign)
  // and puts another page of excuses into his arms; by "no" he is holding a pile.
  V.actions.o_whys = function (tl, sc) {
    const W = [wordAt(sc, 'why', 1), wordAt(sc, 'why', 2), wordAt(sc, 'why', 3)], LA = wordAt(sc, 'late'), LE = wordAt(sc, 'left'), NO = wordAt(sc, 'no');
    const pages = W.filter((t) => tl > t).length;
    const hold = Object.assign({}, PO.stand, { hF: [24, -70], hB: [14, -66], eF: [0.2, 1], eB: [0.2, 1] });
    const r = V.R({ x: 260, s: 1.05, pose: alive(hold, tl), expr: tl < NO ? 'talk' : 'nervous', mouth: 0.6 * Math.abs(Math.sin(tl * 10)) });
    return { figs: [r],
      front(g) {
        // the clock (late)
        const ck = on(tl, LA - 0.05); if (ck > 0) { g.save(); g.translate(560, 820); g.scale(ck, ck); g.fillStyle = '#16171d'; g.beginPath(); g.arc(0, 0, 78, 0, 6.283); g.fill();
          g.strokeStyle = '#E8EAEE'; g.lineWidth = 6; g.stroke(); g.lineCap = 'round'; const a = tl * 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * 52, -Math.cos(a) * 52); g.moveTo(0, 0); g.lineTo(30, 10); g.stroke();
          g.fillStyle = RED; g.beginPath(); g.arc(0, 0, 7, 0, 6.283); g.fill(); g.restore(); }
        // the door (left): appears open, swings shut on "left"
        const dk = on(tl, W[1] + 0.05); if (dk > 0) { const sh = ease.in(seg(tl, LE - 0.05, LE + 0.2)), w = 150 * V.lerp(0.25, 1, sh); g.save(); g.translate(800, F - 10); g.scale(dk, dk);
          g.strokeStyle = '#4a4d5a'; g.lineWidth = 8; g.strokeRect(-80, -330, 160, 330); g.fillStyle = '#0a0a0c'; g.fillRect(-76, -326, 152, 326);
          g.fillStyle = '#2e3039'; g.fillRect(-76, -326, w, 326); g.fillStyle = '#c9ccd4'; g.beginPath(); g.arc(-76 + w - 18, -160, 7, 0, 6.283); g.fill(); g.restore(); }
        // the NO sign
        const nk = on(tl, NO - 0.04); if (nk > 0) { g.save(); g.translate(560, 1100); g.scale(nk, nk); bars(g); g.restore(); }
        // the pile of pages in his arms, one per "why"
        const h = V.figPoint(r, 'hF'); for (let i = 0; i < pages; i++) page(g, h[0] + 6, h[1] - 30 - i * 26, -0.08 + i * 0.07, on(tl, W[i], 0.18), 0);
      } };
  };

  // ─────────── 4 · "Every reason he gives becomes something to argue with." — the pages grow handles (one per beat), grey hands reach in from
  // both sides, and on "argue" they pull: he is yanked one way, then the other.
  V.actions.o_argue = function (tl, sc) {
    const RE = wordAt(sc, 'reason'), GI = wordAt(sc, 'gives'), BE = wordAt(sc, 'becomes'), AR = wordAt(sc, 'argue');
    const tug = tl > AR ? Math.sin((tl - AR) * 7) * Math.exp(-(tl - AR) * 0.8) : 0;
    const r = V.R({ x: 540 + 40 * tug, s: 1.05, pose: alive(tl > AR ? V.shift(PO.stumble || PO.stand, 3 * tug, 0) : Object.assign({}, PO.stand, { hF: [24, -70], hB: [14, -66] }), tl),
      expr: tl > AR ? 'shock' : 'nervous', rot: 0.06 * tug });
    const hooksAt = [RE, GI, BE];
    return { figs: [r],
      front(g) {
        const h = V.figPoint(r, 'hF'), P = [[h[0] - 70, h[1] + 30, -0.25], [h[0] + 15, h[1] + 5, 0.05], [h[0] + 100, h[1] + 35, 0.3]];
        P.forEach(([x, y, rot], i) => page(g, x, y, rot, 1, ease.out(seg(tl, hooksAt[i], hooksAt[i] + 0.25))));
        const reach = ease.out(seg(tl, BE, BE + 0.5));
        const ends = [[-40, 1000, 0.25], [1120, 920, Math.PI - 0.2], [1120, 1160, Math.PI + 0.15]];
        ends.forEach(([ex, ey, ang], i) => { const hx = V.lerp(ex, P[i][0], 0.0), hy = ey;
          const tipX = V.lerp(ex, P[i][0] - 30 * Math.cos(ang), 0.55 * reach), tipY = V.lerp(ey, P[i][1] - 90, 0.55 * reach);
          if (reach > 0.02) { g.save(); g.strokeStyle = 'rgba(229,33,43,0.8)'; g.lineWidth = 4; g.beginPath(); g.moveTo(tipX, tipY); g.lineTo(P[i][0], P[i][1] - 88); g.stroke(); g.restore(); }
          hand(g, tipX, tipY, Math.atan2(P[i][1] - 90 - ey, P[i][0] - ex), reach); });
      } };
  };

  // ─────────── 5 · "The second one answers in one sentence. Then he stops." — the Unreadable alone: one short bubble on "answers";
  // on "stops" a heavy full stop drops beside him and lands (a small settle), the bubble fades.
  V.actions.o_second = function (tl, sc) {
    const AN = wordAt(sc, 'answers'), SE = wordAt(sc, 'sentence'), ST = wordAt(sc, 'stops');
    const s = V.St({ x: 460, s: 1.15, face: 1, pose: alive(PO.stand, tl, 1), expr: tl < ST ? 'focus' : 'assured', mouth: tl > AN && tl < SE + 0.4 ? 0.3 : 0 });
    const drop = land(seg(tl, ST - 0.15, ST + 0.35));
    return { figs: [s], shake: tl > ST + 0.07 && tl < ST + 0.15 ? 4 : 0,
      back(g) { glow(g, 460, F - 320, 420, 'rgba(235,240,255,0.08)'); },
      front(g) {
        const bk = on(tl, AN, 0.18) * (1 - ease.inOut(seg(tl, ST + 0.2, ST + 0.5))); if (bk > 0) { g.save(); g.globalAlpha = bk; bubble(g, 720, 760, 240, 60, 1, 1, -60); g.restore(); }
        if (tl > ST - 0.15) { const y = V.lerp(-300, F - 78, drop); g.save(); g.fillStyle = '#F4F5F7'; g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 20; g.beginPath(); g.arc(780, y, 78, 0, 6.283); g.fill(); g.restore();
          if (drop >= 0.99) { g.save(); g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.ellipse(780, F + 2, 70, 12, 0, 0, 6.283); g.fill(); g.restore(); } }
      } };
  };

  // ─────────── 6 · "Not rude. Just finished." — on "Not" a RUDE tag pops beside him and is struck through on "rude"; on "finished" he caps
  // his pen (a small click of the cap) and sets it down on the desk.
  V.actions.o_rude = function (tl, sc) {
    const NOT = wordAt(sc, 'not'), RU = wordAt(sc, 'rude'), FI = wordAt(sc, 'finished');
    const reach = ease.inOut(seg(tl, FI - 0.3, FI + 0.05)) - ease.inOut(seg(tl, FI + 0.45, FI + 0.8));
    const s = V.St({ x: 560, s: 1.1, face: 1, pose: alive(V.lerpPose(PO.stand, Object.assign({}, PO.stand, { C: [5, -88], hF: [34, -68], eF: [0.2, 1] }), reach), tl, 1), expr: 'assured' });
    return { figs: [s],
      front(g) {
        const tk = on(tl, NOT, 0.2), st = ease.out(seg(tl, RU + 0.05, RU + 0.25)), tf = 1 - ease.inOut(seg(tl, FI - 0.2, FI + 0.1));
        if (tk > 0 && tf > 0) { g.save(); g.globalAlpha = tf; g.translate(300, 820); g.scale(tk, tk); g.fillStyle = '#e8eaee'; V.roundRect(g, -110, -40, 220, 80, 12); g.fill();
          text(g, 'RUDE', 0, 2, 46, '#121318', { ls: '6px' }); if (st > 0) { g.strokeStyle = RED; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(-120, 18); g.lineTo(-120 + 240 * st, -18); g.stroke(); } g.restore(); }
        // the desk + an open laptop (side view): on "finished" his hand goes to the lid (a small lift first) and closes it; it settles shut
        g.save(); g.fillStyle = '#1d1e24'; g.fillRect(600, F - 240, 400, 18); g.fillStyle = '#2a2c35'; g.fillRect(620, F - 222, 14, 222); g.fillRect(966, F - 222, 14, 222);
        const sh = seg(tl, FI - 0.05, FI + 0.32), u = sh < 0.2 ? -0.06 * (sh / 0.2) : V.lerp(-0.06, 1, ease.in((sh - 0.2) / 0.8));
        const bounce = tl > FI + 0.32 ? 0.05 * Math.sin((tl - FI - 0.32) * 22) * Math.exp(-(tl - FI - 0.32) * 9) : 0;
        const ang = V.lerp(Math.PI * 0.58, 0, u) + bounce, hx = 700, hy = F - 254;
        g.fillStyle = '#3a3c46'; V.roundRect(g, hx, hy, 230, 14, 4); g.fill(); g.fillStyle = '#8a8e9c'; g.fillRect(hx + 6, hy, 218, 2);
        g.translate(hx + 6, hy); g.rotate(-ang); g.fillStyle = '#2e3039'; V.roundRect(g, 0, -12, 226, 12, 4); g.fill(); g.fillStyle = 'rgba(160,200,255,0.55)'; if (ang > 0.2) g.fillRect(8, -2, 210, 3);
        g.restore();
      } };
  };

  // ─────────── 7 · "The more you explain, the more you invite negotiation." — a long negotiating table; on the Reactive's side a chair slides
  // up on every word, on the Unreadable's side one empty chair stays still. REACTIVE / UNREADABLE labels.
  V.actions.o_negotiate = function (tl, sc) {
    const beats = [wordAt(sc, 'more', 1), wordAt(sc, 'you', 1), wordAt(sc, 'explain'), wordAt(sc, 'more', 2), wordAt(sc, 'you', 2), wordAt(sc, 'invite'), wordAt(sc, 'negotiation')];
    const r = V.R({ x: 300, pose: alive(Math.floor(tl * 3) % 2 ? PO.talkA : PO.talkB, tl), expr: tl > beats[6] ? 'nervous' : 'talk', mouth: 0.5 * Math.abs(Math.sin(tl * 10)) });
    const s = V.St({ x: 800, pose: alive(PO.stand, tl, 1), expr: 'assured' });
    const spots = [[150, F - 40, 1.0, 1], [460, F - 40, 1.0, -1], [60, F + 10, 1.1, 1], [550, F + 10, 1.1, -1], [210, F + 20, 1.15, 1], [400, F + 20, 1.15, -1], [300, F + 30, 1.2, 1]];
    return { figs: [r, s],
      front(g) {
        g.save(); g.fillStyle = '#1a1b21'; g.fillRect(40, F - 180, 1000, 22); g.fillStyle = '#26282f'; g.fillRect(40, F - 158, 1000, 10);
        g.fillStyle = '#2a2c35'; for (const x of [70, 520, 990]) g.fillRect(x, F - 148, 16, 148); g.restore();
        spots.forEach(([x, y, sc2, face], i) => { if (tl < beats[i] - 0.05) return; const u = land(seg(tl, beats[i] - 0.05, beats[i] + 0.25)); chair(g, x + (x < 300 ? -260 : 260) * (1 - Math.min(1, u)), y, sc2, 1, face); });
        chair(g, 1000, F + 20, 1.15, 1, -1);
      } };
  };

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

  function gait(base, ph, A = 9) {   // planted-feet walk cycle (Ep. 17)
    const sn = Math.sin(ph), cs = Math.cos(ph), p = V.shift(base, 1.6, -1.6 * (1 - Math.abs(sn)) + 0.5);
    p.fF = [base.fF[0] + A * sn, -5 - 5 * Math.max(0, cs)]; p.fB = [base.fB[0] - A * sn, -5 - 5 * Math.max(0, -cs)];
    p.hF = [base.hF[0] + 1.6 - 8 * sn, base.hF[1] - 1.5 * Math.abs(sn)]; p.hB = [base.hB[0] + 1.6 + 8 * sn, base.hB[1] - 1.5 * Math.abs(sn)];
    p.hd = [(base.hd || [0, 0])[0] + 0.6, (base.hd || [0, 0])[1] + 0.6 * Math.abs(sn)]; return p;
  }
  // ─────────── 8 + 9 · ONE CONTINUOUS SHOT across the cut. Same stage and light in both scenes; everything runs on absolute time.
  // Right after "quiz" the quiz card is pulled away to the right, and from the left the Unreadable walks into his own white light,
  // book held at his side, decelerating to a natural stop in the centre; on "Unreadable" he lifts the book to his chest, toward the viewer.
  const FIN = { slide0: 24.15, slide1: 24.8, walk0: 24.1, walk1: 25.3, x0: -170, x1: 220, raise: 25.9, S: 1.2 };   // enters after "quiz", stops left of centre, points up on "Unreadable"   // he enters right after "quiz"
  function finale(T) {
    const card = ease.inOut(V.clamp((T - FIN.slide0) / (FIN.slide1 - FIN.slide0)));
    if (T < FIN.walk0) return { card, s: null, walk: 0 };
    const u = V.clamp((T - FIN.walk0) / (FIN.walk1 - FIN.walk0)), dist = (FIN.x1 - FIN.x0) * (1 - Math.pow(1 - u, 2.2));   // walks in, eases to a stop
    const x = FIN.x0 + dist, moving = u < 1, A = 9 * (moving ? Math.min(1, (1 - u) * 3 + 0.25) : 0);
    const hold = Object.assign({}, PO.stand, { hF: [6, -50], hB: [-3, -50], eF: [0.3, 1], eB: [0.3, 1] });                      // arms relaxed
    const show = Object.assign({}, PO.stand, { C: [3, -89], P: [-1, -56], hF: [55, -101], hB: [-3, -50], eF: [0.15, 1], eB: [0.3, 1], hd: [2, -0.5] });   // presents the book: arm out toward it, just under his chin line so the face stays clear
    const r = V.clamp((T - FIN.raise) / 0.6), rr = r * r * (3 - 2 * r) + 0.04 * Math.sin(Math.PI * r) * (r > 0.6 ? 1 : 0);   // smooth, human: eases in and settles
    let pose = moving ? gait(hold, dist * Math.PI / 2 / (9 * 4.3 * FIN.S), A) : alive(hold, T, 1);
    pose = V.lerpPose(pose, alive(show, T, 1), Math.min(1, rr));
    const s = V.St({ x, s: FIN.S, face: 1, pose, expr: 'assured', beam: 0.4 + 0.75 * u, beamX: x + 40, beamW: 1.1 });
    return { card, s, raise: r, walk: u };
  }
  function finaleBack(g, T) {   // the same soft red / white light under both scenes; the white one gathers as he arrives
    const w = finale(T).walk || 0;
    for (const [x, c] of [[RX - 40, `rgba(229,33,43,${(0.32 * (1 - 0.6 * w)).toFixed(3)})`], [SX + 40, `rgba(240,243,250,${(0.3 * (1 - 0.5 * w)).toFixed(3)})`]]) {
      const gr = g.createLinearGradient(0, 200, 0, F); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, c); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - 90, -300); g.lineTo(x + 90, -300); g.lineTo(x + 300, F + 80); g.lineTo(x - 300, F + 80); g.closePath(); g.fill();
    }
  }
  function finaleBook(g, T) {   // the book appears in the centre as he points: crisp, native size (643×1040 art drawn at ~1:1), gentle float
    const k = ease.out(V.clamp((T - FIN.raise - 0.12) / 0.45)); if (k <= 0 || !V.img.cover) return;
    g.save(); g.imageSmoothingQuality = 'high'; g.globalAlpha = k; V.bookCover(g, V.img.cover, 690, 1060 + 24 * (1 - k) + Math.sin(T * 1.6) * 4, 500, 0.96 + 0.04 * k, 0); g.restore();
  }

  // ─────────── 8 + 9 · ONE SCENE, no cut: "Want to know what you give away when you talk? Take the free quiz in my bio. Become Unreadable."
  // The card pops on "Want"; its types light on "driving"; the selector scans from "spending"; the button pulses from "Take". Right after
  // "quiz" the card is pulled away right as the Unreadable walks in from the left and stops in his light; on "Unreadable" he presents —
  // arm out toward the book as it appears, a confident smile. LINK IN BIO under the book; a slow push-in once he has stopped.
  V.actions.o_quiz = function (tl, sc) {
    const T = tl + sc.start, fin = finale(T);
    const WA = wordAt(sc, 'want'), DR = wordAt(sc, 'give'), SPN = wordAt(sc, 'talk'), TK = wordAt(sc, 'take'), UN = wordAt(sc, 'unreadable');
    const k = V.pop(tl - WA, 0.24), scan = tl < DR ? -1 : tl < SPN + 0.3 ? 9 : Math.floor((tl - SPN - 0.3) / 0.2) % 4;
    const push = ease.inOut(V.clamp((T - FIN.walk1) / (sc.start + sc.dur - FIN.walk1)));
    return {
      figs: fin.s ? [fin.s] : [], cam: { z: 1 + 0.05 * push, y: -24 * push },
      back(g) { finaleBack(g, T); },
      fg(g) {
        finaleBook(g, T);
        if (fin.card >= 1) return;
        const y = 1230 + Math.sin(tl * 1.7) * 7; g.save(); g.translate(1000 * fin.card, -40 * fin.card); g.rotate(0.12 * fin.card);
        quizCard4(g, 540, y, 1.3 * k, tl, WA, scan === 9 ? -1 : scan, scan === 9);
        if (tl > TK) { const p = 0.5 + 0.5 * Math.sin((tl - TK) * 6); g.strokeStyle = `rgba(255,255,255,${0.35 + 0.5 * p})`; g.lineWidth = 3 + 2 * p;
          V.roundRect(g, 540 - 200, y + 1.3 * 218 - 2, 400, 80, 40); g.stroke(); }
        g.restore();
      },
      overlay(g) { text(g, 'LINK IN BIO', 690, 1400, 30, '#E8EAEE', { ls: '9px', alpha: ease.out(seg(tl, UN + 0.3, UN + 0.6)) }); },
    };
  };
})();
