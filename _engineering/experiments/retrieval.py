"""Kleine Referenzmessung auf den Entwicklungsfragen. Python >= 3.10."""
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent
DATA = BASE.parent / "rag-support.json"
ALIASES = {"kundendienst": "support", "rechnung": "rechnungen", "berichte": "berichte",
           "erreichbar": "support", "format": "berichte"}


def tokens(text, aliases):
    words = re.findall(r"\w+", text.lower())
    return {aliases.get(w, w) for w in words if len(w) >= 4 or w == "e17"}


def evaluate(dataset, aliases):
    results = []
    for case in dataset["dev"]:
        query = tokens(case["question"], aliases)
        ranking = [(len(query & tokens(d["text"], aliases)), d["source"])
                   for d in dataset["documents"] if case["tenant"] == d["tenant"]]
        score, source = max(ranking, key=lambda pair: pair[0])
        results.append(source if score else None)
    return results


def report(dataset):
    return [{"name": name, "results": evaluate(dataset, mapping)}
            for name, mapping in [("Wortsuche", {}), ("Mit Wörterbuch", ALIASES)]]


if __name__ == "__main__":
    data = json.loads(DATA.read_text(encoding="utf-8"))
    (BASE / "report.json").write_text(json.dumps(report(data), indent=2) + "\n", encoding="utf-8")
