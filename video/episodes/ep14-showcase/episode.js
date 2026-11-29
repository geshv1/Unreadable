/* SHOWCASE (5 s) — the house style rendered "high quality": true motion blur, bloom, volumetric haze + god rays,
   a figure lit by its own light (warm key from the chest, cool rim from the spot), glossy floor reflection,
   out-of-focus crowd, slow dolly-in. Line: "But you're still watching. Which means yours is still burning." (Ep. 13 VO) */
V.EPISODE = {
  id: 'ep14-showcase', title: 'showcase-hq', fps: 30, width: 1080, height: 1920,
  vignette: 0.9, stars: false, dust: false, grid: false, labels: false, grain: 0.045, zoom: 1,
  fadeIn: 0, fadeOut: 0.35,
  hq: { motionBlur: 6, shutter: 0.5, bloom: 0.38 },
  panel: { top: 520, bottom: 1400, feather: 80 },
  narrationY: 390, narrationBox: { x0: 80, x1: 940 },
  accent: '#F5B942',
  transition: { type: 'cut' },
  voiceover: { file: 'assets/vo/showcase.wav', at: 0, gain: 0 },
  loudness: { lufs: -14, tp: -1.5 },
  scenes: [
    { id: 'ignite', dur: 5.0, set: 'stage', action: 'hq_ignite', cam: { zoom: [0.96, 1.2], x: [0, 6], y: [118, 52], ease: 'inOut' } },
  ],
  narration: [
    { at: 0.445, times: [0.0, 0.14, 0.401, 0.701], text: "But you're still watching.", red: ['watching.'], style: 'quote', size: 84 },
    { at: 1.886, times: [0.0, 0.221, 0.541, 0.861, 0.961, 1.201], text: 'Which means yours is still burning.', red: ['burning.'], style: 'stack', end: 5.0 },
  ],
  sfx: [
    { scene: 'ignite', at: 2.38, id: 'ember', gain: -18, args: { seed: 37, d: 2.6, density: 14.0 } },
    { scene: 'ignite', at: 2.25, id: 'air', gain: -16, args: { seed: 31, d: 1.4, peak: 0.3 } },
  ],
};
