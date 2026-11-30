"""Ep. 17 "Composure": 12 voice files → one placed voice track + timing → episode.js.

    python3 video/episodes/ep17-composure/build.py

Each file in vo/ is word-aligned with tools/ctc_align.py (align/<name>.words.json). A clip is a list of speech
pieces cut out of its file (silences inside a line are tightened to a set gap), levelled to a common speech RMS so six
different voices sit together, then placed at a scene-relative time. Scene durations follow the voice.
The episode gets: scenes, the narrator's word-synced captions (narration), the black-card titles, and `dialog`
(movie subtitles drawn under the speaking character). Actions read beat times from V.ep.vo via W().
"""
import json, os, subprocess, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 44100
RED, GOLD, WHITE = '#E5212B', '#F5B942', '#F4F5F7'
# Voices are slowed to a natural, still-dynamic pace (the raw takes were too fast to follow). Each file is slowed with
# ffmpeg atempo (WSOLA: waveform-matched overlap-add, clean on speech; the phase-vocoder stretch sounded echoey/robotic)
# into vo/slow/, then re-aligned with CTC.
TEMPO = {'N1': 0.9, 'N2': 0.88, 'N3': 0.88, 'N4': 0.86, 'A1': 0.95, 'A2': 0.95, 'S1': 1.0, 'R1': 1.0, 'B1': 0.86, 'R2': 0.9, 'U1': 0.86, 'U2': 0.9}
RB = 'atempo={}'

# clip: file, pieces (seconds in the ORIGINAL take), gaps between pieces, level offset (dB)
CLIPS = {
    'N1': ('N1', [(0.04, 1.36), (1.36, 2.33)], [0.3], 0),          # beat before "It exposes you."
    'N2': ('N2', [(0.06, 1.24), (1.24, 2.50)], [0.35], 0),
    'N3': ('N3', [(0.07, 1.29), (1.29, 2.00)], [0.6], 0),           # the verdict: a long beat before "Obeying it is."
    'N4': ('N4', [(0.06, 0.92), (0.92, 1.83), (2.40, 4.53)], [0.12, 0.55], 0),
    'A1': ('A1', [(0.04, 0.245), (0.245, 1.02)], [0.22], 1.5),      # trailer read: "The… Reactive."
    'A2': ('A2', [(0.04, 0.34), (0.34, 1.43)], [0.3], 1.5),         # "The… Unreadable."
    'S1': ('S1', [(0.20, 1.27)], [], -1),
    'R1': ('R1', [(0.08, 0.98)], [], -1),
    'B1': ('B1', [(0.07, 0.81)], [], -1),
    'R2': ('R2', [(0.13, 1.23)], [], -1),
    'U1': ('U1', [(0.04, 0.64), (1.34, 2.10)], [0.45], -0.5),
    'U2': ('U2', [(0.04, 0.85), (1.36, 2.08)], [0.55], -0.5),   # the gap is the slip: "Then move." lands on the counter
}
TEXT = {
    'N1': "Pressure doesn't change you. It exposes you.", 'N2': 'One reacts with emotion. Other reacts with logic.',
    'N3': "The panic isn't the problem. Obeying it is.", 'N4': "Who are you really, when no one's watching? Take the free quiz from my bio and find out.",
    'A1': 'The Reactive.', 'A2': 'The Unreadable.', 'S1': 'Too slow.', 'R1': 'Come on!', 'B1': "They're waiting.",
    'R2': 'Are you serious?!', 'U1': 'Even better. Let me show you.', 'U2': 'Breathe first. Then move.',
}
WHO = {'S1': 'partner', 'R1': 'reactive', 'B1': 'boss', 'R2': 'reactive', 'U1': 'steady', 'U2': 'steady'}

