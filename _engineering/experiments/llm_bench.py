"""Lokal ausführen mit Python 3.10+, Ollama und rag-support.json."""
import argparse
import json
import time
from urllib.request import Request, urlopen


def predict(model, case, docs):
    allowed = [d for d in docs if case["tenant"] == d["tenant"]]
    prompt = ("Gib nur die passende Quellen-ID oder KEINE zurück.\n"
              + "\n".join(d["source"] + " " + d["text"] for d in allowed)
              + "\nFrage: " + case["question"])
    payload = {"model": model, "prompt": prompt, "stream": False, "options": {"temperature": 0}}
    req = Request("http://127.0.0.1:11434/api/generate", json.dumps(payload).encode(),
                  {"Content-Type": "application/json"})
    start = time.perf_counter()
    with urlopen(req, timeout=180) as response:
        reply = json.load(response)
    return {"ok": reply["response"].strip() == (case["expected"] or "KEINE"),
            "ms": round(1000 * (time.perf_counter() - start)), "tokens": reply.get("eval_count")}


def run(model, data, repeat):
    predict(model, data["dev"][0], data["documents"])  # Aufwärmen
    runs = [predict(model, q, data["documents"]) for _ in range(repeat) for q in data["dev"]]
    return {"model": model, "runs": runs}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("models", nargs="+")
    parser.add_argument("--repeat", type=int, default=1)
    parser.add_argument("--data", default="rag-support.json")
    parser.add_argument("--out", help="Neue JSON-Datei für das Portfolio")
    args = parser.parse_args()
    if args.repeat < 1:
        parser.error("--repeat muss positiv sein")
    with open(args.data, encoding="utf-8") as file:
        data = json.load(file)
    results = [run(m, data, args.repeat) for m in args.models]
    if args.out:
        with open(args.out, "x", encoding="utf-8") as file:
            json.dump(results, file, indent=2)
    else:
        print(json.dumps(results, indent=2))
