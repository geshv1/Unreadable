/* "Same age. Same city." — 10-second visual, no narrator. ONE idea: whoever flinches first, loses.
   Hook (0–2.6 s): the Reactive throws a feint — the Unreadable does not move a millimetre. Then the Unreadable twitches a shoulder,
   barely a feint at all, and the Reactive panics: covers up, jumps back, stumbles. He reacted to nothing. Then two everyday "feints"
   (a comment, a shoulder), the payoff (every reaction is a handle) and the Unreadable alone in his light.
   Minimal text, the Ep. 2 look (floor + star dust, Ep. 2 brightness), crisp (no motion blur), hard cuts, no sound effects. */
V.EPISODE = {
  id: 'ep27-flinch', series: 'Same age. Same city.', episode: 27, handle: '@GESHV1', title: 'whoever-flinches-first',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.92, zoom: 0.9, smooth: 0.03, steadyHair: 'buzz',
  labelNames: { reactive: 'REACTIVE', steady: 'UNREADABLE' }, labels: false,
  stars: true, dust: true, grid: true, gridBoost: 0.9,
  hq: { motionBlur: 1, shutter: 0, bloom: 0.15 },
  transition: { type: 'cut' },
  loudness: { lufs: -14, tp: -1.5 },
  scenes: [
    { id: 'hook', dur: 2.6, set: 'stage', action: 'f_hook', labels: true, top: '', headline: '' },   // its line is drawn by the action, on the flinch
    { id: 'comment', dur: 1.7, set: 'stage', action: 'f_comment', top: 'A COMMENT', headline: '' },
    { id: 'shoulder', dur: 1.7, set: 'stage', action: 'f_shoulder', top: 'A SHOULDER', headline: '' },
    { id: 'handles', dur: 2.0, set: 'stage', action: 'f_handles', top: '', headline: 'Every reaction is a handle.', red: 'handle.' },
    { id: 'end', dur: 2.0, set: 'stage', action: 'f_end', top: '', headline: 'Stay unreadable.', red: 'unreadable.' },
  ],
  sfx: [],
};
