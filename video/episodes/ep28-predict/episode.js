/* "Same age. Same city." — ~20 s visual, no narrator, delivered 3:4 for TikTok (1080×1440).
   Composed on the 1080×1920 canvas inside the central band y 240–1680, then cropped (video/out/<title>-3x4.mp4).
   ONE idea: people respect what they can't predict.
   Hook (surprise): the Reactive feints on a rhythm — one, two — the Unreadable doesn't move; on "three" he steps in exactly on the beat,
   taps the Reactive's chest with two fingers, and the Reactive sits down on the floor. "Predictable is beatable."
   Then one idea, two scenes: a ghost of the Reactive does every move a beat before him (they see him coming); the same ghost guesses
   the Unreadable and is wrong every time, until it fades (nobody sees him coming). CTA: the Unreadable presents the book.
   A short black fade after every scene. Minimal text, crisp, no sound. */
V.EPISODE = {
  id: 'ep28-predict', series: 'Same age. Same city.', episode: 28, handle: '@GESHV1', title: 'predictable-is-beatable',
  fps: 30, width: 1080, height: 1920, crop34: true,
  vignette: 0.92, zoom: 0.9, smooth: 0.03, steadyHair: 'buzz',
  labelNames: { reactive: 'REACTIVE', steady: 'UNREADABLE' }, labels: false,
  stars: true, dust: true, grid: true, gridBoost: 0.9,
  hq: { motionBlur: 1, shutter: 0, bloom: 0.15 },
  transition: { type: 'cut' },
  loudness: { lufs: -14, tp: -1.5 },
  assets: { cover: 'assets/cover-unreadable.jpg' },
  scenes: [
    { id: 'hook', dur: 3.2, set: 'stage', action: 'p_hook', labels: true, top: '', headline: '', fadeOut: 0.18 },
    { id: 'him', dur: 3.8, set: 'stage', action: 'p_ghostR', top: '', headline: 'They see him coming.', red: 'coming.', fadeIn: 0.18, blackHold: 0.12, fadeOut: 0.18 },
    { id: 'unread', dur: 4.0, set: 'stage', action: 'p_ghostU', top: '', headline: 'Nobody sees him coming.', red: 'Nobody', fadeIn: 0.18, blackHold: 0.12, fadeOut: 0.18 },
    { id: 'cta', dur: 5.0, set: 'stage', action: 'p_cta', top: '', headline: "People respect what they can't predict.", red: 'predict.', fadeIn: 0.18, blackHold: 0.12 },
  ],
  sfx: [],
};
