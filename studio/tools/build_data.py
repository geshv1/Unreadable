#!/usr/bin/env python3
"""Builds GESH STUDIO's offline word data (studio/data/en.json and bg.json) from free sources.

Run once by hand; the app only reads the JSON files it writes. Sources (download them yourself):
  --wordnet   folder with WordNet 3.1 dict files (data.noun, data.verb, ...), npm package "wordnet-db"
  --cmu       index.js of npm package "cmu-pronouncing-dictionary" (CMU Pronouncing Dictionary)
  --en-freq   FrequencyWords en_50k.txt (hermitdave/FrequencyWords, CC BY-SA 4.0)
  --bg-thes   th_bg_BG_v2.dat (bgOffice thesaurus, from LibreOffice/dictionaries)
  --bg-freq   FrequencyWords bg_50k.txt
  --out       output folder (studio/data)

en.json: {"ss": [[pos, gloss, [lemmas], [related synset ids]], ...],   synsets used
          "w":  {word: [synset ids, most common sense first]},
          "rg": [[words...], ...], "rk": [rhyme key per group], "ri": {word: group id}}
bg.json: {"th": {word: [[pos, [synonyms]], ...]}, "words": [Bulgarian words, most frequent first]}
"""
import argparse, json, os, re

POS = {"n": "noun", "v": "verb", "a": "adj", "s": "adj", "r": "adv"}
REL = {"@", "@i", "~", "~i", "&", "^", "+", "=", "%p", "#p", "%m", "#m", "%s", "#s"}


def read_freq(path, alphabet):
    words = []
    seen = set()
    with open(path, encoding="utf-8") as f:
        for line in f:
            w = line.split(" ")[0].strip().lower()
            if w and w not in seen and re.fullmatch(alphabet, w):
                seen.add(w)
                words.append(w)
    return words


def read_cmu(path):
    text = open(path, encoding="utf-8").read()
    body = text[text.index("= {") + 2: text.rindex("}") + 1]
    raw = json.loads(body)
    out = {}
    for k, v in raw.items():
        word = re.sub(r"\(\d+\)$", "", k)
        out.setdefault(word, v)  # keep the main pronunciation
    return out


def rhyme_key(phones):
    ph = phones.split()
    idx = None
    for i, p in enumerate(ph):
        if p[-1] == "1":
            idx = i
    if idx is None:
        for i, p in enumerate(ph):
            if p[-1].isdigit():
                idx = i
    if idx is None:
        return None
    return " ".join(re.sub(r"\d", "", p) for p in ph[idx:])


def read_wordnet(folder):
    synsets = {}  # offset+pos -> (pos, gloss, lemmas, pointers)
    for name in ("noun", "verb", "adj", "adv"):
        with open(os.path.join(folder, "data." + name), encoding="utf-8", errors="replace") as f:
            for line in f:
                if line.startswith("  "):
                    continue
                data, _, gloss = line.partition(" | ")
                parts = data.split()
                off, pos = parts[0], parts[2]
                n = int(parts[3], 16)
                lemmas = [re.sub(r"\(.*\)$", "", parts[4 + 2 * i]).replace("_", " ").lower() for i in range(n)]
                j = 4 + 2 * n
                pc = int(parts[j]); j += 1
                ptrs = []
                for _ in range(pc):
                    sym, poff, ppos = parts[j], parts[j + 1], parts[j + 2]
                    j += 4
                    if sym in REL:
                        ptrs.append(poff + ("a" if ppos == "s" else ppos))
                key = off + ("a" if pos == "s" else pos)
                g = gloss.strip().split("; \"")[0].strip().rstrip(";")
                synsets[key] = (POS[pos], g, lemmas, ptrs)
    index = {}
    for name, p in (("noun", "n"), ("verb", "v"), ("adj", "a"), ("adv", "r")):
        with open(os.path.join(folder, "index." + name), encoding="utf-8") as f:
            for line in f:
                if line.startswith("  "):
                    continue
                parts = line.split()
                lemma = parts[0].replace("_", " ")
                sc = int(parts[2]); pcnt = int(parts[3])
                offs = parts[6 + pcnt: 6 + pcnt + sc] if len(parts) > 6 + pcnt else parts[-sc:]
                index.setdefault(lemma, []).append([o + p for o in offs[:3]])
    return synsets, index


def build_en(a):
    freq = read_freq(a.en_freq, r"[a-z][a-z']*")
    cmu = read_cmu(a.cmu)
    synsets, index = read_wordnet(a.wordnet)
    vocab = [w for w in freq if (w in cmu or w in index) and (len(w) > 1 or w in ("a", "i"))][:40000]
    vset = set(vocab)

    # meanings: synsets of vocabulary words (first 4 senses each)
    ids, ss = {}, []

    def sid(key):
        if key not in ids:
            ids[key] = len(ss)
            ss.append(None)
        return ids[key]

    w_out = {}
    for w in vocab:
        # mix parts of speech: 1st sense of each, then 2nd of each... (most senses first)
        per_pos = sorted(index.get(w, []), key=len, reverse=True)
        keys = [lst[i] for i in range(3) for lst in per_pos if i < len(lst) and lst[i] in synsets][:5]
        if keys:
            w_out[w] = [sid(k) for k in keys]
    first = list(ids.keys())
    for key in first:
        pos, gloss, lemmas, ptrs = synsets[key]
        rel = [sid(p) for p in ptrs if p in synsets][:8]
        ss[ids[key]] = [pos, gloss, lemmas[:12], rel]
    # related synsets only need their lemmas
    for key, i in list(ids.items()):
        if ss[i] is None:
            pos, gloss, lemmas, _ = synsets[key]
            ss[i] = [pos, "", lemmas[:8], []]

    # rhymes: group common words by sound from the last stressed vowel
    groups, keys, ri = {}, [], {}
    for w in vocab:
        if w in cmu and "'" not in w:
            k = rhyme_key(cmu[w])
            if k:
                groups.setdefault(k, []).append(w)
    rg, rk = [], []
    for k, ws in groups.items():
        gi = len(rg)
        rg.append(ws[:300])
        rk.append(k)
        for w in ws:
            ri[w] = gi
    return {"ss": ss, "w": w_out, "rg": rg, "rk": rk, "ri": ri}


def build_bg(a):
    th = {}
    with open(a.bg_thes, encoding="utf-8") as f:
        lines = f.read().splitlines()[1:]
    i = 0
    while i < len(lines):
        head = lines[i].split("|")
        if len(head) != 2 or not head[1].isdigit():
            i += 1
            continue
        word, n = head[0].strip().lower(), int(head[1])
        senses = []
        for line in lines[i + 1: i + 1 + n]:
            parts = line.split("|")
            pos = parts[0].strip("() ")
            syns = [s.strip() for s in parts[1:] if s.strip() and s.strip().lower() != word]
            if syns:
                senses.append([pos, syns[:25]])
        if senses:
            th.setdefault(word, []).extend(senses)
        i += 1 + n
    words = read_freq(a.bg_freq, r"[а-яѝ]+(?:-[а-яѝ]+)?")
    return {"th": th, "words": words}


def main():
    p = argparse.ArgumentParser()
    for k in ("wordnet", "cmu", "en-freq", "bg-thes", "bg-freq", "out"):
        p.add_argument("--" + k, required=True)
    a = p.parse_args()
    os.makedirs(a.out, exist_ok=True)
    for name, data in (("en", build_en(a)), ("bg", build_bg(a))):
        path = os.path.join(a.out, name + ".json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        print(name, os.path.getsize(path) // 1024, "KB")


if __name__ == "__main__":
    main()
