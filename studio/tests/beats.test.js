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
    for (const style of Object.keys(BE.STYLES)) for (const mood of (BE.STYLES[style].moods || Object.keys(BE.MOODS))) {
      const p = BE.generate({ style, mood, seed: 4242 });
      const same = JSON.stringify(p) === JSON.stringify(BE.generate({ style, mood, seed: 4242 }));
      const other = BE.generate({ style, mood, seed: 9191 });
      const differ = JSON.stringify(p.events) !== JSON.stringify(other.events) || JSON.stringify(p.fx) !== JSON.stringify(other.fx);
      const all = stats((await BE.renderWav(p, {}, 1)).buffer);
      const percOnly = stats((await BE.renderWav(p, { drums: 0, bass: 0, chords: 0, melody: 0 }, 1)).buffer);
      const ev = p.events, by = (i) => ev.filter(e => e.i === i);
      const id = {
        glideLeads: by('lead').filter(e => e.from != null).length, lead: p.fx.lead, bass: p.fx.bass, chord: p.fx.chord, swing: p.swing,
        hatRolls: by('hat').filter(e => Math.abs(e.s - Math.round(e.s)) > 1e-6 && Math.abs(e.s * 3 - Math.round(e.s * 3)) > 1e-6).length,
        jitter: ev.filter(e => e.j).length, bassGlideShare: by('bass').length ? by('bass').filter(e => e.g != null).length / by('bass').length : 0
      };
      out.push({ style, mood, bpm: p.bpm, key: p.key, rms: +all.rms.toFixed(3), peak: +all.peak.toFixed(2), nan: all.nan, percRms: +percOnly.rms.toFixed(4), same, differ, id });
    }
    // ---- song form ----
    const songs = [];
    const G = { kick: 'drums', snare: 'drums', clap: 'drums', hat: 'drums', ohat: 'drums', bass: 'bass', chord: 'chords', lead: 'melody' };
    for (const style of Object.keys(BE.STYLES)) {
      const p = BE.generate({ style, seed: 4242, form: 'song' });
      const sec = (name, n) => p.sections.filter(s => s.name === name)[n || 0];
      const inSec = (s) => p.events.filter(e => e.s >= s.start && e.s < s.start + s.bars * 16);
      const count = (list, i) => list.filter(e => e.i === i).length;
      const intro = inSec(sec('Intro')), verse = inSec(sec('Verse')), hook = inSec(sec('Hook')), brk = inSec(sec('Break'));
      songs.push({ style, len: p.len, names: p.sections.map(s => s.name).join(','),
        introKickBass: count(intro, 'kick') + count(intro, 'bass'),
        verseLeadPerBar: count(verse, 'lead') / 8, hookLeadPerBar: count(hook, 'lead') / 8,
        breakKick: count(brk, 'kick'), breakChord: count(brk, 'chord'),
        loopLen: BE.generate({ style, seed: 4242 }).len,
        same: JSON.stringify(p) === JSON.stringify(BE.generate({ style, seed: 4242, form: 'song' })) });
    }
    const slow = BE.generate({ style: 'lofi', mood: 'sad', seed: 4242, form: 'song', bpm: 66 });
    const t0 = Date.now(), rendered = await BE.renderWav(slow, {});
    const songStats = stats(rendered.buffer);
    return { out, songs, song: { mb: +(rendered.blob.size / 1048576).toFixed(1), secs: +rendered.buffer.duration.toFixed(1), renderMs: Date.now() - t0, peak: +songStats.peak.toFixed(2), rms: +songStats.rms.toFixed(3) } };
  });
  const { out: res0, songs, song } = res;
  console.table(songs); console.log('full slow song:', song);
  for (const s of songs) {
    assert.equal(s.len, 832, s.style + ' song length'); assert.equal(s.loopLen, 64, s.style + ' loop length'); assert(s.same, s.style + ' song repeatable');
    assert.equal(s.names, 'Intro,Verse,Hook,Verse,Hook,Break,Hook,Outro', s.style);
    assert.equal(s.introKickBass, 0, s.style + ' intro has kick/bass');
    assert(s.hookLeadPerBar > s.verseLeadPerBar, s.style + ' hook should carry more melody');
    assert(s.breakKick === 0 || s.breakChord === 0, s.style + ' break should drop drums or chords');
  }
  assert(song.peak < 0.95 && song.rms > 0.02, 'song level'); assert(song.mb < 40, 'song file too big ' + song.mb);
  assert(song.renderMs < 30000, 'exporting the full song is too slow: ' + song.renderMs + ' ms');
  console.table(res0.filter(r => r.mood === 'dark' || ['oldschool', 'gfunk'].includes(r.style)).map(({ id, ...r }) => r));
  for (const r of res0) {
    const id = r.style + '/' + r.mood;
    assert(r.same, id + ' not repeatable'); assert(r.differ, id + ' two seeds sound the same');
    assert(r.rms > 0.02, id + ' too quiet ' + r.rms); assert(r.peak < 0.95, id + ' too close to clipping ' + r.peak); assert.equal(r.nan, 0, id);
    assert(r.percRms > 0.001, id + ' Perc part silent');
    const x = r.id;
    if (r.style === 'gfunk') {
      assert(x.glideLeads >= 6, id + ' G-Funk needs sliding leads, got ' + x.glideLeads);
      assert.equal(x.lead, 'whistle', id); assert.equal(x.bass, 'synbass', id); assert.equal(x.hatRolls, 0, id + ' no trap rolls');
    }
    if (r.style === 'oldschool') {
      assert.equal(x.bass, 'ebass', id); assert(x.swing >= 0.1, id + ' swing');
      assert(['rhodes', 'horn', 'gtr', 'keys'].includes(x.chord) || ['rhodes', 'horn', 'gtr', 'keys'].includes(x.lead), id + ' classic instruments');
      assert(x.jitter > 0, id + ' humanized'); assert.equal(x.hatRolls, 0, id + ' no trap rolls');
    }
    if (r.style === 'ukdrill') assert(x.bassGlideShare >= 0.5, id + ' 808 slides ' + x.bassGlideShare);
  }
  for (const s of ['oldschool', 'gfunk', 'ukdrill']) assert(res0.some(r => r.style === s), s + ' style missing');
  console.log('moods per style:', [...new Set(res0.map(r => r.style))].map(s => s + ':' + res0.filter(r => r.style === s).length).join(' '));
  console.log('beats ok: ' + res0.length + ' style×mood combinations');
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
