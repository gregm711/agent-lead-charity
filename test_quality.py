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
