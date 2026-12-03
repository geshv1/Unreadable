/* "Same age. Same city." — REACTIVE vs UNREADABLE · ONE RULE PER EPISODE: Not everything deserves a reaction. No narrator.
   Ep. 2 format (dark stage, red/white spotlights, top line + big italic headline with the red key word + subline, the red swipe between
   scenes), the Ep. 2 floor + star dust at Ep. 2 brightness, crisp (no motion blur). The Unreadable gets the last word in every scene.
   Hook: already mid-exchange on frame 0 (a cross in slow motion), time snaps back, his counter lands, the camera pulls out. */
V.EPISODE = {
  id: 'ep26-reaction', series: 'Same age. Same city.', episode: 26, handle: '@GESHV1', title: 'not-everything-deserves-a-reaction',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.92, zoom: 0.9, smooth: 0.03, steadyHair: 'buzz',
  labelNames: { reactive: 'REACTIVE', steady: 'UNREADABLE' }, labels: false,
  stars: true, dust: true, grid: true, gridBoost: 0.9,
  hq: { motionBlur: 1, shutter: 0, bloom: 0.15 },
  loudness: { lufs: -14, tp: -1.5 },
  assets: { cover: 'assets/cover-unreadable.jpg' },
  scenes: [
    { id: 'hook', dur: 3.0, set: 'stage', action: 'r_hook', labels: true,
      top: 'SAME AGE. SAME CITY. — RULE VI', headline: 'Not everything deserves a reaction.', red: 'reaction.' },
    { id: 'insult', dur: 3.4, set: 'stage', action: 'r_insult',
      top: 'THE INSULT', headline: 'They want a reaction.', red: 'reaction.', sub: 'One bites. One lets it fall.' },
    { id: 'message', dur: 3.4, set: 'stage', action: 'r_message',
      top: 'THE 2 A.M. MESSAGE', headline: 'Silence is also an answer.', red: 'answer.', sub: 'One replies at 2 a.m. One replies never.' },
    { id: 'control', dur: 3.4, set: 'stage', action: 'r_control', labels: true,
      top: 'A YEAR LATER', headline: 'Whoever controls your reaction, controls you.', red: 'controls', sub: 'One is pulled. One is free.' },
    { id: 'end', dur: 4.3, set: 'stage', action: 'r_end', labels: false,
      top: '', headline: 'How readable are you?', red: 'readable' },
  ],
  sfx: [{ scene: 'hook', at: 0.95, id: 'punch', gain: -8, args: { seed: 61, pan: 0.1 } }],   // the counter lands (physical, the only sound)
};
