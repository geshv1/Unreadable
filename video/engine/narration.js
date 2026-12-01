/* Narration captions (voiceover style): one phrase at a time at the top, words light up as they are spoken.
   episode.narration = [{ at, text, red: ['word', ...], wps?: seconds per word, times?: [per-word times] }]
   Upcoming words sit faint (ghost) and fade/rise in on their time; key words in red.
   episode.panel = { top, bottom, feather }: black letterbox around the scene (cinema panel look). */
(function () {
  const V = window.V;
  const SERIF = '"Cormorant Garamond", "Instrument Serif", serif';
  let CX = 540, MAXW = 880;   // per episode: ep.narrationBox = { x0, x1 } (e.g. TikTok-safe 80–940)

  V.narrationWords = function (ep) {
    if (ep._nw) return ep._nw;
    const out = [];
    ep.narration.forEach((p, k) => {
      const words = p.text.split(/\s+/).filter(Boolean);
      const reds = (p.red || []).map((w) => w.toLowerCase());
      let t = p.at;
      const end = p.end != null ? p.end : k + 1 < ep.narration.length ? ep.narration[k + 1].at : Infinity;
      words.forEach((w, i) => {
        const tot = words.reduce((a, x) => a + x.length + 2, 0), before = words.slice(0, i).reduce((a, x) => a + x.length + 2, 0);
        const wt = p.times ? p.at + p.times[i] : p.span ? p.at + p.span * before / tot : t;
        out.push({ phrase: k, w, t: wt, end, red: reds.includes(w.toLowerCase()) || reds.includes(w.toLowerCase().replace(/[.,!?;:…]+$/, '')) });
        t += (p.wps || 0.3) + (/[,]$/.test(w) ? 0.12 : /[.!?…]$/.test(w) ? 0.22 : 0);
      });
    });
    return (ep._nw = out);
  };

  // ── caption styles: phrase.style (or episode.captionStyle) picks one. Each gets (g, t, words, phrase, fade, cy).
  const SANS = '"Archivo", "Helvetica Neue", Arial, sans-serif';
  const E = () => V.ease;
  const EP = () => V.ep || {};
  const GH = (d) => (EP().captionGhost != null ? EP().captionGhost : d);           // ghost alpha of words not yet spoken
  const RISE = () => (EP().captionRise != null ? EP().captionRise : 8);            // px a word rises as it lands
  const prog = (t, w, d = 0.14) => V.clamp((t - w.t) / (EP().captionIn || d));
  // ep.captionPop: each word lands with a small scale pop (0.78 → 1, back-ease) out of a blur; no-op otherwise
  function popWord(g, w, u, size, draw) {
    if (!EP().captionPop || u >= 1) return draw();
    const k = 0.78 + 0.22 * E().back(Math.max(0, u)), cx = w.x + w.width / 2, cy = w.y - size * 0.32;
    g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); if (u < 1 && EP().captionBlur !== false) g.filter = `blur(${((1 - E().out(u)) * 7).toFixed(1)}px)`; draw(); g.restore();
  }
  // lay words out in centred lines with the current g.font; returns [{...w, txt, x, y, width}]
  function lay(g, words, size, lh = 1.08, cy = 430, o = {}) {
    const space = g.measureText(' ').width * (o.spaceMul || 1), maxW = o.maxW || MAXW;
    const lines = [[]]; let lw = 0;
    for (const w of words) {
      const txt = o.upper ? w.w.toUpperCase() : o.lower ? w.w.toLowerCase() : w.w, ww = g.measureText(txt).width, pad = o.pad && w.red ? o.pad : 0;
      if (lines[lines.length - 1].length && lw + space + ww + 2 * pad > maxW) { lines.push([]); lw = 0; }
      lines[lines.length - 1].push({ ...w, txt, width: ww, pad }); lw += (lw ? space : 0) + ww + 2 * pad;
    }
    const y0 = cy - (lines.length - 1) * size * lh * 0.5, out = [];
    lines.forEach((ln, li) => {
      const total = ln.reduce((a, w) => a + w.width + 2 * w.pad, 0) + space * (ln.length - 1);
      let x = CX - total / 2;
      for (const w of ln) { x += w.pad; out.push({ ...w, x, y: y0 + li * size * lh, line: li, nLines: lines.length }); x += w.width + w.pad + space; }
    });
    return out;
  }
  const shadow = (g, on, blur = 18) => { g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = on ? blur : 0; };
  const serifFont = (size, wt = 500) => `italic ${wt} ${size}px ${SERIF}`;

  const S = {};
  const ACC = (p) => p.accent || (V.ep && V.ep.accent) || V.COL.red;   // per-line accent (key words, slabs, rules)
  // classic: italic serif, ghost words wait, words rise in on their time, key words red
  S.serif = (g, t, ws, p, fade, cy) => {
    const size = p.size || 86; g.font = serifFont(size);
    for (const w of lay(g, ws, size, 1.08, cy)) {
      const u = prog(t, w); g.globalAlpha = (GH(0.16) + (1 - GH(0.16)) * E().out(u)) * fade; shadow(g, u > 0);
      g.fillStyle = w.red && u > 0 ? ACC(p) : '#F4F5F7'; popWord(g, w, u, size, () => g.fillText(w.txt, w.x, w.y + (1 - E().out(u)) * RISE()));
    }
  };
  // proverb: words come into focus out of a blur, a large faint quotation mark behind, an attribution line after
  S.quote = (g, t, ws, p, fade, cy) => {
    const size = p.size || 78; g.font = serifFont(size, 500);
    const L = lay(g, ws, size, 1.1, cy - 10);
    const left = Math.min(...L.map((w) => w.x)), top = Math.min(...L.map((w) => w.y)) - size * 0.7;
    g.save(); g.font = serifFont(300, 600); g.fillStyle = ACC(p); g.globalAlpha = 0.28 * fade * V.clamp((t - p.at + 0.1) / 0.3);
    g.fillText('“', left - 120, top + 190); g.restore();
    g.font = serifFont(size, 500);
    for (const w of L) {
      const u = V.clamp((t - w.t + 0.04) / 0.32);
      g.save(); g.globalAlpha = (GH(0.1) + (1 - GH(0.1)) * E().out(u)) * fade; g.filter = u < 1 ? `blur(${(1 - E().out(u)) * 9}px)` : 'none';
      shadow(g, u > 0.5); g.fillStyle = w.red && u > 0.3 ? ACC(p) : '#F4F5F7'; g.fillText(w.txt, w.x, w.y); g.restore();
    }
    if (p.attrib) {
      const last = ws[ws.length - 1], a = V.clamp((t - last.t - 0.25) / 0.35) * fade;
      const y = L[L.length - 1].y + 62;
      g.save(); g.globalAlpha = a; g.font = `600 20px ${SANS}`; g.letterSpacing = '9px'; g.fillStyle = '#9a9da7'; g.textAlign = 'center';
      g.fillText(p.attrib, CX + 4, y); const tw = g.measureText(p.attrib).width;
      g.strokeStyle = 'rgba(224,52,74,0.8)'; g.lineWidth = 2; const k = E().out(V.clamp((t - last.t - 0.25) / 0.5)) * 70;
      g.beginPath(); g.moveTo(CX - tw / 2 - 20, y - 7); g.lineTo(CX - tw / 2 - 20 - k, y - 7); g.moveTo(CX + tw / 2 + 20, y - 7); g.lineTo(CX + tw / 2 + 20 + k, y - 7); g.stroke();
      g.restore();
    }
  };
  // kinetic: bold uppercase sans, each word punches in on its beat; key words on a red slab
  S.pop = (g, t, ws, p, fade, cy) => {
    const size = p.size || 70; g.font = `800 ${size}px ${SANS}`; g.letterSpacing = '1px';
    for (const w of lay(g, ws, size, 1.12, cy + 20, { upper: true, spaceMul: 1.1, pad: 18 })) {
      const u = V.clamp((t - w.t + 0.02) / 0.2); if (u <= 0) continue;
      const k = 0.55 + 0.45 * E().back(u), cx = w.x + w.width / 2, my = w.y - size * 0.36;
      g.save(); g.globalAlpha = V.clamp(u * 4) * fade; g.translate(cx, my); g.scale(k, k); g.translate(-cx, -my);
      if (w.red) {
        const sx = E().out(V.clamp((t - w.t) / 0.16));
        g.fillStyle = ACC(p); g.save(); g.translate(cx, my); g.scale(sx, 1); g.rotate(-0.025);
        V.roundRect(g, -w.width / 2 - 16, -size * 0.56, w.width + 32, size * 1.08, 8); g.fill(); g.restore();
      } else shadow(g, true, 14);
      g.fillStyle = '#F4F5F7'; g.fillText(w.txt, w.x, w.y);
      g.restore();
    }
  };
  // typewriter: letters type out at speaking pace, a red cursor blinks at the end
  S.type = (g, t, ws, p, fade, cy) => {
    const size = p.size || 56; g.font = `500 ${size}px ${SANS}`; g.letterSpacing = '3px';
    const L = lay(g, ws, size, 1.25, cy + 10);
    let cur = null;
    L.forEach((w, i) => {
      const nx = i + 1 < L.length ? L[i + 1].t : w.t + 0.4, d = Math.max(0.08, Math.min(0.32, nx - w.t));
      const n = Math.floor(V.clamp((t - w.t) / d) * w.txt.length + (t >= w.t ? 1 : 0));
      if (n <= 0) return;
      const s = w.txt.slice(0, Math.min(n, w.txt.length));
      g.globalAlpha = fade; shadow(g, true, 10); g.fillStyle = w.red ? ACC(p) : '#E8EAEE'; g.fillText(s, w.x, w.y);
      cur = [w.x + g.measureText(s).width + 6, w.y];
    });
    if (cur && Math.floor(t * 3.2) % 2 === 0) { g.globalAlpha = fade; shadow(g, false); g.fillStyle = ACC(p); g.fillRect(cur[0], cur[1] - size * 0.78, 5, size * 0.92); }
  };
  // dissolve: an elegant line that comes apart letter by letter and drifts away
  S.dissolve = (g, t, ws, p, fade, cy) => {
    const size = p.size || 86; g.font = serifFont(size);
    const D = ws[ws.length - 1].t + (p.hold || 0.35);
    let ci = 0;
    for (const w of lay(g, ws, size, 1.08, cy)) {
      const u = prog(t, w);
      let x = w.x;
      for (const ch of w.txt) {
        const cw = g.measureText(ch).width, v = E().in(V.clamp((t - D - ci * 0.014) / 0.55)), r = (V.hash(ci, 7) + 1) / 2;
        g.save(); g.globalAlpha = (GH(0.16) + (1 - GH(0.16)) * E().out(u)) * (1 - v) * fade;
        if (v > 0) g.filter = `blur(${v * 8}px)`; shadow(g, u > 0 && v < 0.3);
        g.fillStyle = w.red && u > 0 ? ACC(p) : '#F4F5F7';
        g.translate(x + cw / 2 + v * (20 + 40 * r), w.y - v * (40 + 60 * r) + (1 - E().out(u)) * RISE()); g.rotate(v * (r - 0.5) * 1.6);
        g.fillText(ch, -cw / 2, 0); g.restore();
        x += cw; ci++;
      }
    }
  };
  // editorial stack: small tracked capitals lead into one big italic word, a red hairline between them
  S.stack = (g, t, ws, p, fade, cy) => {
    let k = ws.findIndex((w) => w.red); if (k < 0) k = ws.length - 1;
    const lead = ws.slice(0, k), key = ws.slice(k);
    g.font = `600 30px ${SANS}`; g.letterSpacing = '9px';
    for (const w of lay(g, lead, 30, 1.3, cy - 128, { upper: true, spaceMul: 1.3 })) {
      const u = prog(t, w, 0.2); g.globalAlpha = (GH(0.14) + (1 - GH(0.14)) * E().out(u)) * fade; shadow(g, u > 0, 10);
      g.fillStyle = '#C9CBD3'; g.fillText(w.txt, w.x + (1 - E().out(u)) * -10, w.y);
    }
    g.letterSpacing = '0px';
    let size = p.size || 138; g.font = serifFont(size, 500);
    const kw = key.reduce((a, w) => a + g.measureText(w.w + ' ').width, 0);
    if (kw > MAXW) { size *= MAXW / kw; g.font = serifFont(size, 500); }
    const k0 = key[0].t, lineU = E().out(V.clamp((t - k0 + 0.1) / 0.35));
    g.save(); g.globalAlpha = fade; g.strokeStyle = ACC(p); g.lineWidth = 3; g.beginPath(); g.moveTo(CX - 90 * lineU, cy - 92); g.lineTo(CX + 90 * lineU, cy - 92); g.stroke(); g.restore();
    const base = cy + 28;
    for (const w of lay(g, key, size, 1, base)) {
      const u = E().out(V.clamp((t - w.t + 0.03) / 0.3));
      g.save(); g.beginPath(); g.rect(0, base - size * 1.05, V.W, size * 1.35); g.clip();
      g.globalAlpha = (GH(0.1) + (1 - GH(0.1)) * u) * fade; shadow(g, u > 0.3, 22);
      g.fillStyle = w.red && u > 0.2 ? ACC(p) : '#F4F5F7'; g.fillText(w.txt, w.x, w.y + (1 - u) * size * 0.55); g.restore();
    }
  };
  // whisper: light italics whose tracking slowly opens (a breath); with p.fade the words let go one by one
  S.whisper = (g, t, ws, p, fade, cy) => {
    const size = p.size || 74, open = V.clamp((t - p.at) / 1.6);
    g.font = serifFont(size, 400); g.letterSpacing = `${(2 + 12 * E().out(open)).toFixed(1)}px`;
    const last = ws[ws.length - 1].t;
    lay(g, ws, size, 1.1, cy, { lower: !!p.lower }).forEach((w, i) => {
      const u = prog(t, w, 0.3), out = p.fade ? E().inOut(V.clamp((t - last - 0.15 - i * 0.09) / 0.45)) : 0;
      g.save(); g.globalAlpha = (GH(0.12) + (0.9 - GH(0.12)) * E().out(u)) * (1 - out) * fade; if (out > 0) g.filter = `blur(${out * 6}px)`;
      shadow(g, u > 0, 16); g.fillStyle = w.red && u > 0 ? ACC(p) : '#E3E5EA'; g.fillText(w.txt, w.x, w.y - out * 14); g.restore();
    });
  };
  // underline: the serif line, and a red brush stroke sweeps under each key word after it lands
  S.underline = (g, t, ws, p, fade, cy) => {
    const size = p.size || 86; g.font = serifFont(size);
    for (const w of lay(g, ws, size, 1.08, cy)) {
      const u = prog(t, w); g.globalAlpha = (GH(0.16) + (1 - GH(0.16)) * E().out(u)) * fade; shadow(g, u > 0);
      g.fillStyle = '#F4F5F7'; popWord(g, w, u, size, () => g.fillText(w.txt, w.x, w.y + (1 - E().out(u)) * RISE()));
      if (w.red) {
        const v = E().inOut(V.clamp((t - w.t - 0.08) / 0.32)); if (v <= 0) continue;
        g.save(); g.globalAlpha = fade; shadow(g, false); g.strokeStyle = ACC(p); g.lineCap = 'round'; g.lineWidth = 8;
        const y = w.y + 16; g.beginPath(); g.moveTo(w.x - 6, y + 4);
        for (let i = 1; i <= 20; i++) { const q = (i / 20) * v; g.lineTo(w.x - 6 + (w.width + 12) * q, y + 4 - Math.sin(q * Math.PI) * 6 - q * 3); }
        g.stroke(); g.restore();
      }
    }
  };
  // karaoke: the whole line waits in grey, a white tile slides from word to word with the voice
  S.karaoke = (g, t, ws, p, fade, cy) => {
    const size = p.size || 58; g.font = `600 ${size}px ${SANS}`; g.letterSpacing = '0.5px';
    const L = lay(g, ws, size, 1.35, cy + 10, { spaceMul: 1.35 });
    let i = -1; L.forEach((w, j) => { if (t >= w.t - 0.02) i = j; });
    if (i >= 0) {
      const a = L[Math.max(0, i - 1)], b = L[i], m = i > 0 && a.line === b.line ? E().out(V.clamp((t - b.t + 0.02) / 0.1)) : 1;
      const x = V.lerp(a.x, b.x, m), w = V.lerp(a.width, b.width, m), out = V.clamp((t - L[L.length - 1].t - 0.45) / 0.2);
      g.save(); g.globalAlpha = fade * (1 - out); shadow(g, false); g.fillStyle = b.red ? ACC(p) : '#F4F5F7';
      V.roundRect(g, x - 14, b.y - size * 0.8, w + 28, size * 1.06, 10); g.fill(); g.restore();
      L.forEach((w2, j) => { w2.boxed = j === i && out < 0.5; });
    }
    for (const w of L) {
      const said = t >= w.t - 0.02;
      g.globalAlpha = (said ? 1 : 0.32) * fade; shadow(g, !w.boxed, 12);
      g.fillStyle = w.boxed ? (w.red ? '#fff' : '#0d0e12') : w.red && said ? ACC(p) : '#F4F5F7'; g.fillText(w.txt, w.x, w.y);
    }
  };
  // outline: hollow capitals wait on screen, colour pours into each one as it is said
  S.outline = (g, t, ws, p, fade, cy) => {
    const size = p.size || 88; g.font = `800 ${size}px ${SANS}`; g.letterSpacing = '2px';
    for (const w of lay(g, ws, size, 1.08, cy + 20, { upper: true })) {
      const u = E().inOut(V.clamp((t - w.t + 0.02) / 0.24));
      g.save(); g.globalAlpha = 0.6 * fade; g.strokeStyle = '#F4F5F7'; g.lineWidth = 2.2; g.strokeText(w.txt, w.x, w.y); g.restore();
      if (u > 0) { g.save(); g.beginPath(); g.rect(w.x - 4, w.y - size, (w.width + 8) * u, size * 1.3); g.clip(); g.globalAlpha = fade; shadow(g, true, 14); g.fillStyle = w.red ? ACC(p) : '#F4F5F7'; g.fillText(w.txt, w.x, w.y); g.restore(); }
    }
  };
  // strike: key words are said, then struck through in red and dimmed
  S.strike = (g, t, ws, p, fade, cy) => {
    const size = p.size || 86; g.font = serifFont(size);
    for (const w of lay(g, ws, size, 1.08, cy)) {
      const u = prog(t, w), v = w.red ? E().inOut(V.clamp((t - w.t - 0.12) / 0.2)) : 0;
      g.globalAlpha = (GH(0.16) + (1 - GH(0.16)) * E().out(u)) * (1 - 0.5 * v) * fade; shadow(g, u > 0);
      g.fillStyle = '#F4F5F7'; popWord(g, w, u, size, () => g.fillText(w.txt, w.x, w.y + (1 - E().out(u)) * RISE()));
      if (v > 0) { g.save(); g.globalAlpha = fade; shadow(g, false); g.strokeStyle = ACC(p); g.lineWidth = 7; g.lineCap = 'round'; const y = w.y - size * 0.26; g.beginPath(); g.moveTo(w.x - 8, y + 3); g.lineTo(w.x - 8 + (w.width + 16) * v, y - 3); g.stroke(); g.restore(); }
    }
  };
  // giant: one word, huge, letters rise in a stagger; a tracked index label above (01 / 04)
  S.giant = (g, t, ws, p, fade, cy) => {
    const size = p.size || 156; g.font = serifFont(size, 500);
    const w = ws[0], word = ws.map((x) => x.w).join(' '), tw = g.measureText(word).width;
    let x = CX - tw / 2, i = 0;
    for (const ch of word) {
      const cw = g.measureText(ch).width, u = E().out(V.clamp((t - w.t + 0.03 - i * 0.025) / 0.28));
      g.save(); g.beginPath(); g.rect(0, cy + 70 - size * 1.1, V.W, size * 1.25); g.clip();
      g.globalAlpha = u * fade; shadow(g, true, 24); g.fillStyle = w.red ? ACC(p) : '#F4F5F7'; g.fillText(ch, x, cy + 70 + (1 - u) * size * 0.6); g.restore();
      x += cw; i++;
    }
    if (p.index) { g.save(); g.globalAlpha = fade * V.clamp((t - w.t + 0.05) / 0.2); g.font = `600 22px ${SANS}`; g.letterSpacing = '10px'; g.fillStyle = '#9a9da7'; g.textAlign = 'center'; g.fillText(p.index, CX + 5, cy - 110); g.restore(); }
  };
  // redact: the key word starts as a blacked-out bar; on its beat the bar slides off and the word is revealed
  S.redact = (g, t, ws, p, fade, cy) => {
    const size = p.size || 88; g.font = serifFont(size);
    for (const w of lay(g, ws, size, 1.08, cy)) {
      const u = prog(t, w);
      if (w.red) {
        const v = E().inOut(V.clamp((t - w.t + 0.02) / 0.3));
        g.save(); g.globalAlpha = fade * (EP().captionGhost === 0 ? V.clamp((t - w.t + 0.2) / 0.1) : 1); shadow(g, true); g.fillStyle = ACC(p); g.fillText(w.txt, w.x, w.y);
        shadow(g, false); g.fillStyle = '#F4F5F7'; const bx = w.x - 8 + (w.width + 16) * v; g.fillRect(bx, w.y - size * 0.8, (w.width + 16) * (1 - v), size * 1.02);
        g.restore();
      } else { g.globalAlpha = (GH(0.16) + (1 - GH(0.16)) * E().out(u)) * fade; shadow(g, u > 0); g.fillStyle = '#F4F5F7'; popWord(g, w, u, size, () => g.fillText(w.txt, w.x, w.y + (1 - E().out(u)) * RISE())); }
    }
  };
  S.none = () => {};   // narration kept only for word timing (captions drawn by V.drawCaptions)
  V.captionStyles = S;

  // ── caption cards: episode.captions = [{ at, end, lines: ['LINE 1', 'LINE 2'], style: 'A'|'B', size, color,
  //      hl: [{ words: ['NO', 'ONE'], at, color }] }]
  //   A = bold uppercase sans (min 64 px), B = serif italic 600. The whole card pops in over 4 frames (scale 0.92→1, opacity 0→1);
  //   a highlighted word switches colour exactly at its spoken time (with a 3-frame 6% punch). Fits inside ep.captionBox.
  V.drawCaptions = function (g, t) {
    const ep = V.ep, box = ep.captionBox || { x0: 80, x1: 940, cy: 420 }, cx = (box.x0 + box.x1) / 2, maxW = box.x1 - box.x0;
    for (const c of ep.captions) {
      if (t < c.at || t >= c.end) continue;
      const k = c.at <= 0 ? 1 : V.clamp((t - c.at) / (4 / 30)), sc0 = 0.92 + 0.08 * k;   // a card at frame 0 is fully there on frame 0
      const B = c.style === 'B', SUB = c.style === 'S';   // S = film subtitle (upright serif)
      let size = c.size || (B ? 96 : 76);
      const font = (sz) => (SUB ? `400 ${sz}px "Instrument Serif", serif` : B ? `italic 600 ${sz}px ${SERIF}` : `800 ${sz}px ${SANS}`);
      g.save(); g.textBaseline = 'alphabetic'; g.letterSpacing = B ? '0px' : '1px';
      g.font = font(size);
      const widest = Math.max(...c.lines.map((l) => g.measureText(l).width));
      if (widest > maxW) { size = Math.max(SUB ? 52 : B ? 80 : 64, Math.floor(size * maxW / widest)); g.font = font(size); }
      const cy0 = c.cy || box.cy, lh = size * (B || SUB ? 1.05 : 1.08), y0 = cy0 - (c.lines.length - 1) * lh / 2 + size * 0.35;
      g.translate(cx, cy0); g.scale(sc0, sc0); g.translate(-cx, -cy0); g.globalAlpha = k * (c.end - t < 0.12 ? (c.end - t) / 0.12 : 1);
      const sp = g.measureText(' ').width;
      c.lines.forEach((line, li) => {
        const words = line.split(' '), ws = words.map((w) => g.measureText(w).width);
        let x = cx - (ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1)) / 2;
        const y = y0 + li * lh;
        words.forEach((w, wi) => {
          const bare = w.replace(/[.,!?:]+$/, '');
          const h = (c.hl || []).find((h) => h.words.includes(bare) && (h.line == null || h.line === li));
          const on = h && t >= h.at;
          const punch = on ? 1 + 0.06 * Math.sin(V.clamp((t - h.at) / (3 / 30)) * Math.PI) : 1;
          g.save(); g.translate(x + ws[wi] / 2, y - size * 0.35); g.scale(punch, punch);
          g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 14;
          g.fillStyle = on ? h.color : (c.color || '#F4F5F7'); g.fillText(w, -ws[wi] / 2, size * 0.35); g.restore();
          x += ws[wi] + sp;
        });
      });
      g.restore();
    }
  };

  V.drawNarration = function (g, t) {
    const ep = V.ep;
    const all = V.narrationWords(ep);
    let cur = all.filter((w) => t >= ep.narration[w.phrase].at - 0.02 && t < w.end);
    if (!cur.length) return;
    const last = Math.max(...cur.map((w) => w.phrase)); cur = cur.filter((w) => w.phrase === last);   // only the current line (no 1-frame overlap at a hand-off)
    const p = ep.narration[cur[0].phrase];
    if (ep.narrationBox) { CX = (ep.narrationBox.x0 + ep.narrationBox.x1) / 2; MAXW = ep.narrationBox.x1 - ep.narrationBox.x0 - 20; }
    const fade = cur[0].end !== Infinity ? V.clamp((cur[0].end - t) / 0.12) : 1;
    g.save();
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    (S[p.style || ep.captionStyle || 'serif'] || S.serif)(g, t, cur, p, fade, ep.narrationY || 430);
    g.restore();
  };

  // is the narrator speaking at time t? returns mouth openness 0..1 (syllable-ish flap while a word is being said)
  V.speaking = function (t) {
    const ws = V.narrationWords(V.ep);
    for (const w of ws) if (t >= w.t && t < w.t + Math.max(0.2, w.w.length * 0.045)) return 0.35 + 0.65 * Math.abs(Math.sin((t - w.t) * 22));
    return 0;
  };

  V.drawPanel = function (g, p) {
    const f = p.feather || 90;
    g.save();
    let gr = g.createLinearGradient(0, p.top - f, 0, p.top + f * 0.5);
    gr.addColorStop(0, 'rgba(5,5,7,1)'); gr.addColorStop(1, 'rgba(5,5,7,0)');
    g.fillStyle = '#050507'; g.fillRect(0, 0, V.W, p.top - f);
    g.fillStyle = gr; g.fillRect(0, p.top - f, V.W, f * 1.5);
    gr = g.createLinearGradient(0, p.bottom - f * 0.5, 0, p.bottom + f);
    gr.addColorStop(0, 'rgba(5,5,7,0)'); gr.addColorStop(1, 'rgba(5,5,7,1)');
    g.fillStyle = gr; g.fillRect(0, p.bottom - f * 0.5, V.W, f * 1.5);
    g.fillStyle = '#050507'; g.fillRect(0, p.bottom + f, V.W, V.H);
    g.restore();
  };
})();
