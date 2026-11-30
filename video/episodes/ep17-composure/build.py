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
TEMPO = {'N1': 0.97, 'N2': 0.95, 'N3': 0.9, 'N4': 0.92, 'A1': 1.0, 'A2': 1.0, 'S1': 1.0, 'R1': 1.0, 'B1': 0.92, 'R2': 0.95, 'U1': 0.92, 'U2': 0.94, 'B2': 1.0, 'C1': 1.0, 'C2': 1.0, 'C3': 1.0}
RB = 'atempo={}'
# the verdict gets weight: a touch more chest (low shelf) and a firmer, leveled delivery
VOICE_FX = {k: ',equalizer=f=140:t=q:w=0.9:g=3,equalizer=f=3200:t=q:w=1:g=1.5,acompressor=threshold=-20dB:ratio=3:attack=6:release=90:makeup=1.5' for k in ('N3', 'C1', 'C2', 'C3')}
AF = lambda f: RB.format(TEMPO[f]) + VOICE_FX.get(f, '')

# clip: file, pieces (seconds in the ORIGINAL take), gaps between pieces, level offset (dB)
CLIPS = {
    'N1': ('N1', [(0.04, 1.36), (1.36, 2.33)], [0.04], 0),          # beat before "It exposes you."
    'N2': ('N2', [(0.06, 1.24), (1.24, 2.50)], [0.05], 0),
    'N3': ('N3', [(0.07, 1.29), (1.29, 2.00)], [0.42], 0),           # the verdict: a long beat before "Obeying it is."
    'N4': ('N4', [(0.06, 0.92), (0.92, 1.83), (2.40, 4.53)], [0.02, 0.2], 0),
    'A1': ('A1', [(0.04, 0.245), (0.245, 1.02)], [0.07], 1.5),      # trailer read: "The… Reactive."
    'A2': ('A2', [(0.04, 0.34), (0.34, 1.43)], [0.1], 1.5),         # "The… Unreadable."
    'S1': ('S1', [(0.20, 1.27)], [], -1),
    'R1': ('R1', [(0.08, 0.98)], [], -1),
    'B1': ('B1', [(0.07, 0.81)], [], -1),
    'R2': ('R2', [(0.13, 1.23)], [], -1),
    'U1': ('U1', [(0.04, 0.64), (1.34, 2.10)], [0.2], -0.5),
    'U2': ('U2', [(0.04, 0.85), (1.36, 2.08)], [0.38], -0.5),   # the gap is the slip: "Then move." lands on the counter
    # pickups (v3): the boss's threat, the three-line conclusion — taken at their natural pace and pauses
    'B2': ('B2', [(0.06, 3.43)], [], -1),
    'C1': ('C1', [(0.06, 1.9)], [], 0),
    'C2': ('C2', [(0.07, 2.63)], [], 0),
    'C3': ('C3', [(0.05, 2.0)], [], 0),
}
TEXT = {
    'N1': "Pressure doesn't change you. It exposes you.", 'N2': 'One reacts with emotion. Other reacts with logic.',
    'N3': "The panic isn't the problem. Obeying it is.", 'N4': "Who are you really, when no one's watching? Take the free quiz from my bio and find out.",
    'A1': 'The Reactive.', 'A2': 'The Unreadable.', 'S1': 'Too slow.', 'R1': 'Come on!', 'B1': "They're waiting.",
    'R2': 'Are you serious?!', 'U1': 'Even better. Let me show you.', 'U2': 'Breathe first. Then move.',
    'B2': "The whole board is watching. Lose this, and you're done.", 'C1': 'Pressure will find you. Everywhere.',
    'C2': "The panic isn't the problem. But obeying it is.", 'C3': "That's decided in the hours no one sees.",
}
WHO = {'S1': 'partner', 'R1': 'reactive', 'B1': 'boss', 'B2': 'boss', 'R2': 'reactive', 'U1': 'steady', 'U2': 'steady'}

