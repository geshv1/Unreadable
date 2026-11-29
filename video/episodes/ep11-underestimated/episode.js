/* EPISODE CONFIG — "Underestimated", NARRATOR format (TikTok cut, ~40 s).
   Dark-psychology motivational: let them underestimate you, learn their game, beat them quietly, never show all your cards.
   The composed narrator (jacked white stickman) carries the hook and the turns; "you" = red cap, "they" = grey crowd.
   Voiceover: ElevenLabs "Brian" (eleven_turbo_v2_5, confident read), pauses tightened + 5% faster, light presence EQ/compression.
   Word times come from ElevenLabs Scribe (per-word timestamps), so captions and key animations land on the exact word. Phrase times measured by pause detection. */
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
  voiceover: { file: 'assets/vo/under-brian-final.wav', at: VO, gain: 0 },

  // scene cuts land 0.1 s before each phrase
  scenes: [
    { id: 'hook', dur: 2.053, set: 'stage', action: 'u_hook', cam: { zoom: [0.84, 0.9], y: 207 } },
    { id: 'hook-close', cut: 'hard', dur: 1.689, set: 'stage', action: 'u_hookClose', cam: { zoom: [1.3, 1.38], y: -30 } },
    { id: 'laugh', dur: 1.693, set: 'stage', action: 'u_laugh', cam: { zoom: [0.84, 0.9], y: 207 } },
    { id: 'lucky', dur: 1.492, set: 'stage', action: 'u_lucky', cam: { zoom: [0.86, 0.9], y: 207 } },
    { id: 'iceberg', dur: 2.549, set: 'stage', action: 'u_iceberg', cam: { zoom: [0.82, 0.82], y: [150, 260] } },
    { id: 'quiet', dur: 1.841, set: 'stage', action: 'u_quiet', cam: { zoom: [0.92, 1.02], y: 207 } },
    { id: 'game', dur: 3.638, set: 'stage', action: 'u_game', cam: { zoom: [0.84, 0.9], y: 207 } },
    { id: 'beat', dur: 3.613, set: 'stage', action: 'u_beat', cam: { zoom: [0.84, 0.88], y: 207 } },
    { id: 'cards', dur: 1.847, set: 'stage', action: 'u_cards', cam: { zoom: [0.96, 1.06], y: 207 } },
    { id: 'next-move', dur: 2.006, set: 'stage', action: 'u_nextMove', cam: { zoom: [0.82, 0.86], y: 207 } },
    { id: 'tricks', dur: 3.636, set: 'stage', action: 'u_tricks', cam: { zoom: [0.84, 0.9], y: 207 } },
    { id: 'believe', dur: 2.443, set: 'stage', action: 'u_believe', cam: { zoom: [0.82, 0.86], y: 207 } },
    { id: 'strategy', dur: 2.655, set: 'stage', action: 'u_strategy', cam: { zoom: [0.9, 1.0], y: 207 } },
    { id: 'results', dur: 3.172, set: 'stage', action: 'u_results', cam: { zoom: [0.84, 0.88], y: 207 } },
    { id: 'wonder', dur: 2.101, set: 'stage', action: 'u_wonder', cam: { zoom: [0.9, 1.0], y: 207 } },
    { id: 'cta', dur: 6.741, set: 'stage', action: 'u_cta', cam: { zoom: [0.84, 0.8], y: 207 } },
  ],

  // captions: a different typographic treatment per line (engine/narration.js V.captionStyles)
  narration: [
    { at: VO + 0.029, times: [0.0, 0.21, 0.41, 0.84, 1.183, 1.261, 1.371], text: 'The most dangerous person in the room,', red: ['dangerous'], style: 'serif', size: 84 },
    { at: VO + 1.643, times: [0.0, 0.1, 0.21, 0.331, 0.498], text: 'is the one they underestimate!', red: ['underestimate.'], style: 'stack' },
    { at: VO + 3.392, times: [0.0, 0.232, 0.509, 0.609, 0.774], text: 'They laugh at your plans.', red: ['laugh'], style: 'pop' },
    { at: VO + 5.085, times: [0.0, 0.221, 0.475, 0.674], text: 'They call you lucky.', red: ['lucky.'], style: 'type' },
    { at: VO + 6.577, times: [0.0, 0.221, 0.442, 0.696, 1.017, 1.459, 1.691], text: "They think they've seen everything you've got.", red: ['everything'], style: 'karaoke', size: 56 },
    { at: VO + 9.126, times: [0.0], text: 'Good.', style: 'giant', size: 150 },
    { at: VO + 9.841, times: [0.0, 0.376], text: 'Stay quiet.', red: ['quiet.'], style: 'whisper', lower: true },
    { at: VO + 10.967, times: [0.0, 0.299, 0.498], text: 'Learn their game.', red: ['game.'], style: 'stack' },
    { at: VO + 12.338, times: [0.0, 0.398], text: 'Every rule.', red: ['rule.'], style: 'pop', size: 80 },
    { at: VO + 13.245, times: [0.0, 0.398], text: 'Every weakness.', red: ['weakness.'], style: 'pop', size: 80 },
    { at: VO + 14.605, times: [0.0, 0.31, 0.552, 0.73, 0.907], text: 'Then beat them at it,', red: ['beat'], style: 'serif' },
    { at: VO + 15.93, times: [0.0, 0.431, 0.774, 1.161, 1.327], text: 'without ever raising your voice!', style: 'whisper' },
    { at: VO + 18.218, times: [0.0, 0.31, 0.531, 0.697, 0.863], text: 'Never show all your cards.', red: ['cards.'], style: 'redact' },
    { at: VO + 20.065, times: [0.0, 0.331, 0.708, 0.851, 1.128], text: 'Never explain your next move.', red: ['move.'], style: 'dissolve', hold: 0.2 },
    { at: VO + 22.071, times: [0.0, 0.243, 0.575, 0.741, 0.94, 1.117], text: 'The moment they know your tricks,', red: ['tricks…'], style: 'type' },
    { at: VO + 23.916, times: [0.0, 0.21, 0.409, 0.552, 0.652, 1.006], text: 'they know how to stop you.', red: ['stop'], style: 'outline', size: 80 },
    { at: VO + 25.707, times: [0.0, 0.376, 0.476, 0.973, 1.172, 1.272, 1.393, 1.582], text: 'Believe in yourself, when no one else does!', red: ['yourself'], style: 'underline', size: 80 },
    { at: VO + 28.15, times: [0.0, 0.266, 0.453], text: "That's not arrogance.", red: ['arrogance.'], style: 'strike' },
    { at: VO + 29.467, times: [0.0, 0.243], text: "That's strategy.", red: ['strategy.'], style: 'giant', size: 128 },
    { at: VO + 30.805, times: [0.0, 0.221, 0.42], text: 'Let them talk.', style: 'whisper' },
    { at: VO + 32.098, times: [0.0, 0.188, 0.331, 0.774], text: 'Let your results answer.', red: ['results'], style: 'stack' },
    { at: VO + 33.977, times: [0.0, 0.21, 0.487, 0.619, 0.741, 1.128, 1.305, 1.393], text: 'You wonder how to achieve all of that?', red: ['that?'], style: 'quote' },
    { at: VO + 36.078, times: [0.0, 0.21, 0.31, 0.675], text: 'How to Become Unreadable,', red: ['Unreadable,'], style: 'redact' },
    { at: VO + 37.704, times: [0.0, 0.431, 0.587, 0.83, 1.493], text: 'plus a free personality quiz.', red: ['quiz.'], style: 'pop', size: 64 },
    { at: VO + 40.145, times: [0.0, 0.299, 0.431], text: 'Link in bio!', style: 'outline', size: 96, end: 43.169 },
  ],

  // ── SOUND — minimal and physical, under the voice
  sfx: [
    { scene: 'beat', at: 1.26, id: 'bump', gain: -12, args: { seed: 14, heavy: 0.6 }, note: 'the king falls' },
    { scene: 'tricks', at: 2.72, id: 'punch', gain: -7, note: 'the counter lands' },
    { scene: 'results', at: 2.02, id: 'bump', gain: -9, args: { seed: 30, heavy: 1.0 }, note: 'podium' },
  ],
};
