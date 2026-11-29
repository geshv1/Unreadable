"""Build Ep. 12's voiceover + timing, then write episode.js.

    python3 video/episodes/ep12-one-thing/build.py            # uses the real VO if assets/vo/one-thing-full.mp3 (+ .words.json) exist,
                                                                # otherwise ESTIMATED word times (silent preview build)

Word times: <audio>.words.json — from ElevenLabs Scribe, or from tools/align.py (script + waveform, ≈0.05 s median error). Phrases that run on without a pause stay one audio piece
(no splice → no repeated slivers). Pauses are tightened, then the read is sped up 5% with presence EQ + light compression.
Every animation in actions.js is keyed to spoken words via W(sc, 'word'), so it follows the timing automatically.
"""
import json, os, subprocess, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
VOD = os.path.join(HERE, '..', '..', 'assets', 'vo')
SR, TEMPO, VO, LEAD = 44100, 1.05, 0.12, 0.1     # VO 0.12: he speaks on the first beat

# (text, red words, caption style)
MAIN = [
    ("You wanna be the best at what you do?", ['best'], "style: 'stack'"),
    ("You need to know this first.", ['first.'], "style: 'outline', size: 84"),
    ("Your focus is a budget.", ['budget.'], "style: 'type'"),
    ("Split it ten ways, and each goal gets ten percent.", ['percent.'], "style: 'karaoke', size: 54"),
    ("Every switch leaves part of your attention behind.", ['behind.'], "style: 'dissolve', hold: 0.15"),
    ("Psychologists call it attention residue.", ['residue.'], "style: 'quote'"),
    ("You feel busy, but you're running at half power.", ['half'], "style: 'strike'"),
    ("Now put everything into one thing.", ['one'], "style: 'stack'"),
    ("Every rep lands on the same target.", ['target.'], "style: 'underline'"),
    ("Skills stack.", ['stack.'], "style: 'pop', size: 84"),
    ("Progress compounds.", ['compounds.'], "style: 'giant', size: 120"),
    ("The world doesn't pay for average at ten things.", ['average'], "style: 'serif'"),
    ("It pays for rare.", ['rare.'], "style: 'redact'"),
    ("Top one percent at one skill beats top thirty at ten.", ['one', 'percent'], "style: 'karaoke', size: 54"),
    ("Master one.", ['one.'], "style: 'giant', size: 130"),
    ("Then use it as leverage for the next.", ['leverage'], "style: 'underline'"),
    ("One at a time.", ['time.'], "style: 'whisper'"),
    ("Not one forever.", ['forever.'], "style: 'stack'"),
]
CTA = [
    ("You wonder how to achieve all of that?", ['that?'], "style: 'quote'"),
    ("How to Become Unreadable,", ['Unreadable,'], "style: 'redact'"),
    ("plus a free personality quiz.", ['quiz.'], "style: 'pop', size: 64"),
    ("Link in bio!", [], "style: 'outline', size: 96"),
]
# extra beats (seconds, pre-tempo) after phrase index
EXTRA = {1: 0.45, 6: 0.34, 12: 0.4, 17: 0.45, 18: 0.32, 19: 0.18, 20: 0.34}
# scenes: (id, first phrase index, action, cam, extra)
SCENES = [
    ('hook', 0, 'o_hook', "{ zoom: [0.94, 1.3], y: [150, 0], ease: 'out' }", ''),   # fast push-in that settles
    ('hook-close', 1, 'o_hookClose', "{ zoom: [1.56, 1.62], y: -95 }", "cut: 'hard', "),
    ('budget', 2, 'o_budget', "{ zoom: [0.86, 0.9], y: 207 }", ''),
    ('split', 3, 'o_split', "{ zoom: [0.82, 0.84], y: 207 }", ''),
    ('switch', 4, 'o_switch', "{ zoom: [0.84, 0.86], y: 207 }", ''),
    ('residue', 5, 'o_residue', "{ zoom: [0.9, 0.98], y: 207 }", ''),
    ('half-power', 6, 'o_halfPower', "{ zoom: [0.86, 0.9], y: 207 }", ''),
    ('one-thing', 7, 'o_oneThing', "{ zoom: [0.84, 0.9], y: 207 }", ''),
    ('target', 8, 'o_target', "{ zoom: [0.86, 0.9], y: 207 }", ''),
    ('compound', 9, 'o_compound', "{ zoom: [0.84, 0.86], y: 207 }", ''),
    ('average', 11, 'o_average', "{ zoom: [0.82, 0.84], y: 207 }", ''),
    ('rare', 12, 'o_rare', "{ zoom: [0.9, 1.0], y: 207 }", ''),
    ('percentile', 13, 'o_percentile', "{ zoom: [0.84, 0.86], y: 207 }", ''),
    ('leverage', 14, 'o_leverage', "{ zoom: [0.84, 0.88], y: 207 }", ''),
    ('one-at-a-time', 16, 'o_sequence', "{ zoom: [0.92, 1.04], y: 207 }", ''),
    ('wonder', 18, 'o_wonder', "{ zoom: [0.9, 1.0], y: 207 }", ''),
    ('cta', 19, 'o_cta', "{ zoom: [0.84, 0.8], y: 207 }", ''),
]


