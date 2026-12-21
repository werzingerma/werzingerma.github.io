"""Compare tool result payloads for two fixed workflows. No agent or API call."""
import json
from retrieval import ALIASES, BASE, DATA, evaluate


def size(obj):
    return len(json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))


def compare(dataset):
    chosen = evaluate(dataset, ALIASES)
    rows = []
    for case, source in zip(dataset["dev"], chosen, strict=True):
        allowed = [d for d in dataset["documents"] if d["tenant"] == case["tenant"]]
        docs = {d["source"]: {"source": d["source"], "text": d["text"]} for d in allowed}
        listing = [{"sources": list(docs)}, *docs.values()]
        lookup = [{"match": docs[source] if source else None}]
        rows.append({"all": sum(map(size, listing)), "one": size(lookup[0]),
                     "calls": len(listing), "correct": source == case["expected"]})
    return rows


if __name__ == "__main__":
    data = json.loads(DATA.read_text(encoding="utf-8"))
    rows = compare(data)
    (BASE / "payloads.json").write_text(json.dumps(rows, indent=2) + "\n", encoding="utf-8")
    print({k: sum(row[k] for row in rows) for k in rows[0]})
