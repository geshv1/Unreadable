/* "Same age. Same city." — REACTIVE vs UNREADABLE (label; the rig is still V.St) · ONE RULE PER EPISODE: Consistency.
   Exactly the Ep. 2 format (dark stage, red/white spotlights following each man, REACTIVE / STEADY labels, small spaced top line,
   big italic headline with the key word in red, a subline, the red swipe between scenes), with the characters' newer mechanics:
   temporal smoothing, planted-feet walking, the bounce, Steady's composed-but-confident faces. No sound effects (the owner removed them). */
V.EPISODE = {
  id: 'ep21-consistency',
  series: 'Same age. Same city.',
  episode: 21,
  handle: '@GESHV1',
  title: 'reactive-vs-unreadable-consistency',
  fps: 30, width: 1080, height: 1920,
  vignette: 1.0, grade: { color: '#05070d', amount: 0.55 },   // darker, cinematic: crushed blacks, a cold edge (soft-light)
  zoom: 0.9, labelNames: { reactive: 'REACTIVE', steady: 'UNREADABLE' }, labels: false,   // labels only in the hook + DAY 365 smooth: 0.045,
  stars: true, dust: true, grid: true, gridBoost: 0.9,
  hq: { motionBlur: 5, shutter: 0.55, bloom: 0.25 },
  loudness: { lufs: -14, tp: -1.5 },
  assets: { cover: 'assets/cover-unreadable.jpg' },
  scenes: [
    { id: 'hook', dur: 2.3, set: 'stage', action: 'c_hook', labels: true, cam: { zoom: [0.86, 1.0], ease: 'inOut' },
      top: 'SAME AGE. SAME CITY. — RULE V', headline: 'One rule: consistency.', red: 'consistency.' },
    { id: 'day1', dur: 3.3, set: 'gym', action: 'c_day1',
      top: 'DAY 1', headline: 'Consistency beats intensity.', red: 'intensity.', sub: 'One goes all in. One just starts.' },
    { id: 'day4', dur: 3.2, set: 'room', action: 'c_day4',
      top: 'DAY 4', headline: 'Motivation leaves.', red: 'leaves.', sub: 'One waits to feel ready. One shows up anyway.' },
    { id: 'day30', dur: 3.2, set: 'night', action: 'c_day30',
      top: 'DAY 30', headline: 'Monday, again.', red: 'again.', sub: 'One keeps restarting. One never stopped.' },
    { id: 'day365', dur: 3.3, set: 'rooftop', action: 'c_day365', labels: true,
      top: 'DAY 365', headline: 'Same year. Different man.', red: 'Different', sub: 'Small. Daily. Unseen.' },
    { id: 'end', dur: 4.5, set: 'stage', action: 'c_end', labels: false, grade: { color: '#05070d', amount: 0.3 },
      top: '', headline: "That's already day one.", red: 'day one.' },   // + "Who are you when no one's watching? Find out now." drawn by the action
  ],
  sfx: [],
};
