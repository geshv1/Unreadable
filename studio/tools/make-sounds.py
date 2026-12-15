#!/usr/bin/env python3
"""Builds studio/sounds/ (MP3 one-shots and instrument notes + index.json) from free sample packages on npm.

Run from the repo: python3 studio/tools/make-sounds.py   (needs npm, ffmpeg, numpy)
Sources: @fluid-music/tr-808, tr-909, tr-707 (machines.hyperreal.org sets) and
@minicut/music-samples-1/-2 (VSCO-2-CE and VCSL by Sam Gossner, CC0). See sounds/CREDITS.md.
"""
import json, os, re, shutil, subprocess, sys, tarfile, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'sounds')
PKGS = ['@fluid-music/tr-808@0.0.2', '@fluid-music/tr-909@0.0.4', '@fluid-music/tr-707',
        '@minicut/music-samples-1@1.0.0', '@minicut/music-samples-2@1.0.0']
NOTE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}


def fetch(tmp):
    roots = {}
    for p in PKGS:
        name = p.rsplit('@', 1)[0] if p.count('@') > 1 else p
        subprocess.run(['npm', 'pack', '-q', p], cwd=tmp, check=True, stdout=subprocess.DEVNULL)
        tgz = [f for f in os.listdir(tmp) if f.endswith('.tgz') and f.startswith(name.strip('@').replace('/', '-'))][0]
        d = os.path.join(tmp, name.replace('/', '_'))
        with tarfile.open(os.path.join(tmp, tgz)) as t:
            t.extractall(d)
        roots[name] = os.path.join(d, 'package')
    return roots


def pcm(path, sr=44100):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'],
                         check=True, stdout=subprocess.PIPE).stdout
    return np.frombuffer(raw, dtype=np.float32)


def measure(path):
    """Fundamental (as MIDI) of a pitched sample: harmonic product spectrum over a steady part."""
    x = pcm(path)
    a = np.argmax(np.abs(x) > np.abs(x).max() * .3)
    seg = x[a + int(.08 * 44100): a + int(.9 * 44100)]
    if len(seg) < 4096:
        seg = x[a:a + 16384]
    n = 1 << 17
    X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n))
    hz = 44100 / n
    lo, hi = int(25 / hz), int(2200 / hz)
    hps = X[lo:hi].copy()
    for h in (2, 3):
        idx = (np.arange(lo, hi) * h)
        ok = idx < len(X)
        hps[ok] *= X[idx[ok]]
        hps[~ok] = 0
    f0 = (lo + int(np.argmax(hps))) * hz
    return 69 + 12 * np.log2(f0 / 440)


def label_midi(fname):
    """VSCO/VCSL note names use C1 = MIDI 36 (cello's lowest C is called C1)."""
    m = re.search(r'_([A-G]#?)(\d)_', fname)
    if m:
        return (int(m.group(2)) + 2) * 12 + NOTE[m.group(1)]
    m = re.match(r'Player_dyn\d_rr\d_(\d{3})\.wav$', fname)  # VSCO upright piano: one file every 4 semitones from A0
    return 21 + 2 * int(m.group(1)) if m else None


def note_of(path):
    lab, meas = label_midi(os.path.basename(path)), measure(path)
    if lab is None:
        return int(round(meas))
    if abs(((meas - lab) + 6) % 12 - 6) > 1:  # the name wins (the ear here slips on weak fundamentals); just report it
        print('  note: %s labelled %d, sounds %.1f' % (os.path.basename(path), lab, meas))
    return lab


def mp3(src, dst, kbps, max_sec=None):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    af = ['silenceremove=start_periods=1:start_threshold=-60dB']
    if max_sec:
        af += ['afade=t=out:st=%.2f:d=0.6' % (max_sec - .6)]
    cmd = ['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', '44100', '-af', ','.join(af)]
    if max_sec:
        cmd += ['-t', str(max_sec)]
    subprocess.run(cmd + ['-c:a', 'libmp3lame', '-b:a', '%dk' % kbps, dst], check=True)


def pick_zones(cands, lo, hi, step=3):
    """cands: [(midi, path)] -> one sample near every `step` semitones of lo..hi."""
    out = []
    for target in range(lo, hi + 1, step):
        best = min(cands, key=lambda c: abs(c[0] - target))
        if best not in out:
            out.append(best)
    return sorted(out)


