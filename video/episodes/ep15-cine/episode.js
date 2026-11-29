/* CINE TEST (no voiceover) — the upgraded stickman, blockbuster framing.
   1 The lounge: the narrator sets up the principle · 2 The meeting: Reactive takes the bait · 3 Same meeting: Steady pauses
   4 The question + free quiz. Full-frame, film subtitles, HQ render (motion blur + bloom). */
V.EPISODE = {
  id: 'ep15-cine', title: 'cine-test', fps: 30, width: 1080, height: 1920,
  vignette: 0.75, stars: false, dust: false, grid: false, labels: false, grain: 0.05, zoom: 1,
  fadeIn: 0, fadeOut: 0.35,
  hq: { motionBlur: 4, shutter: 0.5, bloom: 0.32 },
  narration: [],
  transition: { type: 'cut' },
  captionBox: { x0: 90, x1: 930, cy: 1330 },
  scenes: [
    { id: 'lounge', dur: 4.4, set: 'stage', action: 'c_lounge', cam: { zoom: [1.55, 1.68], x: [0, -6], y: -200, ease: 'inOut' } },
    { id: 'reactive', dur: 4.2, set: 'stage', action: 'c_reactive', cam: { zoom: [1.37, 1.43], y: -111, ease: 'inOut' } },
    { id: 'steady', dur: 4.4, set: 'stage', action: 'c_steady', cam: { zoom: [1.37, 1.43], y: -111, ease: 'inOut' } },
    { id: 'question', dur: 3.8, set: 'stage', action: 'c_question', cam: { zoom: [1.2, 1.26], x: [-20, -24], y: -40, ease: 'inOut' } },
  ],
  captions: [
    { at: 0, end: 2.1, lines: ['Every room has a moment…'], style: 'S', size: 74 },
    { at: 2.15, end: 4.35, lines: ['…where someone decides', "who's in control."], style: 'S', size: 70, hl: [{ words: ['control.'], at: 3.1, color: '#F5B942' }] },
    { at: 4.55, end: 5.9, lines: ['“Honestly? Your idea is weak.”'], style: 'S', size: 66 },
    { at: 6.05, end: 8.55, lines: ['REACT —', 'and you hand them the room.'], style: 'A', size: 64, hl: [{ words: ['REACT'], at: 6.05, color: '#E5212B' }] },
    { at: 8.75, end: 10.0, lines: ['“Honestly? Your idea is weak.”'], style: 'S', size: 66 },
    { at: 11.0, end: 11.95, lines: ['“Interesting. Walk me through it.”'], style: 'S', size: 62 },
    { at: 12.0, end: 12.95, lines: ['PAUSE —', 'and the room is yours.'], style: 'A', size: 64, hl: [{ words: ['PAUSE'], at: 12.0, color: '#F5B942' }] },
    { at: 13.1, end: 16.8, lines: ['Which one are you?'], style: 'S', size: 84 },
  ],
};
