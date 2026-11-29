"""Ep. 13 "Talent": voiceover timing → episode.js.

    python3 video/episodes/ep13-talent/build.py

Word times: assets/vo/talent.words.json (ElevenLabs alignment if provided, else tools/align.py: script + waveform).
The read is NOT sped up. Gaps between sentences are tightened to ≤ GAP, the scripted pause after "goes out" is set to PAUSE.
Scene cuts and every caption / highlight are keyed to spoken words (phrase, word) — no hand-typed times.
"""
import json, os, subprocess, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
VOD = os.path.join(HERE, '..', '..', 'assets', 'vo')
SR, GAP, PAUSE, HOLD, CUT = 44100, 0.26, 1.35, 2.5, 1 / 30   # CUT: scenes + caption cards land one frame before the word   # GAP is padding-exclusive: real silence between lines ≈ GAP + 0.12 s
RED, GOLD = '#E5212B', '#F5B942'

LINES = [
    "Everyone has a gift.", "Almost no one uses it.", "Not because they can't.", "Because showing it means people can watch you fail.",
    "So they hide it.", "Play it safe.", "Blend in.", "Years pass.", "And the light just goes out.",
    "But you're still watching.", "Which means yours is still burning.", "You already know what it is.", "The thing you'd do even if nobody paid you.",
    "Stop protecting it.", "Show it.", "The world has enough people blending in.", "It's missing yours.",
    "Not sure what yours is yet?", "Take the free quiz:", "Who are you when you're by yourself?", "Link in bio.",
]
PAUSE_AFTER = 8   # "And the light just goes out." → [pause]

# scenes: (id, starts at phrase, action, base zoom) — slow push-in ×1.06 per scene, hard cuts.
# Camera: floor sits at screen y≈1280 (cam.y = 120/zoom), so the action fills the cinema panel; S3a is a chest close-up.
CAMY = {'s3a-hide': -170}
SCENES = [
    ('s1-gift', 0, 't_row', 1.0), ('s2-scared', 2, 't_scared', 1.0), ('s3a-hide', 4, 't_hide', 1.6), ('s3b-safe', 5, 't_safe', 1.05),
    ('s3c-blend', 6, 't_blend', 1.0), ('s4-years', 7, 't_years', 1.0), ('s5-pause', None, 't_dark', 1.0), ('s6-watching', 9, 't_watching', 1.0),
    ('s7-burning', 10, 't_burning', 1.04), ('s8-know', 11, 't_know', 1.0), ('s9-show', 13, 't_show', 1.0), ('s10-missing', 15, 't_missing', 1.0),
    ('s11-quiz', 17, 't_quiz', 1.0),
]
# captions: (from (phrase, word) | 'scene:<id>', lines, style, size, highlights [(words, (phrase, word), color)])
CAPS = [
    ((0, 0), ['EVERYONE HAS A GIFT.'], 'A', None, []),
    ((1, 0), ['ALMOST NO ONE', 'USES IT.'], 'A', None, [(['NO', 'ONE'], (1, 1), RED)]),
    ('scene:s2-scared', ["THEY'RE SCARED TO BE", 'SEEN FAILING.'], 'A', None, [(['FAILING'], (3, 8), RED)]),
    ((4, 0), ['HIDE IT.'], 'A', 96, [(['HIDE'], (4, 2), RED)]),
    ((5, 0), ['PLAY IT SAFE.'], 'A', 96, [(['SAFE'], (5, 2), RED)]),
    ((6, 0), ['BLEND IN.'], 'A', 96, [(['BLEND', 'IN'], (6, 0), RED)]),
    ((7, 0), ['YEARS PASS.'], 'A', 88, []),
    ((8, 0), ['AND THE LIGHT', 'JUST GOES OUT.'], 'A', None, [(['GOES', 'OUT'], (8, 4), RED)]),
    ((9, 0), ["But you're still", 'watching.'], 'B', 100, []),
    ((10, 0), ['YOURS IS STILL', 'BURNING.'], 'A', 84, [(['BURNING'], (10, 5), GOLD)]),
    ((11, 0), ['YOU ALREADY KNOW', 'WHAT IT IS.'], 'A', None, []),
    ((12, 0), ["THE THING YOU'D DO"], 'A', 80, []),
    ((12, 4), ['EVEN IF NOBODY', 'PAID YOU.'], 'A', 84, []),
    ((13, 0), ['STOP PROTECTING IT.'], 'A', None, []),
    ((14, 0), ['SHOW IT.'], 'A', 168, [(['SHOW', 'IT'], (14, 0), GOLD)]),
    ((15, 0), ['THE WORLD HAS', 'ENOUGH PEOPLE'], 'A', 84, []),
    ((15, 5), ['BLENDING IN.'], 'A', 96, [(['BLENDING', 'IN'], (15, 5), RED)]),
    ((16, 0), ["IT'S MISSING", 'YOURS.'], 'A', 96, [(['YOURS'], (16, 2), GOLD)]),
    ((17, 0), ['NOT SURE WHAT', 'YOURS IS YET?'], 'A', None, []),
    ((18, 0), ['TAKE THE FREE QUIZ:'], 'A', None, []),
    ((19, 0), ['WHO ARE YOU WHEN', "YOU'RE BY YOURSELF?"], 'A', None, []),
]


