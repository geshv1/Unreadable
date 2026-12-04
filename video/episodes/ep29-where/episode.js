/* "Same age. Same city." — ~20 s visual, no narrator, delivered 3:4 for TikTok (1080×1440).
   Composed on the 1080×1920 canvas inside the central band y 240–1680, then cropped (video/out/<title>-3x4.mp4).
   ONE idea: people respect what they can't predict.
   Hook (surprise): the Reactive feints on a rhythm — one, two — the Unreadable doesn't move; on "three" he steps in exactly on the beat,
   taps the Reactive's chest with two fingers, and the Reactive sits down on the floor. "Predictable is beatable."
   Then two people run the same trick on both men: one says the trigger, the other counts it down on a card, 3-2-1. The Reactive
   explodes exactly on 1. The Unreadable doesn't — the count runs out, they look at each other, and step back. CTA: the Unreadable presents the book.
   A short black fade after every scene. Minimal text, crisp, no sound. */
V.EPISODE = {
  id: 'ep29-where', series: 'Same age. Same city.', episode: 29, handle: '@GESHV1', title: 'where-to-hit',
  fps: 30, width: 1080, height: 1920, fadeIn: 0.35,   // delivered full-screen 9:16 (also a 3:4 crop)
  vignette: 0.92, zoom: 0.8, smooth: 0.03, steadyHair: 'buzz',
  labelNames: { reactive: 'REACTIVE', steady: 'UNREADABLE' }, labels: false,
  stars: true, dust: true, grid: true, gridBoost: 0.9,
  hq: { motionBlur: 1, shutter: 0, bloom: 0.15 },
  transition: { type: 'cut' },
  assets: { cover: 'assets/cover-unreadable.jpg' },
  scenes: [
    { id: 'hook', dur: 3.8, set: 'ring', action: 'p_hook', labels: false, top: '', headline: '', fadeOut: 0.18 },
    { id: 'him', dur: 4.2, set: 'club', action: 'p_countR', top: '', headline: 'They see him coming.', red: 'coming.', sub: 'One line, a countdown, and he goes off on cue.', fadeIn: 0.18, blackHold: 0.12, fadeOut: 0.18 },
    { id: 'unread', dur: 4.6, set: 'rainstreet', action: 'p_countU', top: '', headline: 'Nobody sees him coming.', red: 'Nobody', sub: 'Same line. Same countdown. Nothing to pull.', fadeIn: 0.18, blackHold: 0.12, fadeOut: 0.18 },
    { id: 'cta', dur: 6.8, set: 'stage', action: 'p_cta', top: '', headline: 'Stop being an open book. Become unreadable.', red: 'unreadable.', labels: false, fadeIn: 0.18, blackHold: 0.12 },
  ],
  // sound: one distinct sound per object / animation (variety, nothing repeated for its own sake); the CTA stays silent
  sfx: [
    { scene: 'hook', at: 0.12, id: 'stage_light', gain: -9, args: { seed: 40, pan: -0.3 }, note: 'red projector' },
    { scene: 'hook', at: 0.32, id: 'stage_light', gain: -9, args: { seed: 41, pan: 0.3 }, note: 'white projector' },
    { scene: 'hook', at: 0.5, id: 'bell', gain: -17, args: { seed: 20, strikes: [0.0], d: 2.2 }, note: 'the ring bell, one strike' },
    { scene: 'hook', at: 0.6, id: 'swing', gain: -15, args: { seed: 60, pan: -0.2 }, note: 'the feint cuts air' },
    { scene: 'hook', at: 1.62, id: 'squeak', gain: -17, args: { seed: 18, pan: 0.2 }, note: 'the Unreadable pivots in' },
    { scene: 'hook', at: 1.84, id: 'punch', gain: -16, args: { seed: 42, pan: 0.0 }, note: 'two-finger tap' },
    { scene: 'hook', at: 1.95, id: 'confirm', gain: -22, args: { seed: 13 }, note: 'scoreboard: 1' },
    { scene: 'hook', at: 2.1, id: 'scuff', gain: -15, args: { seed: 19, pan: -0.2 }, note: 'feet drag as he goes down' },
    { scene: 'hook', at: 2.3, id: 'bump', gain: -7, args: { seed: 43, heavy: 1.8 }, note: 'he sits down hard' },
    { scene: 'him', at: 0.0, id: 'sub_hit', gain: -12, args: { seed: 50 }, note: 'cut' },
    { scene: 'him', at: 0.2, id: 'plop', gain: -14, args: { seed: 70, pan: 0.2 }, note: 'speech bubble' },
    { scene: 'him', at: 0.55, id: 'page_flip', gain: -18, args: { seed: 32, pan: 0.4 }, note: 'the countdown card' },
    { scene: 'him', at: 1.7, id: 'sub_hit', gain: -7, args: { seed: 51, f0: 70, f1: 40, body: 0.6 }, note: 'he explodes' },
    { scene: 'him', at: 1.74, id: 'bump', gain: -13, args: { seed: 76, heavy: 0.8 }, note: 'the lunge' },
    { scene: 'him', at: 1.8, id: 'confirm', gain: -22, args: { seed: 14 }, note: 'scoreboard: 2' },
    { scene: 'unread', at: 0.0, id: 'ember', gain: -20, args: { seed: 31, d: 4.6, density: 60, hiss: 0.35 }, note: 'rain on the street' },
    { scene: 'unread', at: 0.0, id: 'sub_hit', gain: -12, args: { seed: 52 }, note: 'cut' },
    { scene: 'unread', at: 0.2, id: 'plop', gain: -14, args: { seed: 80, pan: 0.2 }, note: 'speech bubble' },
    { scene: 'unread', at: 0.55, id: 'page_flip', gain: -18, args: { seed: 33, pan: 0.4 }, note: 'the countdown card' },
    { scene: 'unread', at: 1.68, id: 'tick', gain: -16, args: { seed: 15 }, note: '"1" — nothing. One clock tick in the silence' },
    { scene: 'unread', at: 2.9, id: 'bump', gain: -17, args: { seed: 87, heavy: 0.5 }, note: 'he steps in' },
  ],
};