def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<f4').astype(np.float64)


def phrases(words, texts, src):
    out, i = [], 0
    for t, _, _ in texts:
        n = len(t.split()); ws = words[i:i + n]; i += n
        assert [w['text'].strip('.,!?').lower() for w in ws] == [x.strip('.,!?').lower() for x in t.split()], (t, [w['text'] for w in ws])
        out.append(dict(text=t, src=src, s=max(0, ws[0]['start'] - 0.05), e=ws[-1]['end'] + 0.06, w=[x['start'] for x in ws]))
    return out


def estimate(texts):
    """No audio yet: ~0.27 s per short word, longer words longer, pauses on punctuation."""
    out, t = [], 0.0
    for txt, _, _ in texts:
        w = []
        for x in txt.split():
            w.append(t); t += 0.15 + 0.03 * len(x.strip('.,!?')) + (0.12 if x.endswith(',') else 0)
        out.append(dict(text=txt, src=None, s=w[0] - 0.05, e=t + 0.06, w=w)); t += 0.3
    return out


def main():
    ALL = MAIN + CTA
    full = os.path.join(VOD, 'one-thing-full.mp3')            # the whole read (incl. CTA) in one take — preferred
    main_mp3 = os.path.join(VOD, 'one-thing-main.mp3')
    real = os.path.exists(full.replace('.mp3', '.words.json')) or os.path.exists(main_mp3.replace('.mp3', '.words.json'))
    if os.path.exists(full.replace('.mp3', '.words.json')):
        P = phrases(json.load(open(full.replace('.mp3', '.words.json')))['words'], ALL, load(full))
    else:
        cta_src = load(os.path.join(VOD, 'under-cta-turbo.mp3'))
        cta_words = json.load(open(os.path.join(VOD, 'under-cta-turbo.words.json')))['words']
        P = phrases(json.load(open(main_mp3.replace('.mp3', '.words.json')))['words'], MAIN, load(main_mp3)) if real else estimate(MAIN)
        P += phrases(cta_words, CTA, cta_src)
    JOIN = {i for i in range(len(P) - 1) if P[i]['src'] is not None and P[i]['src'] is P[i + 1]['src'] and P[i]['e'] > P[i + 1]['s']}
    out, t, res, i = [np.zeros(int(0.03 * SR))], 0.03, [], 0
    while i < len(P):
        grp = [i]
        while grp[-1] in JOIN: grp.append(grp[-1] + 1)
        s0, e0, src = P[grp[0]]['s'], P[grp[-1]]['e'], P[i]['src']
        seg = src[int(s0 * SR):int(e0 * SR)].copy() if src is not None else np.zeros(int((e0 - s0) * SR))
        f = int(0.008 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        m = lambda x: (t + (x - s0)) / TEMPO
        for j in grp:
            p = P[j]; endj = min(p['e'], P[j + 1]['w'][0]) if j != grp[-1] else p['e']
            res.append(dict(at=round(m(p['w'][0]), 3), times=[round(m(x) - m(p['w'][0]), 3) for x in p['w']], end=round(m(endj), 3)))
        out.append(seg); t += len(seg) / SR
        last = grp[-1]
        if last + 1 < len(P):
            nxt = P[last + 1]; gap = (nxt['s'] - P[last]['e']) if (nxt['src'] is src and src is not None) else 0.4
            g = EXTRA.get(last, min(max(gap, 0.12), 0.36)); out.append(np.zeros(int(g * SR))); t += g
        i = last + 1
    y = np.concatenate(out)
    tmp = '/tmp/one-thing-tight.wav'
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
    wav = os.path.join(VOD, 'one-thing-final.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'atempo={TEMPO},highpass=f=60,equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3200:t=q:w=1.2:g=3,acompressor=threshold=-22dB:ratio=3:attack=4:release=90:makeup=2', '-c:a', 'pcm_s16le', wav], check=True)

    END = round(VO + res[-1]['end'] + 1.4, 3)
    st = [0 if j == 0 else round(VO + res[pi]['at'] - LEAD, 3) for j, (_, pi, _, _, _) in enumerate(SCENES)] + [END]
    st[1] = round(VO + res[SCENES[1][1]]['at'] - 0.04, 3)   # hard punch-in lands on the word
    sc = [f"    {{ id: '{n}', {x}dur: {round(st[j + 1] - st[j], 3)}, set: 'stage', action: '{a}', cam: {cam} }}," for j, (n, _, a, cam, x) in enumerate(SCENES)]
    na = []
    for k, ((txt, red, sty), r) in enumerate(zip(ALL, res)):
        q = '"' if "'" in txt else "'"
        na.append(f"    {{ at: VO + {r['at']}, times: {r['times']}, text: {q}{txt}{q}" + (f", red: {red}" if red else '') + f", {sty}" + (f", end: {END}" if k == len(ALL) - 1 else '') + ' },')
    src = f'''/* EPISODE CONFIG — "One thing" (generated by build.py — edit build.py, not this file).
   Ten things at 10% vs one thing at 100%: attention residue, compounding reps, rarity, leverage, sequencing.
   Narrator format (see briefs/narrator-style.md). Voice: ElevenLabs "Brian", turbo v2.5, word-synced via Scribe.
   {'REAL voiceover timing.' if real else 'PREVIEW: estimated word timing, no main voiceover yet (only the reused CTA line).'} */
const VO = {VO};
V.EPISODE = {{
  id: 'ep12-one-thing',
  series: 'Same age. Same city.',
  episode: 12,
  handle: '@GESHV1',
  title: 'one-thing-narrator',
  fps: 30, width: 1080, height: 1920,
  vignette: 0.85, stars: false, dust: false, grid: false, labels: false, grain: 0.05, zoom: 0.84,
  fadeIn: 0, fadeOut: 0.4,
  panel: {{ top: 560, bottom: 1330, feather: 70 }},
  narrationY: 420,
  transition: {{ type: 'fade', pre: 0.08, post: 0.08 }},
  assets: {{ cover: 'assets/cover-unreadable.jpg' }},
  voiceover: {{ file: 'assets/vo/one-thing-final.wav', at: VO, gain: 0 }},
  scenes: [
{chr(10).join(sc)}
  ],
  narration: [
{chr(10).join(na)}
  ],
  sfx: [],
}};
'''
    open(os.path.join(HERE, 'episode.js'), 'w').write(src)
    print('real VO' if real else 'ESTIMATED timing', '| duration', END)


if __name__ == '__main__':
    main()