# scenes: id, action, [(cue id, clip, at)], tail after the last word, extra.  at = seconds into the scene, or '+x' = x s after
# the previous cue's last word. Lean: a beat to read the room, the line, a held reaction, cut.
CAM = lambda z0, z1, y: "{ zoom: [%s, %s], y: %d, ease: 'inOut' }" % (z0, z1, y)
SCENES = [
    ('pressure', 'z_pressure', [('N1', 'N1', 0.0)], 0.55, {'cam': CAM(0.92, 1.05, 150)}),
    ('two-ways', 'z_twoWays', [('N2', 'N2', 0.2)], 0.6, {'cut': "'hard'", 'fadeOut': 0.25, 'cam': CAM(0.874, 0.92, 140)}),
    ('card-r', 'z_cardR', [('A1', 'A1', 0.5)], 0.6, {'fadeIn': 0.25, 'fadeOut': 0.25}),
    ('ring-r', 'z_ringR', [('S1a', 'S1', 0.95), ('R1', 'R1', '+0.4')], 1.5, {'jab': 0.55, 'cam': CAM(0.874, 0.92, 130)}),
    ('office-r', 'z_officeR', [('B1a', 'B1', 1.1), ('R2', 'R2', '+0.45')], 1.45, {'die': 0.6, 'fadeOut': 0.25, 'cam': CAM(0.846, 0.892, 130)}),
    ('card-u', 'z_cardU', [('A2', 'A2', 0.5)], 0.65, {'fadeIn': 0.25, 'fadeOut': 0.25}),
    ('ring-u', 'z_ringU', [('S1b', 'S1', 0.95), ('U2', 'U2', '+0.45')], 1.3, {'jab': 0.55, 'cam': CAM(0.874, 0.92, 130)}),
    ('office-u', 'z_officeU', [('B1b', 'B1', 1.1), ('U1', 'U1', '+0.5')], 1.45, {'die': 0.6, 'cam': CAM(0.846, 0.892, 130)}),
    ('panic', 'z_panic', [('N3', 'N3', 0.25)], 0.7, {'cut': "'hard'", 'cam': CAM(0.938, 1.012, 150)}),
    ('cta', 'z_cta', [('N4', 'N4', 0.2)], 0.9, {'cut': "'hard'", 'cam': CAM(0.92, 0.966, 140)}),
]
# narrator captions: (cue, word range, text, red words, style, accent)
NARR = [
    ('N1', (0, 4), "Pressure doesn't change you.", ['Pressure'], "style: 'outline', size: 74", RED),
    ('N1', (4, 7), 'It exposes you.', ['exposes'], "style: 'giant', size: 116", RED),
    ('N2', (0, 4), 'One reacts with emotion.', ['emotion.'], "style: 'pop', size: 66", RED),
    ('N2', (4, 8), 'Other reacts with logic.', ['logic.'], "style: 'stack'", GOLD),
    ('N3', (0, 5), "The panic isn't the problem.", ['problem.'], "style: 'strike', size: 70", RED),
    ('N3', (5, 8), 'Obeying it is.', ['Obeying'], "style: 'underline', size: 92", RED),
    ('N4', (0, 8), "Who are you really, when no one's watching?", ['really,'], "style: 'quote', size: 64", GOLD),
    ('N4', (8, 18), 'Take the free quiz from my bio and find out.', ['free', 'quiz'], "style: 'karaoke', size: 54", RED),
]


def stretch(f):
    """vo/<f>.mp3 → vo/slow/<f>.wav at TEMPO[f], re-aligned (align/slow/<f>.words.json). Cached on the tempo."""
    os.makedirs(os.path.join(HERE, 'vo', 'slow'), exist_ok=True); os.makedirs(os.path.join(HERE, 'align', 'slow'), exist_ok=True)
    wav, wj, tag = (os.path.join(HERE, 'vo', 'slow', f + '.wav'), os.path.join(HERE, 'align', 'slow', f + '.words.json'), os.path.join(HERE, 'vo', 'slow', f + '.tempo'))
    if not (os.path.exists(wj) and os.path.exists(tag) and open(tag).read() == RB.format(TEMPO[f])):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(HERE, 'vo', f + '.mp3'), '-af', RB.format(TEMPO[f]), '-ar', str(SR), wav], check=True)
        txt = os.path.join(HERE, 'align', 'slow', f + '.txt'); open(txt, 'w').write(open(os.path.join(HERE, 'align', f + '.txt')).read())
        subprocess.run(['python3', os.path.join(HERE, '..', '..', 'tools', 'ctc_align.py'), wav, txt, wj, '--model', '/tmp/claude-0/w2v'], check=True, capture_output=True)
        open(tag, 'w').write(RB.format(TEMPO[f]))
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<f4').astype(np.float64), json.load(open(wj))['words']


def clip(key):
    f, pieces, gaps, db = CLIPS[key]
    src, words = stretch(f); tempo = TEMPO[f]
    out, t, offs = [], 0.0, []
    for k, (s, e) in enumerate(pieces):
        s, e = s / tempo, e / tempo
        seg = src[int(s * SR):int(e * SR)].copy(); n = int(0.008 * SR); seg[:n] *= np.linspace(0, 1, n); seg[-n:] *= np.linspace(1, 0, n)
        offs.append((s, e, t)); out.append(seg); t += len(seg) / SR
        if k < len(gaps): out.append(np.zeros(int(gaps[k] * SR))); t += gaps[k]
    y = np.concatenate(out)
    act = np.abs(y) > 0.02
    rms = np.sqrt((y[act] ** 2).mean()) if act.any() else 0.1
    y *= 10 ** ((-20 + db) / 20) / rms
    def m(x):   # x = seconds in the stretched file
        s, e, o = [p for p in offs if p[0] <= x + 0.02][-1] if x + 0.02 >= offs[0][0] else offs[0]   # the piece this word starts in
        return o + max(0.0, min(x, e) - s)
    ws = [dict(w=w['text'], t=round(m(w['start']), 3), e=round(m(w['end']), 3)) for w in words]
    assert [w['w'] for w in ws] == TEXT[key].split(), key
    return y, ws, t


