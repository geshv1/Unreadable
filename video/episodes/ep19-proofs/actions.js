/* Ep. 19 "SMALL PROOFS" — consistency is self-trust. Built on the Ep. 17/18 toolkit.
   Ep. 18 "THE 5:30 ALARM" (workflow D) — built on the Ep. 17 toolkit (helpers + z_cta reused).
   Ep. 17 "COMPOSURE" — Pressure doesn't change you. It exposes you.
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
  const PC = 945;   // panel centre (screen y) the camera frames on
  const W = (sc, cue, i = 0, end = false) => { const w = V.ep.vo[cue].words; const x = w[i < 0 ? w.length + i : i]; return (end ? x.e : x.t) - sc.start; };
  const says = (sc, cue, tl) => { const t = tl + sc.start; return V.ep.vo[cue].words.some((w) => t >= w.t - 0.03 && t < w.e + 0.04); };
  // how open the mouth is right now for a speaking character (syllable rhythm inside each spoken word, closed between words)
  const speak = (sc, cue, tl) => { const t = tl + sc.start; for (const w of V.ep.vo[cue].words) if (t >= w.t - 0.02 && t < w.e + 0.03) return 0.35 + 0.65 * Math.abs(Math.sin((t - w.t) * Math.PI * 4.2 + 0.4)); return 0; };
  const mouthFlap = (sc, cue, tl) => (says(sc, cue, tl) ? (Math.sin((tl + sc.start) * 26) > -0.2 ? 'talk' : null) : null);

  // ── movie subtitles under the speaking character (screen space, in the black band under the panel)
  const WHO = { reactive: ['REACTIVE', RED], steady: ['UNREADABLE', WHITE], partner: ['SPARRING PARTNER', '#9a9da7'], boss: ['THE BOSS', '#9a9da7'] };
  function sub(g, sc, tl, figs, camFn) {
    const t = tl + sc.start;
    for (const d of V.ep.dialog) {
      if (d.scene !== sc.id || t < d.at || t >= d.end) continue;
      const fx = figs[d.who]; if (fx == null) continue;
      const u = t - d.at, k = d.at <= 0 ? 1 : V.clamp(u / (4 / 30)), out = V.clamp((d.end - t) / 0.1), a = Math.min(k, out);   // a line at 0 is fully there on frame 0
      // movie subtitle directly under the speaker, as the shot frames them when the line starts (fixed for the line: never smears)
      const c0 = camFn ? camFn(d.at - sc.start + 0.2) : { z: 1, x: 0, y: 0 }, z = c0.z, cy = c0.y + F + (PC - F) / z;
      const sx = V.clamp(540 + (fx - 540 - c0.x) * z, 250, 830), feet = 945 + (F - cy) * z;
      const yy = V.clamp(feet + 46, 1190, 1376);
      const [label, col] = WHO[d.who];
      g.save(); g.globalAlpha = a; g.translate(sx, yy + (1 - ease.out(k)) * 8);
      g.font = `400 62px ${V.FONT.serif}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const w = g.measureText(d.text).width, sz = w > 900 ? 62 * 900 / w : 62;
      g.font = `400 ${sz}px ${V.FONT.serif}`;
      const half = Math.min(w, 900) / 2 + 40; g.translate(V.clamp(sx, half, V.W - half) - sx, 0);   // keep the whole line in frame
      g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 18; g.fillStyle = WHITE; g.fillText(d.text, 0, 62);
      g.font = `800 22px ${V.FONT.sans}`; g.letterSpacing = '6px'; g.fillStyle = col; g.fillText(label, 3, 0);
      g.shadowBlur = 0; g.fillStyle = col; g.globalAlpha = a * 0.9; g.fillRect(-18, 12, 36, 2.5);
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

  // ─────────────────────────────── title cards (full black, deep announcer): the name slams in on the word, an anamorphic
  // streak flares across it, a light sweep runs through the letters, and the card keeps drifting toward you
  function card(g, tl, sc, cue, word, color, redact) {
    g.fillStyle = '#000'; g.fillRect(0, 0, V.W, V.H);
    const T0 = W(sc, cue, 0), K = W(sc, cue, 1), u = tl - K;
    const cy = 950, drift = 1 + 0.06 * ease.inOut(V.clamp(tl / sc.dur));
    g.save(); g.translate(540, cy); g.scale(drift, drift); g.translate(-540, -cy);
    glow(g, 540, cy, 560, color === RED ? 'rgba(229,33,43,0.12)' : 'rgba(245,185,66,0.08)');
    if (tl > T0 - 0.05) text(g, 'T H E', 540, cy - 118, 30, 'rgba(244,245,247,0.8)', { weight: 600, ls: '14px', alpha: V.clamp((tl - T0 + 0.05) / 0.15) });
    if (u > -0.04) {
      const k = ease.out(V.clamp((u + 0.04) / 0.45)), s2 = 1.14 - 0.14 * k, ls = 44 - 34 * k;
      const fs = word.length > 9 ? 118 : 138;
      g.save(); g.translate(540, cy); g.scale(s2, s2);
      g.font = `900 ${fs}px ${V.FONT.sans}`; g.letterSpacing = `${ls}px`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(word).width;
      g.globalAlpha = V.clamp((u + 0.04) / 0.08); g.shadowColor = color === RED ? 'rgba(229,33,43,0.65)' : 'rgba(255,255,255,0.4)'; g.shadowBlur = 44;
      g.fillStyle = color; g.fillText(word, ls / 2, 0); g.shadowBlur = 0;
      // light sweep through the letters
      const sw = V.clamp((u - 0.15) / 0.9);
      if (sw > 0 && sw < 1) { const x = -tw / 2 - 200 + (tw + 400) * ease.inOut(sw);   // the letters themselves, re-filled with a moving highlight
        const gr = g.createLinearGradient(x - 120, 0, x + 120, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillText(word, ls / 2, 0); }
      g.restore();
      // anamorphic streak on the slam
      const fl = Math.exp(-Math.max(0, u) / 0.22) * V.clamp((u + 0.04) / 0.06);
      if (fl > 0.01) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = fl; const sg = g.createLinearGradient(0, 0, V.W, 0);
        const c0 = color === RED ? '255,70,70' : '255,236,200'; sg.addColorStop(0, `rgba(${c0},0)`); sg.addColorStop(0.5, `rgba(${c0},0.9)`); sg.addColorStop(1, `rgba(${c0},0)`);
        g.fillStyle = sg; g.fillRect(0, cy - 3, V.W, 6); g.globalAlpha = fl * 0.5; g.fillRect(0, cy - 14, V.W, 28); g.restore(); }
      if (redact) {   // a redaction bar slides off the name, a gold edge glinting
        const r = ease.inOut(V.clamp(u / 0.6)), x0 = 540 - tw / 2 - 20, w = tw + 40, xr = x0 + w * r;
        g.fillStyle = '#0c0c0f'; g.fillRect(xr, cy - 80, x0 + w - xr, 160);
        if (r > 0 && r < 1) { g.fillStyle = GOLD; g.shadowColor = GOLD; g.shadowBlur = 30; g.fillRect(xr - 3, cy - 84, 5, 168); g.shadowBlur = 0; }
      }
      const lw = 620 * ease.out(V.clamp((u - 0.08) / 0.5));
      g.fillStyle = color; g.globalAlpha = 0.9; g.fillRect(540 - lw / 2, cy + 104, lw, 3); g.globalAlpha = 1;
    }
    g.restore();
  }
  V.actions.z_cardR = function (tl, sc) { return { figs: [], overlay(g) { card(g, tl, sc, 'A1', 'REACTIVE', RED, false); } }; };
  V.actions.z_cardU = function (tl, sc) { return { figs: [], overlay(g) { card(g, tl, sc, 'A2', 'UNREADABLE', WHITE, true); } }; };

  // ─────────────────────────────── cinematography for the story scenes
  // Shot list: [[t, {z, cx, cy, r}, move]] — at t the camera starts an eased move (move s) to frame world point (cx, cy)
  // at the panel centre with zoom z (r = roll). A slow handheld drift rides on top. Returns the player's st.cam.
  function shotAt(tl, keys) {
    let c = Object.assign({ r: 0 }, keys[0][1]);
    for (const [t, sh, mv] of keys) { if (tl < t) break; const u = ease.inOut(V.clamp((tl - t) / (mv || 0.001))); const tgt = Object.assign({ r: 0 }, sh); c = { z: V.lerp(c.z, tgt.z, u), cx: V.lerp(c.cx, tgt.cx, u), cy: V.lerp(c.cy, tgt.cy, u), r: V.lerp(c.r, tgt.r, u) }; }
    return c;
  }
  function camOf(c, tl) {
    const cx = c.cx + Math.sin(tl * 0.53) * 3, cy = c.cy + Math.sin(tl * 0.71 + 1.3) * 2.5;
    return { z: c.z, x: cx - 540, y: cy - F - (PC - F) / c.z, r: c.r + Math.sin(tl * 0.41 + 0.4) * 0.0018 };
  }
  // shallow depth of field: the background falls away as the lens gets tighter (drawn between set and figures)
  function dof(g, z) { const a = V.clamp((z - 1.05) / 0.6) * 0.42; if (a > 0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(4,4,7,${a})`; g.fillRect(0, 0, V.W, V.H); g.restore(); } }
  // context line in the top band: what the pressure is, then what it cost / won
  function slug(g, tl, items) {
    for (const [a, b, label, line, col] of items) {
      if (tl < a || tl > b) continue;
      const k = ease.out(V.clamp((tl - a) / 0.3)), o = V.clamp((b - tl) / 0.2), al = Math.min(k, o);
      g.save(); g.globalAlpha = al; g.translate(0, (1 - k) * 14);
      text(g, label, 543, 372, 21, col, { ls: '8px', weight: 800 });
      g.fillStyle = col; g.fillRect(520, 392, 46, 2.5);
      text(g, line, 540, 448, 66, WHITE, { font: V.FONT.serif, weight: 'italic 400', shadow: 'rgba(0,0,0,0.9)', blur: 18 });
      g.restore();
    }
  }
  // fighters never stand still: a light bounce on the balls of the feet, guard hands breathing with it
  function bounce(p, tl, ph = 0, amp = 2.2, hz = 1.9) {
    const s = Math.sin((tl * hz + ph) * Math.PI * 2), o = V.shift(p, 0, -amp * (0.5 + 0.5 * s));
    const h = Math.sin((tl * hz + ph + 0.2) * Math.PI * 2);
    o.hF = [o.hF[0] + h * 1.4, o.hF[1] - 0.8 * h]; o.hB = [o.hB[0] - h * 0.9, o.hB[1] + 0.6 * h];
    o.fF = [o.fF[0], o.fF[1] - Math.max(0, s) * 1.6]; o.fB = [o.fB[0], o.fB[1] - Math.max(0, -s) * 1.6];
    o.hd = [(o.hd || [0, 0])[0] + h * 0.5, (o.hd || [0, 0])[1]];
    return o;
  }
  // everyone else breathes and shifts their weight
  const alive = (p, tl, ph = 0) => { const o = V.shift(p, Math.sin(tl * 0.9 + ph) * 0.8, -1.1 * (0.5 + 0.5 * Math.sin(tl * 2.6 + ph))); o.hd = [(o.hd || [0, 0])[0] + Math.sin(tl * 0.7 + ph) * 0.5, (o.hd || [0, 0])[1]]; return o; };
  // getting hit: the head snaps away from the punch and the torso recoils, then it all comes back (k: 0..1 envelope)
  const snapK = (tl, at, d = 0.55) => { const u = tl - at; return u < 0 || u > d ? 0 : Math.sin(V.clamp(u / 0.09) * Math.PI / 2) * Math.exp(-Math.max(0, u - 0.06) * 6); };
  function snapBack(p, tl, at, amt = 1) { const k = snapK(tl, at) * amt; if (k <= 0) return p; const o = V.shift(p, -4.5 * k, 1.2 * k); const hd = p.hd || [0, 0]; o.hd = [hd[0] - 6 * k, hd[1] - 2.5 * k]; return o; }
  // walking: feet planted while in contact (phase comes from distance travelled, so nothing slides), body highest at
  // mid-stance, a slight forward lean, arms swinging against the legs, the head riding it
  function gait(base, ph, A = 9) {
    const sn = Math.sin(ph), cs = Math.cos(ph);
    const p = V.shift(base, 1.6, -1.6 * (1 - Math.abs(sn)) + 0.5);
    p.fF = [base.fF[0] + A * sn, -5 - 5 * Math.max(0, cs)]; p.fB = [base.fB[0] - A * sn, -5 - 5 * Math.max(0, -cs)];
    p.hF = [base.hF[0] + 1.6 - 8 * sn, base.hF[1] - 1.5 * Math.abs(sn)]; p.hB = [base.hB[0] + 1.6 + 8 * sn, base.hB[1] - 1.5 * Math.abs(sn)];
    p.hd = [(base.hd || [0, 0])[0] + 0.6, (base.hd || [0, 0])[1] + 0.6 * Math.abs(sn)];
    return p;
  }
  const ramp = (u, a) => (u <= 0 ? 0 : u < a ? (u * u) / (2 * a) : u - a / 2);   // distance under a smooth start, unit speed
  // slow motion: inside [a, b] the choreography runs at k speed; afterwards it carries on (late by what it lost)
  const slowmo = (T, a, b, k) => (T < a ? T : T < b ? a + (T - a) * k : a + (b - a) * k + (T - b));
  // the emotional grade of an outcome, over the picture only: 'cold' drains the colour and cools it (a loss),
  // 'warm' lifts it toward gold (control). Drawn under the text.
  function mood(g, kind, a) {
    if (a <= 0) return;
    g.save(); g.beginPath(); g.rect(0, 540, V.W, 810); g.clip();
    if (kind === 'cold') { g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.8 * a; g.fillStyle = '#808080'; g.fillRect(0, 0, V.W, V.H);
      g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.4 * a; g.fillStyle = '#56667c'; g.fillRect(0, 0, V.W, V.H); }
    else { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.5 * a; g.fillStyle = '#f5b942'; g.fillRect(0, 0, V.W, V.H);
      g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.07 * a; g.fillStyle = '#ffcf80'; g.fillRect(0, 0, V.W, V.H); }
    g.restore();
  }
  // foreground plates (blurred once, cached): out-of-focus crowd heads + a ring post / a chair back and a glass reflection
  function fgPlate(key, draw, blur) {
    if (CACHE[key]) return CACHE[key];
    const c = V.makeCanvas(1400, 900), x = c.getContext('2d'), t = V.makeCanvas(1400, 900), y = t.getContext('2d');
    draw(y); x.filter = `blur(${blur}px)`; x.drawImage(t, 0, 0); return (CACHE[key] = c);
  }
  const ringFG = () => fgPlate('ringFG', (y) => { y.fillStyle = '#020203'; for (let i = 0; i < 9; i++) { const x = 60 + i * 160 + (i % 2) * 40; y.beginPath(); y.arc(x, 700 + (i % 3) * 30, 95, 0, 6.283); y.fill(); y.fillRect(x - 120, 760 + (i % 3) * 30, 240, 300); }
    y.fillStyle = '#1a0608'; y.fillRect(1260, 0, 70, 900); y.fillStyle = '#8a1018'; for (const yy of [240, 420, 600]) y.fillRect(1180, yy, 220, 14); }, 14);
  const officeFG = () => fgPlate('officeFG', (y) => { y.fillStyle = '#020203'; y.beginPath(); y.ellipse(1180, 820, 230, 300, 0, 0, 6.283); y.fill(); y.fillRect(1000, 760, 420, 200);
    y.fillStyle = 'rgba(160,190,255,0.10)'; y.beginPath(); y.moveTo(120, 0); y.lineTo(260, 0); y.lineTo(-60, 900); y.lineTo(-200, 900); y.closePath(); y.fill(); }, 16);
  function drawFG(g, plate, cam) {   // screen-space, parallax 1.6× the camera move, a touch larger when the lens is tight
    const z = 1 + (cam.z - 1) * 0.5, px = -cam.x * 0.6;
    g.save(); g.translate(540 + px, 1330); g.scale(z, z); g.drawImage(plate, -700, -900 + 260); g.restore();
  }

  // ── SET: boxing gym (ropes, haze in beams, a dark crowd)
  function gym(g, tl, cool = 0) {
    bg(g, '#0c0a0e', '#140f14', '#070507'); floor(g, '#1c1a20', '#060508', 'rgba(255,255,255,0.12)');
    g.drawImage(bokeh('gym', 1300, 300, 60, ['rgba(255,220,170,A)', 'rgba(255,255,255,A)'], 4, 14, 33), -110, 640);
    for (let i = 0; i < 12; i++) { const x = -40 + i * 100; g.fillStyle = '#0a090c'; g.beginPath(); g.arc(x, 1060 + Math.sin(tl * 2 + i) * 3, 34, 0, 6.283); g.fill(); g.fillRect(x - 40, 1080, 80, 140); }
    beam(g, 380, tl, '255,236,214', 0.13, 220); beam(g, 700, tl + 3, '255,236,214', 0.13, 220);
    g.strokeStyle = RED; g.lineWidth = 7; for (const y of [F - 330, F - 230, F - 130]) { g.beginPath(); g.moveTo(-400, y); g.lineTo(1500, y); g.stroke(); }
    if (cool > 0) { g.fillStyle = `rgba(40,80,140,${0.22 * cool})`; g.fillRect(-500, 300, 2100, 1600); }
  }
  const RING = { wide: { z: 0.98, cx: 550, cy: F - 300 }, partner: { z: 1.34, cx: 700, cy: F - 400 }, me: { z: 1.34, cx: 410, cy: F - 400 } };

  // ─────────────────────────────── 3 · REACTIVE · the ring: jab → "Too slow." → "Come on!" → charges wild → eats the counter → knocked down
  V.actions.z_ringR = function (T, sc) {
    const JAB = sc.jab, S = W(sc, 'S1a', 0), SE = W(sc, 'S1a', -1, true), ROAR = W(sc, 'R1', 0), CHARGE = ROAR + 0.25, HIT = W(sc, 'R1', 1, true) + 0.3, DOWN = HIT + 0.3;
    const tl = slowmo(T, HIT - 0.04, HIT + 0.3, 0.32);   // the counter lands in slow motion
    const KEYS = [[0, { z: 0.96, cx: 550, cy: F - 300 }], [0, { z: 1.04, cx: 550, cy: F - 310 }, S - 0.3], [S - 0.45, RING.partner, 0.5], [SE + 0.0, Object.assign({ r: -0.02 }, RING.me), 0.5],
      [CHARGE - 0.15, { z: 1.0, cx: 560, cy: F - 300 }, 0.4], [HIT + 0.35, { z: 1.12, cx: 430, cy: F - 260 }, 0.7], [HIT + 1.0, { z: 1.48, cx: 360, cy: F - 320 }, 1.8]];   // then hold on him, down
    const shot = shotAt(T, KEYS);
    const cam = camOf(shot, T); cam.z *= punch(T, HIT, 0.035, 0.35);
    // distances are real: the partner steps into range so the jab lands on his face; his head snaps back. The charge
    // stops where the partner's counter meets his chin.
    const RX = 400, PX = 690, CONTACT = 505;
    const cx = tl < CHARGE ? RX + Math.sin(tl * 2.2) * 8 - 22 * snapK(tl, JAB) : tl < HIT ? V.lerp(RX, CONTACT, ease.in(seg(tl, CHARGE, HIT - 0.04))) : kf(tl, [[HIT, CONTACT], [HIT + 0.55, 392], [99, 392]], ease.out);
    const rBase = tl < ROAR ? poseAt(tl, [[0, bounce(PO.guard, tl)], [JAB + 0.12, V.shift(PO.guard, -2, 1)], [JAB + 0.5, bounce(PO.guard, tl)], [ROAR - 0.15, bounce(V.shift(PO.guard, 0, -2), tl, 0, 3.5, 3.2)]])
      : tl < CHARGE ? poseAt(tl, [[ROAR, PO.guard], [ROAR + 0.15, PO.shout]]) : tl < HIT ? poseAt(tl, [[CHARGE, PO.shout], [CHARGE + 0.14, PO.wild], [CHARGE + 0.34, PO.wild2], [CHARGE + 0.54, PO.wild], [HIT, PO.wild2]])
      : poseAt(tl, [[HIT, PO.stumble], [DOWN - 0.05, PO.stumble], [DOWN + 0.25, PO.kneel], [99, alive(PO.kneel, tl)]]);
    const r = ME('reactive', { x: cx, beam: 0, pose: snapBack(snapBack(rBase, tl, JAB, 1), tl, HIT, 1.5),
      expr: tl < JAB ? 'focus' : tl < JAB + 0.35 ? 'shock' : tl < ROAR ? 'angry' : tl < HIT ? 'shout' : tl < DOWN + 0.7 ? 'dizzy' : 'shame', mouth: tl < HIT ? Math.max(0.5, speak(sc, 'R1', T)) : 1 });
    const ox = kf(tl, [[0, PX + 10], [JAB - 0.24, PX], [JAB - 0.03, 612], [JAB + 0.12, 612], [JAB + 0.45, PX], [CHARGE, PX], [HIT - 0.3, PX + 14], [HIT, 700], [HIT + 0.5, 700], [DOWN + 0.4, 716], [99, 716]], ease.inOut)
      + (tl < JAB - 0.24 ? -Math.sin(tl * 2.2) * 10 : 0);
    const o = ME('other', { x: ox, face: -1, beam: 0,
      pose: tl < JAB - 0.24 ? bounce(PO.guard, tl, 0.5)
        : tl < JAB + 0.5 ? poseAt(tl, [[JAB - 0.24, bounce(PO.guard, tl, 0.5)], [JAB - 0.09, V.shift(PO.guard, -1.5, 0.5)], [JAB - 0.02, PO.jab], [JAB + 0.06, PO.jab], [JAB + 0.26, PO.guard], [JAB + 0.5, bounce(PO.guard, tl, 0.5)]])
        : tl < CHARGE ? poseAt(tl, [[JAB + 0.5, bounce(PO.guard, tl, 0.5)], [S - 0.1, PO.wave], [SE + 0.15, bounce(PO.wave, tl, 0.5, 1.2)], [CHARGE - 0.05, bounce(PO.guard, tl, 0.5)]])
        : tl < HIT - 0.1 ? poseAt(tl, [[CHARGE, PO.guard], [HIT - 0.35, PO.slip], [HIT - 0.1, V.shift(PO.slip, -1, 0)]])
        : poseAt(tl, [[HIT - 0.1, V.shift(PO.slip, -1, 0)], [HIT - 0.02, PO.cross2], [HIT + 0.07, PO.cross2], [HIT + 0.32, PO.guard], [DOWN + 0.25, PO.guard], [DOWN + 0.7, alive(PO.stand, tl, 1)], [99, alive(PO.stand, tl, 1)]]),
      expr: 'sneer', speak: speak(sc, 'S1a', T) });
    return {
      figs: [o, r], shake: (T > JAB && T < JAB + 0.08 ? 4 : 0) + (T > HIT && T < HIT + 0.2 ? 12 : 0), cam,
      back(g) { gym(g, tl); }, mid(g) { dof(g, shot.z); },
      front(g) { impactAt(g, r, tl, HIT); if (tl > JAB - 0.02 && tl < JAB + 0.2) { const h = V.figPoint(r, 'H'); g.save(); g.translate(h[0], h[1]); g.scale(0.4, 0.4); V.impact(g, 0, 0, (tl - JAB) / 0.2); g.restore(); } },
      fg(g) { drawFG(g, ringFG(), cam); },
      overlay(g) { mood(g, 'cold', ease.inOut(seg(T, HIT + 0.45, HIT + 1.4))); flash(g, T, HIT, '255,255,255', 0.25); slug(g, T, [[0.05, HIT + 0.05, 'THE PRESSURE', 'A hit. Then the taunt.', RED], [HIT + 0.35, 99, 'THE RESULT', 'Knocked down.', RED]]);
        sub(g, sc, T, { reactive: 400, partner: 690 }, (t) => camOf(shotAt(t, KEYS), t)); },
    };
  };

  // ── SET: glass conference room at night (city through the glass, a wall screen, a desk with the laptop)
  const SCR = { x0: 90, x1: 450, y0: 700, y1: 1000 };
  function office(g, tl, screenOn, plan = 0) {
    bg(g, '#070a12', '#0c1120', '#06070c'); floor(g, '#10131c', '#030305', 'rgba(170,190,255,0.12)');
    g.save(); g.beginPath(); g.rect(-260, 600, 1600, 460); g.clip(); g.fillStyle = lin(g, 0, 600, 0, 1060, ['#08122a', '#132042']); g.fillRect(-260, 600, 1600, 460);
    g.drawImage(bokeh('city', 1700, 460, 150, ['rgba(255,190,110,A)', 'rgba(150,200,255,A)', 'rgba(255,255,255,A)'], 4, 18, 61), -310 - tl * 6, 600); g.restore();
    g.fillStyle = '#0b0d14'; for (const x of [-60, 270, 600, 930, 1260]) g.fillRect(x - 6, 590, 12, 480);
    g.fillStyle = '#0d0f16'; g.fillRect(-500, 1060, 2100, F - 1060);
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
    const ang = -0.05 - 1.75 * lid;
    g.save(); g.translate(x - 54, top - 14); g.rotate(ang); g.fillStyle = '#2b2d36'; V.roundRect(g, 0, -6, 108, 10, 3); g.fill(); g.stroke();
    if (on > 0 && lid > 0.3) { g.globalAlpha = on; g.fillStyle = '#bcd4ff'; g.fillRect(6, 2, 96, 4); }
    g.restore();
    if (on > 0 && lid > 0.3) glow(g, x - 20, top - 70, 120, `rgba(160,195,255,${0.25 * on})`);
    g.restore();
  }
  const tie = (g, G) => { const n = G.neck; g.fillStyle = '#7a1018'; g.strokeStyle = '#16171c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(n[0] + 1, n[1] + 1); g.lineTo(n[0] + 3.5, n[1] + 6); g.lineTo(n[0] + 2, n[1] + 20); g.lineTo(n[0] - 1, n[1] + 6); g.closePath(); g.fill(); g.stroke(); };
  const BOSSX = 880, ME_X = 520, DESK = 700;
  const OFF = { wide: { z: 0.95, cx: 500, cy: F - 330 }, screen: { z: 1.3, cx: 330, cy: 870 }, boss: { z: 1.32, cx: 830, cy: F - 410 }, me: { z: 1.32, cx: 560, cy: F - 410 } };
  const dying = (tl, DIE) => (tl < DIE ? 1 : tl < DIE + 0.3 ? (Math.floor(tl * 40) % 3 ? 0.55 - (tl - DIE) : 0.1) : 0);

  // ─────────────────────────────── 4 · REACTIVE · the office: the screen dies → "They're waiting." → "Are you serious?!" → slam → the boss walks out
  V.actions.z_officeR = function (tl, sc) {
    const DIE = sc.die, B = W(sc, 'B1a', 0), ARE = W(sc, 'R2', 0), SLAM = W(sc, 'R2', 2) + 0.02, TURN = SLAM + 0.45;
    const KEYS = [[0, { z: 0.92, cx: 500, cy: F - 330 }], [0, OFF.wide, DIE], [DIE - 0.02, { z: 1.06, cx: 430, cy: F - 360 }, 0.4], [B - 0.4, OFF.boss, 0.5], [ARE - 0.35, Object.assign({ r: 0.02 }, OFF.me), 0.5],
      [SLAM + 0.25, { z: 1.0, cx: 620, cy: F - 330 }, 0.6], [TURN + 1.0, { z: 1.42, cx: 548, cy: F - 410 }, 1.8]];   // the room empties; hold on him
    const shot = shotAt(tl, KEYS);
    const cam = camOf(shot, tl); cam.z *= punch(tl, SLAM, 0.025, 0.3);
    const on = dying(tl, DIE);
    const r = ME('reactive', { x: ME_X + 30 * ease.inOut(seg(tl, ARE, SLAM)), beam: 0.5, face: tl < DIE + 0.15 ? -1 : 1,
      pose: tl < DIE ? alive(V.set(PO.point, 'hF', [40, -96 + 5 * Math.sin(tl * 4)]), tl) : tl < ARE ? poseAt(tl, [[DIE + 0.05, PO.flinch], [DIE + 0.45, alive(PO.stand, tl)], [ARE - 0.1, alive(V.set(PO.stand, 'hd', [1, -1]), tl)]])
        : poseAt(tl, [[ARE, PO.handsUp], [SLAM - 0.18, PO.hammerUp], [SLAM, PO.hammerDown], [TURN + 0.25, PO.hammerDown], [TURN + 0.6, PO.facepalm], [99, alive(PO.facepalm, tl)]]),
      expr: tl < DIE ? 'neutral' : tl < DIE + 0.5 ? 'shock' : tl < W(sc, 'B1a', 5) ? 'nervous' : tl < ARE ? 'fear' : tl < TURN + 0.3 ? 'shout' : 'tearful', mouth: speak(sc, 'R2', tl) });
    // the boss: arms folded, a disappointed head turn away, then he turns and walks out — even, unhurried steps
    const bd = 250 * ramp(tl - TURN - 0.22, 0.3);
    const b = ME('other', { x: BOSSX + bd, face: tl < TURN + 0.12 ? -1 : 1, beam: 0.35, drawHeld: tie,
      pose: tl < TURN ? alive(says(sc, 'B1a', tl) ? V.set(PO.cross, 'hd', [0, 1]) : PO.cross, tl, 2)
        : tl < TURN + 0.22 ? poseAt(tl, [[TURN, V.set(PO.cross, 'hd', [-1.5, 1])], [TURN + 0.12, V.set(PO.stand, 'hd', [1, 0.5])], [TURN + 0.22, gait(PO.stand, 0, 9)]])
        : gait(PO.stand, bd / (4.3 * 9), 9), expr: tl > ARE ? 'angry' : tl > DIE + 0.2 ? 'focus' : 'neutral', speak: speak(sc, 'B1a', tl) });
    return {
      figs: [b, r], shake: tl > SLAM && tl < SLAM + 0.14 ? 8 : 0, cam,
      back(g) { office(g, tl, on); }, mid(g) { dof(g, shot.z); deskLaptop(g, DESK, tl < SLAM - 0.04 ? 1 : 0, on); },
      fg(g) { drawFG(g, officeFG(), cam); },
      overlay(g) { mood(g, 'cold', ease.inOut(seg(tl, TURN + 0.4, TURN + 1.3))); slug(g, tl, [[0.08, TURN + 0.1, 'THE PRESSURE', 'The screen dies mid-pitch.', RED], [TURN + 0.35, 99, 'THE RESULT', 'He loses the room.', RED]]);
        sub(g, sc, tl, { reactive: 525, boss: 870 }, (t) => camOf(shotAt(t, KEYS), t)); },
    };
  };

  // ─────────────────────────────── 5 · UNREADABLE · the same ring: "Too slow." → he breathes out (time slows, the lens closes in) → "Then move." slip + one clean counter
  V.actions.z_ringU = function (T, sc) {
    const JAB = sc.jab, S = W(sc, 'S1b', 0), SE = W(sc, 'S1b', -1, true), BR = W(sc, 'U2', 0), FE = W(sc, 'U2', 1, true), THEN = W(sc, 'U2', 2), MOVE = W(sc, 'U2', 3), HIT = MOVE + 0.06;
    const tl = slowmo(T, HIT - 0.02, HIT + 0.3, 0.32);   // the clean shot, in slow motion
    const slow = V.clamp(seg(T, BR - 0.1, BR + 0.25)) * (1 - seg(T, HIT - 0.05, HIT + 0.05));
    const KEYS = [[0, { z: 0.96, cx: 540, cy: F - 300 }], [0, { z: 1.04, cx: 540, cy: F - 310 }, S - 0.3], [S - 0.45, Object.assign({}, RING.partner, { cx: 670 }), 0.5],
      [BR - 0.3, { z: 1.5, cx: 390, cy: F - 440 }, 1.0], [THEN - 0.12, { z: 1.12, cx: 530, cy: F - 320 }, 0.32], [HIT + 0.35, { z: 1.08, cx: 480, cy: F - 300 }, 0.7], [HIT + 1.0, { z: 1.45, cx: 430, cy: F - 440 }, 1.8]];   // then his face: nothing to prove
    const shot = shotAt(T, KEYS);
    const cam = camOf(shot, T); cam.z *= punch(T, HIT, 0.035, 0.35);
    // he settles instead of tensing: shoulders drop and the chin lowers on the exhale, a slow sway, then the slip carries
    // straight into the counter with follow-through, and he comes back to a loose, unbothered stance
    const ex = Math.sin(V.clamp(seg(tl, BR, FE + 0.3)) * Math.PI), sway = Math.sin(tl * 1.4) * 0.9;
    const breathing = () => { const p = V.shift(PO.guard, -1.2 * ex + sway, 2.4 * ex); p.hd = [0.8 * ex, 1.8 * ex]; p.hF = [p.hF[0] + sway * 0.6, p.hF[1] + 2.2 * ex]; p.hB = [p.hB[0] + sway * 0.4, p.hB[1] + 2.6 * ex]; return p; };
    const SX = 400;
    const stx = tl < THEN ? SX + (tl < BR ? Math.sin(tl * 1.9 + 1) * 8 : sway * 2) - 8 * snapK(tl, JAB) : kf(tl, [[THEN, SX], [MOVE - 0.02, SX + 6], [HIT, SX + 26], [HIT + 0.35, SX + 26], [HIT + 1.0, SX + 12], [99, SX + 12]], ease.inOut);
    const st = ME('steady', { x: stx, beam: 0,
      pose: snapBack(tl < BR - 0.15 ? bounce(PO.guard, tl, 0.3, 1.7, 1.5) : tl < THEN ? poseAt(tl, [[BR - 0.15, bounce(PO.guard, tl, 0.3, 1.7, 1.5)], [BR + 0.2, breathing()], [99, breathing()]])
        : poseAt(tl, [[THEN, breathing()], [THEN + 0.18, PO.slip], [MOVE - 0.05, V.shift(PO.slip, 2, 0)], [HIT - 0.02, PO.cross2], [HIT + 0.08, V.shift(PO.cross2, 2.5, -1)],
          [HIT + 0.5, PO.guard], [HIT + 0.9, V.shift(PO.guard, 0, 1.5)], [HIT + 1.35, alive(PO.stand, tl)], [99, alive(PO.stand, tl)]]), tl, JAB, 0.35),
      expr: T > HIT + 0.9 ? 'assured' : T > THEN ? 'focus' : T > BR - 0.2 ? 'resolve' : T > S + 0.15 ? 'knowing' : 'neutral', speak: speak(sc, 'U2', T) });
    const PX = 690;
    const ox = kf(tl, [[0, PX + 10], [JAB - 0.24, PX], [JAB - 0.03, 676], [JAB + 0.12, 676], [JAB + 0.45, PX], [FE - 0.1, PX], [THEN + 0.24, 636], [HIT, 640], [HIT + 0.6, 830], [99, 830]], ease.inOut)
      + (tl < JAB - 0.24 ? -Math.sin(tl * 2.2) * 10 : 0);
    const o = ME('other', { x: ox, face: -1, beam: 0,
      pose: snapBack(tl < JAB - 0.24 ? bounce(PO.guard, tl, 0.5)
        : tl < JAB + 0.5 ? poseAt(tl, [[JAB - 0.24, bounce(PO.guard, tl, 0.5)], [JAB - 0.09, V.shift(PO.guard, -1.5, 0.5)], [JAB - 0.02, PO.jab], [JAB + 0.06, PO.jab], [JAB + 0.26, PO.guard], [JAB + 0.5, bounce(PO.guard, tl, 0.5)]])
        : tl < BR ? poseAt(tl, [[JAB + 0.5, bounce(PO.guard, tl, 0.5)], [S - 0.1, PO.wave], [SE + 0.15, bounce(PO.wave, tl, 0.5, 1.2)], [BR - 0.05, PO.guard]])
        : tl < HIT ? poseAt(tl, [[FE - 0.1, PO.guard], [FE + 0.1, V.shift(PO.guard, -1.5, 0.5)], [THEN + 0.24, PO.lunge], [HIT, PO.lunge]])
        : poseAt(tl, [[HIT, PO.stumble], [HIT + 0.5, PO.stumble], [HIT + 0.85, PO.kneel], [99, alive(PO.kneel, tl)]]), tl, HIT, 1.6),
      expr: tl < HIT ? 'sneer' : 'dizzy', speak: tl < HIT ? speak(sc, 'S1b', T) : 0 });
    return {
      figs: [o, st], shake: (T > JAB && T < JAB + 0.06 ? 3 : 0) + (T > HIT && T < HIT + 0.18 ? 11 : 0), cam,
      back(g) { gym(g, tl + 2, slow); }, mid(g) { dof(g, shot.z); },
      front(g) {
        const bu = seg(T, BR, BR + 0.9);   // the breath out: a slow, cool plume
        if (bu > 0 && bu < 1) { const h = V.figPoint(st, 'H'); g.save(); g.globalCompositeOperation = 'screen';
          for (let i = 0; i < 6; i++) { const k = V.clamp(bu * 1.4 - i * 0.08); if (k <= 0) continue; glow(g, h[0] + 40 + k * 150 + i * 6, h[1] + 30 - k * 30 + Math.sin(i * 2 + tl * 3) * 8, 22 + k * 60, `rgba(215,232,255,${0.42 * (1 - k)})`); }
          g.restore(); }
        impactAt(g, o, tl, HIT);
      },
      fg(g) { drawFG(g, ringFG(), cam); },
      overlay(g) {
        mood(g, 'warm', ease.inOut(seg(T, HIT + 0.45, HIT + 1.4)));
        if (slow > 0) { g.save(); g.globalAlpha = 0.5 * slow; g.fillStyle = lin(g, 0, 0, 0, V.H, ['rgba(0,10,30,0.6)', 'rgba(0,0,0,0)', 'rgba(0,10,30,0.6)']); g.fillRect(0, 0, V.W, V.H); g.restore(); }
        flash(g, T, HIT, '255,255,255', 0.28);
        slug(g, T, [[0.05, HIT + 0.05, 'THE PRESSURE', 'Same hit. Same taunt.', WHITE], [HIT + 0.35, 99, 'THE RESULT', 'One clean shot.', GOLD]]);
        sub(g, sc, T, { steady: 400, partner: 690 }, (t) => camOf(shotAt(t, KEYS), t));
      },
    };
  };

  // ─────────────────────────────── 6 · UNREADABLE · the same office: the screen dies → "They're waiting." → "Even better." lid closes → "Let me show you." draws the plan → the boss nods
  V.actions.z_officeU = function (tl, sc) {
    const DIE = sc.die, B = W(sc, 'B1b', 0), EVEN = W(sc, 'U1', 0), LET = W(sc, 'U1', 2), SHOW = W(sc, 'U1', 4), NOD = SHOW + 0.35;
    const KEYS = [[0, { z: 0.92, cx: 500, cy: F - 330 }], [0, OFF.wide, DIE], [DIE - 0.02, { z: 1.06, cx: 430, cy: F - 360 }, 0.4], [B - 0.4, OFF.boss, 0.5], [EVEN - 0.4, { z: 1.28, cx: 600, cy: F - 400 }, 0.5],
      [LET - 0.1, { z: 1.0, cx: 470, cy: F - 340 }, 0.7], [NOD + 0.2, { z: 1.36, cx: 450, cy: F - 410 }, 1.8]];   // the plan behind him, the boss in, hold
    const shot = shotAt(tl, KEYS);
    const cam = camOf(shot, tl);
    const on = dying(tl, DIE);
    const lid = 1 - ease.inOut(seg(tl, EVEN + 0.05, EVEN + 0.55));
    const draw = ease.inOut(seg(tl, LET + 0.2, sc.dur - 0.3));
    const walk = seg(tl, EVEN + 0.6, LET + 0.25);
    // presenting → the screen dies → he takes it in (head tilt, a breath) → leans and closes the lid on "Even better."
    // → straightens, walks to the dead screen → draws, with his weight and his free hand alive the whole time
    const lean = V.set(V.shift(PO.stand, 5, 4), 'hF', [44, -60]);
    const st = ME('steady', { x: V.lerp(ME_X, 470, ease.inOut(walk)), beam: 0.5,
      face: tl < DIE + 0.45 ? -1 : tl < EVEN + 0.62 ? 1 : -1,
      pose: tl < DIE ? alive(V.set(V.shift(PO.point, -1.5, 0), 'hF', [40 + 3 * Math.sin(tl * 2.3), -96 + 5 * Math.sin(tl * 3.1)]), tl)
        : tl < EVEN ? poseAt(tl, [[DIE + 0.05, V.set(PO.point, 'hF', [36, -90])], [DIE + 0.45, alive(V.set(PO.stand, 'hd', [-1, 1]), tl)], [B, alive(V.set(PO.stand, 'hd', [1, 0.5]), tl)], [EVEN - 0.15, alive(V.set(PO.stand, 'hd', [1, 1]), tl)]])
        : tl < EVEN + 0.62 ? poseAt(tl, [[EVEN, V.set(V.shift(PO.stand, 2, 1), 'hF', [36, -66])], [EVEN + 0.22, lean], [EVEN + 0.5, lean], [EVEN + 0.62, alive(PO.stand, tl)]])
        : walk < 1 ? gait(PO.stand, (ME_X - V.lerp(ME_X, 470, ease.inOut(walk))) / (4.3 * 6), 6)
        : poseAt(tl, [[LET + 0.25, alive(V.set(PO.point, 'hF', [40, -96]), tl)], [LET + 0.6, alive(V.set(PO.point, 'hF', [44 + 3 * Math.sin(draw * 11), -86 + 8 * Math.sin(draw * 8)]), tl)], [9, alive(V.set(PO.point, 'hF', [42, -82]), tl)]]),
      expr: tl > NOD + 0.1 ? 'assured' : tl > W(sc, 'U1', -1, true) + 0.1 ? 'focus' : tl > LET - 0.1 ? 'assured' : tl > EVEN - 0.3 ? 'knowing' : tl > B ? 'resolve' : 'neutral', speak: speak(sc, 'U1', tl),
      headTilt: tl > DIE + 0.3 && tl < EVEN ? 0.07 : 0 });
    const nod = tl > NOD ? Math.sin(seg(tl, NOD, NOD + 0.6) * Math.PI * 2) * 2.5 : 0;
    const b = ME('other', { x: BOSSX, face: -1, beam: 0.35, drawHeld: tie,
      pose: tl < NOD - 0.25 ? alive(says(sc, 'B1b', tl) ? V.set(PO.cross, 'hd', [0, 1]) : PO.cross, tl, 2) : poseAt(tl, [[NOD - 0.25, PO.cross], [NOD + 0.1, V.set(PO.stand, 'hd', [0, nod])], [99, V.set(alive(PO.stand, tl, 2), 'hd', [0, nod])]]),
      expr: tl > NOD ? 'smile' : tl > DIE + 0.2 ? 'focus' : 'neutral', speak: speak(sc, 'B1b', tl) });
    return {
      figs: [b, st], cam,
      back(g) { office(g, tl, on, draw); }, mid(g) { dof(g, shot.z); deskLaptop(g, DESK, lid, on); },
      fg(g) { drawFG(g, officeFG(), cam); },
      overlay(g) { mood(g, 'warm', ease.inOut(seg(tl, NOD, NOD + 0.9))); slug(g, tl, [[0.08, NOD - 0.05, 'THE PRESSURE', 'Same dead screen.', WHITE], [NOD + 0.15, 99, 'THE RESULT', 'He owns the room.', GOLD]]);
        sub(g, sc, tl, { steady: 520, boss: 870 }, (t) => camOf(shotAt(t, KEYS), t)); },
    };
  };

  // ─────────────────────────────── 7 · "The panic isn't the problem. Obeying it is." — the alarm spins behind him; he doesn't move. On "Obeying" it cuts.
  V.actions.z_panic = function (tl, sc) {
    // the verdict. He arrives head down, arms folded; lifts his eyes to the lens on "panic"; a slow head shake through
    // "isn't the problem"; then steps in on "Obeying" with one hard, measured chop — the alarm dies with it; he settles, folds his arms.
    const T0 = W(sc, 'N3', 0), PAN = W(sc, 'N3', 1), ISN = W(sc, 'N3', 2), PROB = W(sc, 'N3', 4), OB = W(sc, 'N3', 6), IS = W(sc, 'N3', -1, true);   // "…the problem. But obeying it is."
    const alarm = 1 - ease.out(seg(tl, OB - 0.02, OB + 0.12));
    const step = ease.inOut(seg(tl, OB - 0.2, OB + 0.25));
    const shake = tl > ISN && tl < PROB + 0.35 ? 0.16 * Math.sin(seg(tl, ISN, PROB + 0.35) * Math.PI * 2) * Math.sin(seg(tl, ISN, PROB + 0.35) * Math.PI) : 0;
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'fold'], [ISN - 0.1, 'lowPalm'], [OB - 0.14, 'chop'], [IS + 0.45, 'fold']]),
      look: tl < PAN - 0.1 ? [0, 0.75] : [0, 0], browUp: tl > PAN && tl < PAN + 0.6 ? 1 : 0, yaw: shake,
      firm: tl > PAN - 0.1, calm: true, narrow: tl > OB ? 0.42 : tl > PAN ? 0.15 : 0.3, smile: false, smirk: tl > IS + 0.5 ? 0.3 : 0,
      nod: tl < PAN - 0.1 ? 2.2 : V.narratorLife(tl + sc.start).nod, s: V.lerp(1.1, 1.2, step), y: F + 6 * step });
    return {
      figs: [n], cam: { z: punch(tl, OB, 0.03, 0.4) * (1 + 0.05 * ease.inOut(seg(tl, 0, OB + 0.5))) },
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

  // ─────────────────────────────── 7a · "Pressure will find you. Everywhere." — three windows light up behind him, one per beat
  // (the ring, the office, a phone in a dark bedroom); on "Everywhere." they all burn red and his hands open.
  function vignette(g, x0, y0, w, h, k, kind, hot, tl) {
    if (k <= 0) return;
    g.save(); g.globalAlpha = k; g.beginPath(); V.roundRect(g, x0, y0, w, h, 10); g.clip();
    g.fillStyle = kind === 'ring' ? '#140a0c' : kind === 'office' ? '#0a1020' : '#0b0b12'; g.fillRect(x0, y0, w, h);
    const cx = x0 + w / 2, fy = y0 + h - 40;
    const sil = (x, y, s, cap) => { g.fillStyle = '#050507'; g.beginPath(); g.arc(x, y - 120 * s, 26 * s, 0, 6.283); g.fill(); V.roundRect(g, x - 22 * s, y - 96 * s, 44 * s, 96 * s, 14 * s); g.fill(); if (cap) { g.fillStyle = '#b01a22'; g.beginPath(); g.arc(x, y - 128 * s, 26 * s, Math.PI, 0); g.fill(); } };
    if (kind === 'ring') { g.strokeStyle = 'rgba(229,33,43,0.7)'; g.lineWidth = 4; for (const yy of [fy - 150, fy - 100, fy - 50]) { g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + w, yy); g.stroke(); } glow(g, cx, y0 + 40, 160, 'rgba(255,230,200,0.25)'); sil(cx - 45, fy, 1, true); sil(cx + 55, fy, 1, false); }
    if (kind === 'office') { g.fillStyle = 'rgba(160,190,255,0.25)'; g.fillRect(x0 + 24, y0 + 60, w - 48, 110); g.fillStyle = '#1a1e2a'; g.fillRect(x0 + 20, fy - 80, w - 40, 10); sil(cx - 30, fy, 1, true); sil(cx + 60, fy, 1.05, false); }
    if (kind === 'home') { g.fillStyle = 'rgba(40,60,110,0.5)'; g.fillRect(x0 + 30, y0 + 50, w - 60, 140); g.fillStyle = '#121420'; g.fillRect(x0 + 10, fy - 50, w - 20, 50); sil(cx, fy - 30, 0.9, true); glow(g, cx + 22, fy - 140, 60, 'rgba(160,200,255,0.6)'); }
    if (hot > 0) { g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(229,33,43,${0.35 * hot})`; g.fillRect(x0, y0, w, h); }
    g.restore();
    g.save(); g.globalAlpha = k; g.strokeStyle = hot > 0 ? `rgba(255,80,80,${0.5 + 0.5 * hot})` : 'rgba(220,224,235,0.45)'; g.lineWidth = 3; V.roundRect(g, x0, y0, w, h, 10); g.stroke(); g.restore();
  }
  V.actions.z_everywhere = function (tl, sc) {
    const P = W(sc, 'C1', 0), FI = W(sc, 'C1', 2), YO = W(sc, 'C1', 3), EV = W(sc, 'C1', 4);
    const hot = ease.out(seg(tl, EV - 0.04, EV + 0.25));
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'hips'], [P - 0.1, 'explain'], [EV - 0.12, 'palms']]), firm: true, calm: true, narrow: tl > EV ? 0.3 : 0.15,
      browUp: tl > EV && tl < EV + 0.7 ? 1 : 0, smile: false, s: 1.08 });
    return {
      figs: [n], cam: { z: 1 + 0.05 * ease.inOut(seg(tl, EV - 0.1, EV + 0.6)) },
      back(g) {
        bg(g, '#08070a', '#0e0c12', '#060507'); floor(g, '#0e0c10', '#030203');
        vignette(g, 52, 640, 250, 470, ease.out(seg(tl, P - 0.05, P + 0.25)), 'ring', hot, tl);
        vignette(g, 778, 640, 250, 470, ease.out(seg(tl, FI - 0.05, FI + 0.25)), 'office', hot, tl);
        vignette(g, 395, 600, 290, 300, ease.out(seg(tl, YO - 0.05, YO + 0.25)), 'home', hot, tl);
        glow(g, 540, 900, 600, `rgba(229,33,43,${0.12 * hot})`);
        beam(g, 540, tl, '255,236,220', 0.12);
      },
    };
  };

  // ─────────────────────────────── 7c · "That's decided in the hours no one sees." — an empty gym before sunrise: one bulb, the bag,
  // the Unreadable training alone. Nobody watching. (The narrator is only a voice here.)
  V.actions.z_hours = function (tl, sc) {
    const HITS = [0.42, 0.62, 1.32, 1.5, 2.3];
    const last = HITS.filter((h) => tl >= h).pop(), sinceHit = last == null ? 9 : tl - last;
    const swing = HITS.reduce((a, h) => a + (tl >= h ? 0.09 * Math.exp(-(tl - h) * 2.2) * Math.sin((tl - h) * 7) : 0), 0);
    const strikeAt = (h, i) => (i % 2 === 0 ? PO.jab : PO.cross2);
    let pose = bounce(PO.guard, tl, 0.2, 1.6, 1.4);
    for (let i = 0; i < HITS.length; i++) { const h = HITS[i]; if (tl > h - 0.12 && tl < h + 0.22) pose = poseAt(tl, [[h - 0.12, bounce(PO.guard, tl, 0.2, 1.6, 1.4)], [h - 0.01, strikeAt(h, i)], [h + 0.05, strikeAt(h, i)], [h + 0.22, bounce(PO.guard, tl, 0.2, 1.6, 1.4)]]); }
    if (tl > 2.75) pose = poseAt(tl, [[2.75, pose], [3.2, alive(V.shift(PO.stand, 0, 1), tl)], [99, alive(V.shift(PO.stand, 0, 1), tl)]]);
    const st = ME('steady', { x: 420, beam: 0, pose, expr: tl > 2.9 ? 'assured' : 'focus' });
    return {
      figs: [st], cam: { z: 1 + 0.06 * ease.inOut(V.clamp(tl / sc.dur)), x: -20 },
      back(g) {
        bg(g, '#050506', '#0a0909', '#040404'); floor(g, '#0e0d0d', '#030303', 'rgba(255,220,170,0.08)');
        // the window: first light, barely
        g.fillStyle = lin(g, 0, 640, 0, 900, ['#0b1020', '#1d2235']); g.fillRect(80, 640, 220, 260); g.strokeStyle = '#151515'; g.lineWidth = 10; g.strokeRect(80, 640, 220, 260); g.beginPath(); g.moveTo(190, 640); g.lineTo(190, 900); g.stroke();
        text(g, '5:12', 860, 700, 38, 'rgba(255,90,80,0.75)', { font: V.FONT.sans, weight: 700, ls: '3px', shadow: 'rgba(255,60,60,0.6)', blur: 14 });
        // the bulb and its pool of light
        g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(560, 420); g.lineTo(560, 610); g.stroke();
        glow(g, 560, 620, 520, 'rgba(255,196,120,0.20)'); glow(g, 560, 620, 34, 'rgba(255,235,190,0.95)');
        beam(g, 560, tl, '255,214,160', 0.13, 300);
        // the heavy bag, swinging from each hit
        g.save(); g.translate(660, 560); g.rotate(swing); g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 240); g.stroke();
        g.fillStyle = '#4a1418'; g.strokeStyle = '#16171c'; g.lineWidth = 5; V.roundRect(g, -62, 240, 124, 380, 26); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(-48, 260, 18, 340); g.fillStyle = '#16171c'; g.fillRect(-62, 330, 124, 8); g.fillRect(-62, 520, 124, 8); g.restore();
        void sinceHit;
      },
      overlay(g) { mood(g, 'warm', 0.45); },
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
    const YOU = W(sc, 'N4c', 2), WHEN = W(sc, 'N4c', 4), TAKE = W(sc, 'N4c', 8), QUIZ = W(sc, 'N4c', 11), FIND = W(sc, 'N4c', 16);
    const dim = ease.inOut(seg(tl, WHEN - 0.05, WHEN + 0.5)) * (1 - 0.6 * ease.out(seg(tl, TAKE - 0.1, TAKE + 0.3)));
    // he leans in for the question and points; on "when no one's watching" his eyes leave you for a beat (the empty room);
    // then he steps aside and hands you the quiz, and closes pointing back at you with a half smile
    const leanIn = ease.inOut(seg(tl, YOU - 0.2, YOU + 0.2)) * (1 - ease.inOut(seg(tl, TAKE - 0.2, TAKE + 0.2)));
    const glance = tl > WHEN - 0.05 && tl < W(sc, 'N4c', 7, true) + 0.1;
    const n = host(tl, sc, { x: V.lerp(540, 320, ease.inOut(seg(tl, TAKE - 0.15, TAKE + 0.3))), s: 1.1 + 0.07 * leanIn,
      gesture: V.frontGesture(tl, [[0, 'hips'], [YOU - 0.15, 'point'], [WHEN + 0.05, 'steeple'], [TAKE - 0.1, 'present'], [FIND - 0.15, 'point']]),
      point: kf(tl, [[0, 0], [YOU - 0.05, 0], [YOU + 0.15, 1], [WHEN, 1], [WHEN + 0.25, 0], [FIND - 0.1, 0], [FIND + 0.15, 1], [9, 1]], ease.inOut),
      yaw: glance ? 0.3 : 0, look: glance ? [0.7, 0.1] : tl > QUIZ - 0.2 && tl < QUIZ + 0.4 ? [0.5, 0] : [0, 0], narrow: glance ? 0.3 : 0.1,
      firm: tl < TAKE, smile: tl > TAKE + 0.3, smirk: tl > FIND ? 0.7 : 0 });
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

  // ══════════════════════════════════════════════ EP. 18 · THE 5:30 ALARM ══════════════════════════════════════════════
  // ── the phone on its dock: alarm UI, vibrating while it rings; `stop` 0..1 = the screen goes to "dismissed"
  function dockPhone(g, x, y, tl, ringing, stopped, snoozed) {
    const jit = ringing ? Math.sin(tl * 90) * 2.2 : 0;
    g.save(); g.translate(x + jit, y);
    g.fillStyle = '#1b1c22'; V.roundRect(g, -60, 70, 120, 26, 8); g.fill();            // the dock
    g.shadowColor = ringing ? 'rgba(255,120,90,0.8)' : 'rgba(150,190,255,0.5)'; g.shadowBlur = ringing ? 40 : 18;
    g.fillStyle = '#0d0e12'; g.strokeStyle = '#cfd2da'; g.lineWidth = 3; V.roundRect(g, -55, -105, 110, 190, 14); g.fill(); g.stroke(); g.shadowBlur = 0;
    g.fillStyle = stopped ? '#0e1424' : '#14161e'; V.roundRect(g, -48, -96, 96, 172, 9); g.fill();
    if (!stopped) {
      text(g, 'ALARM', 0, -72, 11, '#9a9da7', { ls: '3px', weight: 700 });
      text(g, '5:30', 0, -34, 38, ringing && Math.floor(tl * 4) % 2 ? '#ff6a5a' : '#f4f5f7', { weight: 300 });
      g.fillStyle = snoozed ? '#5a5d66' : '#2e3038'; V.roundRect(g, -40, 6, 80, 26, 13); g.fill(); text(g, 'SNOOZE', 0, 19, 11, '#e8eaee', { ls: '2px' });
      g.fillStyle = '#e5212b'; V.roundRect(g, -40, 40, 80, 26, 13); g.fill(); text(g, 'STOP', 0, 53, 11, '#fff', { ls: '2px' });
    } else text(g, '5:30', 0, -20, 30, 'rgba(160,190,255,0.5)', { weight: 300 });
    g.restore();
    if (ringing) glow(g, x, y - 10, 160, 'rgba(255,110,80,0.18)');
  }
  // ── the bedroom before dawn: window with the first blue light, a bed (head left), the nightstand with the phone dock
  const BED = { x0: 300, x1: 780, top: F - 150 }, NIGHT = { x: 190, top: F - 210 };
  function bedroom(g, tl, dawn = 0) {
    bg(g, '#05060b', '#0a0c16', '#04050a'); floor(g, '#0b0c12', '#020203', 'rgba(140,160,220,0.08)');
    g.fillStyle = lin(g, 0, 640, 0, 960, [`rgba(${20 + 60 * dawn},${30 + 60 * dawn},${70 + 60 * dawn},1)`, '#0c1222']); g.fillRect(560, 640, 300, 320);
    g.strokeStyle = '#090a0f'; g.lineWidth = 14; g.strokeRect(560, 640, 300, 320); g.beginPath(); g.moveTo(710, 640); g.lineTo(710, 960); g.stroke();
    glow(g, 710, 900, 420, `rgba(120,150,230,${0.08 + 0.12 * dawn})`);
    g.save(); g.fillStyle = '#16171f'; g.strokeStyle = '#2c2e3a'; g.lineWidth = 6;
    V.roundRect(g, BED.x0 - 20, BED.top - 160, 26, F - BED.top + 160, 6); g.fill(); g.stroke();                                      // headboard
    V.roundRect(g, BED.x0, BED.top, BED.x1 - BED.x0, 56, 12); g.fill(); g.stroke();                                                    // mattress
    g.fillStyle = '#20222c'; g.fillRect(BED.x0 + 10, BED.top + 56, BED.x1 - BED.x0 - 20, F - BED.top - 56);
    g.fillStyle = '#d9dbe2'; V.roundRect(g, BED.x0 + 10, BED.top - 26, 120, 30, 14); g.fill();                                       // pillow
    g.fillStyle = '#1d1f28'; g.fillRect(NIGHT.x - 70, NIGHT.top, 140, F - NIGHT.top); g.strokeRect(NIGHT.x - 70, NIGHT.top, 140, F - NIGHT.top);   // nightstand
    g.restore();
  }
  const blanket = (g, x0, x1, top, k = 1) => { g.save(); g.globalAlpha = k; g.fillStyle = '#2a2d3c'; g.strokeStyle = '#3a3e50'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, top + 40); g.quadraticCurveTo(x0 + 10, top - 46, x0 + 70, top - 50); g.lineTo(x1 - 20, top - 44); g.quadraticCurveTo(x1 + 10, top - 10, x1, top + 40); g.closePath(); g.fill(); g.stroke(); g.restore(); };
  const PHONE = { x: NIGHT.x, y: NIGHT.top - 110 };
  const INSERT = { z: 2.3, cx: PHONE.x + 20, cy: PHONE.y + 10 };
  function reachArm(g, from, to, u, skin = '#e9ebef') {   // a forearm + fist entering the insert shot
    if (u <= 0) return; const x = V.lerp(from[0], to[0], u), y = V.lerp(from[1], to[1], u);
    g.save(); g.lineCap = 'round'; g.strokeStyle = '#16171c'; g.lineWidth = 34; g.beginPath(); g.moveTo(from[0] - 60, from[1] + 40); g.lineTo(x, y); g.stroke();
    g.strokeStyle = skin; g.lineWidth = 28; g.stroke(); g.fillStyle = skin; g.strokeStyle = '#16171c'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 18, 0, 6.283); g.fill(); g.stroke(); g.restore();
  }

  // ─────────────────────────────── HOOK · "Two men. Exact same moment. One wins, the other fails." — the narrator, two windows
  function sameRoom(g, x0, y0, w, h, k, verdict) {   // a small window onto the same dark bedroom; verdict +1 = wins (gold), -1 = fails (cold)
    if (k <= 0) return;
    g.save(); g.globalAlpha = k; g.beginPath(); V.roundRect(g, x0, y0, w, h, 10); g.clip();
    g.fillStyle = '#080a12'; g.fillRect(x0, y0, w, h);
    g.fillStyle = '#16171f'; g.fillRect(x0 + 20, y0 + h - 90, w - 40, 30); g.fillStyle = '#d9dbe2'; g.fillRect(x0 + 26, y0 + h - 108, 50, 16);
    text(g, '5:30', x0 + w - 52, y0 + h - 120, 26, '#ff6a5a', { weight: 300, shadow: 'rgba(255,90,80,0.8)', blur: 12 });
    if (verdict > 0) { g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(245,185,66,${0.35 * verdict})`; g.fillRect(x0, y0, w, h); }
    if (verdict < 0) { g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(70,80,110,${-0.8 * verdict})`; g.fillRect(x0, y0, w, h); }
    g.restore();
    g.save(); g.globalAlpha = k; g.strokeStyle = verdict > 0.3 ? GOLD : 'rgba(220,224,235,0.4)'; g.lineWidth = 3; V.roundRect(g, x0, y0, w, h, 10); g.stroke(); g.restore();
  }
  V.actions.z18_hook = function (tl, sc) {
    const MEN = W(sc, 'H1', 1), EX = W(sc, 'H1', 2), ONE = W(sc, 'H1', 5), OTH = W(sc, 'H1', 7), FAILS = W(sc, 'H1', 9);
    const n = host(tl, sc, { gesture: V.frontGesture(tl, [[0, 'fold'], [MEN - 0.15, 'palms'], [ONE - 0.15, 'one'], [OTH - 0.1, 'chop']]), finger: tl > ONE - 0.1 && tl < OTH ? 1 : 0,
      firm: true, calm: true, narrow: tl > FAILS ? 0.35 : 0.15, smile: false, yaw: tl > ONE - 0.1 && tl < OTH ? -0.2 : tl > OTH ? 0.2 : 0, s: 1.1 });
    const win = ease.out(seg(tl, ONE, ONE + 0.4)), lose = ease.out(seg(tl, FAILS - 0.05, FAILS + 0.35));
    return {
      figs: [n],
      back(g) { bg(g, '#07070b', '#0d0d13', '#050507'); floor(g, '#0c0c10', '#020203');
        sameRoom(g, 50, 650, 270, 440, ease.out(seg(tl, 0.0, 0.3)), win); sameRoom(g, 760, 650, 270, 440, ease.out(seg(tl, MEN - 0.1, MEN + 0.2)), -lose);
        beam(g, 540, tl, '255,236,220', 0.12); },
    };
  };

  // ─────────────────────────────── THE UNREADABLE · 5:30. The alarm in the dark → his hand stops it at once → he is already sitting up → "Five-thirty. Let's go." → up
  V.actions.z18_uBed = function (tl, sc) {
    const STOP = W(sc, 'U1', 4) + 0.15, WIDE = STOP + 0.45, FIVE = W(sc, 'UV', 0), GO = W(sc, 'UV', 2), UP = GO + 0.05;
    const KEYS = [[0, Object.assign({}, INSERT, { z: 2.1 })], [0, INSERT, WIDE - 0.05], [WIDE, { z: 1.12, cx: 520, cy: F - 330 }, 0], [WIDE + 0.05, { z: 1.2, cx: 560, cy: F - 360 }, 2.0]];
    const shot = shotAt(tl, KEYS), cam = camOf(shot, tl);
    const ringing = tl < STOP;
    // composed: sitting upright on the edge of the bed, hands on his knees, head level — then he stands in one motion
    const SIT = Object.assign({}, PO.sitHigh, { C: [3, -72], hd: [1, 0], hF: [26, -44], hB: [20, -42], eF: [0.3, 1], eB: [0.3, 1] });
    const pose = tl < UP ? alive(SIT, tl) : poseAt(tl, [[UP, SIT], [UP + 0.45, alive(PO.stand, tl)], [99, alive(PO.stand, tl)]]);
    const st = ME('steady', { x: tl < UP + 0.4 ? 720 : V.lerp(720, 760, ease.inOut(seg(tl, UP + 0.4, UP + 0.9))), beam: 0, pose,
      expr: tl > GO + 0.3 ? 'assured' : 'resolve', speak: speak(sc, 'UV', tl) });   // awake, focused, decided
    return {
      figs: tl >= WIDE ? [st] : [], cam,
      back(g) { bedroom(g, tl, 0.15); }, mid(g) { dof(g, shot.z); },
      front(g) { dockPhone(g, PHONE.x, PHONE.y, tl, ringing, tl >= STOP, false);
        if (tl < WIDE) reachArm(g, [PHONE.x + 260, PHONE.y + 140], [PHONE.x + 4, PHONE.y + 53], ease.out(seg(tl, STOP - 0.32, STOP)) * (1 - ease.inOut(seg(tl, STOP + 0.1, STOP + 0.4)))); },
      overlay(g) { sub(g, sc, tl, { steady: 720 }, (t) => camOf(shotAt(t, KEYS), t)); },
    };
  };

  // ─────────────────────────────── "He doesn't ask if he feels like it. He keeps his word." — the empty gym before sunrise, the bag
  V.actions.z18_uGym = function (tl, sc) {
    const HITS = [0.4, 0.6, 1.45, 1.63, 2.5];
    const swing = HITS.reduce((a, h) => a + (tl >= h ? 0.09 * Math.exp(-(tl - h) * 2.2) * Math.sin((tl - h) * 7) : 0), 0);
    let pose = bounce(PO.guard, tl, 0.2, 1.6, 1.4);
    HITS.forEach((h, i) => { if (tl > h - 0.12 && tl < h + 0.24) pose = poseAt(tl, [[h - 0.12, bounce(PO.guard, tl, 0.2, 1.6, 1.4)], [h - 0.01, i % 2 ? PO.cross2 : PO.jab], [h + 0.05, i % 2 ? PO.cross2 : PO.jab], [h + 0.24, bounce(PO.guard, tl, 0.2, 1.6, 1.4)]]); });
    const st = ME('steady', { x: 440, beam: 0, pose: snapBack(pose, tl, -9), expr: tl > W(sc, 'U2', 8) ? 'resolve' : 'focus' });
    return {
      figs: [st], cam: { z: 1.05 + 0.08 * ease.inOut(V.clamp(tl / sc.dur)), x: -10 },
      back(g) {
        bg(g, '#050506', '#0a0909', '#040404'); floor(g, '#0e0d0d', '#030303', 'rgba(255,220,170,0.08)');
        g.fillStyle = lin(g, 0, 640, 0, 900, ['#0b1020', '#1d2235']); g.fillRect(80, 640, 220, 260); g.strokeStyle = '#151515'; g.lineWidth = 10; g.strokeRect(80, 640, 220, 260);
        text(g, '5:41', 880, 700, 36, 'rgba(255,90,80,0.75)', { weight: 700, ls: '3px', shadow: 'rgba(255,60,60,0.6)', blur: 14 });
        g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(590, 420); g.lineTo(590, 610); g.stroke();
        glow(g, 590, 620, 520, 'rgba(255,196,120,0.20)'); glow(g, 590, 620, 34, 'rgba(255,235,190,0.95)'); beam(g, 590, tl, '255,214,160', 0.13, 300);
        g.save(); g.translate(680, 560); g.rotate(swing); g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 240); g.stroke();
        g.fillStyle = '#4a1418'; g.strokeStyle = '#16171c'; g.lineWidth = 5; V.roundRect(g, -62, 240, 124, 380, 26); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(-48, 260, 18, 340); g.fillStyle = '#16171c'; g.fillRect(-62, 330, 124, 8); g.fillRect(-62, 520, 124, 8); g.restore();
      },
      overlay(g) { mood(g, 'warm', 0.4); },
    };
  };

  // ── the mirror + the 90-day calendar
  function mirrorRoom(g, tl, crosses, cold) {
    bg(g, '#0a0b0f', '#12131a', '#07080a'); floor(g, '#121318', '#040405', 'rgba(255,255,255,0.08)');
    g.fillStyle = '#d9dce3'; g.fillRect(90, F - 270, 420, 26); g.fillStyle = '#1c1e26'; g.fillRect(110, F - 244, 380, 244);            // the sink counter
    g.fillStyle = '#0f1118'; g.strokeStyle = '#c9ccd4'; g.lineWidth = 6; g.fillRect(140, 660, 320, 440); g.strokeRect(140, 660, 320, 440);   // the mirror
    glow(g, 300, 700, 300, cold ? 'rgba(150,170,220,0.10)' : 'rgba(255,220,170,0.14)');
    // calendar: 90 days
    g.save(); g.translate(700, 690); g.fillStyle = '#e8e9ee'; g.fillRect(0, 0, 300, 330); g.fillStyle = '#1a1b22'; g.fillRect(0, 0, 300, 50);
    text(g, '90 DAYS', 150, 26, 22, '#f4f5f7', { ls: '6px' });
    for (let i = 0; i < 90; i++) { const cx = 16 + (i % 10) * 27.5, cy = 66 + Math.floor(i / 10) * 29; g.strokeStyle = '#c4c6ce'; g.lineWidth = 1; g.strokeRect(cx, cy, 22, 22);
      if (i < crosses) { g.strokeStyle = '#e5212b'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 4, cy + 4); g.lineTo(cx + 18, cy + 18); g.moveTo(cx + 18, cy + 4); g.lineTo(cx + 4, cy + 18); g.stroke(); } }
    g.restore();
    beam(g, 470, tl, cold ? '200,215,255' : '255,232,200', 0.11, 240);
  }
  function reflect(g, f, x, a = 0.38) {   // the reflection, inside the mirror (a = how clearly he sees himself)
    g.save(); g.beginPath(); g.rect(143, 663, 314, 434); g.clip(); g.globalAlpha = a;
    V.drawFigure(g, Object.assign({}, f, { x, face: -f.face, s: 0.9, y: F + 60 }));
    g.globalAlpha = 1; g.fillStyle = 'rgba(150,170,210,0.10)'; g.fillRect(143, 663, 314, 434); g.restore();
  }

  // ─────────────────────────────── "Ninety days later: proof." — 90 crosses, a stronger body in the mirror, a quiet half-smile
  V.actions.z18_uProof = function (tl, sc) {
    const PROOF = W(sc, 'U3', 3);
    const st = ME('steady', { x: 600, face: -1, beam: 0, jacked: true, pose: alive(V.set(PO.stand, 'hd', [1, 0]), tl), expr: tl > PROOF + 0.1 ? 'assured' : 'focus' });
    const KEYS = [[0, { z: 1.0, cx: 560, cy: F - 330 }], [0, { z: 1.12, cx: 540, cy: F - 350 }, sc.dur]];
    const shot = shotAt(tl, KEYS);
    return {
      figs: [st], cam: camOf(shot, tl),
      back(g) { mirrorRoom(g, tl, Math.round(90 * ease.inOut(seg(tl, 0.1, PROOF))), false); reflect(g, st, 330); },
      overlay(g) { mood(g, 'warm', ease.inOut(seg(tl, PROOF - 0.1, PROOF + 0.5))); },
    };
  };

  // ─────────────────────────────── THE REACTIVE · the same alarm. It keeps ringing → wide: under the blanket, he slaps the snooze → "Ugh, five more minutes!"
  V.actions.z18_rBed = function (tl, sc) {
    const WIDE = W(sc, 'R1', -1, true) + 0.25, UGH = W(sc, 'RV1', 0), SLAP = UGH - 0.02;
    const KEYS = [[0, Object.assign({}, INSERT, { z: 2.1 })], [0, INSERT, WIDE - 0.05], [WIDE, { z: 1.1, cx: 450, cy: F - 300 }, 0], [WIDE + 0.05, { z: 1.25, cx: 420, cy: F - 300 }, 2.2]];
    const shot = shotAt(tl, KEYS), cam = camOf(shot, tl);
    const reach = tl < SLAP - 0.3 ? 0 : tl < SLAP ? ease.in(seg(tl, SLAP - 0.3, SLAP)) : 1 - ease.inOut(seg(tl, SLAP + 0.25, SLAP + 0.7));
    const lieP = V.set(V.shift(PO.lie, 0, Math.sin(tl * 2.4) * 0.6), 'hF', [V.lerp(4, 12, reach), V.lerp(-50, -128, reach)]);
    const r = ME('reactive', { x: 760, y: BED.top - 8, s: 0.76, rot: -Math.PI / 2, noReflect: true, beam: 0, pose: lieP,
      expr: tl < UGH - 0.1 ? 'sleepy' : 'angry', speak: speak(sc, 'RV1', tl) });
    return {
      figs: tl >= WIDE ? [r] : [], cam,
      back(g) { bedroom(g, tl, 0.1); }, mid(g) { dof(g, shot.z); },
      front(g) { dockPhone(g, PHONE.x, PHONE.y, tl, tl < SLAP, false, tl >= SLAP); if (tl >= WIDE) blanket(g, BED.x0 + 120, BED.x1, BED.top); },
      overlay(g) { sub(g, sc, tl, { reactive: 520 }, (t) => camOf(shotAt(t, KEYS), t)); },
    };
  };

  // ─────────────────────────────── "He obeys his feelings." — scrolling in bed while the morning goes: the clock races past 5:30
  V.actions.z18_rPhone = function (tl, sc) {
    const mins = 5 * 60 + 35 + Math.floor(160 * ease.in(V.clamp(tl / sc.dur)));
    const clock = `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
    const r = ME('reactive', { x: 760, y: BED.top - 8, s: 0.76, rot: -Math.PI / 2, noReflect: true, beam: 0, pose: V.shift(PO.lieScroll, 0, Math.sin(tl * 3) * 0.6), expr: tl % 1.7 < 0.1 ? 'sleepy' : 'neutral' });
    const KEYS = [[0, { z: 1.25, cx: 470, cy: F - 300 }], [0, { z: 1.4, cx: 450, cy: F - 320 }, sc.dur]];
    const shot = shotAt(tl, KEYS);
    return {
      figs: [r], cam: camOf(shot, tl),
      back(g) { bedroom(g, tl, V.clamp(tl / sc.dur) * 0.9); g.fillStyle = '#0d0e14'; V.roundRect(g, 905, 700, 130, 64, 10); g.fill(); text(g, clock, 970, 733, 38, 'rgba(255,106,90,0.9)', { weight: 300, shadow: 'rgba(255,90,80,0.7)', blur: 14 }); },
      front(g) { const h = V.figPoint(r, 'hF'); V.phone(g, h[0] - 6, h[1] + 14, 1.4, 60, 'on'); glow(g, h[0], h[1] + 20, 130, 'rgba(160,190,255,0.3)'); blanket(g, BED.x0 + 120, BED.x1, BED.top); },
    };
  };

  // ─────────────────────────────── "Why does nothing ever change?!" — 90 days later: the same body, a calendar of a few crosses, his palm hits the sink
  V.actions.z18_rMirror = function (tl, sc) {
    const WHY = W(sc, 'RV2', 0), CH = W(sc, 'RV2', 4) + 0.05;
    const r = ME('reactive', { x: 600, face: -1, beam: 0,
      pose: tl < CH - 0.2 ? alive(V.shift(PO.stand, 0, 2), tl) : poseAt(tl, [[CH - 0.2, PO.hammerUp], [CH, PO.hammerDown], [CH + 0.4, PO.hammerDown], [CH + 0.9, alive(PO.facepalm, tl)], [99, alive(PO.facepalm, tl)]]),
      expr: tl < WHY ? 'shame' : tl < CH + 0.5 ? 'angry' : 'tearful', speak: speak(sc, 'RV2', tl) });
    const KEYS = [[0, { z: 1.0, cx: 560, cy: F - 330 }], [0, { z: 1.14, cx: 560, cy: F - 350 }, sc.dur]];
    const shot = shotAt(tl, KEYS);
    return {
      figs: [r], cam: camOf(shot, tl), shake: tl > CH && tl < CH + 0.12 ? 5 : 0,
      back(g) { mirrorRoom(g, tl, 6, true); reflect(g, r, 330); },
      overlay(g) { mood(g, 'cold', ease.inOut(seg(tl, CH, CH + 0.7))); sub(g, sc, tl, { reactive: 600 }, (t) => camOf(shotAt(t, KEYS), t)); },
    };
  };

  // ─────────────────────────────── VERDICT · "Decide tonight. Not when the feeling votes." — night, the alarm is set before he sleeps
  V.actions.z18_verdict = function (tl, sc) {
    const DEC = W(sc, 'N1', 0), TON = W(sc, 'N1', 1), NOT = W(sc, 'N1', 2), VOTES = W(sc, 'N1', 6);
    const n = host(tl, sc, { x: 640, gesture: V.frontGesture(tl, [[0, 'hips'], [DEC - 0.1, 'one'], [NOT - 0.1, 'lowPalm'], [VOTES - 0.05, 'chop']]), finger: tl > DEC && tl < NOT ? 1 : 0,
      firm: tl < NOT, calm: true, narrow: tl > VOTES ? 0.35 : 0.15, smile: false, smirk: tl > VOTES + 0.3 ? 0.35 : 0, s: 1.1, look: [-0.3, 0] });
    const set = ease.out(seg(tl, TON, TON + 0.3));
    return {
      figs: [n], cam: { z: 1 + 0.04 * ease.inOut(seg(tl, VOTES - 0.2, VOTES + 0.4)) },
      back(g) { bg(g, '#06070c', '#0b0d16', '#040509'); floor(g, '#0b0c12', '#020203');
        g.save(); g.translate(250, 800); g.scale(0.72, 0.72); g.fillStyle = '#0d0e14'; g.strokeStyle = 'rgba(220,224,235,0.35)'; g.lineWidth = 3; V.roundRect(g, -210, -90, 420, 150, 18); g.fill(); g.stroke();
        text(g, tl < TON ? '22:00' : '5:30', 0, -16, 78, tl < TON ? 'rgba(244,245,247,0.8)' : GOLD, { weight: 300, shadow: tl < TON ? 'rgba(0,0,0,0)' : 'rgba(245,185,66,0.7)', blur: 24 });
        if (set > 0) { g.globalAlpha = set; text(g, 'ALARM SET', 0, 44, 18, GOLD, { ls: '8px' }); } g.restore();
        beam(g, 640, tl, '255,236,220', 0.12); glow(g, 250, 800, 220, `rgba(245,185,66,${0.12 * set})`); },
    };
  };

  // ══════════════════════════════════════════════ EP. 19 · SMALL PROOFS ══════════════════════════════════════════════
  const DEG = Math.PI / 180;
  function pushup(t, speed = 0.5) {   // a plank that dips (rotated about the feet) — from Ep. 10
    const down = 0.5 - 0.5 * Math.cos(2 * Math.PI * (t / speed));
    const hx = V.lerp(54, 35, down);
    return [Object.assign({}, PO.stand, { hB: [hx - 2, -86], hF: [hx, -87], fB: [0, -4], fF: [3, -4], hd: [2, -1], eB: [0.4, 1], eF: [0.4, 1] }), (58 + 10 * down) * DEG];
  }
  const typed = (str, tl, a, b) => str.slice(0, Math.round(str.length * V.clamp((tl - a) / (b - a))));
  function room(g, tl, tint = '#0b0c12') { bg(g, '#07080d', tint, '#050609'); floor(g, '#0d0e14', '#030304', 'rgba(255,255,255,0.07)'); }

  // ─────────────────────────────── 1 · "This Monday. For real this time!" — 6:00, hyped at his desk, renaming the note: NEW ME v7
  V.actions.z19_v7 = function (tl, sc) {
    const MON = W(sc, 'R0', 1), TIME = W(sc, 'R0', 5);
    const r = ME('reactive', { x: 420, y: F, beam: 0,
      pose: tl < TIME - 0.1 ? alive(V.set(PO.sit, 'hF', [30 + 2 * Math.sin(tl * 9), -40]), tl) : poseAt(tl, [[TIME - 0.1, PO.sit], [TIME + 0.12, Object.assign({}, PO.sit, { hF: [20, -96], C: [6, -54] })], [99, Object.assign({}, PO.sit, { hF: [20, -96], C: [6, -54] })]]),
      expr: tl > TIME ? 'grin' : 'smile', speak: tl > TIME ? 0 : speak(sc, 'R0', tl), mouth: 1 });
    const KEYS = [[0, { z: 1.12, cx: 600, cy: F - 330 }], [0, { z: 1.2, cx: 610, cy: F - 340 }, sc.dur]];
    return {
      figs: [r], cam: camOf(shotAt(tl, KEYS), tl),
      back(g) { room(g, tl, '#0d0f1a');
        text(g, '6:00', 160, 700, 34, 'rgba(255,106,90,0.8)', { weight: 300 });
        g.fillStyle = '#1c1e28'; g.fillRect(560, F - 250, 450, 16); g.fillRect(590, F - 234, 14, 234); g.fillRect(966, F - 234, 14, 234);   // desk
        g.fillStyle = '#2a2c36'; g.fillRect(330, F - 78, 150, 14); g.fillRect(345, F - 64, 10, 64);                                             // chair
        g.save(); g.translate(785, F - 420); g.fillStyle = '#0d0e14'; g.strokeStyle = '#3a3e4a'; g.lineWidth = 6; V.roundRect(g, -170, -110, 340, 220, 10); g.fill(); g.stroke();
        g.fillStyle = '#f2f3f6'; V.roundRect(g, -160, -100, 320, 200, 6); g.fill();
        text(g, typed('NEW ME v7', tl, -0.15, MON + 0.2), -140, -70, 24, '#14151b', { align: 'left', weight: 800 });
        ['☐ gym 6am, every day', '☐ no sugar', '☐ read 30 pages', '☐ cold showers', '☐ journal'].forEach((l, i) => { if (tl > MON + 0.1 + i * 0.12) text(g, l, -140, -30 + i * 26, 15, '#4a4d58', { align: 'left', weight: 600 }); });
        g.restore(); glow(g, 785, F - 420, 300, 'rgba(200,215,255,0.14)'); g.fillStyle = '#3a3e4a'; g.fillRect(775, F - 310, 20, 60); },
      overlay(g) { sub(g, sc, tl, { reactive: 420 }, (t) => camOf(shotAt(t, KEYS), t)); },
    };
  };

  // ─────────────────────────────── 2 · "He's said that before." — the note's history: v1 … v6, every one born on a Monday, dead by Wednesday
  V.actions.z19_history = function (tl, sc) {
    return {
      figs: [], cam: { z: 1 + 0.04 * V.clamp(tl / sc.dur) },
      back(g) { room(g, tl, '#0c0d14');
        for (let i = 6; i >= 1; i--) {
          const k = ease.out(V.clamp((tl - (6 - i) * 0.09) / 0.25)); if (k <= 0) continue;
          const x = 540 + (i - 3.5) * 26, y = 960 - (6 - i) * 34;
          g.save(); g.globalAlpha = k * (0.35 + 0.1 * i); g.translate(x, y); g.rotate((i - 3.5) * 0.02);
          g.fillStyle = '#e9eaee'; V.roundRect(g, -200, -120, 400, 240, 10); g.fill();
          text(g, `NEW ME v${i}`, -175, -86, 26, '#14151b', { align: 'left', weight: 800 });
          text(g, 'created Mon · last edit Wed', -175, -50, 15, '#8a8d96', { align: 'left', weight: 600 });
          g.strokeStyle = 'rgba(229,33,43,0.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-175, -86); g.lineTo(40, -86); g.stroke();
          g.restore();
        }
        g.save(); g.globalAlpha = ease.out(V.clamp((tl - 0.7) / 0.3)); g.translate(540, 1110); g.fillStyle = '#ffffff'; g.shadowColor = 'rgba(255,255,255,0.5)'; g.shadowBlur = 30; V.roundRect(g, -200, -60, 400, 120, 10); g.fill(); g.shadowBlur = 0;
        text(g, 'NEW ME v7', -175, -22, 26, '#14151b', { align: 'left', weight: 800 }); text(g, 'created Mon · …', -175, 14, 15, '#8a8d96', { align: 'left', weight: 600 }); g.restore();
      },
    };
  };

  // ─────────────────────────────── 3 · "Every time he quits, his word means less." — the promise on the mirror lets go; his reflection fades
  V.actions.z19_mirror = function (tl, sc) {
    const QUITS = W(sc, 'N2', 3), WORD = W(sc, 'N2', 5), LESS = W(sc, 'N2', 7, true);
    const fall = ease.in(seg(tl, QUITS + 0.05, QUITS + 0.75));
    const r = ME('reactive', { x: 600, face: -1, beam: 0, pose: alive(V.shift(PO.stand, 0, 1.5 * seg(tl, WORD, LESS)), tl), expr: tl > WORD ? 'shame' : 'neutral' });
    const KEYS = [[0, { z: 1.0, cx: 520, cy: F - 360 }], [0, { z: 1.2, cx: 420, cy: F - 400 }, sc.dur]];
    return {
      figs: [r], cam: camOf(shotAt(tl, KEYS), tl),
      back(g) { mirrorRoom(g, tl, 2, true);
        reflect(g, r, 330, V.lerp(0.42, 0.08, ease.inOut(seg(tl, WORD - 0.2, LESS + 0.3))));
        g.save(); g.translate(250 + 40 * fall, 720 + 380 * fall); g.rotate(-0.05 + 1.6 * fall); g.fillStyle = '#ffd84a'; g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 8; g.fillRect(-60, -50, 120, 100); g.shadowBlur = 0;
        text(g, 'GYM.', 0, -14, 24, '#2a2210', { weight: 800 }); text(g, 'EVERY DAY.', 0, 16, 18, '#2a2210', { weight: 800 }); g.restore(); },
      overlay(g) { mood(g, 'cold', ease.inOut(seg(tl, WORD, LESS + 0.4))); },
    };
  };

  // ─────────────────────────────── 4 · "The other one doesn't promise. He proves." — 5:40, lacing up in the dark, phone face down; on "proves" the door opens
  V.actions.z19_lace = function (tl, sc) {
    const PROVES = W(sc, 'N3', 5), UP = PROVES - 0.1;
    const lace = Object.assign({}, PO.bend, { hF: [30 + 2 * Math.sin(tl * 12), -8], hB: [24, -10] });
    const walk = seg(tl, UP + 0.45, sc.dur);
    const st = ME('steady', { x: 470 + 130 * ease.inOut(walk), beam: 0.4,
      pose: tl < UP ? alive(lace, tl) : tl < UP + 0.45 ? poseAt(tl, [[UP, lace], [UP + 0.4, alive(PO.stand, tl)]]) : gait(PO.stand, 130 * ease.inOut(walk) / (4.3 * 8), 8),
      expr: tl < UP ? 'focus' : 'resolve' });
    const open = ease.inOut(seg(tl, UP + 0.15, UP + 0.6));
    return {
      figs: [st], cam: camOf(shotAt(tl, [[0, { z: 1.25, cx: 500, cy: F - 260 }], [UP, { z: 1.05, cx: 600, cy: F - 330 }, 0.8]]), tl),
      back(g) { room(g, tl, '#0a0b10'); text(g, '5:40', 200, 720, 34, 'rgba(255,106,90,0.75)', { weight: 300 }); V.door(g, 860, open, open); },
      mid(g) { g.save(); g.translate(330, F - 6); g.fillStyle = '#0d0e12'; g.strokeStyle = '#5a5d66'; g.lineWidth = 3; V.roundRect(g, -40, -8, 80, 10, 4); g.fill(); g.stroke(); g.restore(); },   // the phone, face down
    };
  };

  // ─────────────────────────────── 5 · "Ten pages. Twenty push-ups. Bad day? Five." — the proofs: page counter, rep counter, rain… and five anyway. 0 → crossed out.
  V.actions.z19_proofs = function (tl, sc) {
    const TEN = W(sc, 'N4', 0), TW = W(sc, 'N4', 2), BAD = W(sc, 'N4', 4), FIVE = W(sc, 'N4', 6);
    const beat = tl < TW - 0.1 ? 0 : tl < BAD - 0.1 ? 1 : tl < FIVE - 0.15 ? 2 : 3, bt = tl - [0, TW - 0.1, BAD - 0.1, FIVE - 0.15][beat];
    let st, back, front;
    if (beat === 0) {   // reading — the page counter
      st = ME('steady', { x: 420, beam: 0.5, pose: alive(PO.read, tl), expr: 'focus' });
      back = (g) => { room(g, tl, '#14100c'); glow(g, 640, 820, 360, 'rgba(255,200,140,0.16)'); };
      front = (g) => { text(g, 'PAGES', 800, 900, 24, '#9a9da7', { ls: '6px' }); text(g, String(Math.min(10, 1 + Math.floor(bt * 14))), 800, 1010, 150, GOLD, { font: V.FONT.serif, weight: 'italic 400' }); };
    } else if (beat === 1 || beat === 3) {   // push-ups — the rep counter (on the bad day: five)
      const [p, rot] = pushup(bt + 0.25, beat === 1 ? 0.18 : 0.42);
      st = ME('steady', { x: 300, rot, pose: p, beam: 0.4, expr: beat === 3 ? 'resolve' : 'focus' });
      const reps = beat === 1 ? Math.min(20, 1 + Math.floor(bt * 26)) : Math.min(5, 1 + Math.floor(bt / 0.42));
      back = (g) => { room(g, tl, beat === 3 ? '#0b0e14' : '#0b120e'); if (beat === 3) rain(g, tl); };
      front = (g) => { text(g, 'REPS', 800, 900, 24, '#9a9da7', { ls: '6px' }); text(g, String(reps), 800, 1010, 150, beat === 3 ? WHITE : '#7fe0a0', { font: V.FONT.serif, weight: 'italic 400' });
        if (beat === 3) { const k = ease.out(V.clamp((bt - 0.3) / 0.3)); g.save(); g.globalAlpha = k; text(g, '0', 940, 1140, 80, 'rgba(244,245,247,0.5)', { font: V.FONT.serif, weight: 'italic 400' }); g.strokeStyle = RED; g.lineWidth = 7; g.beginPath(); g.moveTo(905, 1170); g.lineTo(905 + 70 * k, 1100); g.stroke(); g.restore(); } };
    } else {   // bad day — rain on the window, he sits on the edge of the bed, tired
      st = ME('steady', { x: 520, beam: 0.25, pose: alive(Object.assign({}, PO.sitHigh, { hd: [3, 6] }), tl), expr: 'neutral' });
      back = (g) => { room(g, tl, '#0b0e14'); g.fillStyle = '#16171f'; g.fillRect(280, F - 150, 340, 150); rain(g, tl); };
      front = () => {};
    }
    return { figs: [st], cam: { z: 1.05 }, shake: beat === 3 && bt < 0.08 ? 4 : 0, back, front, overlay(g) { if (beat >= 2) mood(g, 'cold', 0.5); } };
  };
  function rain(g, tl) {
    g.fillStyle = '#101624'; g.fillRect(620, 640, 300, 330); g.strokeStyle = '#090a0f'; g.lineWidth = 12; g.strokeRect(620, 640, 300, 330);
    g.save(); g.beginPath(); g.rect(626, 646, 288, 318); g.clip(); g.strokeStyle = 'rgba(170,190,230,0.45)'; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const r = V.rng(i + 90); const x = 620 + r() * 300, y = 640 + ((r() * 330 + tl * 700) % 330); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 22); g.stroke(); } g.restore();
  }

  // ─────────────────────────────── 6 · "Small proofs, until he trusts himself." — the jar fills one marble a day; then the mirror: he sees himself clearly
  V.actions.z19_jar = function (tl, sc) {
    const UNTIL = W(sc, 'N5', 2), TRUST = W(sc, 'N5', 4);
    const n = Math.floor(84 * ease.in(V.clamp(tl / (UNTIL - 0.05))));
    const st = ME('steady', { x: 600, face: -1, beam: 0, jacked: true, pose: alive(V.set(PO.stand, 'hd', [1, 0]), tl), expr: tl > TRUST ? 'assured' : 'focus' });
    const jar = (g, x, y, s2) => { g.save(); g.translate(x, y); g.scale(s2, s2);
      g.strokeStyle = 'rgba(220,230,245,0.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-90, -160); g.lineTo(-90, 120); g.quadraticCurveTo(-90, 150, -60, 150); g.lineTo(60, 150); g.quadraticCurveTo(90, 150, 90, 120); g.lineTo(90, -160); g.stroke();
      for (let i = 0; i < n; i++) { const r = V.rng(i + 7); const cx = -70 + (i % 7) * 23 + (Math.floor(i / 7) % 2) * 10, cy = 132 - Math.floor(i / 7) * 22; g.fillStyle = i % 3 ? GOLD : '#e8d9a8'; g.beginPath(); g.arc(cx + r() * 3, cy, 10, 0, 6.283); g.fill(); }
      text(g, `DAY ${n}`, 0, -200, 26, '#c9ccd4', { ls: '6px' }); g.restore(); };
    if (tl < UNTIL - 0.05) return { figs: [], cam: { z: 1.0 }, back(g) { room(g, tl, '#100e0a'); glow(g, 540, 960, 380, 'rgba(245,185,66,0.12)'); jar(g, 540, 990, 1.25); } };
    return {
      figs: [st], cam: camOf(shotAt(tl, [[0, { z: 1.05, cx: 520, cy: F - 360 }], [UNTIL, { z: 1.25, cx: 460, cy: F - 420 }, sc.dur - UNTIL]]), tl),
      back(g) { mirrorRoom(g, tl, 84, false); reflect(g, st, 330, 0.75); jar(g, 440, F - 300, 0.35); },
      overlay(g) { mood(g, 'warm', ease.inOut(seg(tl, TRUST - 0.2, TRUST + 0.5))); },
    };
  };
})();
