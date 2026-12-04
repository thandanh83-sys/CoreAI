"""Protocol regressions for the private OM-0 JSON-lines worker."""
import io
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import om0_worker


class OM0WorkerProtocolTests(unittest.TestCase):
    def test_build_prompt_accepts_supported_roles_and_unicode(self):
        prompt = om0_worker.build_prompt([
            {"role": "system", "content": "Bạn là OpenMind."},
            {"role": "user", "content": "Giải thích lực hấp dẫn."},
        ])
        self.assertIn("System: Bạn là OpenMind.", prompt)
        self.assertIn("User: Giải thích lực hấp dẫn.", prompt)
        self.assertTrue(prompt.endswith("Assistant:"))

    def test_build_prompt_rejects_missing_user_message(self):
        with self.assertRaisesRegex(ValueError, "at least one user message"):
            om0_worker.build_prompt([{"role": "system", "content": "Only system."}])

    def test_build_prompt_rejects_unsupported_roles(self):
        with self.assertRaisesRegex(ValueError, "unsupported role"):
            om0_worker.build_prompt([{"role": "tool", "content": "not allowed"}])

    def test_malformed_json_line_returns_error_and_worker_keeps_running(self):
        stdin = io.StringIO("{not-json}\n{\"id\":\"stop-1\",\"op\":\"shutdown\"}\n")
        stdout = io.StringIO()
        with patch.object(om0_worker, "_choose_device", return_value="cpu"):
            with patch.object(om0_worker, "load_model", return_value=(None, {})):
                with patch.object(om0_worker.sys, "stdin", stdin):
                    with patch.object(om0_worker.sys, "stdout", stdout):
                        exit_code = om0_worker.run("unused-checkpoint.pt", "cpu")

        lines = [json.loads(line) for line in stdout.getvalue().splitlines()]
        self.assertEqual(exit_code, 0)
        self.assertEqual(lines[0]["type"], "ready")
        self.assertFalse(lines[1]["ok"])
        self.assertEqual(lines[1]["code"], "OM0_INFERENCE_FAILED")
        self.assertEqual(lines[2]["id"], "stop-1")
        self.assertTrue(lines[2]["shutdown"])


if __name__ == "__main__":
    unittest.main()