def main():
    C = {k: clip(k) for k in CLIPS}
    t0, scenes, vo, track = 0.0, [], {}, []
    for sid, act, cues, tail, extra in SCENES:
        last = 0.0
        for cid, ck, at in cues:
            y, ws, L = C[ck]
            if isinstance(at, str): at = last + float(at)
            g = t0 + at
            vo[cid] = dict(clip=ck, scene=sid, at=round(g, 3), words=[dict(w=w['w'], t=round(g + w['t'], 3), e=round(g + w['e'], 3)) for w in ws])
            track.append((g, y)); last = max(last, at + ws[-1]['e'])
        dur = round(last + tail, 3)
        scenes.append(dict(id=sid, action=act, start=round(t0, 3), dur=dur, **extra)); t0 += dur
    END = round(t0, 3)
    mix = np.zeros(int((END + 0.5) * SR))
    for g, y in track:
        i = int(g * SR); mix[i:i + len(y)] += y[:len(mix) - i]
    mix = mix[:int(END * SR)]
    pk = np.abs(mix).max(); mix *= min(1.0, 0.95 / pk)
    with wave.open(os.path.join(HERE, 'vo', 'composure-final.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())

    sc_end = {s['id']: s['start'] + s['dur'] for s in scenes}
    nar = []
    for n, (cid, (a, b), txt, red, sty, acc) in enumerate(NARR):
        ws = vo[cid]['words'][a:b]
        assert ' '.join(w['w'] for w in ws) == txt, txt
        at = 0.0 if n == 0 else round(ws[0]['t'] - 0.04, 3)
        nxt = NARR[n + 1] if n + 1 < len(NARR) else None
        end = round(min(sc_end[vo[cid]['scene']] - 0.04, ws[-1]['e'] + 2.0), 3) if not nxt or nxt[0] != cid else None
        q = '"' if "'" in txt else "'"
        nar.append(f"    {{ at: {at}, times: {[round(w['t'] - at, 3) for w in ws]}, text: {q}{txt}{q}, red: {json.dumps(red)}, {sty}, accent: '{acc}'"
                   + (f", end: {end}" if end else '') + ' },')
    dia = []
    cues = [c for c in vo if c in WHO or vo[c]['clip'] in WHO]
    for k, cid in enumerate(cues):
        v = vo[cid]; ck = v['clip']; ws = v['words']
        end = ws[-1]['e'] + 0.45
        if k + 1 < len(cues) and vo[cues[k + 1]]['scene'] == v['scene']: end = min(end, vo[cues[k + 1]]['words'][0]['t'] - 0.06)
        end = min(end, sc_end[v['scene']] - 0.02)
        txt = TEXT[ck]; q = '"' if "'" in txt else "'"
        dia.append(f"    {{ id: '{cid}', scene: '{v['scene']}', who: '{WHO[ck]}', at: {round(ws[0]['t'] - 0.05, 3)}, end: {round(end, 3)}, text: {q}{txt}{q} }},")

    def cue(scene, at, sid, gain, **args):
        st = next(s for s in scenes if s['id'] == scene)['start']
        return f"    {{ scene: '{scene}', at: {round(at - st, 3)}, id: '{sid}', gain: {gain}, args: {json.dumps(args)} }},"
    S = {s['id']: s['start'] for s in scenes}
    X = {s['id']: s for s in scenes}
    Wt = lambda cid, i, e=False: vo[cid]['words'][i]['e' if e else 't']
    sfx = [
        cue('pressure', 0.0, 'air', -15, seed=41, d=2.3, peak=0.8, lo=40, hi=260),
        cue('pressure', Wt('N1', 5) - 0.02, 'bump', -6, seed=42, heavy=1.6),
        cue('two-ways', S['two-ways'] + 0.02, 'air', -20, seed=43, d=2.4, peak=0.5, lo=50, hi=400),
        cue('card-r', S['card-r'] + 0.08, 'bump', -4, seed=44, heavy=1.8),
        cue('card-r', S['card-r'] + 0.08, 'air', -12, seed=45, d=1.1, peak=0.05, lo=30, hi=180),
        cue('ring-r', S['ring-r'] + X['ring-r']['jab'], 'punch', -6, seed=46, pan=0.1),
        cue('ring-r', Wt('R1', 0) + 0.05, 'scuff', -12, seed=47),
        cue('ring-r', Wt('R1', 0) + 0.32, 'scuff', -14, seed=48),
        cue('ring-r', Wt('R1', 1, True) + 0.35, 'punch', -2, seed=49, pan=-0.1),
        cue('ring-r', Wt('R1', 1, True) + 1.05, 'bump', -9, seed=50, heavy=1.2),
        cue('office-r', S['office-r'] + X['office-r']['die'], 'tick', -16, seed=51),
        cue('office-r', Wt('R2', 2) + 0.02, 'bump', -5, seed=52, heavy=1.4),
        cue('office-r', Wt('R2', 2) + 0.04, 'phone_down', -10, seed=53),
        cue('card-u', S['card-u'] + 0.08, 'bump', -4, seed=54, heavy=2.0),
        cue('card-u', S['card-u'] + 0.08, 'air', -11, seed=55, d=1.5, peak=0.05, lo=28, hi=150),
        cue('ring-u', S['ring-u'] + X['ring-u']['jab'], 'bump', -11, seed=56, heavy=0.8),
        cue('ring-u', Wt('U2', 0) - 0.05, 'air', -15, seed=57, d=0.9, peak=0.3, lo=300, hi=2400),
        cue('ring-u', Wt('U2', 3) + 0.06, 'punch', -1, seed=58, pan=0.15),
        cue('office-u', S['office-u'] + X['office-u']['die'], 'tick', -16, seed=59),
        cue('office-u', Wt('U1', 1, True) + 0.15, 'phone_down', -14, seed=60),
        *[cue('office-u', Wt('U1', 4) + 0.2 + k * 0.24, 'page_flip', -22, seed=61 + k, d=0.12) for k in range(5)],
        cue('panic', S['panic'] + 0.05, 'bump', -10, seed=66, heavy=0.9),
        cue('panic', S['panic'] + 0.5, 'bump', -12, seed=67, heavy=0.8),
        cue('panic', Wt('N3', 5) - 0.03, 'bump', -6, seed=68, heavy=1.5),
        cue('cta', S['cta'] + 0.05, 'air', -18, seed=69, d=2.0, peak=0.6, lo=40, hi=300),
        cue('cta', Wt('N4', 8) + 0.05, 'phone_down', -12, seed=70),
    ]
    scl = []
    for s in scenes:
        ex = ''.join(f", {k}: {v}" for k, v in s.items() if k not in ('id', 'action', 'start', 'dur'))
        scl.append(f"    {{ id: '{s['id']}', dur: {s['dur']}, set: 'stage', action: '{s['action']}'{ex} }},   // {s['start']:.2f}s")
    js = f'''/* EPISODE CONFIG — Ep. 17 "Composure" (generated by build.py — edit build.py, not this file).
   Narrator → THE REACTIVE (ring · office) → THE UNREADABLE (same ring · same office) → narrator verdict + quiz CTA.
   Six voices placed on one track (vo/composure-final.wav); narrator captions word-synced in the top band,
   dialogue as movie subtitles under the speaker. Black fades around the title cards and between the ring/office scenes; hard cuts on the narrator. */
V.EPISODE = {{
  id: 'ep17-composure', series: 'The Reactive / The Unreadable', episode: 17, handle: '@GESHV1', title: 'composure',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.85, stars: false, dust: false, grid: false, labels: false, grain: 0.05, zoom: 0.9,
  fadeIn: 0, fadeOut: 0.3,
  hq: {{ motionBlur: 5, shutter: 0.55, bloom: 0.3 }},
  panel: {{ top: 560, bottom: 1330, feather: 70 }},
  narrationY: 420, narrationBox: {{ x0: 80, x1: 940 }},
  accent: '{RED}',
  transition: {{ type: 'fade', pre: 0.15, post: 0.15 }},
  voiceover: {{ file: 'episodes/ep17-composure/vo/composure-final.wav', at: 0, gain: 0 }},
  loudness: {{ lufs: -14, tp: -1.5 }},
  scenes: [
{chr(10).join(scl)}
  ],
  narration: [
{chr(10).join(nar)}
  ],
  dialog: [
{chr(10).join(dia)}
  ],
  vo: {json.dumps(vo)},
  sfx: [
{chr(10).join(sfx)}
  ],
}};
'''
    open(os.path.join(HERE, 'episode.js'), 'w').write(js)
    for s in scenes: print(f"{s['id']:<9} {s['start']:6.2f} +{s['dur']:.2f}")
    print('duration', END)


if __name__ == '__main__':
    main()
