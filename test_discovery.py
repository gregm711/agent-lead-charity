import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from research.desk import Desk, check
from civ.models import Subscription


def finding():
    source = "https://new-foundation.example/campaign"
    return {
        "result": {
            "lead": "new",
            "alternative": "vitamin",
            "case": "Fictional inquiry",
            "dissent": "No signed confirmation yet",
            "question": "Which locations are covered?",
            "sources": [source, "vitamin"],
            "candidates": {
                "new": {"name": "Example", "program": "Pilot", "sources": [source]}
            },
            "recommendation": {"new": 10000},
            "grants": {},
        }
    }


class DiscoveryTests(TestCase):
    def setUp(self):
        root = TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.desk = Desk(Path(root.name))
        self.desk.configure({"budget": 10000, "pools": {}, "openings": {}})

    def test_discovery_can_win_and_survives_into_next_cycle(self):
        def model(agent, prompt):
            packet = json.loads(prompt)
            self.assertIn("web", packet["capabilities"]["codex"])
            self.assertFalse(packet["inputs"]["brief"])
            return finding()

        model.capabilities = Subscription(web=True).capabilities
        n = self.desk.run(["codex"], model)
        r = self.desk.read(n)
        self.assertEqual(r["state"], "proposed")
        self.assertEqual(r["commitments"], [])
        with self.assertRaises(ValueError):
            self.desk.review(n, "Override", {"new": 10000})
        self.desk.review(n, "Acknowledged provisional result")
        self.assertEqual(self.desk.read(n)["commitments"], [])
        with self.assertRaisesRegex(ValueError, "Curate"):
            self.desk.export(n, self.desk.root / "public")

        def again(agent, prompt):
            prev = json.loads(prompt)["inputs"]["previous"]
            self.assertEqual(prev["candidates"], finding()["result"]["candidates"])
            self.assertEqual(prev["recommendation"], {"new": 10000})
            return {"wait": "Awaiting campaign data"}

        m = self.desk.run(["codex"], again, cycle="later")
        self.assertEqual(self.desk.read(m)["state"], "waiting")

    def test_reject_unfunded_execution_bad_sources_and_excess_recommendations(self):
        for i in range(4):
            ans = finding()
            r = ans["result"]
            if i == 0:
                r["grants"] = {"new": 100}
            if i == 1:
                r["recommendation"] = {"new": 10001}
            if i == 2:
                r["candidates"]["new"]["sources"] = ["file:///secret"]
            if i == 3:
                r["candidates"]["vitamin"] = r["candidates"].pop("new")
            rid = self.desk.run(["codex"], lambda *_: ans, cycle=str(i))
            self.assertEqual(self.desk.read(rid)["state"], "rejected")
        self.assertIs(
            check(
                "a",
                dict(claim="text", sources=["https://unlisted.example/"]),
                {"sources": {}},
                {},
            ),
            True,
        )

    def test_tool_audit_excludes_messages(self):
        events = [
            {"type": "item.completed", "item": {"type": "web_search", "query": "gap"}},
            {
                "type": "item.completed",
                "item": {"type": "agent_message", "text": "private"},
            },
            {"type": "item.started", "item": {"type": "web_search", "query": "gap"}},
        ]
        stream = "\n".join(map(json.dumps, events))
        with (
            patch("civ.models.verify"),
            patch(
                "civ.meters.inspect",
                return_value=("account", {"model": "fixture"}),
            ),
            patch("civ.models.subprocess.Popen") as process,
        ):

            def reply(prompt, timeout):
                cmd = process.call_args.args[0]
                self.assertIn("web", json.loads(prompt)["capabilities"]["codex"])
                if json.loads(prompt)["id"] == "assess":
                    Path(cmd[cmd.index("-o") + 1]).write_text(
                        json.dumps(dict(ready=True, reason="Checked."))
                    )
                    return "", ""
                Path(cmd[cmd.index("-o") + 1]).write_text(json.dumps(finding()))
                return stream, ""

            process.return_value.communicate.side_effect = reply
            process.return_value.returncode = 0
            n = self.desk.run(["codex"])
            self.assertEqual(self.desk.read(n)["searches"], [{"query": "gap"}])
            self.assertEqual(self.desk.read(n)["trace"]["calls"], 2)
            self.assertTrue(self.desk.read(n)["trace"]["assessments"][0]["ready"])

    def test_worker_reopens_with_the_same_unresolved_opportunity(self):
        now = [1000]

        def step(turn):
            def model(agent, prompt):
                packet = json.loads(prompt)
                if turn["cycle"] == 1:
                    return dict(finding(), revisit_in=600)
                self.assertNotIn("previous", packet["inputs"])
                self.assertEqual(
                    packet["continuation"]["previous"]["result"], finding()["result"]
                )
                return {"wait": "Pending evidence", "revisit_in": 900}

            n = self.desk.run(["example"], model, continuation=turn)
            return self.desk.read(n)["trace"]

        objective = self.desk.objective(clock=lambda: now[0])
        self.assertTrue(objective.run(step)["complete"])
        self.desk = Desk(self.desk.root)
        after = self.desk.objective(clock=lambda: now[0])
        self.assertIsNone(after.run(step))
        now[0] += 600
        self.assertEqual(after.run(step)["status"], "waiting")
        self.assertEqual(after.state()["due"], 2500)
        self.assertEqual(after.state()["previous"]["result"]["lead"], "new")

    def test_fresh_url_does_not_replace_missing_comparison_evidence(self):
        ans = finding()
        ans["result"]["sources"].remove("vitamin")
        rid = self.desk.run(["codex"], lambda *_: ans)
        self.assertEqual(self.desk.read(rid)["state"], "rejected")

    def test_private_evidence_stays_out_of_provider_packet_and_grants_follow_plan(self):
        self.desk.configure(
            dict(
                budget=10000,
                pools={"one": 10000},
                openings={
                    "vitamin": dict(
                        minimum=1,
                        cap=10000,
                        eligible=True,
                        pool="one",
                        evidence="private note",
                        expires="2099-01-01",
                    )
                },
            )
        )
        seen = []

        def model(agent, prompt):
            seen.append(prompt)
            ans = finding()
            ans["result"]["grants"] = {"vitamin": 10000}
            return ans

        rid = self.desk.run(["codex"], model)
        self.assertNotIn("private note", seen[0])
        self.assertEqual(self.desk.read(rid)["state"], "rejected")
