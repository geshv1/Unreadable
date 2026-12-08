/* "Reactive vs Unreadable", VERTICAL SPLIT COMPARISON (new workflow F). Same characters, stage, type and UI as Ep. 31; only the staging changes:
   starts IN the split (no fight intro): two stacked stages (top REACTIVE, bottom UNREADABLE), the same moment in both, 2 lessons → red wipe → full-frame ending + CTA.
   No music; room for a voiceover + sfx afterwards. */
V.EPISODE = {
  id: 'ep33-split', series: 'Reactive vs Unreadable', episode: 33, handle: '@GESHV1', title: 'split-behind-your-back',
  fps: 60, width: 1080, height: 1920,
  vignette: 0.3, zoom: 0.9, smooth: 0.03, labelY: 1318,
  labelNames: { reactive: 'REACTIVE', steady: 'UNREADABLE' }, labels: true,
  stars: false, dust: false, grid: false, gridBoost: 0,
  hq: { motionBlur: 1, shutter: 0, bloom: 0 },
  transition: { type: 'swipe', pre: 0.17, post: 0.18, noFlash: true },
  loudness: { lufs: -14, tp: -1.5 },
  scenes: [
    { id: 'lessons', dur: 13.3, set: 'stage', action: 's_head', top: '', headline: '', split: { top: 's_top', bottom: 's_bot', sets: [[99, 'stage']], zoom: 0.8, panels: [['top', 300, 900, 790], ['bottom', 930, 1530, 1420]], soft: { x0: 150, x1: 930, fx: 90, fy: 70 } } },
    { id: 'cta', dur: 4.0, set: 'stage', action: 's_cta', top: '', headline: '', labels: false },
  ],
  sfx: [],
};
