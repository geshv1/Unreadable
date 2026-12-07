/* "Reactive vs Unreadable" — Think with your head. Not your hands. (20 s, standalone, loops)
   Owner handoff rules (video/briefs/owner-handoff.md): action from frame 1, signature two-spotlight composition, 3 real scenarios
   (the ring / the group / telling plans), split stage, Unreadable says one word, no music, one red wipe into a looping ending. */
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
    { id: 'open', dur: 1.5, set: 'ring', action: 'h_open', top: 'WHEN SOMEONE TESTS YOU', headline: 'He wanted you to swing.', red: 'swing.' },
    { id: 'ring', dur: 5.0, set: 'ring', action: 'h_ring', top: 'THE RING', headline: 'Not your hands.', red: 'hands.' },
    { id: 'group', dur: 4.5, set: 'night', action: 'h_group', top: 'THE GROUP', headline: 'Words are hands too.', red: 'hands' },
    { id: 'plans', dur: 4.5, set: 'stage', action: 'h_plans', top: 'THE PLAN', headline: 'Telegraph nothing.', red: 'nothing.' },
    { id: 'end', dur: 4.5, set: 'ring', action: 'h_end', top: '', headline: '' },
  ],
  sfx: [
    { scene: 'open', at: 0.0, id: 'bell', gain: -12, args: { seed: 20, strikes: [0.0], d: 1.8 } },
    { scene: 'open', at: 0.0, id: 'whoosh', gain: -16, args: { seed: 1 } },
    { scene: 'open', at: 0.55, id: 'swing', gain: -12, args: { seed: 2, pan: -0.2 } },
    { scene: 'ring', at: 0.55, id: 'swing', gain: -12, args: { seed: 60, pan: -0.3 } },
    { scene: 'ring', at: 1.25, id: 'swing', gain: -12, args: { seed: 61, pan: -0.3 } },
    { scene: 'ring', at: 1.95, id: 'swing', gain: -12, args: { seed: 62, pan: -0.3 } },
    { scene: 'ring', at: 2.3, id: 'squeak', gain: -16, args: { seed: 18, pan: 0.3 } },
    { scene: 'ring', at: 2.55, id: 'punch', gain: -8, args: { seed: 3, pan: 0.3 } },
    { scene: 'ring', at: 3.2, id: 'punch', gain: -9, args: { seed: 4, pan: -0.3 } },
    { scene: 'group', at: 0.2, id: 'bump', gain: -18, args: { seed: 70, heavy: 0.3 } },
    { scene: 'plans', at: 0.9, id: 'notify', gain: -14, args: { seed: 32, chime: false } },
    { scene: 'plans', at: 2.6, id: 'page_flip', gain: -12, args: { seed: 32, pan: 0.3 } },
    { scene: 'end', at: 0.0, id: 'whoosh', gain: -12, args: { seed: 5 } },
  ],
};
