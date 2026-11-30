/* Ep. 20 "EVERYDAY LIFE" v2 — ONE CONTINUOUS TAKE in the Ep. 10 visual style: the handwritten title, then the camera follows the
   dreamer through his day, room to room (no cuts, no zoom moves, no captions), into the quiz card. */
V.EPISODE = {
  id: 'ep20-everyday', series: 'The Reactive / The Unreadable', episode: 20, handle: '@GESHV1', title: 'everyday-life',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.85, stars: false, dust: false, grid: false, labels: false, grain: 0.05, zoom: 0.84,
  fadeIn: 0, fadeOut: 0.3, smooth: 0.045,
  hq: { motionBlur: 5, shutter: 0.55, bloom: 0.3 },
  panel: { top: 560, bottom: 1330, feather: 70 },
  narrationY: 420, narrationBox: { x0: 80, x1: 940 },
  accent: '#E5212B',
  transition: { type: 'cut' },
  loudness: { lufs: -14, tp: -1.5 },
  scenes: [
    { id: 'title', dur: 1.3, set: 'stage', action: 'z20_title' },
    { id: 'day', dur: 25.0, set: 'stage', action: 'z20_day', cam: { zoom: 0.84, y: 207 } },
  ],
  narration: [],
  dialog: [],
  vo: {},
  sfx: [
    { scene: 'title', at: 0.0, id: 'punch', gain: -1, args: { seed: 500, pan: 0 } },
    { scene: 'title', at: 0.0, id: 'bump', gain: -2, args: { seed: 501, heavy: 2.4 } },
    { scene: 'day', at: 0.02, id: 'notify', gain: -11, args: { seed: 502, chime: false } },
    { scene: 'day', at: 19.3, id: 'notify', gain: -12, args: { seed: 503, chime: false } },
    { scene: 'day', at: 20.3, id: 'notify', gain: -12, args: { seed: 504, chime: false } },
    { scene: 'day', at: 21.9, id: 'bump', gain: -8, args: { seed: 505, heavy: 1.2 } },
  ],
};
