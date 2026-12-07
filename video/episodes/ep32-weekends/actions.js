/* Ep. 32 "Different weekends": workflow E. Same age, same talent; the nights decide. Objects land on their words:
   a SAT/SUN strip that splits, energy cans + a spinning clock, a printed receipt stamped DUE 7:00 AM, a clock stopped at 23:00,
   the garage (wrench handed over), the heavy bag at 7:00, the receipt pinned on the Reactive in the ring, a door of light. Silent CTA. */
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
  // ── word clock: the absolute time of the n-th spoken occurrence of a word (from build.py's ep.words), as scene-local time
  function wordAt(sc, txt, n = 1) {
    const key = txt.toLowerCase(); let k = 0;
    for (const [w, t] of V.ep.words) if (w.toLowerCase().replace(/[.,!?;:]+$/, '') === key && ++k === n) return t - (sc.start || 0);
    return 99;
  }
  const on = (tl, t, d = 0.2) => V.pop(tl - t, d);          // pop in on a word
  const lampAt = (tl, t0) => V.clamp((tl - t0) / 0.05);    // a projector: clean on, no flicker


  const land = (u) => { u = V.clamp(u); return u < 0.62 ? ease.in(u / 0.62) : 1 - 0.07 * Math.sin((u - 0.62) / 0.38 * Math.PI) * (1 - u) / 0.38; };   // falls with weight, a small rebound, settles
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
  const FIN = { slide0: 26.05, slide1: 26.65, walk0: 26.0, walk1: 27.1, x0: -170, x1: 220, raise: 27.4, S: 1.2 };   // silent CTA: card first, then he walks in and presents the book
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

  const hop = (t, hz, h) => -Math.abs(Math.sin(t * Math.PI * hz)) * h;
  const rG = Object.assign({}, PO.guard, { C: [4, -83], P: [-4, -51], fB: [-26, -5], fF: [18, -5], hF: [30, -88], hB: [12, -92], hd: [3, 1] });
  const sG = Object.assign({}, PO.guard, { C: [-2, -84], P: [-6, -52], fB: [-24, -5], fF: [15, -5], hF: [28, -88], hB: [12, -92] });
  function pill(g, x, y, txt, kind, k = 1, size = 46) {   // speech pill: red Reactive, white Unreadable, grey others
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k);
    g.font = `700 ${size}px ${V.FONT.sans}`; const w = g.measureText(txt).width + 54, h = size * 1.6;
    g.fillStyle = kind === 'r' ? RED : kind === 'u' ? '#F4F5F7' : '#3a3c46'; V.roundRect(g, -w / 2, -h / 2, w, h, h / 2); g.fill();
    g.beginPath(); g.moveTo(-10, h / 2 - 2); g.lineTo(-22, h / 2 + 18); g.lineTo(8, h / 2 - 2); g.closePath(); g.fill();
    g.fillStyle = kind === 'u' ? '#121318' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 2); g.restore();
  }
  function digital(g, x, y, s, k, col = '#E8EAEE', frame = RED) {   // a bedside digital clock
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = '#0c0d11'; V.roundRect(g, -150, -62, 300, 124, 18); g.fill(); g.strokeStyle = frame; g.lineWidth = 4; g.stroke();
    text(g, s, 0, 4, 76, col, { weight: 700, ls: '4px' }); g.restore();
  }
  function can(g, x, y, k, col) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = col; V.roundRect(g, -16, -58, 32, 58, 6); g.fill();
    g.fillStyle = '#c9ccd4'; g.fillRect(-14, -60, 28, 6); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(-16, -38, 32, 10); g.restore(); }
  function curb(g, x0, w) { g.save(); g.fillStyle = '#2b2d36'; V.roundRect(g, x0, F - 22, w, 22, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x0, F - 22, w, 3); g.restore(); }
  function tagChip(g, x, y, s, k, col = WHITE) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.font = `800 34px ${V.FONT.sans}`; g.letterSpacing = '8px';
    const w = g.measureText(s).width + 56; g.fillStyle = 'rgba(10,11,15,0.85)'; V.roundRect(g, -w / 2, -34, w, 68, 34); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 4, 2); g.restore(); }

  // ─────────── 1 · "Two men. Same age. But different weekends." Pitch black; "Two": red projector → the Reactive; "men.": white → the Unreadable.
  // Both squared up. On "weekends" a SAT | SUN strip drops between them with weight, then splits: one half to each man.
  V.actions.w_hook = function (tl, sc) {
    const onR = lampAt(tl, wordAt(sc, 'two') - 0.02), onW = lampAt(tl, wordAt(sc, 'men') - 0.02), amb = 0.45 * onR + 0.55 * onW, WE = wordAt(sc, 'weekends');
    const look = ease.inOut(seg(tl, WE + 0.15, WE + 0.5));
    const rp = V.shift(rG, Math.sin(tl * 19) * 1.2, hop(tl, 3.0, 6), true); rp.hd = [rp.hd[0], rp.hd[1] - 3 * look];
    const sp = V.shift(sG, 0, hop(tl + 0.2, 1.9, 3), true); sp.hd = [(sp.hd || [0, 0])[0], (sp.hd || [0, 0])[1] - 2 * look];
    const r = V.R({ x: RX - 30 + 8 * Math.sin(tl * 4.4), pose: rp, expr: 'angry', beam: onR, tint: 1 - onR });
    const st = V.St({ x: SX + 30, pose: sp, expr: 'focus', beam: onW, tint: 1 - onW });
    const push = ease.inOut(V.seg(tl, 0, sc.dur)), drop = land(seg(tl, WE - 0.15, WE + 0.4)), split = ease.inOut(seg(tl, WE + 0.45, WE + 0.85));
    return { figs: [onR > 0 ? r : null, onW > 0 ? st : null].filter(Boolean), cam: { z: 0.86 + 0.14 * push, x: -20 + 30 * push, y: -10 * push },
      back(g) { g.save(); g.fillStyle = `rgba(0,0,0,${(1 - amb).toFixed(3)})`; g.fillRect(-2000, -2000, 5100, 5500); g.restore();
        glow(g, RX, F - 420, 520, `rgba(229,33,43,${(0.07 * onR).toFixed(3)})`); glow(g, SX, F - 420, 520, `rgba(235,240,255,${(0.06 * onW).toFixed(3)})`); },
      front(g) {
        if (tl < WE - 0.15) return; const y = V.lerp(-300, 800, drop);
        [['SAT', -1, RED], ['SUN', 1, WHITE]].forEach(([s, d, c]) => { g.save(); g.translate(520 + d * (82 + 150 * split), y + 30 * split); g.rotate(d * 0.12 * split);
          g.fillStyle = '#101116'; V.roundRect(g, -80, -70, 160, 140, 14); g.fill(); g.strokeStyle = c; g.lineWidth = 4; g.stroke();
          g.fillStyle = c; V.roundRect(g, -80, -70, 160, 40, 14); g.fill(); g.fillRect(-80, -44, 160, 14);
          text(g, s, 0, -48, 26, c === RED ? '#fff' : '#121318', { ls: '6px' }); text(g, s === 'SAT' ? '23:00' : '07:00', 0, 24, 40, c, { weight: 700 }); g.restore(); });
      },
      fg: (g) => edges(g, 0.3 + 0.2 * push),
      overlay(g) { const a = ease.inOut(seg(tl, WE + 0.5, WE + 0.9)); if (a > 0) { g.save(); g.globalAlpha = a; V.drawLabels(g, V.cam.z, V.cam.px, null, V.ep.labelY, V.ep.labelNames); g.restore(); } },
    };
  };

  // ─────────── 2 · "The first one says yes to every night." The Reactive with two of the group on a curb; on "yes" both arms up, "I'm in!";
  // a can lands on every beat; on "every" a red club beam starts sweeping; the clock runs 23:00 → 03:00 by "night".
  V.actions.w_night = function (tl, sc) {
    const YE = wordAt(sc, 'yes'), EV = wordAt(sc, 'every'), NI = wordAt(sc, 'night');
    const cheer = ease.out(seg(tl, YE - 0.1, YE + 0.15)) - ease.inOut(seg(tl, YE + 0.8, YE + 1.2));
    const r = V.R({ x: 330, pose: alive(V.lerpPose(V.lerpPose(PO.talkA, PO.explain, 0.5 + 0.5 * Math.sin(tl * 4)), PO.cheer, cheer), tl), expr: tl > YE - 0.1 ? 'grin' : 'talk', mouth: 0.5 * Math.abs(Math.sin(tl * 9)) });
    const f1 = V.X({ x: 620, y: F, s: 0.86, face: -1, pose: alive(PO.sit, tl, 1), tint: 0.3, expr: 'grin' });
    const f2 = V.X({ x: 760, y: F, s: 0.86, face: -1, pose: alive(PO.sit, tl, 2), tint: 0.3, expr: 'laugh' });
    const beats = [wordAt(sc, 'says'), YE, wordAt(sc, 'to'), EV, NI];
    const hr = 23 + Math.floor(4 * ease.inOut(seg(tl, EV, NI + 0.5))) , clock = `${String(hr % 24).padStart(2, '0')}:${String(Math.floor((tl * 397) % 60)).padStart(2, '0')}`;
    const done = tl > NI + 0.5;
    return { figs: [r, f1, f2],
      back(g) { curb(g, 545, 300); const b = ease.out(seg(tl, EV - 0.1, EV + 0.3)); if (b > 0) for (let i = 0; i < 2; i++) { const a = Math.sin(tl * 1.6 + i * 2.2) * 0.35;
          g.save(); g.translate(300 + i * 480, -80); g.rotate(a); const lg = g.createLinearGradient(0, 0, 0, 1500); lg.addColorStop(0, `rgba(229,33,43,${0.28 * b})`); lg.addColorStop(1, 'rgba(229,33,43,0)');
          g.fillStyle = lg; g.beginPath(); g.moveTo(-30, 0); g.lineTo(30, 0); g.lineTo(220, 1500); g.lineTo(-220, 1500); g.closePath(); g.fill(); g.restore(); } },
      front(g) {
        beats.forEach((t, i) => can(g, 870 + (i % 3) * 40 - (i > 2 ? 20 : 0), F - (i > 2 ? 60 : 0), on(tl, t, 0.16), i % 2 ? '#2f7de0' : '#d8e636'));
        pill(g, 430, 860, "I'm in!", 'r', on(tl, YE) * (1 - ease.in(seg(tl, YE + 1.0, YE + 1.2))), 46);
        digital(g, 760, 800, done ? '03:00' : clock, on(tl, EV - 0.05), done ? RED : '#E8EAEE');
      } };
  };

  // ─────────── 3 · "Cheap fun is a loan. The morning collects." The Reactive slumped; a receipt prints itemising the night; on "morning" the alarm
  // goes at 07:00 (it shakes); on "collects" a red stamp DUE 7:00 AM thumps onto the receipt.
  V.actions.w_loan = function (tl, sc) {
    const CH = wordAt(sc, 'cheap'), LO = wordAt(sc, 'loan'), MO = wordAt(sc, 'morning'), CO = wordAt(sc, 'collects');
    const r = V.R({ x: 300, pose: alive(tl < MO ? PO.slump : PO.tired, tl), expr: tl < MO ? 'shame' : 'pant', mouth: tl > MO ? 0.4 : 0 });
    const items = [['ENERGY DRINKS ×5', '−SLEEP'], ['CLUB 23:00–03:00', '−4H'], ['ALARM 07:00', '−FOCUS'], ['TOTAL', '−5H SLEEP']];
    const feed = ease.out(seg(tl, CH, LO + 0.4)), stamp = land(seg(tl, CO - 0.1, CO + 0.2));
    return { figs: [r], shake: tl > CO + 0.08 && tl < CO + 0.16 ? 5 : 0,
      front(g) {
        g.save(); g.translate(720, 700); g.fillStyle = '#1d1e24'; V.roundRect(g, -190, -30, 380, 40, 10); g.fill();
        const h = 470 * feed; g.beginPath(); g.rect(-170, 0, 340, h); g.clip(); g.translate(0, h - 470);
        g.fillStyle = '#ecebe6'; g.fillRect(-170, 0, 340, 470); text(g, 'RECEIPT · SATURDAY', 0, 44, 22, '#121318', { ls: '4px' });
        g.fillStyle = '#b9bbc2'; g.fillRect(-140, 70, 280, 2);
        items.forEach(([a, b], i) => { const y = 120 + i * 70; g.save(); g.font = `700 22px ${V.FONT.sans}`; g.fillStyle = '#121318'; g.textAlign = 'left'; g.fillText(a, -140, y); g.textAlign = 'right'; g.fillStyle = i === 3 ? RED : '#121318'; g.fillText(b, 140, y); g.restore(); if (i === 2) { g.fillStyle = '#b9bbc2'; g.fillRect(-140, y + 30, 280, 2); } });
        g.restore();
        if (tl > CO - 0.1) { const y = V.lerp(-200, 1020, stamp); g.save(); g.translate(720, y); g.rotate(-0.16); g.strokeStyle = RED; g.lineWidth = 7; V.roundRect(g, -150, -50, 300, 100, 10); g.stroke();
          text(g, 'DUE 7:00 AM', 0, 4, 40, RED, { ls: '3px' }); g.restore(); }
        const ak = on(tl, MO - 0.05); if (ak > 0) { const ring = tl > MO && tl < CO + 0.5 ? Math.sin(tl * 60) * 0.06 : 0; g.save(); g.translate(300, 820); g.rotate(ring); g.translate(-300, -820); digital(g, 300, 820, '07:00', ak, '#E8EAEE', RED); g.restore(); }
      } };
  };

  // ─────────── 4 · "The second one leaves at eleven." Same curb, same two. "Already?" On "leaves" he turns and walks off; the clock stops at 23:00
  // on "eleven"; the light behind him goes out.
  V.actions.w_eleven = function (tl, sc) {
    const LE = wordAt(sc, 'leaves'), EL = wordAt(sc, 'eleven');
    const f1 = V.X({ x: 300, y: F, s: 0.86, face: 1, pose: alive(PO.sit, tl, 1), tint: 0.3, expr: 'grin' });
    const f2 = V.X({ x: 440, y: F, s: 0.86, face: 1, pose: alive(PO.sit, tl, 2), tint: 0.3, expr: tl > LE + 0.3 ? 'neutral' : 'grin' });
    const walk = ease.in(seg(tl, LE, LE + 1.6)), SX0 = 680, sx = SX0 + 430 * walk;
    const s = V.St({ x: sx, face: walk > 0 ? 1 : -1, pose: walk > 0 ? gait(PO.stand, (sx - SX0) / 34) : alive(PO.stand, tl, 1), expr: 'assured' });
    const dark = ease.inOut(seg(tl, EL + 0.4, sc.dur));
    return { figs: [f1, f2, s],
      back(g) { curb(g, 225, 300); },
      front(g) { pill(g, 400, 880, 'Already?', 'g', on(tl, 0.05) * (1 - ease.in(seg(tl, LE + 0.3, LE + 0.5))), 44);
        digital(g, 540, 780, '23:00', on(tl, EL - 0.05), WHITE, '#F4F5F7'); },
      fg(g) { if (dark > 0) { g.save(); g.fillStyle = `rgba(0,0,0,${0.55 * dark})`; g.fillRect(-1200, -1200, 3500, 4500); g.restore(); } } };
  };

  // ─────────── 5 · "Saturday, he's in the garage." SAT chip; the garage under one warm lamp; his mechanic best friend bent over the car;
  // on "garage" the Unreadable hands him a wrench.
  V.actions.w_garage = function (tl, sc) {
    const SA = wordAt(sc, 'saturday'), GA = wordAt(sc, 'garage');
    const give = ease.inOut(seg(tl, GA - 0.2, GA + 0.25)) - ease.inOut(seg(tl, GA + 0.9, GA + 1.3));
    const s = V.St({ x: 330, face: 1, pose: alive(V.lerpPose(PO.stand, PO.offerHand || PO.point, give), tl, 1), expr: 'focus' });
    const m = V.X({ x: 770, y: F, s: 1.0, face: -1, pose: alive(PO.bend, tl, 3), tint: 0.25, expr: 'neutral' });
    return { figs: [s, m],
      back(g) { g.save(); glow(g, 640, 640, 520, 'rgba(255,190,110,0.20)'); g.fillStyle = '#3a3c46'; g.fillRect(570, 600, 140, 10); g.fillStyle = '#ffd08a'; g.fillRect(620, 608, 40, 8);
        g.fillStyle = '#26272e'; V.roundRect(g, 700, F - 150, 360, 100, 26); g.fill(); g.beginPath(); g.moveTo(760, F - 150); g.lineTo(810, F - 215); g.lineTo(980, F - 215); g.lineTo(1030, F - 150); g.fill();
        g.fillStyle = 'rgba(255,208,138,0.25)'; g.fillRect(820, F - 205, 70, 50);
        for (const x of [770, 990]) { g.fillStyle = '#111217'; g.beginPath(); g.arc(x, F - 46, 42, 0, 6.283); g.fill(); g.fillStyle = '#3a3c46'; g.beginPath(); g.arc(x, F - 46, 16, 0, 6.283); g.fill(); }
        g.restore(); },
      front(g) { tagChip(g, 540, 800, 'SATURDAY', on(tl, SA - 0.05), GOLD);
        const h = V.figPoint(s, 'hF'), k = on(tl, GA - 0.3, 0.2); if (k > 0) { g.save(); g.translate(h[0] + 10, h[1] - 6); g.rotate(-0.5); g.scale(k, k); g.fillStyle = '#c9ccd4';
          g.fillRect(-6, -40, 12, 70); g.beginPath(); g.arc(0, -46, 16, 0.4, Math.PI * 2 - 0.4); g.lineTo(0, -46); g.fill(); g.restore(); } } };
  };

  // ─────────── 6 · "Sunday, he's on the bag by seven." SUNDAY chip that turns 07:00 on "seven"; the gym; on "bag" he starts a crisp 1-2,
  // the heavy bag swinging on every hit.
  V.actions.w_bag = function (tl, sc) {
    const SU = wordAt(sc, 'sunday'), BA = wordAt(sc, 'bag'), SE = wordAt(sc, 'seven');
    const HITS = [BA, BA + 0.3, SE, SE + 0.3, SE + 0.75];
    const punch = Math.max(0, ...HITS.map((t) => ease.out(seg(tl, t - 0.1, t)) - ease.inOut(seg(tl, t + 0.04, t + 0.22))));
    const jab = Object.assign({}, sG, { hF: [62, -96], C: [8, -86] }), cross = Object.assign({}, sG, { hB: [62, -94], C: [12, -86] });
    const which = HITS.findIndex((t) => tl > t - 0.12 && tl < t + 0.24);
    const s = V.St({ x: 400, face: 1, pose: V.lerpPose(V.shift(sG, 0, hop(tl, 1.8, 3), true), which % 2 ? cross : jab, which >= 0 ? punch : 0), expr: 'focus' });
    const sw = HITS.reduce((a, t) => a + (tl > t ? 0.22 * Math.sin((tl - t) * 7) * Math.exp(-(tl - t) * 2.5) : 0), 0);
    return { figs: [s], shake: which >= 0 && punch > 0.95 ? 2 : 0,
      front(g) { g.save(); g.translate(640, 600); g.rotate(-sw); g.strokeStyle = '#8a8e9c'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 220); g.stroke();
        g.fillStyle = '#7a1a20'; V.roundRect(g, -70, 220, 140, 420, 50); g.fill(); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(-50, 240, 18, 380); g.fillStyle = '#121318'; g.fillRect(-70, 330, 140, 14); g.fillRect(-70, 520, 140, 14); g.restore();
        tagChip(g, 540, 800, tl < SE - 0.05 ? 'SUNDAY' : 'SUNDAY · 07:00', on(tl, SU - 0.05), GOLD); } };
  };

  // ─────────── 7 · "The body keeps receipts. Every night shows up in the ring." The ring, both. On "receipts" the Saturday receipt pins itself
  // to the Reactive (he's slow, sweating); on "ring" he throws a tired shot, the Unreadable slips it and counters.
  V.actions.w_receipts = function (tl, sc) {
    const RE = wordAt(sc, 'receipts'), RI = wordAt(sc, 'ring');
    const T = RI - 0.25, C = RI + 0.05;
    let rp = V.lerpPose(V.shift(rG, 0, hop(tl, 1.2, 2), true), Object.assign({}, rG, { C: [6, -80], hd: [5, 4], hF: [26, -82] }), 0.7);
    if (tl > T - 0.2) rp = poseAt(tl, [[T - 0.2, rp], [T, Object.assign({}, PO.jab, { hF: [52, -90], C: [8, -84] })], [C, Object.assign({}, rG, { hd: [-12, -4], C: [-10, -82], hF: [20, -80] })], [C + 0.5, PO.tired], [99, PO.tired]]);
    const r = V.R({ x: 330 + 50 * (ease.out(seg(tl, T - 0.2, T)) - ease.inOut(seg(tl, C, C + 0.4))), pose: rp, expr: tl < T ? 'pant' : tl < C + 0.4 ? 'shock' : 'pant', mouth: 0.5 });
    const sp = tl < T ? V.shift(sG, 0, hop(tl, 1.6, 4), true) : poseAt(tl, [[T, sG], [T + 0.1, Object.assign({}, sG, { C: [-12, -78], hd: [-7, 6] })], [C, Object.assign({}, sG, { C: [8, -84], hF: [18, -92], hB: [60, -92] })], [C + 0.3, sG], [99, sG]]);
    const s = V.St({ x: 740, face: -1, pose: sp, expr: tl > C + 0.2 ? 'assured' : 'focus' });
    return { figs: [r, s], shake: tl > C && tl < C + 0.08 ? 4 : 0,
      front(g) { const H = V.figPoint(r, 'H'); V.sweat(g, H[0], H[1], tl, 0.8);
        const k = land(seg(tl, RE - 0.15, RE + 0.25)); if (tl > RE - 0.15) { const c = V.figPoint(r, 'C'); const y = V.lerp(-200, c[1] + 40, k); g.save(); g.translate(c[0] + 4, y); g.rotate(0.08);
          g.fillStyle = '#ecebe6'; g.fillRect(-46, -60, 92, 120); g.fillStyle = '#b9bbc2'; for (let i = 0; i < 4; i++) g.fillRect(-34, -42 + i * 20, 68, 4); text(g, '−5H', 0, 44, 22, RED); g.restore(); }
        if (tl > C && tl < C + 0.35) { const u = (tl - C) / 0.35; g.save(); g.strokeStyle = `rgba(255,255,255,${1 - u})`; g.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = i * 1.047, r0 = 34 + 40 * u; g.beginPath(); g.moveTo(H[0] + Math.cos(a) * r0, H[1] + Math.sin(a) * r0); g.lineTo(H[0] + Math.cos(a) * (r0 + 24), H[1] + Math.sin(a) * (r0 + 24)); g.stroke(); } g.restore(); } } };
  };

  // ─────────── 8 · "Talent opens the door. Your nights decide who walks through." A door of light opens at the back on "door"; on "walks" the
  // Unreadable walks into it and is gone by "through"; the Reactive stays in the dark, catching his breath.
  V.actions.w_door = function (tl, sc) {
    const DO = wordAt(sc, 'door'), WA = wordAt(sc, 'walks'), TH = wordAt(sc, 'through');
    const open = ease.inOut(seg(tl, DO - 0.2, DO + 0.5)), walk = ease.inOut(seg(tl, WA - 0.5, TH + 0.5));
    const DX = 700, sx = V.lerp(560, DX, walk), sS = V.lerp(1.0, 0.8, walk);
    const s = V.St({ x: sx, y: F - 70 * walk, s: sS, face: 1, pose: walk > 0 && walk < 1 ? gait(PO.stand, walk * 9) : alive(PO.stand, tl, 1), expr: 'assured', tint: 0 });
    const r = V.R({ x: 260, pose: alive(PO.tired, tl), expr: 'pant', mouth: 0.5, tint: 0.35 });
    const gone = ease.in(seg(tl, TH - 0.1, TH + 0.6));
    return { figs: gone < 1 ? [r, s] : [r],
      back(g) { const w = 170 * open, top = F - 70 - 470; g.save(); glow(g, DX, top + 240, 480 * (0.3 + open), `rgba(255,250,235,${0.28 * open})`);
        g.fillStyle = '#16171d'; g.fillRect(DX - 100, top - 10, 200, 480); g.fillStyle = `rgba(255,250,235,${0.95 * open})`; g.fillRect(DX - w / 2, top, w, 460);
        g.fillStyle = `rgba(255,250,235,${0.15 * open})`; g.beginPath(); g.moveTo(DX - w / 2, F - 70); g.lineTo(DX + w / 2, F - 70); g.lineTo(DX + 260 * open, F + 160); g.lineTo(DX - 260 * open, F + 160); g.closePath(); g.fill(); g.restore(); },
      front(g) { if (gone > 0 && gone < 1) { /* he dissolves into the light */ } const H = V.figPoint(r, 'H'); V.sweat(g, H[0], H[1], tl, 0.7); } };
  };

  // ─────────── 9 · SILENT CTA. "Which one are you?" + the quiz card; it slides out as the Unreadable walks into his light and presents the book.
  V.actions.w_cta = function (tl, sc) {
    const T = tl + sc.start, fin = finale(T), k = V.pop(tl - 0.15, 0.24), scan = tl < 0.8 ? 9 : Math.floor((tl - 0.8) / 0.22) % 4;
    const push = ease.inOut(V.clamp((T - FIN.walk1) / (sc.start + sc.dur - FIN.walk1)));
    return {
      figs: fin.s ? [fin.s] : [], cam: { z: 1 + 0.05 * push, y: -24 * push },
      back(g) { finaleBack(g, T); },
      fg(g) {
        finaleBook(g, T);
        if (fin.card >= 1) return;
        const y = 1230 + Math.sin(tl * 1.7) * 7; g.save(); g.translate(1000 * fin.card, -40 * fin.card); g.rotate(0.12 * fin.card);
        quizCard4(g, 540, y, 1.3 * k, tl, 0.15, scan === 9 ? -1 : scan, scan === 9); g.restore();
      },
      overlay(g) {
        const q = ease.out(seg(tl, 0.0, 0.3)) * (1 - ease.in(seg(tl, 1.8, 2.0)));
        if (q > 0) { g.save(); g.globalAlpha = q; V.drawText(g, { top: '', headline: 'Which one are you?', red: 'you?' }, tl, false); g.restore();
          text(g, 'Find out in 2 minutes. Free quiz in bio.', 540, 760, 46, '#F1EFEA', { font: V.FONT.serif, weight: 'italic 700', alpha: q * ease.out(seg(tl, 0.35, 0.65)) }); }
        const b = ease.out(seg(T, FIN.raise + 0.2, FIN.raise + 0.5));
        if (b > 0) { text(g, 'Free quiz in bio.', 540, 560, 64, RED, { font: V.FONT.serif, weight: 'italic 700', alpha: b });
          text(g, 'The book: How to Become Unreadable.', 540, 640, 44, '#F1EFEA', { font: V.FONT.serif, weight: 'italic 700', alpha: b }); }
      },
    };
  };
})();
