/* Ep. 20 "EVERYDAY LIFE" — PREVIEW (5 s), in the visual style of Ep. 10 "Health": the handwritten title on black, then the dreamer's morning. No narrator. */
V.EPISODE = {
  id: 'ep20-everyday', series: 'The Reactive / The Unreadable', episode: 20, handle: '@GESHV1', title: 'everyday-preview',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.85, stars: false, dust: false, grid: false, labels: false, grain: 0.05, zoom: 0.84,
  fadeIn: 0, fadeOut: 0, smooth: 0.045,
  hq: { motionBlur: 5, shutter: 0.55, bloom: 0.3 },
  panel: { top: 560, bottom: 1330, feather: 70 },
  narrationY: 420, narrationBox: { x0: 80, x1: 940 },
  accent: '#E5212B',
  transition: { type: 'cut' },
  loudness: { lufs: -14, tp: -1.5 },
  scenes: [
    { id: 'title', dur: 1.3, set: 'stage', action: 'z20_title' },
    { id: 'wake', dur: 3.7, set: 'stage', action: 'z20_wake', cam: { zoom: [0.84, 0.9], y: 207 } },
  ],
  narration: [],
  dialog: [],
  vo: {},
  sfx: [
    { scene: 'title', at: 0.0, id: 'bump', gain: -4, args: { seed: 400, heavy: 2.0 } },
    { scene: 'wake', at: 0.02, id: 'notify', gain: -11, args: { seed: 401, chime: false } },
    { scene: 'wake', at: 2.33, id: 'notify', gain: -10, args: { seed: 402, chime: false } },
  ],
};
