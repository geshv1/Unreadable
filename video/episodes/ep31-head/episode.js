/* "Reactive vs Unreadable" — Think with your head. Not your hands. (20 s, standalone, loops)
   Owner handoff rules (video/briefs/owner-handoff.md): action from frame 1, signature two-spotlight composition, 2 real lessons
   (2 lessons, first person: the ring / my old circle), split stage, Unreadable says one word, no music, one red wipe into a looping ending. */
V.EPISODE = {
  id: 'ep31-head', series: 'Reactive vs Unreadable', episode: 31, handle: '@GESHV1', title: 'think-with-your-head',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.92, zoom: 0.9, smooth: 0.03,
  labelNames: { reactive: 'REACTIVE', steady: 'UNREADABLE' }, labels: true,
  stars: true, dust: true, grid: true, gridBoost: 0.9,
  hq: { motionBlur: 1, shutter: 0, bloom: 0.15 },
  transition: { type: 'cut' },
  loudness: { lufs: -14, tp: -1.5 },
  scenes: [
    { id: 'open', dur: 1.5, set: 'ring', action: 'h_open', top: 'WHAT BOXING TAUGHT ME', headline: 'He wanted me to swing.', red: 'swing.' },
    { id: 'ring', dur: 6.5, set: 'ring', action: 'h_ring', top: '', headline: '' },
    { id: 'group', dur: 6.5, set: 'stage', action: 'h_group', top: '', headline: '' },
    { id: 'end', dur: 5.5, set: 'ring', action: 'h_end', top: '', headline: '' },
  ],
  sfx: [
    { scene: 'open', at: 0.0, id: 'bell', gain: -12, args: { seed: 20, strikes: [0.0], d: 1.8 } },
    { scene: 'open', at: 0.55, id: 'swing', gain: -12, args: { seed: 2, pan: -0.2 } },
    { scene: 'ring', at: 0.55, id: 'swing', gain: -12, args: { seed: 60, pan: -0.3 } },
    { scene: 'ring', at: 1.25, id: 'swing', gain: -12, args: { seed: 61, pan: -0.3 } },
    { scene: 'ring', at: 1.95, id: 'swing', gain: -12, args: { seed: 62, pan: -0.3 } },
    { scene: 'ring', at: 2.4, id: 'punch', gain: -9, args: { seed: 4, pan: -0.3 } },
    { scene: 'ring', at: 4.42, id: 'squeak', gain: -16, args: { seed: 18, pan: 0.3 } },
    { scene: 'ring', at: 4.6, id: 'punch', gain: -7, args: { seed: 3, pan: 0.3 } },
    { scene: 'end', at: 0.05, id: 'sub_hit', gain: -14, args: { seed: 5 } },
  ],
};
