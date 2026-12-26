from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from pilot import FACTS, demo, fixture, propose


class PilotTests(TestCase):
    def test_accepted_example(self):
        with TemporaryDirectory() as folder:
            result = demo(Path(folder) / "test.sqlite")
        self.assertEqual(result["board"]["credits"], {"team": 1})
        self.assertEqual(sum(result["proposal"]["grants"].values()), 9000)
        self.assertIsNone(result["board"]["submissions"][0]["observed"])

    def test_reject_infeasible_recommendations(self):
        for grants, reason in [
            ({"orchard": 5000, "river": 6000}, "over budget"),
            ({"orchard": 4000}, "exceeds remaining need"),
            ({"unknown": 1}, "unknown recipient or invalid amount"),
            ({"orchard": -5000}, "unknown recipient or invalid amount"),
        ]:

            def invoke(agent, prompt):
                if agent == "a":
                    return {"result": {"grants": grants, "basis": "test"}}
                return fixture(agent, prompt)

            result = propose(invoke)
            self.assertFalse(result["complete"])
            self.assertEqual(result["reason"], reason)

    def test_invalid_evidence_blocks_allocation(self):
        def bad(agent, prompt):
            return {"overlap": 0} if agent == "c" else fixture(agent, prompt)

        result = propose(bad)
        self.assertFalse(result["complete"])
        self.assertEqual(result["calls"], 3)
        self.assertEqual(
            result["rounds"][-1]["records"]["combine"]["status"], "blocked"
        )
        self.assertNotIn("result", result)

    def test_choose_solo_team_or_wait(self):
        basic = dict(
            requests={"orchard": 6000}, already_funded={"orchard": 0}, budget=10000
        )
        solo = propose(facts=basic)
        self.assertEqual(solo["calls"], 1)
        self.assertEqual(solo["result"]["grants"], {"orchard": 6000})
        team = propose()
        self.assertEqual([len(x["steps"]) for x in team["rounds"]], [1, 3])
        self.assertEqual(team["result"]["grants"], {"orchard": 3000, "river": 6000})
        wait = propose(facts=FACTS | {"budget": 5000})
        self.assertEqual(wait["status"], "waiting")
        self.assertNotIn("result", wait)
        limited = propose(max_calls=3)
        self.assertEqual((limited["status"], limited["calls"]), ("budget", 1))

    def test_unexpected_team_can_deliver_valid_answer(self):
        def independent(agent, prompt):
            return {
                "result": {
                    "gap": {"orchard": 3000, "river": 6000},
                    "grants": {"river": 3000},
                    "basis": "Partial funding fixture.",
                }
            }

        result = propose(independent, agents=["one"])
        self.assertTrue(result["complete"])
        self.assertEqual(result["calls"], 1)
