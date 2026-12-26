import unittest
from research.corrections import result


class CorrectionTest(unittest.TestCase):
    def test_requires_traceable_sources(self):
        url = "https://example.org/document"
        answer = dict(
            sources=[url],
            verdict="supported",
            reason="This report supports the proposal.",
        )
        self.assertEqual(
            result(answer, [{"action": {"type": "other"}}])["verdict"], "uncertain"
        )
        self.assertEqual(result(answer, [{"action": {"url": url}}])["sources"], [url])
        with self.assertRaises(ValueError):
            result(answer, [])

    def test_questions_cannot_issue_correction_verdicts(self):
        with self.assertRaises(ValueError):
            result(
                dict(
                    sources=[], verdict="supported", reason="The proposal is supported."
                ),
                [{}],
                True,
            )
