// Prompt validation: deterministic checks run on every answer before it is shown. Some problems are fixed here
// (tool syntax); the rest are reported, and in Smart and Research modes a "repair" pass asks Claude to fix them.
// sev: 'error' (contradiction or rule broken: repaired in every mode), 'warn' (quality: repaired in Smart/Research),
// 'info' (told to the user, nothing to repair).

import { CLICHES } from './knowledge.js';
import { NEGATIVE } from './models.js';

const words = s => (String(s).match(/[\p{L}\p{N}'’-]+/gu) || []);
const has = (s, re) => re.test(s);

const CAMERA_MOVES = /\b(dolly(?:ing)?|dollies|push(?:es|ing)?[- ]in|pull(?:s|ing)?[- ](?:back|out)|tracking shot|tracks (?:alongside|behind|with)|(?:camera |slow |whip )pans?\b|pans? (?:left|right|across|up|down|to)|tilts? (?:up|down)|orbits?|arc shot|crane|jib|drone (?:rises|shot)|zooms? (?:in|out)|handheld)/i;
const STATIC_CAM = /\b(locked[- ]off|static camera|camera (?:is |stays |remains )?(?:perfectly )?still|on a tripod|fixed camera)\b/i;
const MOTION = /\b(walk|walks|walking|run|runs|turn|turns|turning|move|moves|moving|lift|lifts|pull|pulls|push|pushes|drift|drifts|sway|sways|fall|falls|rise|rises|ris|flicker|flickers|ripple|ripples|blow|blows|breath|breathes|breathing|blink|blinks|slide|slides|spin|spins|pour|pours|drip|drips|rolls|roll|steps|step|leans|lean|reaches|reach|swings|swing|punch|punches|strikes|cuts|cutting|stirs|stir|tosses|toss|ride|rides|riding|drives|driving|speeds|accelerates|opens|closes|lowers|raises|dolly|dollies|pans|tilts|tracks|orbits|zoom|push-in|then|slowly|gradually)\b/i;
const NEGATION = /\b(no|not|without|don'?t|do not|never|avoid)\b/i;
const FACE_SHOWN = /\b(looks? (?:directly )?(?:at|into) (?:the )?(?:camera|lens)|face (?:is )?(?:fully )?(?:lit|visible|clearly)|smiles? (?:at|to) (?:the )?camera|close-up of (?:his|her|their|the) face|portrait of (?:his|her|their) face)\b/i;
const STOP = new Set(['the', 'and', 'with', 'from', 'into', 'that', 'this', 'their', 'there', 'while', 'over', 'under', 'light', 'camera', 'shot', 'frame']);
const MAX_SECONDS = { Veo: 8, Runway: 10, Kling: 45 };

function ratioOf(text, fallback = '9:16') {
  const m = String(text).match(/\b(\d{1,2}):(\d{1,2})\b/);
  return m ? m[0] : fallback;
}

// r: normalized result; ctx: {settings, task, tool}. Returns {r: fixed result, issues}.
export function validateResult(r0, ctx) {
  const r = JSON.parse(JSON.stringify(r0));
  const issues = [];
  const add = (code, sev, msg, i = null) => issues.push({ code, sev, msg, prompt: i });
  const { settings = {}, task = 't2v', tool = '' } = ctx || {};
  const visual = settings.niche !== 'Other';
  const negSupport = NEGATIVE[tool];

  // ---- fixes for tool syntax (deterministic) ----
  if (tool === 'Midjourney') {
    r.prompts.forEach(p => {
      if (r.negative && !/--no\b/.test(p.text)) p.text = p.text.replace(/\s*$/, '') + ' --no ' + r.negative.replace(/^no\s+/i, '').replace(/\.$/, '');
      if (!/--ar\s+\d+:\d+/.test(p.text)) p.text = p.text.replace(/\s*$/, '') + ' --ar ' + ratioOf(p.text);
    });
    if (r.negative) { r.negative = null; add('mj_no', 'info', 'Midjourney takes exclusions as --no at the end: moved there.'); }
  } else if (negSupport === false && r.negative) {
    add('neg_unsupported', 'info', `${tool} has no negative field, so the separate negative was dropped; the prompt describes what you want instead.`);
    r.negative = null;
  }

  r.prompts.forEach((p, i) => {
    const text = p.text;
    const low = text.toLowerCase();
    const wc = words(text).length;
    const label = r.prompts.length > 1 ? p.label + ': ' : '';

    // generic hype words
    const found = CLICHES.filter(c => new RegExp('(^|[^a-z])' + c.replace(/[-]/g, '[- ]?') + '($|[^a-z])', 'i').test(low));
    if (found.length) add('cliche', 'warn', `${label}generic phrases that add nothing: ${found.join(', ')}.`, i);

    // contradictions
    if (visual && has(text, STATIC_CAM) && has(text.replace(STATIC_CAM, ''), CAMERA_MOVES)) add('cam_conflict', 'error', `${label}asks for a still camera and a camera move at once.`, i);
    if (/\bhandheld\b/i.test(text) && /\b(locked[- ]off|tripod|perfectly still)\b/i.test(text)) add('handheld_conflict', 'error', `${label}handheld and locked-off contradict each other.`, i);
    if (/\b(shallow depth of field|bokeh|blurred background)\b/i.test(text) && /\b(deep focus|everything (?:is )?(?:in focus|sharp))\b/i.test(text)) add('dof_conflict', 'error', `${label}shallow depth of field and deep focus contradict each other.`, i);
    if (/\bhigh[- ]key\b/i.test(text) && /\blow[- ]key\b/i.test(text)) add('key_conflict', 'error', `${label}high-key and low-key lighting contradict each other.`, i);
    if (/\b(dolly|push(?:es|ing)?[- ]in)\b/i.test(text) && /\bzoom(?:s|ing)? in\b/i.test(text)) add('dolly_zoom', 'warn', `${label}a dolly-in and a zoom-in are different moves; pick one.`, i);
    if (/\bgolden hour\b/i.test(text) && /\b(midnight|at night|night sky|pitch[- ]dark)\b/i.test(text)) add('time_conflict', 'error', `${label}golden hour and night are different times.`, i);
    if (visual && settings.faceless && has(text, FACE_SHOWN)) add('face_shown', 'error', `${label}shows a face although "Hide faces" is on.`, i);

    // tool rules
    if ((negSupport === false) && has(text.replace(/--no\b.*/, ''), NEGATION)) add('negation', 'warn', `${label}${tool} has no negative prompt and can draw what a "no …" names: describe the wanted state instead.`, i);
    if (MAX_SECONDS[tool]) {
      for (const m of text.matchAll(/\b(\d{1,3})\s*(?:-?\s*)(?:s|sec|secs|seconds?)\b/gi)) {
        if (+m[1] > MAX_SECONDS[tool]) { add('too_long', 'warn', `${label}asks for ${m[1]} s but ${tool} makes at most ${MAX_SECONDS[tool]} s per clip.`, i); break; }
      }
    }
    if (tool === 'Ideogram' && /["“”„][^"“”„]*\p{Script=Cyrillic}/u.test(text)) add('cyrillic_text', 'info', `${label}Ideogram renders Cyrillic less reliably than English: check the spelling, or add the text in an editor.`, i);

    // task fit
    if (settings.niche === 'Video') {
      if (task === 'i2v') {
        if (wc > 90) add('i2v_long', 'warn', `${label}re-describes the image; image-to-video prompts should say what moves.`, i);
        if (!has(text, MOTION)) add('i2v_no_motion', 'error', `${label}does not say what moves.`, i);
      } else if (!has(text, MOTION)) add('no_action', 'warn', `${label}describes a picture, not what happens in the clip.`, i);
    }

    // length for the chosen size
    const size = settings.size;
    if (size === 'Small' && wc > 65) add('long_small', 'warn', `${label}${wc} words is long for Small (aim 25–45).`, i);
    if (size === 'Medium' && wc > 170) add('long_medium', 'warn', `${label}${wc} words is long for Medium (aim 50–120).`, i);
    if (size === 'Large' && r.prompts.length > 1 && wc > 130) add('long_large', 'warn', `${label}${wc} words is long for one shot (aim 50–90).`, i);

    // writing quality
    const frags = text.split(',').map(f => words(f).length);
    if (frags.length >= 9 && frags.filter(n => n <= 3).length >= 7) add('tag_list', 'warn', `${label}reads like a tag list, not a description.`, i);
    const counts = {};
    for (const w of words(low)) if (w.length >= 5 && !STOP.has(w)) counts[w] = (counts[w] || 0) + 1;
    const rep = Object.entries(counts).filter(([, n]) => n >= 4).map(([w]) => w);
    if (rep.length) add('repetition', 'warn', `${label}repeats “${rep.join('”, “')}”.`, i);
  });

  return { r, issues };
}

export const needsRepair = (issues, mode) => issues.some(x => x.sev === 'error' || (mode !== 'fast' && x.sev === 'warn'));
export const score = issues => issues.reduce((s, x) => s + (x.sev === 'error' ? 3 : x.sev === 'warn' ? 1 : 0), 0);
