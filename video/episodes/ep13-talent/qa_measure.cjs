// Measures every caption card in the browser (same fonts + fit logic as V.drawCaptions): fitted px size, widest line, box.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(__dirname, '../../engine/index.html') + '?ep=ep13-talent'); await p.evaluate(() => V.ready);
  const r = await p.evaluate(() => {
    const ep = V.ep, box = ep.captionBox, g = document.createElement('canvas').getContext('2d'), maxW = box.x1 - box.x0;
    const SERIF = '"Cormorant Garamond", "Instrument Serif", serif', SANS = '"Archivo", "Helvetica Neue", Arial, sans-serif';
    return ep.captions.map((c) => { const B = c.style === 'B'; let size = c.size || (B ? 96 : 76); const font = (sz) => (B ? `italic 600 ${sz}px ${SERIF}` : `800 ${sz}px ${SANS}`);
      g.letterSpacing = B ? '0px' : '1px'; g.font = font(size); let w = Math.max(...c.lines.map((l) => g.measureText(l).width));
      if (w > maxW) { size = Math.max(B ? 80 : 64, Math.floor(size * maxW / w)); g.font = font(size); w = Math.max(...c.lines.map((l) => g.measureText(l).width)); }
      const lh = size * (B ? 1.05 : 1.08), h = lh * c.lines.length; return { text: c.lines.join(' / '), style: c.style, size, width: Math.round(w), x0: Math.round((box.x0 + box.x1) / 2 - w / 2), x1: Math.round((box.x0 + box.x1) / 2 + w / 2), y0: Math.round(box.cy - h / 2), y1: Math.round(box.cy + h / 2), at: c.at, words: c.lines.join(' ').split(' ').length }; });
  });
  console.log(JSON.stringify(r)); await b.close();
})();
