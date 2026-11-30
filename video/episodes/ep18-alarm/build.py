"""Ep. 18 "The 5:30 Alarm" (workflow D): voice files → one placed voice track + timing → episode.js.

    python3 video/episodes/ep18-alarm/build.py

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
TEMPO = {k: 1.0 for k in ['H1', 'U1', 'UV', 'U2', 'U3', 'R1', 'RV1', 'R2', 'RV2', 'N1', 'CTA']}   # every take at its natural pace
RB = 'atempo={}'
VOICE_FX = {}
AF = lambda f: RB.format(TEMPO[f]) + VOICE_FX.get(f, '')

# clip: file, pieces (seconds in the take), gaps between pieces, level offset (dB). Heads/tails trimmed to the words.
CLIPS = {
    'H1': ('H1', [(0.05, 3.66)], [], 0),
    'U1': ('U1', [(0.05, 1.78)], [], 0),
    'UV': ('UV', [(0.06, 1.37)], [], -0.5),
    'U2': ('U2', [(0.06, 3.02)], [], 0),
    'U3': ('U3', [(0.08, 1.74)], [], 0),
    'R1': ('R1', [(0.08, 1.88)], [], 0),
    'RV1': ('RV1', [(0.3, 0.7), (0.95, 2.08)], [0.2], -1),
    'R2': ('R2', [(0.06, 1.42)], [], 0),
    'RV2': ('RV2', [(0.1, 2.2)], [], -1),
    'N1': ('N1', [(0.06, 2.95)], [], 0),
    'CTA': ('CTA', [(0.06, 1.83), (2.40, 4.53)], [0.35], 0),
}
TEXT = {
    'H1': 'Two men. Exact same moment. One wins, the other fails.', 'U1': 'The first one. The Unreadable.',
    'UV': "Five-thirty. Let's go.", 'U2': "He doesn't ask if he feels like it. He keeps his word.", 'U3': 'Ninety days later: proof.',
    'R1': 'The second one. The Reactive.', 'RV1': 'Ugh, five more minutes!', 'R2': 'He obeys his feelings.',
    'RV2': 'Why does nothing ever change?!', 'N1': 'Decide tonight. Not when the feeling votes.',
    'CTA': "Who are you really, when no one's watching? Take the free quiz from my bio and find out.",
}
WHO = {'UV': 'steady', 'RV1': 'reactive', 'RV2': 'reactive'}

# scenes: id, action, [(cue id, clip, at | '+gap')], tail, extras. Black dips between the four sections (and on the
# 90-days time jumps); hard cuts inside a section.
CAM = lambda z0, z1, y: "{ zoom: [%s, %s], y: %d, ease: 'inOut' }" % (z0, z1, y)
Z1 = "{ zoom: 1 }"
SCENES = [
    ('hook', 'z18_hook', [('H1', 'H1', 0.0)], 0.4, {'fadeOut': 0.16, 'cam': CAM(0.98, 1.06, 150)}),
    ('u-bed', 'z18_uBed', [('U1', 'U1', 0.4), ('UV', 'UV', '+0.3')], 0.5, {'fadeIn': 0.16, 'blackHold': 0.12, 'cam': Z1}),
    ('u-gym', 'z18_uGym', [('U2', 'U2', 0.35)], 0.4, {'fadeOut': 0.14, 'cam': Z1}),
    ('u-proof', 'z18_uProof', [('U3', 'U3', 0.35)], 0.65, {'fadeIn': 0.14, 'blackHold': 0.1, 'fadeOut': 0.18, 'cam': Z1}),
    ('r-bed', 'z18_rBed', [('R1', 'R1', 0.4), ('RV1', 'RV1', '+0.25')], 0.45, {'fadeIn': 0.18, 'blackHold': 0.14, 'cam': Z1}),
    ('r-phone', 'z18_rPhone', [('R2', 'R2', 0.3)], 0.7, {'fadeOut': 0.14, 'cam': Z1}),
    ('r-mirror', 'z18_rMirror', [('RV2', 'RV2', 0.45)], 0.7, {'fadeIn': 0.14, 'blackHold': 0.1, 'fadeOut': 0.2, 'cam': Z1}),
    ('verdict', 'z18_verdict', [('N1', 'N1', 0.25)], 0.5, {'fadeIn': 0.2, 'blackHold': 0.14, 'cam': CAM(0.96, 1.06, 150)}),
    ('cta', 'z_cta', [('N4', 'CTA', 0.2)], 0.9, {'cam': CAM(0.92, 0.97, 140)}),
]
# narrator captions: (cue, word range, text, red words, style, accent) — mainly the italic serif styles
NARR = [
    ('H1', (0, 5), 'Two men. Exact same moment.', ['moment.'], "style: 'serif', size: 76", RED),
    ('H1', (5, 10), 'One wins, the other fails.', ['fails.'], "style: 'underline', size: 80", RED),
    ('U1', (0, 5), 'The first one. The Unreadable.', ['Unreadable.'], "style: 'stack'", GOLD),
    ('U2', (0, 8), "He doesn't ask if he feels like it.", ['feels'], "style: 'strike', size: 66", RED),
    ('U2', (8, 12), 'He keeps his word.', ['word.'], "style: 'underline', size: 84", GOLD),
    ('U3', (0, 4), 'Ninety days later: proof.', ['proof.'], "style: 'redact', size: 84", GOLD),
    ('R1', (0, 5), 'The second one. The Reactive.', ['Reactive.'], "style: 'stack'", RED),
    ('R2', (0, 4), 'He obeys his feelings.', ['feelings.'], "style: 'quote', size: 78", RED),
    ('N1', (0, 2), 'Decide tonight.', ['tonight.'], "style: 'giant', size: 118", GOLD),
    ('N1', (2, 7), 'Not when the feeling votes.', ['feeling'], "style: 'dissolve', size: 74", RED),
    ('N4', (0, 8), "Who are you really, when no one's watching?", ['really,'], "style: 'quote', size: 64", GOLD),
    ('N4', (8, 18), 'Take the free quiz from my bio and find out.', ['free', 'quiz'], "style: 'underline', size: 58", RED),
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
    with wave.open(os.path.join(HERE, 'vo', 'alarm-final.wav'), 'wb') as w:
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
    # Sound: only real objects and impacts — the phone vibrating on the nightstand, the hand on it, the bag, the sink.
    sfx = [
        *[cue('u-bed', S['u-bed'] + 0.05 + k * 0.75, 'notify', -12, seed=200 + k, chime=False) for k in range(2)],
        cue('u-bed', Wt('U1', 3) + 0.05, 'bump', -16, seed=210, heavy=0.5),                      # he kills the alarm
        *[cue('u-gym', S['u-gym'] + t, 'punch', g, seed=211 + k, pan=0.2) for k, (t, g) in enumerate([(0.4, -15), (0.6, -13), (1.45, -15), (1.63, -12), (2.5, -14)])],
        *[cue('r-bed', S['r-bed'] + 0.05 + k * 0.75, 'notify', -12, seed=220 + k, chime=False) for k in range(3)],
        cue('r-bed', Wt('RV1', 0) - 0.05, 'bump', -11, seed=225, heavy=0.7),                      # the slap on the snooze
        cue('r-mirror', Wt('RV2', 4) + 0.05, 'bump', -8, seed=226, heavy=1.1),                   # his palm hits the sink
        cue('hook', Wt('H1', 9), 'bump', -9, seed=227, heavy=1.3),                                 # "fails."
    ]
    scl = []
    for s in scenes:
        ex = ''.join(f", {k}: {v}" for k, v in s.items() if k not in ('id', 'action', 'start', 'dur'))
        scl.append(f"    {{ id: '{s['id']}', dur: {s['dur']}, set: 'stage', action: '{s['action']}'{ex} }},   // {s['start']:.2f}s")
    js = f'''/* EPISODE CONFIG — Ep. 18 "The 5:30 Alarm" (generated by build.py — edit build.py, not this file).
   Narrator → THE REACTIVE (ring · office) → THE UNREADABLE (same ring · same office) → narrator verdict + quiz CTA.
   Six voices placed on one track (vo/alarm-final.wav); narrator captions word-synced in the top band,
   dialogue as movie subtitles under the speaker. Hard dramatic cuts only (each lands with a snap-in, a flash and a low hit). */
V.EPISODE = {{
  id: 'ep18-alarm', series: 'The Reactive / The Unreadable', episode: 18, handle: '@GESHV1', title: 'five-thirty',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.85, stars: false, dust: false, grid: false, labels: false, grain: 0.05, zoom: 0.9,
  fadeIn: 0, fadeOut: 0.3, smooth: 0.045,
  hq: {{ motionBlur: 5, shutter: 0.55, bloom: 0.3 }},
  panel: {{ top: 560, bottom: 1330, feather: 70 }},
  narrationY: 420, narrationBox: {{ x0: 80, x1: 940 }},
  accent: '{RED}',
  transition: {{ type: 'cut' }},
  voiceover: {{ file: 'episodes/ep18-alarm/vo/alarm-final.wav', at: 0, gain: 0 }},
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
