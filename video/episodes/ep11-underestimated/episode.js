/* EPISODE CONFIG — "Underestimated", NARRATOR format (TikTok cut, ~40 s).
   Dark-psychology motivational: let them underestimate you, learn their game, beat them quietly, never show all your cards.
   The composed narrator (jacked white stickman) carries the hook and the turns; "you" = red cap, "they" = grey crowd.
   Voiceover: ElevenLabs "Brian" (eleven_turbo_v2_5, confident read), pauses tightened + 5% faster, light presence EQ/compression. Phrase times measured by pause detection. */
const VO = 0.45;
V.EPISODE = {
  id: 'ep11-underestimated',
  series: 'Same age. Same city.',
  episode: 11,
  handle: '@GESHV1',
  title: 'underestimated-narrator',
  fps: 30,
  width: 1080,
  height: 1920,
  vignette: 0.85,
  stars: false, dust: false, grid: false,
  labels: false,
  grain: 0.05,
  zoom: 0.84,
  fadeIn: 0.12,
  fadeOut: 0.4,
  panel: { top: 560, bottom: 1330, feather: 70 },
  narrationY: 420,
  transition: { type: 'fade', pre: 0.08, post: 0.08 },
  assets: { cover: 'assets/cover-unreadable.jpg' },
  voiceover: { file: 'assets/vo/under-brian-energetic.wav', at: VO, gain: 0 },

  // scene cuts land 0.1 s before each phrase
  scenes: [
    { id: 'hook', dur: 2.207, set: 'stage', action: 'u_hook', cam: { zoom: [0.84, 0.9], y: 207 } },
    { id: 'hook-close', dur: 1.472, set: 'stage', action: 'u_hookClose', cam: { zoom: [1.3, 1.38], y: -30 } },
    { id: 'laugh', dur: 1.586, set: 'stage', action: 'u_laugh', cam: { zoom: [0.84, 0.9], y: 207 } },
    { id: 'lucky', dur: 1.336, set: 'stage', action: 'u_lucky', cam: { zoom: [0.86, 0.9], y: 207 } },
    { id: 'iceberg', dur: 2.259, set: 'stage', action: 'u_iceberg', cam: { zoom: [0.82, 0.82], y: [150, 260] } },
    { id: 'quiet', dur: 1.602, set: 'stage', action: 'u_quiet', cam: { zoom: [0.92, 1.02], y: 207 } },
    { id: 'game', dur: 3.432, set: 'stage', action: 'u_game', cam: { zoom: [0.84, 0.9], y: 207 } },
    { id: 'beat', dur: 3.381, set: 'stage', action: 'u_beat', cam: { zoom: [0.84, 0.88], y: 207 } },
    { id: 'cards', dur: 1.7, set: 'stage', action: 'u_cards', cam: { zoom: [0.96, 1.06], y: 207 } },
    { id: 'next-move', dur: 1.848, set: 'stage', action: 'u_nextMove', cam: { zoom: [0.82, 0.86], y: 207 } },
    { id: 'tricks', dur: 3.274, set: 'stage', action: 'u_tricks', cam: { zoom: [0.84, 0.9], y: 207 } },
    { id: 'believe', dur: 2.271, set: 'stage', action: 'u_believe', cam: { zoom: [0.82, 0.86], y: 207 } },
    { id: 'strategy', dur: 2.442, set: 'stage', action: 'u_strategy', cam: { zoom: [0.9, 1.0], y: 207 } },
    { id: 'results', dur: 2.869, set: 'stage', action: 'u_results', cam: { zoom: [0.84, 0.88], y: 207 } },
    { id: 'cta', dur: 5.899, set: 'stage', action: 'u_cta', cam: { zoom: [0.84, 0.8], y: 207 } },
  ],

  // captions: a different typographic treatment per line (engine/narration.js V.captionStyles)
  narration: [
    { at: VO + 0.029, span: 1.638, text: 'The most dangerous person in the room…', red: ['dangerous'], style: 'serif', size: 84 },
    { at: VO + 1.857, span: 1.043, text: 'is the one they underestimate.', red: ['underestimate.'], style: 'stack' },
    { at: VO + 3.329, span: 1.244, text: 'They laugh at your plans.', red: ['laugh'], style: 'pop' },
    { at: VO + 4.915, span: 0.993, text: 'They call you lucky.', red: ['lucky.'], style: 'type' },
    { at: VO + 6.251, span: 1.916, text: "They think they've seen everything you've got.", red: ['everything'], style: 'karaoke', size: 56 },
    { at: VO + 8.51, span: 0.3, text: 'Good.', style: 'giant', size: 150 },
    { at: VO + 9.0, span: 0.819, text: 'Stay quiet.', red: ['quiet.'], style: 'whisper', lower: true },
    { at: VO + 10.112, span: 0.904, text: 'Learn their game.', red: ['game.'], style: 'stack' },
    { at: VO + 11.359, span: 0.761, text: 'Every rule.', red: ['rule.'], style: 'pop', size: 80 },
    { at: VO + 12.289, span: 0.912, text: 'Every weakness.', red: ['weakness.'], style: 'pop', size: 80 },
    { at: VO + 13.544, span: 0.954, text: 'Then beat them at it…', red: ['beat'], style: 'serif' },
    { at: VO + 14.823, span: 1.759, text: 'without ever raising your voice.', style: 'whisper' },
    { at: VO + 16.925, span: 1.357, text: 'Never show all your cards.', red: ['cards.'], style: 'redact' },
    { at: VO + 18.625, span: 1.505, text: 'Never explain your next move.', red: ['move.'], style: 'dissolve', hold: 0.2 },
    { at: VO + 20.473, span: 1.5, text: 'The moment they know your tricks…', red: ['tricks…'], style: 'type' },
    { at: VO + 22.213, span: 1.153, text: 'they know how to stop you.', red: ['stop'], style: 'outline', size: 80 },
    { at: VO + 23.747, span: 1.928, text: 'Believe in yourself when no one else does.', red: ['yourself'], style: 'underline', size: 80 },
    { at: VO + 26.018, span: 0.928, text: "That's not arrogance.", red: ['arrogance.'], style: 'strike' },
    { at: VO + 27.289, span: 0.828, text: "That's strategy.", red: ['strategy.'], style: 'giant', size: 128 },
    { at: VO + 28.46, span: 0.857, text: 'Let them talk.', style: 'whisper' },
    { at: VO + 29.66, span: 1.241, text: 'Let your results answer.', red: ['results'], style: 'stack' },
    { at: VO + 31.329, span: 1.263, text: 'How to Become Unreadable,', red: ['Unreadable,'], style: 'redact' },
    { at: VO + 32.934, span: 1.588, text: 'plus a free personality quiz.', red: ['quiz.'], style: 'pop', size: 64 },
    { at: VO + 34.865, span: 0.813, text: 'Link in bio.', style: 'outline', size: 96, end: 37.578 },
  ],

  // ── SOUND — minimal and physical, under the voice
  sfx: [
    { scene: 'beat', at: 0.92, id: 'bump', gain: -12, args: { seed: 14, heavy: 0.6 }, note: 'the king falls' },
    { scene: 'tricks', at: 2.2, id: 'punch', gain: -7, note: 'the counter lands' },
    { scene: 'results', at: 1.38, id: 'bump', gain: -9, args: { seed: 30, heavy: 1.0 }, note: 'podium' },
  ],
};
