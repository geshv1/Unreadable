/* "Same age. Same city." — REACTIVE vs STEADY · ONE RULE PER EPISODE: Consistency.
   Exactly the Ep. 2 format (dark stage, red/white spotlights following each man, REACTIVE / STEADY labels, small spaced top line,
   big italic headline with the key word in red, a subline, the red swipe between scenes), with the characters' newer mechanics:
   temporal smoothing, planted-feet walking, the bounce, Steady's composed-but-confident faces. Physical sound only. */
V.EPISODE = {
  id: 'ep21-consistency',
  series: 'Same age. Same city.',
  episode: 21,
  handle: '@GESHV1',
  title: 'reactive-vs-steady-consistency',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.92, zoom: 0.82, smooth: 0.045,
  stars: false, dust: false, grid: false,
  hq: { motionBlur: 5, shutter: 0.55, bloom: 0.25 },
  loudness: { lufs: -14, tp: -1.5 },
  assets: { cover: 'assets/cover-unreadable.jpg' },
  scenes: [
    { id: 'hook', dur: 1.4, set: 'stage', action: 'c_hook',
      top: 'SAME AGE. SAME CITY. — RULE V', headline: 'One rule: consistency.', red: 'consistency.' },
    { id: 'day1', dur: 3.3, set: 'gym', action: 'c_day1',
      top: 'DAY 1', headline: 'Consistency beats intensity.', red: 'intensity.', sub: 'One goes all in. One just starts.' },
    { id: 'day4', dur: 3.2, set: 'room', action: 'c_day4',
      top: 'DAY 4', headline: 'Motivation leaves.', red: 'leaves.', sub: 'One waits to feel ready. One shows up anyway.' },
    { id: 'day30', dur: 3.2, set: 'night', action: 'c_day30',
      top: 'DAY 30', headline: 'Monday, again.', red: 'again.', sub: 'One keeps restarting. One never stopped.' },
    { id: 'day365', dur: 3.3, set: 'rooftop', action: 'c_day365',
      top: 'DAY 365', headline: 'Same year. Different man.', red: 'Different', sub: 'Small. Daily. Unseen.' },
    { id: 'end', dur: 4.8, set: 'stage', action: 'c_end',
      top: 'YOU WATCHED TILL THE END', headline: "That's already day one.", red: 'day one.',
      sub: 'Take the free quiz — then get the book. Link in bio.', subColor: '#F4F5F7', sub2: '@GESHV1' },
  ],
  sfx: [
    { scene: 'day1', at: 2.0, id: 'bump', gain: -4, args: { seed: 31, heavy: 1.8 }, note: 'the barbell crashes down' },
    { scene: 'day4', at: 0.1, id: 'notify', gain: -10, args: { chime: false, seed: 32 }, note: 'the alarm vibrates' },
    { scene: 'day4', at: 1.6, id: 'bump', gain: -14, args: { seed: 33, heavy: 0.6 }, note: 'the gym bag on his shoulder' },
    { scene: 'day365', at: 0.2, id: 'bump', gain: -9, args: { seed: 34, heavy: 1.2 }, note: 'the year lands' },
  ],
};