# scenes: id, action, [(cue id, clip, at)], tail after the last word, extra.  at = seconds into the scene, or '+x' = x s after
# the previous cue's last word. Lean: a beat to read the room, the line, a held reaction, cut.
CAM = lambda z0, z1, y: "{ zoom: [%s, %s], y: %d, ease: 'inOut' }" % (z0, z1, y)
Z1 = "{ zoom: 1 }"   # story scenes: the camera is directed per frame by the action (shot lists in actions.js)
# transitions: hard cuts by default; fadeOut (outgoing) / fadeIn + blackHold (incoming) make a dip to black.
# Cards hit almost instantly (a flicker of black, then the title slams); story scenes are separated by a short black
# breath; the conclusion arrives through a slow, dramatic fade.
SCENES = [
    ('pressure', 'z_pressure', [('N1', 'N1', 0.0)], 0.92, {'cam': CAM(0.96, 1.05, 150)}),
    ('two-ways', 'z_twoWays', [('N2', 'N2', 0.12)], 0.62, {'fadeOut': 0.06, 'cam': CAM(0.9, 0.95, 140)}),
    ('card-r', 'z_cardR', [('A1', 'A1', 0.1)], 0.8, {'fadeIn': 0.04, 'fadeOut': 0.05}),
    ('ring-r', 'z_ringR', [('S1a', 'S1', 1.65), ('R1', 'R1', '+0.35')], 3.07, {'jab': 1.25, 'fadeIn': 0.14, 'fadeOut': 0.16, 'cam': Z1}),
    ('office-r', 'z_officeR', [('B1a', 'B2', 1.8), ('R2', 'R2', '+0.35')], 2.92, {'die': 1.25, 'fadeIn': 0.2, 'blackHold': 0.14, 'fadeOut': 0.2, 'cam': Z1}),
    ('card-u', 'z_cardU', [('A2', 'A2', 0.12)], 0.85, {'fadeIn': 0.04, 'blackHold': 0.18, 'fadeOut': 0.05}),
    ('ring-u', 'z_ringU', [('S1b', 'S1', 1.65), ('U2', 'U2', '+0.38')], 2.92, {'jab': 1.25, 'fadeIn': 0.14, 'fadeOut': 0.16, 'cam': Z1}),
    ('office-u', 'z_officeU', [('B1b', 'B2', 1.8), ('U1', 'U1', '+0.4')], 2.82, {'die': 1.25, 'fadeIn': 0.2, 'blackHold': 0.14, 'fadeOut': 0.45, 'cam': Z1}),
    ('everywhere', 'z_everywhere', [('C1', 'C1', 0.5)], 0.7, {'fadeIn': 0.4, 'blackHold': 0.3, 'cam': CAM(0.96, 1.04, 150)}),
    ('panic', 'z_panic', [('N3', 'C2', 0.2)], 0.95, {'fadeOut': 0.18, 'cam': CAM(0.95, 1.08, 150)}),
    ('hours', 'z_hours', [('C3', 'C3', 0.5)], 0.75, {'fadeIn': 0.22, 'blackHold': 0.12, 'fadeOut': 0.12, 'cam': CAM(1.0, 1.08, 140)}),
    ('cta', 'z_cta', [('N4', 'N4', 0.2)], 1.27, {'fadeIn': 0.14, 'cam': CAM(0.92, 0.97, 140)}),
]
# narrator captions: (cue, word range, text, red words, style, accent)
NARR = [
    ('N1', (0, 4), "Pressure doesn't change you.", ['Pressure'], "style: 'outline', size: 74", RED),
    ('N1', (4, 7), 'It exposes you.', ['exposes'], "style: 'redact', size: 92", RED),
    ('N2', (0, 4), 'One reacts with emotion.', ['emotion.'], "style: 'pop', size: 66", RED),
    ('N2', (4, 8), 'Other reacts with logic.', ['logic.'], "style: 'stack'", GOLD),
    ('C1', (0, 4), 'Pressure will find you.', ['Pressure'], "style: 'type', size: 66", RED),
    ('C1', (4, 5), 'Everywhere.', ['Everywhere.'], "style: 'giant', size: 120", RED),
    ('N3', (0, 5), "The panic isn't the problem.", ['problem.'], "style: 'strike', size: 70", RED),
    ('N3', (5, 9), 'But obeying it is.', ['obeying'], "style: 'underline', size: 88", RED),
    ('C3', (0, 8), "That's decided in the hours no one sees.", ['hours'], "style: 'whisper', size: 58", GOLD),
    ('N4', (0, 8), "Who are you really, when no one's watching?", ['really,'], "style: 'quote', size: 64", GOLD),
    ('N4', (8, 18), 'Take the free quiz from my bio and find out.', ['free', 'quiz'], "style: 'karaoke', size: 54", RED),
]


