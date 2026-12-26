import json
import sqlite3
from tempfile import TemporaryDirectory
from pathlib import Path
from unittest import TestCase
from unittest.mock import Mock, patch

from research.desk import CATALOG, Desk
from research.sources import fetch


def propose():
    return {
        "result": dict(
            lead="vitamin",
            alternative="seasonal",
            case="private model note",
            dissent="uncertain",
            question="capacity?",
            sources=["vitamin", "seasonal"],
            grants={"vitamin": 300},
        )
    }


class DeskTests(TestCase):
    def test_live_research_accepts_only_codex(self):
        with self.assertRaisesRegex(ValueError, "Codex only"):
            self.desk.run(["codex", "another-provider"])

    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name)
        self.catalog = self.path / "catalog.json"
        self.catalog.write_text(
            json.dumps(dict(json.loads(CATALOG.read_text()), review="2099-01-01"))
        )
        self.desk = Desk(self.path, self.catalog)
        self.out = self.path / "public"
        opening = dict(
            evidence="private confirmation",
            eligible=True,
            pool="joint",
            minimum=100,
            cap=400,
            expires="2099-01-01",
        )
        self.config = dict(
            budget=1000,
            pools={"joint": 500},
            openings={"vitamin": opening, "seasonal": opening},
        )

    def test_replay_and_export(self):
        self.desk.set("brief", "private brief")
        n = self.desk.run()
        self.assertEqual(Desk(self.path, self.catalog).run(), n)
        self.desk.observe(n, "private observation")
        self.assertIn("Subject", self.desk.draft(n, "vitamin"))
        self.assertEqual(self.desk.read(n)["trace"]["calls"], 4)
        name = self.desk.export(n, self.out)
        self.assertNotIn("private", (self.out / name).read_text())
        self.assertEqual(json.loads((self.out / name).read_text())["proposed"], {})
        with self.assertRaises(ValueError):
            self.desk.review(n, "no capacity", {"vitamin": 100})

    def test_rejection_and_pause(self):
        n = self.desk.run(["test"], lambda *a: propose())
        self.assertEqual(self.desk.read(n)["state"], "rejected")
        n = self.desk.run(["other"], lambda *a: {"wait": "need evidence"})
        self.assertEqual(self.desk.read(n)["state"], "waiting")
        self.desk.set("paused", True)
        with self.assertRaises(ValueError):
            self.desk.run()

    def test_model_replay_owner_review_and_receipts(self):
        self.desk.configure(self.config)
        model = Mock(return_value=propose())
        n = self.desk.run(["example"], model)
        self.assertEqual(self.desk.run(["example"], model), n)
        model.assert_called_once()
        with self.assertRaises(ValueError):
            self.desk.export(n, self.out)
        self.desk.review(n, "private reason", {"vitamin": 200, "seasonal": 200})
        with self.assertRaises(ValueError):
            self.desk.review(n, "twice")
        self.desk.paid(n, "seasonal", "private receipt")
        with self.assertRaises(sqlite3.IntegrityError):
            self.desk.paid(n, "vitamin", " private receipt ")
        self.desk.paid(n, "vitamin", "other private receipt")
        with self.assertRaises(ValueError):
            self.desk.paid(n, "vitamin", "twice")
        with self.assertRaises(ValueError):
            self.desk.export(n, self.out)
        memo = dict(
            round=n,
            case="reason",
            dissent="doubt",
            question="next",
            decision="reviewed",
            ignore="private",
        )
        name = self.desk.export(n, self.out, memo)
        blob = (self.out / name).read_text()
        self.assertNotIn("private", blob)
        record = json.loads(blob)
        self.assertEqual(record["proposed"], {"vitamin": 300})
        self.assertEqual(record["paid"], {"vitamin": 200, "seasonal": 200})
        f = self.desk.read(self.desk.run())["facts"]
        self.assertEqual(f["budget"], 600)
        self.assertEqual(f["available"]["joint"], 100)

    def test_shared_capacity_and_stale_approval(self):
        self.desk.configure(self.config)
        n = self.desk.run()
        for grants in (
            {"vitamin": 300, "seasonal": 300},
            {"seasonal": 401},
            {"vitamin": True},
            {"vitamin": 99},
        ):
            with self.assertRaises(ValueError):
                self.desk.review(n, "over limit", grants)
        m = self.desk.run(cycle="other")
        self.desk.review(n, "yes", {"vitamin": 200})
        with self.assertRaises(ValueError):
            self.desk.review(m, "stale", {"vitamin": 200})
        self.desk.set("brief", "capacity has changed")
        with self.assertRaises(ValueError):
            self.desk.paid(n, "vitamin", "receipt")
        self.assertEqual(self.desk.read(self.desk.run())["facts"]["budget"], 1000)
        self.assertEqual(self.desk.read(n)["state"], "superseded")

    def test_next_model_round_revisits_previous_question(self):
        model = Mock(return_value={"wait": "Need a dated cost estimate"})
        self.desk.run(["example"], model, cycle="first")
        self.desk.run(["example"], model, cycle="second")
        self.assertEqual(
            json.loads(model.call_args.args[1])["inputs"]["previous"]["question"],
            "Need a dated cost estimate",
        )

    def test_expiration_and_decline(self):
        self.desk.configure(self.config)
        n = self.desk.run()
        self.desk.review(n, "approve", {"vitamin": 200})
        with self.desk.db() as c:
            c.execute("update commitments set expires='2000-01-01'")
        with self.assertRaises(ValueError):
            self.desk.paid(n, "vitamin", "test")
        self.assertEqual(self.desk.read(n)["state"], "expired")
        n = self.desk.run(cycle="next")
        self.desk.review(n, "decline", decline=True)
        with self.assertRaises(ValueError):
            self.desk.export(n, self.out)

    def test_failure_to_refresh_leaves_catalog_unchanged(self):
        before = self.catalog.read_text()
        with patch("research.desk.fetch", side_effect=ValueError):
            self.assertEqual(set(self.desk.refresh().values()), {"ValueError"})
        self.assertEqual(before, self.catalog.read_text())
        with self.assertRaises(ValueError):
            fetch({"bad": ("test", "https://unexpected.example/")})