def main():
    tmp = tempfile.mkdtemp()
    try:
        R = fetch(tmp)
        if os.path.isdir(OUT):
            for d in ('kits', 'inst'):
                shutil.rmtree(os.path.join(OUT, d), ignore_errors=True)
        idx = {'kits': {}, 'instruments': {}}
        t8, t9, t7 = (os.path.join(R['@fluid-music/tr-808'], 'TR808WAV'), os.path.join(R['@fluid-music/tr-909'], 'TR909all'),
                      os.path.join(R['@fluid-music/tr-707'], 'TR707WAV'))
        b808 = {'file': 'kits/808/808.mp3', 'base': 31}  # BD2510 retuned to G1 by the package author
        kits = {
            '808': ('TR-808', t8, {'kick': 'BD/BD1025.WAV', 'snare': 'SD/SD2525.WAV', 'clap': 'CP/CP.WAV', 'hat': 'CH/CH.WAV',
                                   'ohat': 'OH/OH25.WAV', 'rim': 'RS/RS.WAV', 'perc': 'CB/CB.WAV', 'crash': 'CY/CY5050.WAV',
                                   'shaker': 'MA/MA.WAV', 'conga': 'MC/MC50.WAV', 'tom': 'LT/LT50.WAV'}),
            '909': ('TR-909', t9, {'kick': 'BT7A0D7.WAV', 'snare': 'ST7T7S7.WAV', 'clap': 'HANDCLP1.WAV', 'hat': 'HHCD2.WAV',
                                   'ohat': 'HHOD4.WAV', 'rim': 'RIM127.WAV', 'perc': 'RIDED6.WAV', 'crash': 'CSHD8.WAV',
                                   'tom': 'LT3D7.WAV'}),
            '707': ('TR-707', t7, {'kick': 'BassDrum2.wav', 'snare': 'Snare1.wav', 'clap': 'HandClap.wav', 'hat': 'HhC.wav',
                                   'ohat': 'HhO.wav', 'rim': 'RimShot.wav', 'perc': 'Tamb.wav', 'crash': 'Crash.wav',
                                   'cow': 'CowBell.wav', 'tom': 'LowTom.wav'}),
        }
        mp3(os.path.join(t8, 'BDTuned', 'BD2510-g1.wav'), os.path.join(OUT, b808['file']), 160, 3.5)
        for kid, (label, root, parts) in kits.items():
            k = {'label': label, 'b808': b808}
            for slot, f in parts.items():
                rel = 'kits/%s/%s.mp3' % (kid, slot)
                mp3(os.path.join(root, f), os.path.join(OUT, rel), 160, 2.5)
                k[slot] = rel
            idx['kits'][kid] = k

        def vsco(sub):  # the two packages split some folders between them
            out = []
            for pk in ('@minicut/music-samples-1', '@minicut/music-samples-2'):
                d = os.path.join(R[pk], 'VSCO-2-CE', sub)
                if os.path.isdir(d):
                    out += [os.path.join(d, f) for f in sorted(os.listdir(d)) if f.lower().endswith('.wav')]
            return sorted(out, key=os.path.basename)

        def build(iid, label, files, lo, hi, step=3, sec=4.0):
            cands = [(note_of(f), f) for f in files]
            zones = []
            for n, f in pick_zones(cands, lo, hi, step):
                rel = 'inst/%s/%d.mp3' % (iid, n)
                mp3(f, os.path.join(OUT, rel), 96, sec)
                zones.append({'n': n, 'file': rel})
            idx['instruments'][iid] = {'label': label, 'lo': lo, 'hi': hi, 'zones': zones}
            print('%s: %s' % (iid, [z['n'] for z in zones]))

        build('piano', 'Piano', vsco('Keys/Upright Piano'), 36, 88)
        cello = [f for f in vsco('Strings/Cello Section/susvib') if '_v3_1' in f]
        violin = [f for f in vsco('Strings/Violin Section/susVib') if '_v2' in f]
        build('strings', 'Strings', cello + violin, 36, 88)
        tuba = [f for f in vsco('Brass/Tuba/sus') if '_v2_' in f]
        tbn = [f for f in vsco('Brass/Tenor Trombone/sus') if '_v2_' in f]
        horn2 = [f for f in vsco('Brass/F Horn/sus') if '_v2_' in f]
        have = {label_midi(os.path.basename(f)) for f in horn2}  # the top notes exist only softer (v1)
        horn = horn2 + [f for f in vsco('Brass/F Horn/sus') if '_v1_' in f and label_midi(os.path.basename(f)) not in have]
        build('brass', 'Brass', tuba + tbn + horn, 34, 80)
        with open(os.path.join(OUT, 'index.json'), 'w') as f:
            json.dump(idx, f, indent=1)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    sys.exit(main())
