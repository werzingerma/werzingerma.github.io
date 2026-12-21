import io
import json
import unittest
from unittest.mock import patch

import llm_bench
import retrieval
import tool_payloads


class ExperimentTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(retrieval.DATA.read_text(encoding="utf-8"))

    def test_tool_payloads(self):
        rows = tool_payloads.compare(self.data)
        self.assertEqual(rows, json.loads((retrieval.BASE / "payloads.json").read_text()))
        self.assertEqual([sum(r[k] for r in rows) for k in ("all", "one", "calls")],
                         [7500, 1520, 100])
        self.assertEqual(len(rows), len(self.data["dev"]))

    def test_published_results(self):
        expected = json.loads((retrieval.BASE / "report.json").read_text())
        self.assertEqual(expected, retrieval.report(self.data))
        for row in expected:
            for case, source in zip(self.data["dev"], row["results"], strict=True):
                if source:
                    self.assertTrue(source.startswith(case["tenant"] + "-"))

    @patch("llm_bench.urlopen")
    def test_separate_context_and_warmup(self, request):
        request.side_effect = lambda *a, **k: io.BytesIO(b'{"response":"Nord-1","eval_count":3}')
        out = llm_bench.run("test", self.data, 1)
        self.assertEqual(20, len(out["runs"]))
        self.assertEqual(21, request.call_count)
        self.assertTrue(out["runs"][0]["ok"])
        self.assertFalse(out["runs"][10]["ok"])
        for call, case in zip(request.call_args_list[1:], self.data["dev"], strict=True):
            prompt = json.loads(call.args[0].data)["prompt"]
            for d in self.data["documents"]:
                self.assertEqual(d["source"] in prompt, d["tenant"] == case["tenant"])


if __name__ == "__main__":
    unittest.main()
