"""Ep. 13 "Talent": voiceover → timing → episode.js.

    python3 video/episodes/ep13-talent/build.py

Word times: assets/vo/talent.words.json from tools/ctc_align.py (wav2vec2 CTC forced alignment of the exact script —
real word boundaries, not estimates). The take literally speaks the stage direction "[1s pause]" ("one's pause");
that phrase is cut out and replaced by PAUSE seconds of true silence. Gaps between sentences are tightened to ≤ GAP
(the read itself is not sped up). One scene per sentence; captions are the spoken words, word-synced, with a
different caption treatment per line. Every scene beat is keyed to spoken words in actions.js via W().
"""
import json, os, subprocess, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
VOD = os.path.join(HERE, '..', '..', 'assets', 'vo')
SR, GAP, PAUSE, HOLD, CUT = 44100, 0.26, 1.3, 2.5, 1 / 30
RED, GOLD = '#E5212B', '#F5B942'

# (text, key words, caption style, accent) — accent: RED warnings / GOLD talent
LINES = [
    ("Everyone has a gift.", ['gift.'], "style: 'outline', size: 92", GOLD),
    ("Almost no one uses it.", ['no', 'one'], "style: 'pop', size: 74", RED),
    ("Not because they can't.", ["can't."], "style: 'strike'", RED),
    ("Because showing it means people can watch you fail.", ['fail.'], "style: 'karaoke', size: 56", RED),
    ("So they hide it.", ['hide'], "style: 'redact', size: 92", RED),
    ("Play it safe.", ['safe.'], "style: 'type', size: 70", RED),
    ("Blend in.", ['blend'], "style: 'dissolve', hold: 0.15, size: 104", RED),
    ("Years pass.", ['years'], "style: 'outline', size: 110", RED),
    ("And the light just goes out.", ['out.'], "style: 'whisper', fade: true, lower: true", RED),
    ("One's pause.", [], "style: 'none'", RED),            # spoken stage direction → cut from the audio
    ("But you're still watching.", ['watching.'], "style: 'quote', size: 86", GOLD),
    ("Which means yours is still burning.", ['burning.'], "style: 'stack'", GOLD),
    ("You already know what it is.", ['know'], "style: 'underline', size: 84", GOLD),
    ("The thing you'd do even if nobody paid you.", ['nobody'], "style: 'karaoke', size: 56", RED),
    ("Stop protecting it.", ['protecting'], "style: 'strike', size: 84", RED),
    ("Show it.", ['Show', 'it.'], "style: 'giant', size: 170", GOLD),
    ("The world has enough people blending in.", ['blending'], "style: 'type', size: 60", RED),
    ("It's missing yours.", ['yours.'], "style: 'stack'", GOLD),
    ("Not sure what yours is yet?", ['yet?'], "style: 'whisper'", GOLD),
    ("Take the free quiz:", ['free'], "style: 'pop', size: 80", RED),
    ("Who are you when you're by yourself?", ['yourself?'], "style: 'quote', size: 70", GOLD),
    ("Link in bio.", [], "style: 'outline', size: 104", RED),
]
SPOKEN_PAUSE = 9
# one scene per sentence (zoom base; slow push-in ×1.06)
SCENES = [
    ('gift', 0, 'x_gift', 0.92), ('unopened', 1, 'x_unopened', 0.9), ('can', 2, 'x_can', 0.95), ('watched', 3, 'x_watched', 0.9),
    ('hide', 4, 'x_hide', 1.0), ('safe', 5, 'x_safe', 0.95), ('blend', 6, 'x_blend', 0.92), ('years', 7, 'x_years', 0.95),
    ('out', 8, 'x_out', 1.0), ('pause', None, 'x_dark', 1.0), ('watching', 10, 'x_watching', 1.0), ('burning', 11, 'x_burning', 1.04),
    ('know', 12, 'x_know', 0.95), ('unpaid', 13, 'x_unpaid', 0.92), ('protect', 14, 'x_protect', 1.0), ('show', 15, 'x_show', 1.0),
    ('world', 16, 'x_world', 0.9), ('missing', 17, 'x_missing', 0.92), ('not-sure', 18, 'x_notSure', 0.95), ('quiz', 19, 'x_quiz', 0.95),
]


def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<f4').astype(np.float64)


