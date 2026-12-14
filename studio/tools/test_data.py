"""Checks the built word data: python3 tools/test_data.py data"""
import json, sys, os
d = sys.argv[1] if len(sys.argv) > 1 else "data"
en = json.load(open(os.path.join(d, "en.json"), encoding="utf-8"))
bg = json.load(open(os.path.join(d, "bg.json"), encoding="utf-8"))
def lemmas(word):
    out = []
    for i in en["w"][word]:
        out += en["ss"][i][2]
    return out
rhymes = en["rg"][en["ri"]["love"]]
assert "dove" in rhymes and "glove" in rhymes, rhymes[:20]
assert "night" in en["rg"][en["ri"]["light"]]
assert any(s in lemmas("dark") for s in ("dim", "black", "darkness", "gloomy", "sinister")), lemmas("dark")
assert en["ss"][en["w"]["love"][0]][1], "love has a meaning"
assert "любов" in bg["th"] and len(bg["th"]["любов"][0][1]) >= 3, bg["th"].get("любов")
assert "нощ" in bg["words"] and "мощ" in bg["words"]
assert len(bg["words"]) > 40000
print("data ok:", len(en["w"]), "en words with meanings,", len(en["ri"]), "rhyming,", len(bg["th"]), "bg thesaurus words")
