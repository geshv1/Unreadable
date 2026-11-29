"""Real forced alignment: wav2vec2 (CTC, ONNX via onnxruntime) + Viterbi over the known script.

    python3 video/tools/ctc_align.py <audio> <lines.txt> <out.words.json> [--model DIR]

Model: Xenova/wav2vec2-base-960h (onnx/model_quantized.onnx + vocab.json) downloaded from Hugging Face into DIR
(default /tmp/w2v). Emissions every 20 ms; characters are aligned with a CTC trellis (blank + repeat handling),
then merged to words. Output format matches ElevenLabs Scribe words.json. Also prints the model's own greedy
transcript so script/VO mismatches are visible.
"""
import json, os, re, subprocess, sys
import numpy as np
import onnxruntime as ort

SR = 16000


def emissions(audio, model_dir):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', audio, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype='<f4').astype(np.float32)
    x = (x - x.mean()) / (x.std() + 1e-7)
    sess = ort.InferenceSession(os.path.join(model_dir, 'model_quantized.onnx'), providers=['CPUExecutionProvider'])
    logits = sess.run(None, {sess.get_inputs()[0].name: x[None, :]})[0][0]
    lp = logits - logits.max(1, keepdims=True); lp = lp - np.log(np.exp(lp).sum(1, keepdims=True))
    return lp, len(x) / SR / lp.shape[0]


def greedy(lp, inv):
    ids = lp.argmax(1); out = []; prev = -1
    for i in ids:
        if i != prev and inv[i] not in ('<pad>', '<s>', '</s>', '<unk>'): out.append(inv[i])
        prev = i
    return ''.join(out).replace('|', ' ').strip()


def align(lp, tokens, blank):
    T, N = lp.shape[0], len(tokens)
    tr = np.full((T + 1, N + 1), -np.inf); tr[0, 0] = 0
    tr[1:, 0] = np.cumsum(lp[:, blank])
    for t in range(T):
        stay = tr[t, 1:] + lp[t, blank]; move = tr[t, :-1] + lp[t, tokens]
        tr[t + 1, 1:] = np.maximum(stay, move)
    # backtrack
    path = []; j = N
    for t in range(T, 0, -1):
        if j == 0: break
        stay = tr[t - 1, j] + lp[t - 1, blank]; move = tr[t - 1, j - 1] + lp[t - 1, tokens[j - 1]]
        if move >= stay: path.append((j - 1, t - 1)); j -= 1
    path.reverse()
    return path   # (token index, frame) where each token is emitted (first frame)


def main(audio, lines_file, dst, model_dir):
    vocab = json.load(open(os.path.join(model_dir, 'vocab.json'))); inv = {v: k for k, v in vocab.items()}
    blank = vocab.get('<pad>', 0)
    lp, sec = emissions(audio, model_dir)
    print('MODEL HEARS:', greedy(lp, inv))
    lines = [l.strip() for l in open(lines_file) if l.strip()]
    words = ' '.join(lines).split()
    tokens, owner = [], []
    for wi, w in enumerate(words):
        for ch in re.sub(r"[^A-Z']", '', w.upper()):
            tokens.append(vocab[ch]); owner.append(wi)
        if wi < len(words) - 1: tokens.append(vocab['|']); owner.append(-1)
    path = align(lp, np.array(tokens), blank)
    first, last = {}, {}
    for (ti, fr) in path:
        wi = owner[ti]
        if wi < 0: continue
        first.setdefault(wi, fr); last[wi] = fr
    # a character's emission frame marks where it is; extend each word's end to the frame where its last char stops winning
    ids = lp.argmax(1)
    out = []
    for wi, w in enumerate(words):
        s = first[wi]; e = last[wi]
        while e + 1 < lp.shape[0] and ids[e + 1] == tokens[[k for k, o in enumerate(owner) if o == wi][-1]]: e += 1
        out.append({'text': w, 'type': 'word', 'start': round(s * sec, 3), 'end': round((e + 1) * sec, 3)})
    json.dump({'words': out, 'source': 'tools/ctc_align.py (wav2vec2-base-960h CTC forced alignment)'}, open(dst, 'w'), indent=0)
    return out


if __name__ == '__main__':
    a = sys.argv[1:]; md = a[a.index('--model') + 1] if '--model' in a else '/tmp/w2v'
    ws = main(a[0], a[1], a[2], md)
    for w in ws[:12]: print(w)
