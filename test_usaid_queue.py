"""No network or subscriptions are used by the queue tests."""

from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from research import usaid_queue as q


def award(key, amount=100):
    return dict(awardId=key, id=key, amount=amount, description="A project")


def recipient(name, amount, *awards):
    return dict(name=name, amount=amount, hidden=False, awards=awards)


def review():
    return dict(
        title="Program",
        finding="Evidence [1, 2].",
        limit="Limited [2].",
        checks=[1, 0, 0, 0],
        reasons=["Delivery [1].", "No audit.", "No comparison.", "No estimate."],
        sources=[
            dict(title="Source 1", url="https://example.org/report"),
            dict(title="Source 2", url="https://example.org/audit"),
        ],
    )


def events():
    return [
        dict(
            action=dict(type="find_in_page", url="https://example.org/report/#example")
        ),
        dict(action=dict(type="open_page", url="https://example.org/audit")),
    ]


class ResearchQueue(unittest.TestCase):
    def test_prioritize_unreviewed_groups_then_value(self):
        high = award("high", 120)
        high["subs"] = [
            dict(ref=1, amount=100, name="Partner"),
            dict(ref=2, amount=300, name="Name unavailable"),
            dict(ref=3, amount=400, name="Partner"),
        ]
        tree = dict(
            groups=[
                recipient("low", 50, award("low", 50)),
                recipient("old", 500, award("reviewed", 100), award("other", 400)),
                recipient("new", 210, award("small", 90), high),
                recipient("ambiguous", 600, award("duplicate")),
                recipient("ambiguous2", 700, award("duplicate")),
                recipient("reversed", -1, award("negative", -1)),
                dict(recipient("hidden", 650, award("private")), hidden=True),
            ]
        )
        report = dict(awards={"reviewed": {}}, partners={"3": {}})
        rows = list(q.tasks(tree, report))
        self.assertEqual(
            [s["ref"] if s else a["id"] for g, a, s in rows],
            ["high", "low", "other", 1, "small"],
        )

    def test_trace_and_rubric(self):
        row = ({}, award("x"), dict(name="Partner", ref=2))
        value, missing = q.validate(row, review(), events())
        self.assertFalse(missing)
        self.assertEqual(value["parent"], "x")
        self.assertEqual(value["recipient"], "Partner")
        self.assertEqual(value["finding"], "Evidence [1][2].")
        self.assertEqual(
            q.validate(row, review(), events()[:1])[1], ["https://example.org/audit"]
        )
        for patch_value in [
            dict(checks=[1, 0, 0, 1]),
            dict(checks=[True, 0, 0, 0]),
            dict(finding="Wrong [3]."),
            dict(limit="No citation"),
            dict(reasons=["No citation."] * 4),
        ]:
            with self.assertRaises(ValueError):
                q.validate(row, review() | patch_value, events())
        data = review()
        data["sources"][0]["url"] = "https://www.usaspending.gov/award/unrelated/"
        with self.assertRaises(ValueError):
            q.validate(row, data, events())

    @patch("builtins.print")
    def test_restore_and_bound_retries(self, _print):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            day = folder / "2026-12-25"
            day.mkdir()
            rows = {n: ({}, award(n), None) for n in ("complete", "partial", "failed")}
            for key in rows:
                q.write(day / (key + ".time.json"), {})
                q.write(
                    day / (key + ".events.json"),
                    events() if key == "complete" else events()[:1],
                )
                q.write(day / (key + ".json"), review())
            q.write(day / "failed-retry.time.json", {})
            state = q.snapshot(rows, folder)
            self.assertEqual(q.select(rows, state, 24), ["partial"])
            q.stage(rows, folder, state)
            drafts = q.read(folder / "drafts.json")
            self.assertEqual(set(drafts["awards"]), {"complete"})
            self.assertEqual(set(q.read(folder / "held.json")), {"failed", "partial"})

    @patch.object(q, "Desk")
    @patch.object(q, "disk_usage")
    @patch.object(q.meters, "inspect")
    def test_safety_stops(self, inspect, disk, desk):
        desk.return_value.paused.return_value = True
        self.assertTrue(q.available("."))
        desk.return_value.paused.return_value = False
        disk.return_value = SimpleNamespace(free=1)
        self.assertTrue(q.available("."))
        inspect.assert_not_called()
        disk.return_value = SimpleNamespace(free=10 * 1024**3)
        inspect.return_value = (
            "",
            dict(blocked=False, windows=[dict(applies=True, left=16)]),
        )
        self.assertTrue(q.available("."))
        inspect.assert_called_once_with(dict(provider="codex"))

    @patch("builtins.print")
    @patch.object(q, "disk_usage", return_value=SimpleNamespace(free=10 * 1024**3))
    @patch.object(q, "available", return_value=None)
    @patch.object(q, "run")
    def test_process_resumes_once_and_never_publishes(
        self, run, _available, _disk, _print
    ):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            day = folder / "2026-12-25"
            day.mkdir()
            rows = {"aa": ({"name": "Organization"}, award("first"), None)}

            def work(steps, prompt, batch, workers):
                key = next(iter(steps))
                q.write(day / (key + ".time.json"), {})
                q.write(
                    day / (key + ".events.json"),
                    events() if key.endswith("-retry") else events()[:1],
                )
                q.write(day / (key + ".json"), review())

            run.side_effect = work
            q.process(rows, folder, 1, 6)
            self.assertFalse(q.read(folder / "drafts.json")["awards"])
            q.process(rows, folder, 2, 6)
            self.assertEqual(set(q.read(folder / "drafts.json")["awards"]), {"first"})
            self.assertEqual(run.call_count, 2)
            q.process(rows, folder, 2, 6)
            self.assertEqual(run.call_count, 2)
