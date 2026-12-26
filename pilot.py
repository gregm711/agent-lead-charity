"""Fictional grants. Host checks are independent of which agents organize the work."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

from civ import Board, Civilization

FACTS = {
    "budget": 10000,
    "requests": {"orchard": 8000, "river": 6000},
    "already_funded": {"orchard": 5000, "river": 0},
}
GOAL = """Recommend grants against fictional requests without duplicating funding.
No payments. Intermediate evidence may report gap (remaining need by group),
overlap (total already committed), or both. Final result must include gap,
grants (whole dollars by group) and basis (short explanation). You may hold funds."""


def gaps(facts):
    return {
        group: amount - facts["already_funded"][group]
        for group, amount in facts["requests"].items()
    }


def check(key, answer, facts, parents):
    """Validate evidence by its content, regardless of who supplied it."""
    if not answer or set(answer) - {"gap", "overlap"}:
        return "unsupported evidence"
    if "gap" in answer:
        gap = answer["gap"]
        if gap != gaps(facts) or any(type(n) is not int for n in gap.values()):
            return "unverified funding gaps"
    if "overlap" in answer and (
        type(answer["overlap"]) is not int
        or answer["overlap"] != sum(facts["already_funded"].values())
    ):
        return "wrong overlap"
    return True


def evaluate(answer, facts, history):
    """Enforce funding limits even when an agent opts to decide alone."""
    grants = answer.get("grants")
    gap = gaps(facts)
    if not isinstance(grants, dict) or any(
        k not in gap or type(v) is not int or v < 0 for k, v in grants.items()
    ):
        return "unknown recipient or invalid amount"
    if sum(grants.values()) > facts["budget"]:
        return "over budget"
    if any(v > gap[k] for k, v in grants.items()):
        return "exceeds remaining need"
    if check(None, {"gap": answer.get("gap")}, facts, {}) is not True:
        return "unverified funding gaps"
    if (
        set(answer) != {"gap", "grants", "basis"}
        or not isinstance(answer["basis"], str)
        or not answer["basis"].strip()
    ):
        return "expected funding gaps, grants and a written basis"
    return True


def fixture(agent, prompt):
    """Scripted model replies. Only this offline adapter specifies a sample organization."""
    p = json.loads(prompt)
    facts = p["inputs"]
    if p["id"] == "start" and any(facts["already_funded"].values()):
        return {
            "next": [
                dict(id="needs", agent="b", task="Calculate gap by group."),
                dict(id="prior", agent="c", task="Calculate overlap."),
                dict(
                    id="combine",
                    agent="b",
                    task="Reconcile evidence and decide.",
                    after=["needs", "prior"],
                ),
            ]
        }
    if p["id"] == "needs":
        return {"gap": gaps(facts)}
    if p["id"] == "prior":
        return {"overlap": sum(facts["already_funded"].values())}
    if p["parents"]:
        gap = p["parents"]["needs"]["gap"]
        overlap = p["parents"]["prior"]["overlap"]
        if sum(gap.values()) + overlap != sum(facts["requests"].values()):
            return {"wait": "Check inconsistent funding records."}
    else:
        gap = gaps(facts)
    if sum(gap.values()) > facts["budget"]:
        return {"wait": "Need comparative impact evidence to prioritize within budget."}
    return {
        "result": dict(
            gap=gap, grants=gap, basis="Cover remaining requests and hold any excess."
        )
    }


def propose(invoke=fixture, *, facts=FACTS, agents=("a", "b", "c"), max_calls=6):
    return Civilization.autonomous(
        GOAL,
        agents=agents,
        invoke=invoke,
        check=check,
        evaluate=evaluate,
        max_calls=max_calls,
    ).run(facts)


def demo(path):
    board = Board(path)
    board.post(
        "allocation",
        "What can each group still use?",
        "Stay within budget and uncovered need.",
    )
    ticket = board.claim("allocation", "team")
    run = propose()
    if not run["complete"]:
        raise RuntimeError("Incomplete round")
    answer = run["result"]
    item = board.submit(
        ticket["lease"], answer, "Fictional requests and prior commitments in FACTS."
    )
    verdict = evaluate(board.read(item)["answer"], FACTS, run["rounds"])
    board.review(
        item,
        "budget-check",
        verdict is True,
        "Rechecked arithmetic only." if verdict is True else verdict,
    )
    return {
        "mode": "fictional",
        "calls": run["calls"],
        "plans": [[s["id"] for s in r["steps"]] for r in run["rounds"]],
        "proposal": answer,
        "board": board.snapshot(),
    }


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        print(json.dumps(demo(Path(folder) / "example.sqlite"), indent=2))
