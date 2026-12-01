/* Ep. 22 "Buttons" — one scene per sentence. Reactive LEFT/red, Unreadable RIGHT/white (centre when alone).
   Objects: glowing arcade BUTTONS on the Reactive's chest (ANGRY · HURT · DESPERATE), a REMOTE in a stranger's hand,
   a scanner that finds NO SIGNAL on the Unreadable, data leaking from one / a gold seal on the other, the quiz card, the book. */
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
  function button(g, x, y, r, label, col, k = 1, press = 0, lit = 1) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k);
    glow(g, 0, 0, r * 2.6, col.replace('rgb', 'rgba').replace(')', `,${0.28 * lit})`));
    g.fillStyle = '#121318'; g.strokeStyle = '#2b2d36'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, r * 0.28, r * 1.22, r * 0.62, 0, 0, 6.283); g.fill(); g.stroke();
    const dy = press * r * 0.22;
    g.fillStyle = col; g.beginPath(); g.ellipse(0, dy - r * 0.05, r, r * 0.55, 0, 0, 6.283); g.fill();
    g.fillRect(-r, dy - r * 0.05, 2 * r, r * 0.3 * (1 - press)); g.beginPath(); g.ellipse(0, dy + r * 0.25 * (1 - press), r, r * 0.55, 0, 0, Math.PI); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(-r * 0.3, dy - r * 0.22, r * 0.38, r * 0.14, -0.2, 0, 6.283); g.fill();
    if (press > 0.05) { g.strokeStyle = `rgba(255,255,255,${press * 0.8})`; g.lineWidth = 4; g.beginPath(); g.ellipse(0, dy, r * (1.3 + press * 0.8), r * (0.7 + press * 0.4), 0, 0, 6.283); g.stroke(); }
    if (label) { g.textAlign = 'left'; g.save(); g.font = `800 ${Math.round(r * 0.8)}px ${V.FONT.sans}`; g.letterSpacing = '3px'; g.fillStyle = WHITE; g.globalAlpha = lit; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 10; g.fillText(label, r * 1.45, r * 0.1); g.restore(); }
    g.restore();
  }
  const BTN = [['ANGRY', 'rgb(229,33,43)'], ['HURT', 'rgb(90,140,255)'], ['DESPERATE', 'rgb(242,193,78)']];
  // the three buttons sit down the Reactive's chest (world px from his chest point)
  function chestButtons(g, f, ks, presses, lits, labels = true, r = 24) {
    const C = V.figPoint(f, 'C');
    BTN.forEach(([lab, col], i) => button(g, C[0] + 8 * (f.face || 1), C[1] + 22 + i * r * 2.5, r, labels ? lab : '', col, ks[i], presses[i] || 0, lits ? lits[i] : 1));
  }
  // ── a TV remote: black slab, one red key, the IR lens; signal arcs when pressed
  function remote(g, h, ang, press, t, fail = 0) {
    g.save(); g.translate(h[0], h[1]); g.rotate(ang); g.scale(1.5, 1.5);
    g.fillStyle = '#16171d'; g.strokeStyle = '#3a3c48'; g.lineWidth = 3; V.roundRect(g, -14, -60, 28, 96, 8); g.fill(); g.stroke();
    g.fillStyle = press > 0.3 ? '#ff5a5f' : RED; g.beginPath(); g.arc(0, -36, 7 - press * 1.5, 0, 6.283); g.fill();
    g.fillStyle = '#3a3c48'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(-6 + j * 12, -14 + i * 14, 3, 0, 6.283); g.fill(); }
    g.fillStyle = fail ? '#ff3b3b' : '#9fd3ff'; g.beginPath(); g.arc(0, -58, 3, 0, 6.283); g.fill();
    if (press > 0) for (let k = 0; k < 3; k++) {
      const u = (t * 2.2 + k / 3) % 1; g.strokeStyle = fail ? `rgba(255,80,80,${(1 - u) * press})` : `rgba(160,210,255,${(1 - u) * press})`; g.lineWidth = 3;
      g.beginPath(); g.arc(0, -60, 14 + u * 60, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); g.stroke();
    }
    g.restore();
  }
  // ── a scanner sweep over a figure + HUD readout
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
  function finger(g, x, y, ang, k) {
    if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = k;
    g.fillStyle = '#2a2c35'; g.strokeStyle = '#6a6e7c'; g.lineWidth = 3;
    V.roundRect(g, -16, 0, 32, 120, 16); g.fill(); g.stroke(); V.roundRect(g, -40, 90, 80, 110, 26); g.fill(); g.stroke();
    g.restore();
  }

  // ─────────── 1 · HOOK "Two men. Same age." — both square up under their lights, slow push-in, black edges
  V.actions.k_hook = function (tl, sc) {
    // pitch dark → the red projector bangs on with "Two" (a short flicker), the white one with "men." — each light reveals its man
    const lamp = (t0) => { const d = tl - t0; return d < 0 ? 0 : d < 0.05 ? 1 : d < 0.09 ? 0.25 : d < 0.14 ? 1 : d < 0.17 ? 0.6 : 1; };
    const onR = lamp(0.1), onW = lamp(0.38), amb = 0.45 * onR + 0.55 * onW;   // the stage comes up with each light
    const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;
    let rp = V.shift(Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hB: [14, -76], hF: [26, -80], hd: [3, 1] }), Math.sin(tl * 19) * 1.4, hop(tl, 2.8, 6), true);
    let sp = V.shift(Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hB: [12, -78], hF: [22, -82] }), 0, hop(tl + 0.2, 1.9, 3.5), true);
    const r = V.R({ x: RX + 10 * Math.sin(tl * 4.4), pose: rp, expr: 'angry', beam: onR, tint: 1 - onR, alpha: 0.35 + 0.65 * onR });
    const st = V.St({ x: SX - 6 * Math.sin(tl * 3.1), pose: sp, expr: tl > 1.2 ? 'assured' : 'focus', beam: onW, tint: 1 - onW, alpha: 0.35 + 0.65 * onW });
    return { figs: [r, st],
      back(g) { g.save(); g.fillStyle = `rgba(0,0,0,${(0.94 * (1 - amb)).toFixed(3)})`; g.fillRect(-1500, -1500, 4100, 4500); g.restore();
        glow(g, RX, F - 420, 520, `rgba(229,33,43,${(0.07 * onR).toFixed(3)})`); glow(g, SX, F - 420, 520, `rgba(235,240,255,${(0.06 * onW).toFixed(3)})`); },   // the haze behind them lights up too   // the stage itself is dark until a light hits
      fg: (g) => { if (tl < 0.1) { g.save(); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, V.W, V.H); g.restore(); } edges(g, 0.3 + 0.2 * ease.inOut(seg(tl, 0, sc.dur))); },
      overlay(g) { const a = ease.inOut(seg(tl, 0.75, 1.15)); if (a > 0) { g.save(); g.globalAlpha = a; V.drawLabels(g, V.cam.z, V.cam.px, null, V.ep.labelY, V.ep.labelNames); g.restore(); } },
    };
  };

  // ─────────── 2 · "The first one shows everything." — the Reactive alone in a glass display case, a red LIVE light;
  // his face flicks through every emotion like a screen
  V.actions.k_shows = function (tl) {
    const faces = ['grin', 'angry', 'nervous', 'tearful', 'shout', 'shame'];
    const fi = tl < 0.85 ? 0 : Math.min(faces.length - 1, 1 + Math.floor((tl - 0.85) / 0.22));
    const r = V.R({ x: 540, s: 1.05, pose: alive(fi % 2 ? PO.shrug : PO.stand, tl), expr: faces[fi], mouth: 0.5 });
    return {
      figs: [r], cam: { z: 1.04 },
      back(g) { glow(g, 540, F - 300, 420, 'rgba(229,33,43,0.10)'); },
      front(g) {
        const k = ease.out(seg(tl, 0, 0.3));
        g.save(); g.globalAlpha = k;
        g.strokeStyle = 'rgba(200,215,235,0.55)'; g.lineWidth = 4; g.strokeRect(540 - 210, F - 640, 420, 640);
        g.fillStyle = 'rgba(200,215,235,0.05)'; g.fillRect(540 - 210, F - 640, 420, 640);
        g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.moveTo(540 - 170, F - 640); g.lineTo(540 - 100, F - 640); g.lineTo(540 - 210, F - 360); g.lineTo(540 - 210, F - 520); g.closePath(); g.fill();
        g.fillStyle = '#16171d'; g.fillRect(540 - 210, F - 8, 420, 18);
        const on = Math.sin(tl * 9) > -0.2; g.fillStyle = on ? RED : '#5a1a1e'; V.roundRect(g, 540 + 40, F - 615, 150, 54, 27); g.fill();
        text(g, '● LIVE', 540 + 115, F - 587, 26, WHITE, { ls: '4px' }); g.restore();
        if (tl > 0.85) { const H = V.figPoint(r, 'H'); for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.42, u = V.clamp((tl - 0.85 - i * 0.12) / 0.5);
          g.save(); g.globalAlpha = u * 0.9; g.fillStyle = [RED, '#5a8cff', GOLD, RED, '#5a8cff', GOLD][i];
          g.beginPath(); g.arc(H[0] + Math.cos(a) * (140 + 50 * u), H[1] - 20 + Math.sin(a) * (130 + 50 * u), 13, 0, 6.283); g.fill(); g.restore(); } }
      },
    };
  };

  // ─────────── 3 · "Angry. Hurt. Desperate. It's all on his face." — a button lands on his chest on every word; his face follows
  V.actions.k_buttons = function (tl) {
    const T = [0.26, 1.0, 1.82], expr = tl < 1.0 ? 'angry' : tl < 1.82 ? 'tearful' : tl < 2.75 ? 'nervous' : 'fear';
    const pose = tl < 1.0 ? PO.fists : tl < 1.82 ? PO.slump : tl < 2.75 ? PO.handsUp : PO.flinch;
    const r = V.R({ x: 440, s: 1.2, pose: alive(pose || PO.stand, tl), expr, mouth: 0.6 });
    const zoom = 1 + 0.12 * ease.inOut(seg(tl, 2.7, 3.8));
    return {
      figs: [r], cam: { z: zoom, y: -60 * ease.inOut(seg(tl, 2.7, 3.8)) },
      shake: T.some((t) => tl > t && tl < t + 0.1) ? 5 : 0,
      front(g) { chestButtons(g, r, T.map((t) => V.pop(tl - t, 0.18)), [], null, true, 34); },
    };
  };

  // ─────────── 4 · "So nobody argues with him. They just press the right button." — a stranger skips the debate (a crossed-out
  // podium), raises a remote and presses: the Reactive snaps into a rage, like a toy
  V.actions.k_press = function (tl) {
    const P = 2.7, hit = tl > P;
    const rp = hit ? poseAt(tl, [[P, PO.stand], [P + 0.1, PO.shout], [9, PO.shout]]) : alive(PO.stand, tl);
    const r = V.R({ x: 330, s: 1.1, pose: hit ? V.shift(rp, Math.sin(tl * 40) * 2 * Math.exp(-(tl - P) * 3), 0) : rp, expr: hit ? 'shout' : 'nervous', mouth: 0.9 });
    const aim = ease.inOut(seg(tl, 1.7, 2.2));
    const xp = V.lerpPose(PO.stand, PO.point, aim);
    const x = V.X({ x: 790, s: 1.1, face: -1, pose: alive(xp, tl, 1), expr: tl > P + 0.2 ? 'knowing' : 'neutral' });
    return {
      figs: [r, x], shake: hit && tl < P + 0.14 ? 8 : 0,
      front(g) {
        // the debate he never gets: a podium with arguments, struck through
        const pk = V.pop(tl - 0.25, 0.2), sk = ease.out(seg(tl, 0.9, 1.2)), fade = 1 - ease.inOut(seg(tl, 1.6, 1.9));
        if (pk > 0 && fade > 0) { g.save(); g.globalAlpha = fade; g.translate(560, 820); g.scale(pk * 1.25, pk * 1.25);
          g.fillStyle = 'rgba(12,13,18,0.9)'; V.roundRect(g, -150, -48, 300, 96, 14); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; g.stroke();
          text(g, 'ARGUMENTS', 0, -14, 26, WHITE, { ls: '6px' }); text(g, 'facts · logic · reasons', 0, 20, 22, '#9a9da7', { weight: 400, font: V.FONT.serif });
          if (sk > 0) { g.strokeStyle = RED; g.lineWidth = 8; g.beginPath(); g.moveTo(-160, 10); g.lineTo(-160 + 320 * sk, -14); g.stroke(); }
          g.restore(); }
        const lit = [hit ? 1 : 0.5, 0.5, 0.5];
        chestButtons(g, r, [1, 1, 1], [hit ? Math.exp(-(tl - P) * 4) : 0, 0, 0], lit, false, 28);
        if (aim > 0) remote(g, V.figPoint(x, 'hF'), -1.2, tl > P - 0.15 && tl < P + 0.5 ? 1 : 0, tl);
        if (hit) { V.jagged(g, 300, 800, 170, 64, '!!!', { size: 60, scale: V.pop(tl - P - 0.05), seed: 7, shake: 7, rot: -0.04 }); }
      },
    };
  };

  // ─────────── 5 · "The second one gives nothing away. Not cold. Just quiet." — the Unreadable alone; a scanner sweeps him: NO SIGNAL.
  // "Not cold": a frost ring appears and is struck through. "Just quiet": a small, assured nod.
  V.actions.k_second = function (tl) {
    const s = V.St({ x: 540, s: 1.15, face: -1, pose: alive(PO.stand, tl, 1), expr: tl < 1.3 ? 'focus' : tl < 3.5 ? 'neutral' : 'assured' });
    if (tl > 3.6 && tl < 4.1) s.pose.hd = [s.pose.hd[0], s.pose.hd[1] + 2.5 * Math.sin(seg(tl, 3.6, 4.1) * Math.PI)];
    return {
      figs: [s], cam: { z: 1.04 },
      back(g) { glow(g, 540, F - 320, 420, 'rgba(235,240,255,0.08)'); },
      front(g) {
        const a = ease.out(seg(tl, 0.1, 0.4)) * (1 - ease.inOut(seg(tl, 2.3, 2.6)));
        if (a > 0) scan(g, s, seg(tl, 0.15, 2.3) * 1.0, tl > 1.25 ? 'NO SIGNAL' : 'READING…', '#9fd3ff', a);
        const c = V.pop(tl - 2.5, 0.2), st = ease.out(seg(tl, 2.95, 3.2)), cf = 1 - ease.inOut(seg(tl, 3.4, 3.7));
        if (c > 0 && cf > 0) { g.save(); g.globalAlpha = cf; g.translate(800, 960); g.scale(c * 1.3, c * 1.3);
          g.strokeStyle = '#9fd3ff'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(an) * 46, Math.sin(an) * 46); g.stroke(); }
          text(g, 'COLD', 0, 80, 26, '#9fd3ff', { ls: '6px' });
          if (st > 0) { g.strokeStyle = RED; g.lineWidth = 8; g.beginPath(); g.moveTo(-70, 60); g.lineTo(-70 + 140 * st, -60); g.stroke(); }
          g.restore(); }
        if (tl > 3.55) { const H = V.figPoint(s, 'H'); g.save(); g.globalAlpha = 0.5 * ease.out(seg(tl, 3.55, 4.0)); g.strokeStyle = GOLD; g.lineWidth = 3;
          g.beginPath(); g.arc(H[0], H[1], 110, 0, 6.283); g.stroke(); g.restore(); }
      },
    };
  };

  // ─────────── 6 · "You can't push buttons you can't find." — the stranger aims the remote at the Unreadable: press… nothing.
  // Press again, harder, shakes it. The Unreadable doesn't move; a faint knowing look.
  V.actions.k_find = function (tl) {
    const x = V.X({ x: 320, s: 1.1, face: 1, pose: alive(tl < 0.5 ? V.lerpPose(PO.stand, PO.point, ease.inOut(seg(tl, 0, 0.5))) : PO.point, tl, 1), expr: tl > 1.6 ? 'nervous' : 'neutral' });
    if (tl > 1.5 && tl < 2.1) x.pose = V.shift(x.pose, Math.sin(tl * 50) * 2, 0);
    const s = V.St({ x: 740, s: 1.1, face: -1, pose: alive(PO.stand, tl, 1), expr: tl > 1.2 ? 'knowing' : 'focus' });
    const presses = [0.8, 1.15, 1.85];
    const pr = presses.some((p) => tl > p && tl < p + 0.25) ? 1 : 0;
    return {
      figs: [x, s],
      front(g) {
        remote(g, V.figPoint(x, 'hF'), 1.2, pr, tl, 1);
        presses.forEach((p, i) => { if (tl > p + 0.1) { const u = V.clamp((tl - p - 0.1) / 0.5), C = V.figPoint(s, 'C');
          g.save(); g.globalAlpha = (1 - u) * 0.9; g.strokeStyle = 'rgba(255,90,90,1)'; g.lineWidth = 4; g.beginPath(); g.arc(C[0], C[1] + 40, 30 + 60 * u, 0, 6.283); g.stroke(); g.restore(); } });
        if (tl > 1.0) { const k = V.pop(tl - 1.0, 0.18); g.save(); g.translate(740, 760); g.scale(k, k); g.fillStyle = 'rgba(8,10,16,0.88)'; V.roundRect(g, -210, -38, 420, 76, 14); g.fill();
          g.strokeStyle = 'rgba(255,90,90,0.9)'; g.lineWidth = 2; g.stroke(); text(g, 'NO BUTTON FOUND', 0, 1, 30, '#ff6b6b', { ls: '5px' }); g.restore(); }
      },
    };
  };

  // ─────────── 7 · "Every reaction is information. Stop giving it away for free." — side by side: data pours out of the Reactive into
  // the dark (to the phones of watching shadows), a FREE price tag swings on him; the Unreadable is sealed in a quiet gold edge
  V.actions.k_info = function (tl) {
    const r = V.R({ x: RX, pose: alive(PO.shrug, tl), expr: tl < 2.4 ? 'nervous' : 'shame' });
    const s = V.St({ x: SX, pose: alive(PO.stand, tl, 1), expr: 'assured' });
    return {
      figs: [r, s],
      front(g) {
        const H = V.figPoint(r, 'H'), rnd = V.rng(5);
        for (let i = 0; i < 46; i++) { const ph = rnd(), sp = 0.5 + rnd() * 0.6, u = ((tl * sp + ph) % 1), d = ease.out(seg(tl, 0.3, 0.9));
          const x = H[0] - 20 - u * 420 - rnd() * 40, y = H[1] - 60 - u * 380 + Math.sin(u * 7 + i) * 20;
          g.save(); g.globalAlpha = d * (1 - u) * 0.9; g.fillStyle = [RED, '#5a8cff', GOLD][i % 3]; g.font = `800 ${26 + (i % 3) * 8}px ${V.FONT.sans}`;
          g.fillText(['01', '10', '♥', '!', '?', '%'][i % 6], x, y); g.restore(); }
        if (tl > 2.4) { const C = V.figPoint(r, 'C'), sw = Math.sin((tl - 2.4) * 6) * 0.25 * Math.exp(-(tl - 2.4) * 1.2), k = V.pop(tl - 2.4, 0.2);
          g.save(); g.translate(C[0] + 30, C[1] + 20); g.rotate(sw); g.scale(k * 1.5, k * 1.5); g.strokeStyle = '#c9ccd4'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 30); g.stroke();
          g.fillStyle = tl > 3.5 ? RED : '#e8eaee'; V.roundRect(g, -44, 30, 88, 40, 8); g.fill(); text(g, 'FREE', 0, 51, 22, tl > 3.5 ? WHITE : '#121318', { ls: '3px' }); g.restore(); }
        const k = ease.out(seg(tl, 0.6, 1.3)); if (k > 0) { const P = V.figPoint(s, 'C'); g.save(); g.globalAlpha = k * (0.6 + 0.15 * Math.sin(tl * 3)); g.strokeStyle = GOLD; g.lineWidth = 4;
          g.shadowColor = GOLD; g.shadowBlur = 20; V.roundRect(g, SX - 120, F - 600, 240, 600, 120); g.stroke(); g.restore();
          g.save(); g.globalAlpha = k; g.translate(SX, F - 650); g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.arc(0, -16, 16, Math.PI, 0); g.stroke();
          g.fillStyle = GOLD; V.roundRect(g, -24, -16, 48, 38, 6); g.fill(); g.restore(); }
      },
    };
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

  // ─────────── 8 · "Want to know which buttons you're showing? Take the free quiz in my bio." — the quiz card, alive; its four types
  // glow like buttons on "buttons", then the selector scans; the button pulses on "Take the free quiz"
  V.actions.k_quiz = function (tl) {
    const k = V.pop(tl - 0.1, 0.24), scan = tl < 1.05 ? -1 : tl < 1.6 ? 9 : Math.floor((tl - 1.6) / 0.2) % 4;
    return {
      figs: [],
      back(g) {
        g.save(); g.filter = 'blur(60px)';
        for (const [x, c] of [[RX - 40, 'rgba(229,33,43,0.55)'], [SX + 40, 'rgba(240,243,250,0.6)']]) {
          const gr = g.createLinearGradient(0, 200, 0, F); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, c); g.fillStyle = gr;
          g.beginPath(); g.moveTo(x - 90, -300); g.lineTo(x + 90, -300); g.lineTo(x + 300, F + 80); g.lineTo(x - 300, F + 80); g.closePath(); g.fill();
        }
        g.restore();
      },
      fg(g) {
        const y = 1230 + Math.sin(tl * 1.7) * 7;
        glow(g, 540, y, 520, 'rgba(242,193,78,0.12)');
        quizCard4(g, 540, y, 1.3 * k, tl, 0.1, scan === 9 ? -1 : scan, scan === 9);
        if (tl > 2.35) { const p = 0.5 + 0.5 * Math.sin((tl - 2.35) * 6); g.save(); g.shadowColor = '#fff'; g.shadowBlur = 30 * p; g.strokeStyle = `rgba(255,255,255,${0.6 * p})`; g.lineWidth = 3;
          V.roundRect(g, 540 - 200, y + 1.3 * 218 - 2, 400, 80, 40); g.stroke(); g.restore(); }
      },
    };
  };

  // ─────────── 9 · "Become Unreadable." — the book, alone, in a gold light; held a beat after the voice
  V.actions.k_book = function (tl) {
    const k = V.pop(tl - 0.15, 0.26);
    return {
      figs: [],
      fg(g) {
        glow(g, 540, 1150, 560, `rgba(242,193,78,${0.16 + 0.06 * Math.sin(tl * 2)})`);
        if (V.img.cover && k > 0) V.bookCover(g, V.img.cover, 540, 1150 + Math.sin(tl * 1.6) * 6, 720, k, -0.03);
        text(g, 'LINK IN BIO', 540, 1600, 30, '#E8EAEE', { ls: '8px', alpha: ease.out(seg(tl, 1.0, 1.4)) });
      },
    };
  };
})();
