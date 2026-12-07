/* "Reactive vs Unreadable", VERTICAL SPLIT COMPARISON (new workflow F). Same characters, stage, type and UI as Ep. 31; only the staging changes:
   full-frame hook → red wipe → two stacked stages (top REACTIVE, bottom UNREADABLE), the same moment in both, 2 lessons → red wipe → full-frame ending + CTA.
   No music; room for a voiceover + sfx afterwards. */
V.EPISODE = {
  id: 'ep33-split', series: 'Reactive vs Unreadable', episode: 33, handle: '@GESHV1', title: 'split-what-boxing-taught-me',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.92, zoom: 0.9, smooth: 0.03, labelY: 1318,
  labelNames: { reactive: 'REACTIVE', steady: 'UNREADABLE' }, labels: true,
  stars: true, dust: true, grid: true, gridBoost: 0.9,
  hq: { motionBlur: 1, shutter: 0, bloom: 0.15 },
  transition: { type: 'swipe', pre: 0.17, post: 0.18, noFlash: true },
  loudness: { lufs: -14, tp: -1.5 },
  scenes: [
    { id: 'hook', dur: 2.4, set: 'ring', action: 's_hook', top: '', headline: '', cam: { zoom: 0.9, y: 156 } },
    { id: 'lessons', dur: 10.6, set: 'ring', action: 's_head', top: '', headline: '', split: { top: 's_top', bottom: 's_bot', sets: [[5.3, 'ring'], [99, 'stage']], zoom: 0.7 } },
    { id: 'end', dur: 5.5, set: 'ring', action: 's_end', top: '', headline: '', cam: { zoom: 0.9, y: 156 } },
  ],
  sfx: [],
};