def stretch(f):
    """vo/<f>.mp3 → vo/slow/<f>.wav at TEMPO[f], re-aligned (align/slow/<f>.words.json). Cached on the tempo."""
    os.makedirs(os.path.join(HERE, 'vo', 'slow'), exist_ok=True); os.makedirs(os.path.join(HERE, 'align', 'slow'), exist_ok=True)
    wav, wj, tag = (os.path.join(HERE, 'vo', 'slow', f + '.wav'), os.path.join(HERE, 'align', 'slow', f + '.words.json'), os.path.join(HERE, 'vo', 'slow', f + '.tempo'))
    if not (os.path.exists(wj) and os.path.exists(tag) and open(tag).read() == AF(f)):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(HERE, 'vo', f + '.mp3'), '-af', AF(f), '-ar', str(SR), wav], check=True)
        txt = os.path.join(HERE, 'align', 'slow', f + '.txt'); open(txt, 'w').write(open(os.path.join(HERE, 'align', f + '.txt')).read())
        subprocess.run(['python3', os.path.join(HERE, '..', '..', 'tools', 'ctc_align.py'), wav, txt, wj, '--model', '/tmp/claude-0/w2v'], check=True, capture_output=True)
        open(tag, 'w').write(AF(f))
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
    # movie subtitles: one card per sentence, on with its first word, off just after its last (or just before the next card)
    cards = []
    for cid in [c for c in vo if c in WHO or vo[c]['clip'] in WHO]:
        v = vo[cid]; ws = v['words']; cur = []
        for w in ws:
            cur.append(w)
            if w['w'][-1] in '.?!' or w is ws[-1]:
                cards.append(dict(cid=cid, scene=v['scene'], who=WHO[v['clip']], ws=cur)); cur = []
    for k, c in enumerate(cards):
        ws = c['ws']; end = ws[-1]['e'] + 0.32
        if k + 1 < len(cards) and cards[k + 1]['scene'] == c['scene']: end = min(end, cards[k + 1]['ws'][0]['t'] - 0.04)
        end = min(end, sc_end[c['scene']] - 0.02)
        txt = ' '.join(w['w'] for w in ws); q = '"' if "'" in txt else "'"
        dia.append(f"    {{ id: '{c['cid']}', scene: '{c['scene']}', who: '{c['who']}', at: {round(ws[0]['t'] - 0.02, 3)}, end: {round(end, 3)}, text: {q}{txt}{q} }},")

    def cue(scene, at, sid, gain, **args):
        st = next(s for s in scenes if s['id'] == scene)['start']
        return f"    {{ scene: '{scene}', at: {round(at - st, 3)}, id: '{sid}', gain: {gain}, args: {json.dumps(args)} }},"
    S = {s['id']: s['start'] for s in scenes}
    X = {s['id']: s for s in scenes}
    Wt = lambda cid, i, e=False: vo[cid]['words'][i]['e' if e else 't']
    R1E, U2M = Wt('R1', 1, True), Wt('U2', 3)
    # Sound: only what sells the moment and sounds real — impacts, the slam, the breath, room tone. Nothing decorative.
    sfx = [
        cue('pressure', Wt('N1', 5) - 0.02, 'bump', -5, seed=42, heavy=1.7),                           # "exposes"
        cue('card-r', Wt('A1', 1) - 0.01, 'bump', -3, seed=44, heavy=2.0),                             # title slam
        cue('card-u', Wt('A2', 1) - 0.01, 'bump', -3, seed=54, heavy=2.2),
        cue('ring-r', S['ring-r'] + X['ring-r']['jab'], 'punch', -6, seed=46, pan=-0.15),                    # the jab
        cue('ring-r', R1E + 0.3, 'punch', -1, seed=49, pan=-0.1),                                          # the counter
        cue('ring-r', R1E + 1.03, 'bump', -8, seed=50, heavy=1.3),                                         # knee hits the canvas
        cue('office-r', Wt('R2', 2) + 0.02, 'bump', -4, seed=52, heavy=1.5),                               # the slam
        cue('office-r', Wt('R2', 2) + 0.04, 'phone_down', -10, seed=53),
        cue('ring-u', S['ring-u'] + X['ring-u']['jab'], 'bump', -12, seed=56, heavy=0.8),                   # jab on the guard
        cue('ring-u', U2M + 0.06, 'punch', 0, seed=58, pan=0.15),                                          # the clean counter
        cue('ring-u', U2M + 1.13, 'bump', -9, seed=106, heavy=1.1),                                         # partner goes down
        cue('office-u', Wt('U1', 1, True) + 0.18, 'phone_down', -13, seed=60),                             # lid closed, calmly
        cue('panic', Wt('N3', 6) - 0.03, 'bump', -6, seed=68, heavy=1.6),                                  # "obeying"
        cue('everywhere', Wt('C1', 4) - 0.02, 'bump', -6, seed=124, heavy=1.5),                            # "Everywhere."
        *[cue('hours', S['hours'] + t, 'punch', g, seed=125 + k, pan=0.2) for k, (t, g) in enumerate([(0.42, -15), (0.62, -13), (1.32, -15), (1.5, -12), (2.3, -14)])],   # the bag, alone
    ]
    scl = []
    for s in scenes:
        ex = ''.join(f", {k}: {v}" for k, v in s.items() if k not in ('id', 'action', 'start', 'dur'))
        scl.append(f"    {{ id: '{s['id']}', dur: {s['dur']}, set: 'stage', action: '{s['action']}'{ex} }},   // {s['start']:.2f}s")
    js = f'''/* EPISODE CONFIG — Ep. 17 "Composure" (generated by build.py — edit build.py, not this file).
   Narrator → THE REACTIVE (ring · office) → THE UNREADABLE (same ring · same office) → narrator verdict + quiz CTA.
   Six voices placed on one track (vo/composure-final.wav); narrator captions word-synced in the top band,
   dialogue as movie subtitles under the speaker. Hard dramatic cuts only (each lands with a snap-in, a flash and a low hit). */
V.EPISODE = {{
  id: 'ep17-composure', series: 'The Reactive / The Unreadable', episode: 17, handle: '@GESHV1', title: 'composure',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.85, stars: false, dust: false, grid: false, labels: false, grain: 0.05, zoom: 0.9,
  fadeIn: 0, fadeOut: 0.3, smooth: 0.045,
  hq: {{ motionBlur: 5, shutter: 0.55, bloom: 0.3 }},
  panel: {{ top: 560, bottom: 1330, feather: 70 }},
  narrationY: 420, narrationBox: {{ x0: 80, x1: 940 }},
  accent: '{RED}',
  transition: {{ type: 'cut' }},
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
