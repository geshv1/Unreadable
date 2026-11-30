/* Ep. 17 "COMPOSURE" — Pressure doesn't change you. It exposes you.
   Narrator (2 worlds) → THE REACTIVE card → ring · office → THE UNREADABLE card → the same ring · the same office
   → narrator verdict → quiz CTA. Classic stickmen, delivery first. Every beat is keyed to a spoken word: W(sc, cue, word).
   Dialogue = movie subtitles under the speaker (sub()). */
(function () {
  const V = window.V;
  const { kf, poseAt, POSES: PO, seg, ease } = V;
  const F = V.FLOOR;
  const RED = '#E5212B', GOLD = '#F5B942', WHITE = '#F4F5F7';
  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const glow = (g, x, y, r, color) => { if (r <= 0) return; const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, color); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const bg = (g, ...stops) => { g.fillStyle = lin(g, 0, 400, 0, F, stops); g.fillRect(-500, 300, 2100, F - 300); };
  const floor = (g, a, b, line) => { g.fillStyle = lin(g, 0, F, 0, F + 300, [a, b]); g.fillRect(-500, F, 2100, 500); if (line) { g.fillStyle = line; g.fillRect(-500, F, 2100, 3); } };
  const text = (g, s, x, y, size, color, o = {}) => { g.save(); g.font = `${o.weight || 800} ${size}px ${o.font || V.FONT.sans}`; g.fillStyle = color; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if (o.ls) g.letterSpacing = o.ls; if (o.alpha != null) g.globalAlpha = o.alpha; if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = o.blur || 30; } g.fillText(s, x, y); g.restore(); };
  const pool = (g, x, color, r = 380) => { g.save(); g.translate(x, F + 6); g.scale(1, 0.18); glow(g, 0, 0, r, color); g.restore(); };
  const host = (tl, sc, o) => Object.assign({ kind: 'steady', front: true, jacked: true, x: 540, s: 1.15, beam: 0.6, beamW: 1.1 }, V.narratorLife(tl + sc.start), o);
  const ME = (kind, o) => Object.assign({ kind, x: 540, face: 1, pose: PO.stand, beam: 0.7, beamW: 0.8 }, o);
  const punch = (tl, at, amt = 0.07, d = 0.35) => (tl < at ? 1 : 1 + amt * Math.exp(-(tl - at) / d) * Math.min(1, (tl - at) / 0.06));
  // spoken-word beat, scene-local: W(sc, 'R1', 0) = start of "Come", W(sc, 'R1', 1, true) = end of "on!"
  const W = (sc, cue, i = 0, end = false) => { const w = V.ep.vo[cue].words; const x = w[i < 0 ? w.length + i : i]; return (end ? x.e : x.t) - sc.start; };
  const says = (sc, cue, tl) => { const t = tl + sc.start; return V.ep.vo[cue].words.some((w) => t >= w.t - 0.03 && t < w.e + 0.04); };
  const mouthFlap = (sc, cue, tl) => (says(sc, cue, tl) ? (Math.sin((tl + sc.start) * 26) > -0.2 ? 'talk' : null) : null);

  // ── movie subtitles under the speaking character (screen space, in the black band under the panel)
  const WHO = { reactive: ['REACTIVE', RED], steady: ['UNREADABLE', WHITE], partner: ['SPARRING PARTNER', '#9a9da7'], boss: ['THE BOSS', '#9a9da7'] };
  function sub(g, sc, tl, figs) {
    const t = tl + sc.start;
    for (const d of V.ep.dialog) {
      if (d.scene !== sc.id || t < d.at || t >= d.end) continue;
      const fx = figs[d.who]; if (fx == null) continue;
      const u = t - d.at, k = V.clamp(u / (4 / 30)), out = V.clamp((d.end - t) / 0.1), a = Math.min(k, out);
      const z = sc.cam && sc.cam.zoom ? (sc.cam.zoom[0] + sc.cam.zoom[1]) / 2 : 1;
      const sx = V.clamp(540 + (fx - 540) * z, 270, 810);   // speaker's home x at the scene's base zoom: fixed, so the line never smears
      const [label, col] = WHO[d.who];
      g.save(); g.globalAlpha = a; g.translate(sx, 1408 + (1 - ease.out(k)) * 10);
      g.font = `400 62px ${V.FONT.serif}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const w = g.measureText(d.text).width, sz = w > 900 ? 62 * 900 / w : 62;
      g.font = `400 ${sz}px ${V.FONT.serif}`;
      g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 16; g.fillStyle = WHITE; g.fillText(d.text, 0, 30);
      g.shadowBlur = 0; g.font = `800 22px ${V.FONT.sans}`; g.letterSpacing = '6px'; g.fillStyle = col; g.fillText(label, 3, -32);
      g.fillStyle = col; g.globalAlpha = a * 0.9; g.fillRect(-18, -20, 36, 2.5);
      g.restore();
    }
  }

  // ── lens bokeh plate + drifting haze (cached)
  const CACHE = {};
  function bokeh(key, w, h, n, palette, rmin, rmax, seed) {
    if (CACHE[key]) return CACHE[key];
    const c = V.makeCanvas(w, h), x = c.getContext('2d'), r = V.rng(seed);
    for (let i = 0; i < n; i++) { const px = r() * w, py = r() * h, rad = rmin + r() * (rmax - rmin), col = palette[Math.floor(r() * palette.length)], a = 0.2 + r() * 0.45;
      const gr = x.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, col.replace('A', a * 0.5)); gr.addColorStop(0.85, col.replace('A', a * 0.7)); gr.addColorStop(0.96, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); x.fillStyle = gr; x.beginPath(); x.arc(px, py, rad, 0, 6.283); x.fill(); }
    return (CACHE[key] = c);
  }
  function haze() {
    if (CACHE.haze) return CACHE.haze;
    const c = V.makeCanvas(512, 512), x = c.getContext('2d'), r = V.rng(77);
    for (let i = 0; i < 240; i++) { const cx = r() * 512, cy = r() * 512, rad = 20 + r() * 90, a = 0.02 + r() * 0.05; for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { const p = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, rad); p.addColorStop(0, `rgba(255,255,255,${a})`); p.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = p; x.fillRect(cx + dx - rad, cy + dy - rad, rad * 2, rad * 2); } }
    return (CACHE.haze = c);
  }
  function beam(g, x, tl, col = '235,240,255', a = 0.16, w = 260) {
    g.save(); const b = new Path2D(); b.moveTo(x - 50, 420); b.lineTo(x + 50, 420); b.lineTo(x + w, F); b.lineTo(x - w, F); b.closePath();
    g.fillStyle = lin(g, 0, 420, 0, F, [`rgba(${col},${a})`, `rgba(${col},${a * 0.2})`]); g.fill(b); g.clip(b); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.35;
    const hz = haze(), oy = (tl * 22) % 820; for (let yy = -1; yy <= 2; yy++) for (let xx = -1; xx <= 1; xx++) g.drawImage(hz, x - 410 + xx * 820, 420 - oy + yy * 820, 820, 820);
    g.restore(); pool(g, x, `rgba(${col},${a * 1.6})`, w * 1.4);
  }
  const flash = (g, tl, at, col = '255,255,255', a = 0.35, d = 0.18) => { const u = tl - at; if (u < 0 || u > d) return; g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(${col},${0.6 * a * (1 - u / d)})`; g.fillRect(0, 560, V.W, 770); g.restore(); };
  const impactAt = (g, f, tl, at) => { if (tl > at - 0.02 && tl < at + 0.3) { const h = V.figPoint(f, 'H'); g.save(); g.translate(h[0], h[1]); g.scale(0.75, 0.75); V.impact(g, 0, 0, (tl - at) / 0.3); g.restore(); } };

  // ─────────────────────────────── 1 · "Pressure doesn't change you. It exposes you." — the gauge behind him redlines
  V.actions.z_pressure = function (tl, sc) {
    const IT = W(sc, 'N1', 4), EX = W(sc, 'N1', 5);
    const needle = kf(tl, [[0, -2.5], [W(sc, 'N1', 3), -1.2], [IT, -0.9], [EX, 0.95], [EX + 0.12, 0.82], [EX + 0.3, 0.9], [9, 0.9]], ease.inOut) + (tl > EX ? Math.sin(tl * 70) * 0.012 : Math.sin(tl * 40) * 0.01 * tl);
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'fold'], [IT - 0.1, 'point']]), point: kf(tl, [[0, 0], [IT, 0], [EX, 1], [9, 1]], ease.out),
      firm: true, smile: false, narrow: tl > EX ? 0.35 : 0.2, browUp: tl > EX + 0.25 ? 1 : 0, s: 1.15 });
    const CX = 540, CY = 1010, R = 400;
    return {
      figs: [n], shake: tl > EX && tl < EX + 0.16 ? 7 : 0, cam: { z: punch(tl, EX, 0.08, 0.4) },
      back(g) {
        bg(g, '#0b0809', '#140b0d', '#080506'); floor(g, '#110a0b', '#030202');
        const heat = V.clamp((needle + 2.5) / 3.45);
        glow(g, CX, CY, 560, `rgba(229,33,43,${0.05 + 0.16 * heat})`);
        g.save(); g.translate(CX, CY); g.lineCap = 'round';
        g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 34; g.beginPath(); g.arc(0, 0, R, -Math.PI * 0.95, -Math.PI * 0.05); g.stroke();
        g.strokeStyle = 'rgba(229,33,43,0.75)'; g.lineWidth = 34; g.beginPath(); g.arc(0, 0, R, -Math.PI * 0.27, -Math.PI * 0.05); g.stroke();
        for (let i = 0; i <= 30; i++) { const a = -Math.PI * 0.95 + i / 30 * Math.PI * 0.9, big = i % 5 === 0; g.strokeStyle = i > 22 ? 'rgba(255,90,90,0.9)' : 'rgba(230,232,238,0.55)'; g.lineWidth = big ? 5 : 2.5;
          g.beginPath(); g.moveTo(Math.cos(a) * (R - 40), Math.sin(a) * (R - 40)); g.lineTo(Math.cos(a) * (R - (big ? 78 : 60)), Math.sin(a) * (R - (big ? 78 : 60))); g.stroke(); }
        text(g, 'PSI', 0, -R + 120, 22, 'rgba(230,232,238,0.35)', { ls: '8px' });
        const a = -Math.PI * 0.95 + Math.PI * 0.9 * V.clamp((needle + 2.5) / 3.5);   // needle −2.5..1 maps left end → right end of the dial
        g.save(); g.rotate(a + Math.PI / 2); g.shadowColor = heat > 0.8 ? 'rgba(255,60,60,0.9)' : 'rgba(255,255,255,0.4)'; g.shadowBlur = 24;
        g.fillStyle = heat > 0.8 ? '#ff3b3b' : WHITE; g.beginPath(); g.moveTo(-6, -R + 250); g.lineTo(0, -R + 30); g.lineTo(6, -R + 250); g.closePath(); g.fill(); g.restore();
        g.restore();
        if (tl > EX) {   // the glass cracks on "exposes"
          const u = ease.out(seg(tl, EX, EX + 0.25)), r = V.rng(5);
          g.save(); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2.2; g.translate(CX + 250, CY - 300);
          for (let i = 0; i < 9; i++) { const a0 = r() * 6.283; let x = 0, y = 0; g.beginPath(); g.moveTo(0, 0); for (let s = 0; s < 4; s++) { x += Math.cos(a0 + (r() - 0.5) * 0.8) * 60 * u; y += Math.sin(a0 + (r() - 0.5) * 0.8) * 60 * u; g.lineTo(x, y); } g.stroke(); }
          g.restore();
        }
        beam(g, 540, tl, '255,232,220', 0.12);
      },
      overlay(g) { flash(g, tl, EX, '229,33,43', 0.22, 0.25); },
    };
  };

  // ─────────────────────────────── 2 · "One reacts with emotion. Other reacts with logic." — a split world, he weighs both
  V.actions.z_twoWays = function (tl, sc) {
    const EMO = W(sc, 'N2', 3), OTH = W(sc, 'N2', 4), LOG = W(sc, 'N2', 7);
    const L = 0.35 + 0.65 * ease.out(seg(tl, EMO - 0.1, EMO + 0.2)) - 0.45 * ease.inOut(seg(tl, OTH - 0.1, OTH + 0.3));
    const Rk = 0.3 + 0.7 * ease.out(seg(tl, LOG - 0.15, LOG + 0.2));
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'chest'], [OTH - 0.1, 'temple']]), finger: kf(tl, [[0, 0], [OTH, 0], [OTH + 0.3, 1], [9, 1]]),
      yaw: kf(tl, [[0, -0.25], [OTH - 0.1, -0.25], [OTH + 0.25, 0.25], [9, 0.25]], ease.inOut), firm: tl > OTH, calm: true, s: 1.12 });
    return {
      figs: [n], cam: { z: 1 + 0.02 * ease.inOut(seg(tl, OTH, OTH + 0.5)) },
      back(g) {
        // left: emotion — warm red, a racing pulse line
        g.save(); g.beginPath(); g.rect(-500, 300, 1040, 1600); g.clip();
        bg(g, '#1a0507', '#2a080b', '#120304'); floor(g, '#1e0709', '#060102');
        glow(g, 300, 900, 520, `rgba(229,33,43,${0.08 + 0.2 * L})`);
        g.strokeStyle = `rgba(255,80,80,${0.25 + 0.6 * L})`; g.lineWidth = 5; g.lineJoin = 'round'; g.shadowColor = 'rgba(255,40,40,0.9)'; g.shadowBlur = 18 * L; g.beginPath();
        for (let x = -40; x <= 540; x += 6) { const ph = (x + tl * 520) % 180, spike = ph > 120 && ph < 150 ? Math.sin((ph - 120) / 30 * Math.PI * 2) * (90 + 70 * L) : Math.sin(x * 0.05 + tl * 9) * 6; const y = 760 - spike; x === -40 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.stroke(); g.restore();
        // right: logic — cool, still, exact geometry
        g.save(); g.beginPath(); g.rect(540, 300, 1000, 1600); g.clip();
        bg(g, '#05090f', '#0a1220', '#04070c'); floor(g, '#0a1018', '#020305');
        glow(g, 790, 900, 520, `rgba(150,200,255,${0.06 + 0.16 * Rk})`);
        g.lineWidth = 2.5; g.strokeStyle = `rgba(200,225,255,${0.25 + 0.55 * Rk})`;
        g.beginPath(); g.arc(800, 790, 150, 0, 6.283); g.stroke();
        g.save(); g.translate(800, 790); g.rotate(tl * 0.25); g.strokeRect(-106, -106, 212, 212); g.restore();
        g.beginPath(); g.moveTo(560, 790); g.lineTo(1040, 790); g.stroke();
        g.restore();
        g.fillStyle = '#000'; g.fillRect(537, 300, 6, 1600);
        beam(g, 540, tl, '255,240,230', 0.1);
      },
    };
  };

  // ─────────────────────────────── title cards (full black, deep announcer)
  function card(g, tl, sc, cue, word, color, redact) {
    g.fillStyle = '#000'; g.fillRect(0, 0, V.W, V.H);
    const T0 = W(sc, cue, 0), K = W(sc, cue, 1), u = tl - K;
    const cy = 950;
    glow(g, 540, cy, 520, color === RED ? 'rgba(229,33,43,0.10)' : 'rgba(245,185,66,0.07)');
    if (tl > T0 - 0.05) text(g, 'T H E', 540, cy - 118, 30, 'rgba(244,245,247,0.75)', { weight: 600, ls: '14px', alpha: V.clamp((tl - T0 + 0.05) / 0.12) });
    if (u > -0.04) {
      const k = ease.out(V.clamp((u + 0.04) / 0.5)), s = 1.1 - 0.1 * k, ls = 40 - 30 * k;
      g.save(); g.translate(540, cy); g.scale(s, s);
      g.font = `900 ${word.length > 9 ? 118 : 138}px ${V.FONT.sans}`; g.letterSpacing = `${ls}px`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.globalAlpha = V.clamp((u + 0.04) / 0.1); g.shadowColor = color === RED ? 'rgba(229,33,43,0.6)' : 'rgba(255,255,255,0.35)'; g.shadowBlur = 40;
      g.fillStyle = color; g.fillText(word, ls / 2, 0);
      const tw = g.measureText(word).width;
      g.shadowBlur = 0; g.restore();
      if (redact) {   // a redaction bar slides off the name, a gold edge glinting
        const r = ease.inOut(V.clamp(u / 0.75)), x0 = 540 - tw / 2 - 20, w = tw + 40, xr = x0 + w * r;
        g.fillStyle = '#0c0c0f'; g.fillRect(xr, cy - 80, x0 + w - xr, 160);
        if (r > 0 && r < 1) { g.fillStyle = GOLD; g.shadowColor = GOLD; g.shadowBlur = 30; g.fillRect(xr - 3, cy - 84, 5, 168); g.shadowBlur = 0; }
      }
      const lw = 620 * ease.out(V.clamp((u - 0.1) / 0.6));
      g.fillStyle = color; g.globalAlpha = 0.9; g.fillRect(540 - lw / 2, cy + 104, lw, 3); g.globalAlpha = 1;
    }
  }
  V.actions.z_cardR = function (tl, sc) { return { figs: [], overlay(g) { card(g, tl, sc, 'A1', 'REACTIVE', RED, false); } }; };
  V.actions.z_cardU = function (tl, sc) { return { figs: [], overlay(g) { card(g, tl, sc, 'A2', 'UNREADABLE', WHITE, true); } }; };

  // ── SET: boxing gym (ropes, haze in beams, a dark crowd)
  function gym(g, tl, cool = 0) {
    bg(g, '#0c0a0e', '#140f14', '#070507'); floor(g, '#1c1a20', '#060508', 'rgba(255,255,255,0.12)');
    g.drawImage(bokeh('gym', 1300, 300, 60, ['rgba(255,220,170,A)', 'rgba(255,255,255,A)'], 4, 14, 33), -110, 640);
    for (let i = 0; i < 12; i++) { const x = -40 + i * 100; g.fillStyle = '#0a090c'; g.beginPath(); g.arc(x, 1060, 34, 0, 6.283); g.fill(); g.fillRect(x - 40, 1080, 80, 140); }
    beam(g, 380, tl, '255,236,214', 0.13, 220); beam(g, 700, tl + 3, '255,236,214', 0.13, 220);
    g.strokeStyle = RED; g.lineWidth = 7; for (const y of [F - 330, F - 230, F - 130]) { g.beginPath(); g.moveTo(-200, y); g.lineTo(1300, y); g.stroke(); }
    if (cool > 0) { g.fillStyle = `rgba(40,80,140,${0.22 * cool})`; g.fillRect(-500, 300, 2100, 1600); }
  }

  // ─────────────────────────────── 3 · REACTIVE · the ring: jab → "Too slow." → "Come on!" → charges wild → eats the counter
  V.actions.z_ringR = function (tl, sc) {
    const JAB = sc.jab, ROAR = W(sc, 'R1', 0), CHARGE = ROAR + 0.25, HIT = W(sc, 'R1', 1, true) + 0.35, DOWN = HIT + 0.5;
    const cx = tl < CHARGE ? 360 + Math.sin(tl * 3) * 10 : tl < HIT ? V.lerp(360, 560, ease.in(seg(tl, CHARGE, HIT - 0.05))) : V.lerp(560, 330, ease.out(seg(tl, HIT, HIT + 0.5)));
    const r = ME('reactive', { x: cx, beam: 0,
      pose: tl < JAB ? PO.guard : tl < ROAR ? poseAt(tl, [[JAB, PO.flinch], [JAB + 0.25, PO.guard], [ROAR - 0.1, V.shift(PO.guard, 0, -2)]]) : tl < CHARGE ? PO.shout : tl < HIT ? (Math.floor(tl * 8) % 2 ? PO.wild : PO.wild2) : poseAt(tl, [[HIT, PO.stumble], [DOWN - 0.15, PO.stumble], [DOWN + 0.2, PO.kneel], [99, PO.kneel]]),
      expr: tl < JAB + 0.05 ? 'focus' : tl < ROAR ? 'angry' : tl < HIT ? 'shout' : 'dizzy' });
    const o = ME('other', { x: tl < JAB ? 740 - Math.sin(tl * 3) * 10 : 740, face: -1, beam: 0,
      pose: tl < JAB + 0.2 ? poseAt(tl, [[0, PO.guard], [JAB - 0.06, PO.jab], [JAB + 0.12, PO.guard]]) : tl < CHARGE ? poseAt(tl, [[JAB + 0.2, PO.guard], [W(sc, 'S1a', 0), PO.wave], [CHARGE, PO.guard]]) : tl < HIT - 0.12 ? PO.slip : poseAt(tl, [[HIT - 0.12, PO.cross2], [HIT + 0.3, PO.guard], [DOWN + 0.1, PO.guard], [DOWN + 0.4, PO.stand]]),
      expr: 'sneer' });
    return {
      figs: [o, r], shake: (tl > JAB && tl < JAB + 0.08 ? 4 : 0) + (tl > HIT && tl < HIT + 0.16 ? 12 : 0), cam: { z: punch(tl, HIT, 0.1, 0.4) * punch(tl, ROAR, 0.04, 0.3) },
      back(g) { gym(g, tl); },
      front(g) { impactAt(g, r, tl, HIT); if (tl > JAB - 0.02 && tl < JAB + 0.2) { const h = V.figPoint(r, 'H'); g.save(); g.translate(h[0], h[1]); g.scale(0.4, 0.4); V.impact(g, 0, 0, (tl - JAB) / 0.2); g.restore(); } },
      overlay(g) { flash(g, tl, HIT, '255,255,255', 0.25); sub(g, sc, tl, { reactive: 360, partner: 740 }); },
    };
  };

  // ── SET: glass conference room at night (city through the glass, a wall screen, a desk with the laptop)
  const SCR = { x0: 90, x1: 450, y0: 700, y1: 1000 };
  function office(g, tl, screenOn, plan = 0) {
    bg(g, '#070a12', '#0c1120', '#06070c'); floor(g, '#10131c', '#030305', 'rgba(170,190,255,0.12)');
    g.save(); g.beginPath(); g.rect(-60, 600, 1200, 460); g.clip(); g.fillStyle = lin(g, 0, 600, 0, 1060, ['#08122a', '#132042']); g.fillRect(-60, 600, 1200, 460);
    g.drawImage(bokeh('city', 1300, 460, 120, ['rgba(255,190,110,A)', 'rgba(150,200,255,A)', 'rgba(255,255,255,A)'], 4, 18, 61), -110 - tl * 6, 600); g.restore();
    g.fillStyle = '#0b0d14'; for (const x of [270, 600, 930]) g.fillRect(x - 6, 590, 12, 480);
    g.fillStyle = '#0d0f16'; g.fillRect(-500, 1060, 2100, F - 1060);
    // wall screen
    g.save(); g.fillStyle = '#05060a'; g.strokeStyle = '#2a2e3a'; g.lineWidth = 8; g.fillRect(SCR.x0, SCR.y0, SCR.x1 - SCR.x0, SCR.y1 - SCR.y0); g.strokeRect(SCR.x0, SCR.y0, SCR.x1 - SCR.x0, SCR.y1 - SCR.y0);
    if (screenOn > 0) {
      g.globalAlpha = screenOn; g.fillStyle = '#e9ecf3'; g.fillRect(SCR.x0 + 6, SCR.y0 + 6, SCR.x1 - SCR.x0 - 12, SCR.y1 - SCR.y0 - 12);
      text(g, 'Q4 PLAN', 270, 740, 24, '#1a1c24', { ls: '4px' });
      [[150, 110], [215, 150], [280, 130], [345, 200]].forEach(([x, h], i) => { g.fillStyle = i === 3 ? RED : '#3a3e4c'; g.fillRect(x, 975 - h, 44, h); });
      glow(g, 270, 850, 300, `rgba(200,215,255,${0.18 * screenOn})`);
    } else if (plan <= 0) text(g, 'NO SIGNAL', 270, 850, 22, 'rgba(180,186,200,0.45)', { ls: '6px', weight: 600 });
    if (plan > 0) {   // the plan, drawn on the dark glass in white marker
      g.globalAlpha = 1; g.strokeStyle = WHITE; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(255,255,255,0.7)'; g.shadowBlur = 12;
      const path = [[[120, 940], [200, 900], [270, 915], [340, 840], [420, 760]], [[392, 756], [420, 760], [414, 788]]];
      let L = 0; const segs = []; path.forEach((p) => { for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); segs.push([p[i - 1], p[i], d]); L += d; } });
      let rem = L * plan; g.beginPath(); for (const [a, b, d] of segs) { if (rem <= 0) break; const k = Math.min(1, rem / d); g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); rem -= d; } g.stroke();
      if (plan > 0.2) { const k = V.clamp((plan - 0.2) / 0.5); for (const [x, y] of [[120, 940], [270, 915], [420, 760]]) { g.globalAlpha = k; g.beginPath(); g.arc(x, y, 14, 0, 6.283); g.stroke(); } }
      g.shadowBlur = 0;
    }
    g.restore();
  }
  // desk with laptop; lid 1 = open (glowing if on), 0 = closed
  function deskLaptop(g, x, lid, on) {
    const top = F - 232;
    g.save(); g.strokeStyle = '#3a3e4a'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 80, top + 10); g.lineTo(x - 80, F - 4); g.moveTo(x + 80, top + 10); g.lineTo(x + 80, F - 4); g.stroke();
    g.fillStyle = '#d9dce3'; g.strokeStyle = '#16171c'; g.lineWidth = 5; V.roundRect(g, x - 115, top - 6, 230, 18, 6); g.fill(); g.stroke();
    g.fillStyle = '#2b2d36'; g.strokeStyle = '#c9cbd3'; g.lineWidth = 4; V.roundRect(g, x - 56, top - 16, 112, 12, 3); g.fill(); g.stroke();
    const ang = -0.05 - 1.75 * lid;   // lid hinge at the back-left, angle from flat
    g.save(); g.translate(x - 54, top - 14); g.rotate(ang); g.fillStyle = '#2b2d36'; V.roundRect(g, 0, -6, 108, 10, 3); g.fill(); g.stroke();
    if (on > 0 && lid > 0.3) { g.globalAlpha = on; g.fillStyle = '#bcd4ff'; g.fillRect(6, 2, 96, 4); }
    g.restore();
    if (on > 0 && lid > 0.3) glow(g, x - 20, top - 70, 120, `rgba(160,195,255,${0.25 * on})`);
    g.restore();
  }
  const tie = (g, G) => { const n = G.neck; g.fillStyle = '#7a1018'; g.strokeStyle = '#16171c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(n[0] + 1, n[1] + 1); g.lineTo(n[0] + 3.5, n[1] + 6); g.lineTo(n[0] + 2, n[1] + 20); g.lineTo(n[0] - 1, n[1] + 6); g.closePath(); g.fill(); g.stroke(); };
  const BOSSX = 880, ME_X = 520, DESK = 700;

  // ─────────────────────────────── 4 · REACTIVE · the office: the screen dies → "They're waiting." → "Are you serious?!" → slam → the boss turns away
  V.actions.z_officeR = function (tl, sc) {
    const DIE = sc.die, ARE = W(sc, 'R2', 0), SLAM = W(sc, 'R2', 2) + 0.02, TURN = SLAM + 0.5;
    const on = tl < DIE ? 1 : tl < DIE + 0.12 ? (Math.floor(tl * 60) % 2 ? 0.7 : 0.15) : 0;
    const r = ME('reactive', { x: ME_X + (tl > SLAM ? 30 * ease.out(seg(tl, SLAM - 0.2, SLAM)) : tl > ARE ? 30 * ease.out(seg(tl, SLAM - 0.2, SLAM)) : 0), beam: 0.5,
      face: tl < DIE + 0.1 ? -1 : 1,
      pose: tl < DIE ? V.set(PO.point, 'hF', [40, -96 + 4 * Math.sin(tl * 5)]) : tl < ARE ? poseAt(tl, [[DIE + 0.05, PO.flinch], [DIE + 0.4, PO.stand]]) : poseAt(tl, [[ARE, PO.handsUp], [SLAM - 0.16, PO.hammerUp], [SLAM, PO.hammerDown], [TURN + 0.3, PO.hammerDown], [TURN + 0.6, PO.facepalm], [99, PO.facepalm]]),
      expr: tl < DIE ? 'neutral' : tl < ARE ? 'shock' : 'shout' });
    const b = ME('other', { x: tl < TURN ? BOSSX : V.lerp(BOSSX, 1120, ease.in(seg(tl, TURN + 0.1, TURN + 1.0))), face: tl < TURN ? -1 : 1, beam: 0.35, drawHeld: tie,
      pose: tl < TURN ? (says(sc, 'B1a', tl) ? V.set(PO.cross, 'hd', [0, 1]) : PO.cross) : tl < TURN + 0.1 ? PO.stand : V.walkPose(tl * 9, PO.stand, 9), expr: says(sc, 'B1a', tl) ? 'talk' : 'neutral' });
    return {
      figs: [b, r], shake: tl > SLAM && tl < SLAM + 0.14 ? 8 : 0, cam: { z: punch(tl, SLAM, 0.06, 0.35) },
      back(g) { office(g, tl, on); },
      mid(g) { deskLaptop(g, DESK, tl < SLAM - 0.04 ? 1 : 0, on); },
      overlay(g) { sub(g, sc, tl, { reactive: 520, boss: 880 }); },
    };
  };

  // ─────────────────────────────── 5 · UNREADABLE · the same ring: "Too slow." → he breathes out (time slows) → "Then move." slip + one clean counter
  V.actions.z_ringU = function (tl, sc) {
    const JAB = sc.jab, BR = W(sc, 'U2', 0), THEN = W(sc, 'U2', 2), MOVE = W(sc, 'U2', 3), HIT = MOVE + 0.06;
    const slow = V.clamp(seg(tl, BR - 0.1, BR + 0.2)) * (1 - seg(tl, HIT - 0.05, HIT + 0.05));   // 0..1 slow-motion amount (the grade cools)
    const st = ME('steady', { x: tl < HIT ? 370 : V.lerp(370, 420, ease.out(seg(tl, HIT, HIT + 0.2))), beam: 0,
      pose: tl < THEN ? V.shift(PO.guard, 0, tl > BR && tl < W(sc, 'U2', 1, true) ? -2.5 * Math.sin(seg(tl, BR, W(sc, 'U2', 1, true)) * Math.PI) : -Math.abs(Math.sin(tl * 6)) * 1.2)
        : poseAt(tl, [[THEN, PO.guard], [THEN + 0.12, PO.slip], [MOVE - 0.02, PO.slip], [HIT, PO.cross2], [HIT + 0.3, PO.guard], [HIT + 0.6, PO.guard], [HIT + 0.95, PO.stand], [99, PO.stand]]),
      expr: says(sc, 'U2', tl) ? 'talk' : 'focus' });
    // the second jab comes in slow motion (a long glide from guard to full extension)
    const o = ME('other', { x: tl < JAB ? 690 - Math.sin(tl * 3) * 10 : tl < HIT ? 690 : V.lerp(690, 850, ease.out(seg(tl, HIT, HIT + 0.55))), face: -1, beam: 0,
      pose: tl < JAB + 0.25 ? poseAt(tl, [[0, PO.guard], [JAB - 0.05, PO.jab], [JAB + 0.12, PO.guard]]) : tl < BR ? poseAt(tl, [[JAB + 0.25, PO.guard], [W(sc, 'S1b', 0), PO.wave], [BR - 0.05, PO.guard]])
        : tl < HIT ? poseAt(tl, [[W(sc, 'U2', 1, true) - 0.1, PO.guard], [THEN + 0.22, PO.lunge], [HIT, PO.lunge]]) : poseAt(tl, [[HIT, PO.stumble], [HIT + 0.5, PO.stumble], [HIT + 0.85, PO.kneel], [99, PO.kneel]]),
      expr: tl < HIT ? 'sneer' : 'dizzy' });
    return {
      figs: [o, st], shake: (tl > JAB && tl < JAB + 0.06 ? 3 : 0) + (tl > HIT && tl < HIT + 0.14 ? 11 : 0), cam: { z: punch(tl, HIT, 0.1, 0.4) * (1 + 0.05 * ease.inOut(slow)) },
      back(g) { gym(g, tl + 2, slow); },
      front(g) {
        // the breath out: a slow, cool plume leaving his mouth
        const bu = seg(tl, BR, BR + 0.85);
        if (bu > 0 && bu < 1) { const h = V.figPoint(st, 'H'); g.save(); g.globalCompositeOperation = 'screen';
          for (let i = 0; i < 6; i++) { const k = V.clamp(bu * 1.4 - i * 0.08); if (k <= 0) continue; glow(g, h[0] + 40 + k * 150 + i * 6, h[1] + 30 - k * 30 + Math.sin(i * 2 + tl * 3) * 8, 22 + k * 60, `rgba(215,232,255,${0.42 * (1 - k)})`); }
          g.restore(); }
        impactAt(g, o, tl, HIT);
      },
      overlay(g) {
        if (slow > 0) { g.save(); g.globalAlpha = 0.5 * slow; g.fillStyle = lin(g, 0, 0, 0, V.H, ['rgba(0,10,30,0.6)', 'rgba(0,0,0,0)', 'rgba(0,10,30,0.6)']); g.fillRect(0, 0, V.W, V.H); g.restore(); }
        flash(g, tl, HIT, '255,255,255', 0.28); sub(g, sc, tl, { steady: 370, partner: 690 });
      },
    };
  };

  // ─────────────────────────────── 6 · UNREADABLE · the same office: the screen dies → "They're waiting." → "Even better." lid closes → "Let me show you." draws the plan → the boss nods
  V.actions.z_officeU = function (tl, sc) {
    const DIE = sc.die, EVEN = W(sc, 'U1', 0), LET = W(sc, 'U1', 2), SHOW = W(sc, 'U1', 4), NOD = SHOW + 0.25;
    const on = tl < DIE ? 1 : tl < DIE + 0.12 ? (Math.floor(tl * 60) % 2 ? 0.7 : 0.15) : 0;
    const lid = 1 - ease.inOut(seg(tl, EVEN + 0.05, EVEN + 0.5));
    const draw = ease.inOut(seg(tl, LET + 0.15, sc.dur - 0.25));
    const walk = seg(tl, EVEN + 0.55, LET + 0.2);
    const st = ME('steady', { x: V.lerp(ME_X, 470, ease.inOut(walk)), beam: 0.5,
      face: tl < DIE + 0.3 ? -1 : tl < EVEN + 0.55 ? 1 : -1,
      pose: tl < DIE ? V.set(PO.point, 'hF', [40, -96 + 4 * Math.sin(tl * 5)]) : tl < EVEN ? poseAt(tl, [[DIE + 0.1, PO.stand], [EVEN - 0.1, V.set(PO.stand, 'hd', [1, 1])]])
        : tl < EVEN + 0.55 ? poseAt(tl, [[EVEN, V.set(PO.stand, 'hF', [40, -62])], [EVEN + 0.45, V.set(PO.stand, 'hF', [36, -56])]])
        : walk < 1 ? V.walkPose(tl * 9, PO.stand, 9) : poseAt(tl, [[LET + 0.2, V.set(PO.point, 'hF', [40, -96])], [LET + 0.5, V.set(PO.point, 'hF', [44, -86 + 8 * Math.sin(draw * 8)])], [9, V.set(PO.point, 'hF', [44, -80])]]),
      expr: says(sc, 'U1', tl) ? 'talk' : 'neutral', headTilt: tl > DIE + 0.3 && tl < EVEN ? 0.06 : 0 });
    const nod = tl > NOD ? Math.sin(seg(tl, NOD, NOD + 0.5) * Math.PI * 2) * 2.5 : 0;
    const b = ME('other', { x: BOSSX, face: -1, beam: 0.35, drawHeld: tie,
      pose: tl < NOD - 0.2 ? (says(sc, 'B1b', tl) ? V.set(PO.cross, 'hd', [0, 1]) : PO.cross) : V.set(PO.stand, 'hd', [0, nod]), expr: says(sc, 'B1b', tl) ? 'talk' : tl > NOD ? 'smile' : 'neutral' });
    return {
      figs: [b, st], cam: { z: 1 + 0.03 * ease.inOut(seg(tl, LET, sc.dur)) },
      back(g) { office(g, tl, on, draw); },
      mid(g) { deskLaptop(g, DESK, lid, on); },
      overlay(g) { sub(g, sc, tl, { steady: 470, boss: 880 }); },
    };
  };

  // ─────────────────────────────── 7 · "The panic isn't the problem. Obeying it is." — the alarm spins behind him; he doesn't move. On "Obeying" it cuts.
  V.actions.z_panic = function (tl, sc) {
    const OB = W(sc, 'N3', 5), PROB = W(sc, 'N3', 4);
    const alarm = 1 - ease.out(seg(tl, OB - 0.02, OB + 0.12));
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'lowPalm'], [OB - 0.12, 'chop']]), firm: tl > OB - 0.1, calm: true, narrow: tl > OB ? 0.3 : 0.1, smile: false, s: 1.13 });
    return {
      figs: [n], cam: { z: punch(tl, OB, 0.07, 0.4) * (1 + 0.04 * ease.inOut(seg(tl, 0, OB))) },
      back(g) {
        bg(g, '#0a0607', '#120809', '#060404'); floor(g, '#120909', '#030202');
        const pulse = 0.5 + 0.5 * Math.cos(tl * 2 * Math.PI * 2.2);
        glow(g, 540, 860, 700, `rgba(229,33,43,${(0.06 + 0.14 * pulse) * alarm})`);
        if (alarm > 0) { g.save(); g.globalCompositeOperation = 'screen'; g.translate(540, 620);
          for (const off of [0, Math.PI]) { const a = tl * 5.2 + off; g.save(); g.rotate(a); const gr = g.createLinearGradient(0, 0, 1100, 0); gr.addColorStop(0, `rgba(255,50,50,${0.7 * alarm})`); gr.addColorStop(1, 'rgba(255,50,50,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(1100, -170); g.lineTo(1100, 170); g.closePath(); g.fill(); g.restore(); }
          g.restore(); }
        g.fillStyle = alarm > 0 ? '#ff4a4a' : '#3a2a2a'; g.beginPath(); g.arc(540, 620, 22, Math.PI, 0); g.fill(); g.fillStyle = '#1a1a20'; g.fillRect(510, 618, 60, 12);
        if (alarm > 0) glow(g, 540, 610, 80, `rgba(255,80,80,${0.8 * alarm})`);
        beam(g, 540, tl, '235,240,255', 0.06 + 0.1 * (1 - alarm));
        void PROB;
      },
    };
  };

  // ─────────────────────────────── 8 · CTA — "Who are you really, when no one's watching?" the dark glass shows both of them; then the quiz
  // the free quiz: the four types from the book (Part 1, "Which one are you?"), tiles land one by one; on "find out" a gold
  // selector scans across them (the viewer's own answer is the missing piece)
  const TYPES = [['NICE GUY', 'Liked by everyone,', 'respected by no one.'], ['OVERTHINKER', 'Sees every move,', 'makes none.'],
    ['HOTHEAD', 'Strong, and', 'easy to control.'], ['DREAMER', 'Big plans', 'every Monday.']];
  function quizCard(g, x, y, k, tl, t0, scan) {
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
  V.actions.z_cta = function (tl, sc) {
    const YOU = W(sc, 'N4', 2), WHEN = W(sc, 'N4', 4), TAKE = W(sc, 'N4', 8), QUIZ = W(sc, 'N4', 11), FIND = W(sc, 'N4', 16);
    const dim = ease.inOut(seg(tl, WHEN - 0.05, WHEN + 0.5)) * (1 - 0.6 * ease.out(seg(tl, TAKE - 0.1, TAKE + 0.3)));
    const n = host(tl, sc, { x: V.lerp(540, 320, ease.inOut(seg(tl, TAKE - 0.15, TAKE + 0.3))), s: 1.1,
      gesture: V.frontGesture(tl, [[0, 'idle'], [YOU - 0.15, 'point'], [WHEN + 0.1, 'steeple'], [TAKE - 0.1, 'present'], [FIND - 0.15, 'point']]),
      point: kf(tl, [[0, 0], [YOU - 0.05, 0], [YOU + 0.15, 1], [WHEN, 1], [WHEN + 0.25, 0], [FIND - 0.1, 0], [FIND + 0.15, 1], [9, 1]], ease.inOut),
      firm: tl < TAKE, smile: tl > TAKE + 0.3, smirk: tl > FIND ? 0.7 : 0, look: tl > QUIZ - 0.2 && tl < QUIZ + 0.4 ? [0.5, 0] : undefined });
    const away = ease.inOut(seg(tl, TAKE - 0.2, TAKE + 0.2));
    const mirror = (kind, x) => ME(kind, { x, y: F - 20, s: 0.86, beam: 0, depth: 'back', face: x < 540 ? 1 : -1, pose: V.breathe(PO.stand, tl, 0.6, 2), tint: 0.2 });
    return {
      figs: away < 1 ? [mirror('reactive', 170), mirror('steady', 910), n] : [n], cam: { z: punch(tl, YOU, 0.04) },
      back(g) {
        bg(g, '#07070a', '#0d0d12', '#050507'); floor(g, '#0c0c10', '#020203', 'rgba(255,255,255,0.08)');
        g.save(); g.fillStyle = lin(g, 0, 620, 0, F, ['rgba(140,150,175,0.10)', 'rgba(140,150,175,0.03)']); g.fillRect(40, 620, 1000, F - 640);
        g.strokeStyle = 'rgba(200,205,220,0.25)'; g.lineWidth = 3; g.strokeRect(40, 620, 1000, F - 640); g.restore();
        glow(g, 170, 1050, 260, `rgba(229,33,43,${0.06 + 0.1 * dim})`); glow(g, 910, 1050, 260, `rgba(245,185,66,${0.05 + 0.08 * dim})`);
      },
      mid(g) {   // the dark glass over the two reflections (they fade into it once the quiz arrives), then his light
        g.fillStyle = `rgba(6,6,9,${0.5 - 0.25 * dim + 0.5 * away})`; g.fillRect(42, 622, 996, F - 644);
        beam(g, n.x, tl, '255,236,220', 0.14 * (1 - 0.55 * dim));
      },
      front(g) { const k = V.pop(tl - TAKE - 0.05, 0.22); if (k > 0) { const sc0 = tl > FIND - 0.05 ? Math.floor((tl - FIND + 0.05) / 0.16) % 4 : -1;
        glow(g, 765, 960, 400, 'rgba(245,185,66,0.12)'); quizCard(g, 765, 960, k, tl, TAKE + 0.05, sc0); } },
    };
  };
})();