def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<f4').astype(np.float64)


def main():
    src = load(os.path.join(VOD, 'talent.mp3'))
    words = json.load(open(os.path.join(VOD, 'talent.words.json')))['words']
    P, i = [], 0
    for t in LINES:
        n = len(t.split()); ws = words[i:i + n]; i += n
        assert [w['text'].strip('.,!?:').lower() for w in ws] == [x.strip('.,!?:').lower() for x in t.split()], t
        P.append(dict(s=max(0, ws[0]['start'] - 0.05), e=ws[-1]['end'] + 0.07, w=[x['start'] for x in ws]))
    out, t, res = [], 0.0, []
    for k, p in enumerate(P):
        seg = src[int(p['s'] * SR):int(p['e'] * SR)].copy(); f = int(0.006 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        m = lambda x: t + (x - p['s'])
        res.append(dict(at=round(m(p['w'][0]), 3), times=[round(m(x) - m(p['w'][0]), 3) for x in p['w']], end=round(m(p['e']), 3)))
        out.append(seg); t += len(seg) / SR
        if k + 1 < len(P):
            g = PAUSE if k == PAUSE_AFTER else min(GAP, max(0.12, P[k + 1]['s'] - p['e']))
            out.append(np.zeros(int(g * SR))); t += g
    y = np.concatenate(out)
    with wave.open(os.path.join(VOD, 'talent-final.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())

    W = lambda ph, wi: round(res[ph]['at'] + res[ph]['times'][wi], 3)
    END = round(res[-1]['end'] + HOLD, 3)
    starts = []
    for sid, ph, _, _ in SCENES:
        if ph is None: starts.append(round(res[PAUSE_AFTER]['end'] + 0.5, 3))       # S4 holds the dark 0.5 s, then S5 = silence
        else: starts.append(0 if ph == 0 else round(res[ph]['at'] - CUT, 3))
    starts.append(END)
    sc = [f"    {{ id: '{sid}', dur: {round(starts[j + 1] - starts[j], 3)}, set: 'stage', action: '{a}', cam: {{ zoom: [{z}, {round(z * 1.06, 3)}], y: {CAMY.get(sid, round(120 / z))}, ease: 'lin' }}{', noCaption: true' if a == 't_dark' else ''} }},"
          for j, (sid, _, a, z) in enumerate(SCENES)]
    sstart = {sid: starts[j] for j, (sid, *_r) in enumerate(SCENES)}
    caps = []
    for j, (frm, lines, style, size, hl) in enumerate(CAPS):
        at = sstart[frm[6:]] if isinstance(frm, str) else (0 if frm == (0, 0) else round(W(*frm) - CUT, 3))
        nxt = CAPS[j + 1][0] if j + 1 < len(CAPS) else None
        end = (sstart[nxt[6:]] if isinstance(nxt, str) else round(W(*nxt) - CUT, 3)) if nxt else round(res[20]['at'] - CUT, 3)
        if frm == (8, 0): end = sstart['s5-pause']
        h = ', '.join(f"{{ words: {json.dumps(ws)}, at: {W(*ref)}, color: '{c}' }}" for ws, ref, c in hl)
        caps.append(f"    {{ at: {at}, end: {end}, lines: {json.dumps(lines)}, style: '{style}'" + (f", size: {size}" if size else '') + f", hl: [{h}] }},")
    # SFX — natural textures, subtle, keyed to words. Nothing during the pause (S5).
    def cue(scene, at, sid, gain, **args):
        a = json.dumps(args) if args else '{}'
        return f"    {{ scene: '{scene}', at: {round(at - sstart[scene], 3)}, id: '{sid}', gain: {gain}, args: {a} }},"
    sfx = [
        cue('s1-gift', 0.0, 'ember', -22, seed=30, d=round(sstart['s2-scared'] - 0.05, 2), density=10.0),
        cue('s2-scared', sstart['s2-scared'] + 0.15, 'ember', -25, seed=33, d=1.6, density=7.0),
        *[cue('s4-years', W(7, 0) + k * (W(8, 0) - W(7, 0)) / 6, 'page_flip', -19, seed=40 + k, d=0.2) for k in range(6)],
        cue('s4-years', W(8, 4) - 0.45, 'ember', -26, seed=36, d=0.6, density=5.0, hiss=0.05),
        cue('s7-burning', W(10, 2) - 0.05, 'ember', -19, seed=37, d=round(sstart['s8-know'] - W(10, 2), 2), density=14.0),
        cue('s8-know', sstart['s8-know'] + 0.05, 'ember', -25, seed=38, d=round(sstart['s9-show'] - sstart['s8-know'] - 0.1, 2), density=8.0),
        cue('s9-show', W(14, 0) - 0.3, 'air', -9, seed=31, d=1.3, peak=0.34),
        cue('s10-missing', W(16, 2) - 0.05, 'ember', -23, seed=39, d=1.4, density=12.0),
    ]
    nar = []
    for k, (txt, r) in enumerate(zip(LINES, res)):
        q = '"' if "'" in txt else "'"
        nar.append(f"    {{ at: {r['at']}, times: {r['times']}, text: {q}{txt}{q}, style: 'none'" + (f", end: {END}" if k == len(LINES) - 1 else '') + ' },')
    js = f'''/* EPISODE CONFIG — "Talent" (generated by build.py — edit build.py, not this file).
   Everyone has a gift; almost no one uses it. Feel seen → a little sad → fired up → free quiz.
   Red cap = you (only main character). Crowd = gray, faceless. Gold {GOLD} ONLY for talent/the light. Red {RED} for warnings.
   Voice: user's ElevenLabs take, word-aligned; gaps ≤ {GAP}s, scripted pause {PAUSE}s, end hold {HOLD}s. Hard cuts. */
V.EPISODE = {{
  id: 'ep13-talent',
  series: 'Same age. Same city.',
  episode: 13,
  handle: '@GESHV1',
  title: 'talent',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.85, stars: false, dust: false, grid: false, labels: false, grain: 0.05, zoom: 0.84,
  fadeIn: 0, fadeOut: 0,
  panel: {{ top: 560, bottom: 1330, feather: 70 }},
  captionBox: {{ x0: 80, x1: 940, cy: 410 }},
  transition: {{ type: 'cut' }},
  assets: {{ cover: 'assets/cover-unreadable.jpg' }},
  voiceover: {{ file: 'assets/vo/talent-final.wav', at: 0, gain: 0 }},
  loudness: {{ lufs: -14, tp: -1.5 }},
  scenes: [
{chr(10).join(sc)}
  ],
  narration: [
{chr(10).join(nar)}
  ],
  captions: [
{chr(10).join(caps)}
  ],
  sfx: [
{chr(10).join(sfx)}
  ],
}};
'''
    open(os.path.join(HERE, 'episode.js'), 'w').write(js)
    print('duration', END, '| VO ends', res[-1]['end'])


if __name__ == '__main__':
    main()
