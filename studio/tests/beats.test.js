// node studio/tests/beats.test.js — renders every style × mood in Chromium and checks the sound.
const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');

(async () => {
  const b = await chromium.launch();
  const page = await b.newPage();
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ path: path.join(__dirname, '..', 'beats.js') });
  const res = await page.evaluate(async () => {
    const BE = window.BeatEngine, out = [];
    const stats = (buf) => { const d = buf.getChannelData(0); let sum = 0, peak = 0, nan = 0;
      for (let i = 0; i < d.length; i++) { const v = d[i]; if (v !== v) nan++; sum += v * v; peak = Math.max(peak, Math.abs(v)); }
      return { rms: Math.sqrt(sum / d.length), peak, nan }; };
    for (const style of Object.keys(BE.STYLES)) for (const mood of Object.keys(BE.MOODS)) {
      const p = BE.generate({ style, mood, seed: 4242 });
      const same = JSON.stringify(p) === JSON.stringify(BE.generate({ style, mood, seed: 4242 }));
      const other = BE.generate({ style, mood, seed: 9191 });
      const differ = JSON.stringify(p.events) !== JSON.stringify(other.events) || JSON.stringify(p.fx) !== JSON.stringify(other.fx);
      const all = stats((await BE.renderWav(p, {}, 1)).buffer);
      const percOnly = stats((await BE.renderWav(p, { drums: 1, bass: 1, chords: 1, melody: 1 }, 1)).buffer);
      out.push({ style, mood, bpm: p.bpm, key: p.key, rms: +all.rms.toFixed(3), peak: +all.peak.toFixed(2), nan: all.nan, percRms: +percOnly.rms.toFixed(4), same, differ });
    }
    return out;
  });
  console.table(res.filter(r => r.mood === 'dark'));
  for (const r of res) {
    const id = r.style + '/' + r.mood;
    assert(r.same, id + ' not repeatable'); assert(r.differ, id + ' two seeds sound the same');
    assert(r.rms > 0.02, id + ' too quiet ' + r.rms); assert(r.peak < 1, id + ' clips ' + r.peak); assert.equal(r.nan, 0, id);
    assert(r.percRms > 0.001, id + ' Perc part silent');
  }
  console.log('beats ok: ' + res.length + ' style×mood combinations');
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
