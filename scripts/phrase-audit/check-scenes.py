"""Local-only conference for the scene deck (scenes.json): run with `python3 scripts/phrase-audit/check-scenes.py`.
Reports (a) characters outside the learned word cards and (b) word cards absent from every scene/loose card."""
import json, subprocess, pathlib
data = json.loads((pathlib.Path(__file__).parent / "scenes.json").read_text())
vocab = json.loads(subprocess.check_output(["psql", "-At", "-c",
    "select json_agg(hanzi) from cards where is_active and card_type='word'"]))
chars = {c for w in vocab for c in w if "\u4e00" <= c <= "\u9fff"}
text = "".join(l[0] for s in data["scenes"] for l in s["lines"]) + "".join(l[0] for l in data["loose"])
print("fora da lista:", sorted({c for c in text if "\u4e00" <= c <= "\u9fff" and c not in chars}))
print("palavras sem cena:", [w for w in vocab if w not in text])
