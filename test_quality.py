from unittest import TestCase
from research.quality import assessment


class TestAssessment(TestCase):
    def test_revision_and_cap(self):
        checks = []

        def no(*_):
            return dict(ready=False, reason="Source does not cover this population.")

        for _ in range(2):
            self.assertIn(
                "revise", assessment(no, "test", "goal", {"test": 1}, {}, checks)
            )
        self.assertIsInstance(
            assessment(no, "test", "goal", {"test": 1}, {}, checks), str
        )
        self.assertEqual(len(checks), 3)

    def test_malformed_is_rejected(self):
        self.assertIsInstance(
            assessment(
                lambda *_: dict(ready="true"), "test", "goal", {"test": 1}, {}, []
            ),
            str,
        )


class TestLiveGate(TestCase):
    def test_weak_results_cannot_advance_and_revision_is_checked_again(self):
        from unittest.mock import patch
        from tempfile import TemporaryDirectory
        import json
        from research.desk import Desk
        from test_discovery import finding

        def proposal(_seat, prompt):
            packet = json.loads(prompt)
            if packet["id"] == "assess":
                self.assertIn("proposal", packet)
                return {"ready": False, "reason": "Missing a documented funding gap."}
            if packet["id"] == "revise":
                self.assertIn("funding gap", packet["context"]["feedback"])
            result = finding()
            result["result"]["case"] += " " + packet["id"]
            return result

        with (
            TemporaryDirectory() as folder,
            patch("civ.models.verify"),
            patch("civ.models.Subscription", return_value=proposal),
        ):
            d = Desk(folder)
            d.configure({"budget": 10000, "pools": {}, "openings": {}})
            r = d.read(d.run(["codex"]))
            self.assertEqual(r["state"], "rejected")
            self.assertIsNone(r["submission"])
            self.assertEqual(r["commitments"], [])
            self.assertEqual(len(r["trace"]["assessments"]), 3)
            self.assertLessEqual(r["trace"]["calls"], 32)