def main():
    src = load(os.path.join(VOD, 'talent.mp3'))
    words = json.load(open(os.path.join(VOD, 'talent.words.json')))['words']
    P, i = [], 0
    for txt, *_ in LINES:
        n = len(txt.split()); ws = words[i:i + n]; i += n
        assert [w['text'].strip('.,!?:').lower() for w in ws] == [x.strip('.,!?:').lower() for x in txt.split()], txt
        P.append(dict(s=max(0, ws[0]['start'] - 0.06), e=ws[-1]['end'] + 0.08, w=[x['start'] for x in ws]))
    out, t, res = [], 0.0, {}
    keep = [k for k in range(len(P)) if k != SPOKEN_PAUSE]
    for j, k in enumerate(keep):
        p = P[k]
        seg = src[int(p['s'] * SR):int(p['e'] * SR)].copy(); f = int(0.006 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        m = lambda x: t + (x - p['s'])
        a0 = 0.0 if k == 0 else m(p['w'][0])          # line 1 is on screen from frame 0 (hollow caps), words fill as spoken
        res[k] = dict(at=round(a0, 3), times=[round(m(x) - a0, 3) for x in p['w']], end=round(m(p['e']), 3))
        out.append(seg); t += len(seg) / SR
        if j + 1 < len(keep):
            nk = keep[j + 1]
            g = PAUSE if nk == SPOKEN_PAUSE + 1 else min(GAP, max(0.12, P[nk]['s'] - p['e']))
            out.append(np.zeros(int(g * SR))); t += g
    y = np.concatenate(out)
    with wave.open(os.path.join(VOD, 'talent-final.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())

    W = lambda ph, wi: round(res[ph]['at'] + res[ph]['times'][wi], 3)
    last = keep[-1]; END = round(res[last]['end'] + HOLD, 3)
    starts = []
    for sid, ph, _, _ in SCENES:
        if ph is None: starts.append(round(res[SPOKEN_PAUSE - 1]['end'] + 0.35, 3))
        else: starts.append(0 if ph == 0 else round(res[ph]['at'] - CUT, 3))
    starts.append(END)
    sc = [f"    {{ id: '{sid}', dur: {round(starts[j + 1] - starts[j], 3)}, set: 'stage', action: '{a}', cam: {{ zoom: [{z}, {round(z * 1.06, 3)}], y: {round(120 / z)}, ease: 'lin' }} }},"
          for j, (sid, _, a, z) in enumerate(SCENES)]
    sstart = {sid: starts[j] for j, (sid, *_r) in enumerate(SCENES)}
    nar = []
    for n_, k in enumerate(keep):
        txt, red, sty, acc = LINES[k]; r = res[k]
        q = '"' if "'" in txt else "'"
        endv = f", end: {END}" if n_ == len(keep) - 1 else (f", end: {sstart['pause']}" if k == SPOKEN_PAUSE - 1 else '')
        nar.append(f"    {{ at: {r['at']}, times: {r['times']}, text: {q}{txt}{q}" + (f", red: {json.dumps(red)}" if red else '') + f", {sty}, accent: '{acc}'{endv} }},")
    def cue(scene, at, sid, gain, **args):
        return f"    {{ scene: '{scene}', at: {round(at - sstart[scene], 3)}, id: '{sid}', gain: {gain}, args: {json.dumps(args)} }},"
    sfx = [
        cue('gift', 0.0, 'ember', -22, seed=30, d=round(sstart['unopened'] - 0.05, 2), density=10.0),
        *[cue('years', W(7, 0) + k * 0.12, 'page_flip', -19, seed=40 + k, d=0.18) for k in range(6)],
        cue('out', W(8, 4) - 0.4, 'ember', -26, seed=36, d=0.55, density=5.0, hiss=0.05),
        cue('burning', W(11, 2) - 0.05, 'ember', -19, seed=37, d=round(sstart['know'] - W(11, 2), 2), density=14.0),
        cue('know', sstart['know'] + 0.05, 'ember', -26, seed=38, d=round(sstart['unpaid'] - sstart['know'] - 0.1, 2), density=8.0),
        cue('show', W(15, 0) - 0.3, 'air', -9, seed=31, d=1.3, peak=0.34),
        cue('missing', W(17, 2) - 0.05, 'ember', -23, seed=39, d=1.2, density=12.0),
    ]
    js = f'''/* EPISODE CONFIG — "Talent" (generated by build.py — edit build.py, not this file).
   Everyone has a gift; almost no one uses it. Seen → a little sad → fired up → free quiz.
   One scene per sentence, each its own world. Red cap = you. Gold {GOLD} only for talent/the light; red {RED} for warnings.
   VO: user's take, CTC word-aligned (wav2vec2); the spoken "one's pause" is replaced by {PAUSE}s of silence; gaps ≤ {GAP}s. */
V.EPISODE = {{
  id: 'ep13-talent',
  series: 'Same age. Same city.',
  episode: 13,
  handle: '@GESHV1',
  title: 'talent',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.85, stars: false, dust: false, grid: false, labels: false, grain: 0.05, zoom: 0.92,
  fadeIn: 0, fadeOut: 0,
  panel: {{ top: 560, bottom: 1330, feather: 70 }},
  narrationY: 410,
  narrationBox: {{ x0: 80, x1: 940 }},
  accent: '{RED}',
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
  sfx: [
{chr(10).join(sfx)}
  ],
}};
'''
    open(os.path.join(HERE, 'episode.js'), 'w').write(js)
    print('duration', END, '| VO ends', res[last]['end'])


if __name__ == '__main__':
    main()
