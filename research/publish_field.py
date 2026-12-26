"""Assemble a reviewed directory. No network access or automatic publication."""

import argparse
from collections import Counter
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from .field import PROGRAMS, ROOT
from .discovery import QUESTIONS

CATEGORIES = dict(
    prevention="Health",
    pollution="Environment",
    nutrition="Food",
    learning="Education",
    evictions="Housing",
    incomeplus="Income",
    animalcare="Animals",
    newborn="Health",
)


def account(key, date):
    f = json.loads((ROOT / ".state" / "financial" / (key + ".json")).read_text())
    row = {
        k: f[k]
        for k in "entity ein year basis currency revenue government expenses program management fundraising scope finding pitch reality sources".split()
    }
    if row["government"] is not None and str(row["basis"]) != "990":
        raise ValueError(key)
    split = [row[k] for k in ("program", "management", "fundraising")]
    if any(v is not None for v in split) and sum(split) != row["expenses"]:
        raise ValueError(f"Check sums for {key}")
    row["webActions"] = len(
        json.loads(
            (
                ROOT / ".state" / "institutions" / date / (key + ".events.json")
            ).read_text()
        )
    )
    return row


TEXT = "place period metric unit claim evidence comparison risk gap verdict question".split()


def entry(key, checked, raw):
    row = json.loads((checked / f"{key}.json").read_text())
    data = {k: row[k].strip() for k in TEXT}
    if key in PROGRAMS:
        name, program, category = PROGRAMS[key]
    else:
        name, program, category = row["name"], row["program"], CATEGORIES[key]
        data["overlooked"] = row["overlooked"]
    sources = [dict(title=x["title"], url=x["url"]) for x in row["sources"]]
    reasons, checks = row["reasons"], row["checks"]
    if (
        not all(data.values())
        or len(reasons) != 4
        or len(checks) != 4
        or not all(type(v) is int and v in (0, 1) for v in checks)
    ):
        raise ValueError(f"Check fields for {key}")
    for source in sources:
        u = urlsplit(source["url"])
        if u.scheme != "https" or not u.hostname or u.username or not source["title"]:
            raise ValueError(f"Check link for {key}")
    cited = {
        int(i) for i in re.findall(r"\[(\d+)\]", " ".join([*data.values(), *reasons]))
    }
    if not cited or not cited.issubset(set(range(1, len(sources) + 1))):
        raise ValueError(f"Check references for {key}")
    events = json.loads((raw / f"{key}.events.json").read_text())
    times = json.loads((raw / f"{key}.time.json").read_text())
    counts = Counter(e.get("action", {}).get("type") for e in events)
    session = dict(
        start=times["start"],
        end=times["end"],
        searches=counts["search"],
        opens=counts["open_page"],
    )
    return dict(
        id=key,
        name=name,
        program=program,
        category=category,
        **data,
        checks=checks,
        reasons=reasons,
        sources=sources,
        webActions=len(events),
        session=session,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("date")
    parser.add_argument("--checked", type=Path, default=ROOT / ".state" / "checked")
    parser.add_argument(
        "--preview",
        action="store_true",
        help="Local development with an incomplete set of reviewed files",
    )
    args = parser.parse_args()
    path = ROOT / "public" / "reviews.json"
    book = json.loads(path.read_text())
    original = [
        x
        for x in book["programs"]
        if x["id"] not in PROGRAMS and x["id"] not in QUESTIONS
    ]
    new = [
        entry(k, args.checked, ROOT / ".state" / "field" / args.date) for k in PROGRAMS
    ]
    for x in new:
        if (
            not args.preview
            or (ROOT / ".state" / "financial" / (x["id"] + ".json")).exists()
        ):
            x["finance"] = account(x["id"], args.date)
    hidden = ROOT / ".state" / "hidden"
    picks = [
        entry(k, hidden, ROOT / ".state" / "discovery" / args.date)
        for k in QUESTIONS
        if not args.preview or (hidden / (k + ".json")).exists()
    ]
    book["programs"] = original + new + picks
    book["rubric"][2] = "Cost per health, welfare or environmental outcome"
    book["asOf"] = args.date
    path.write_text(json.dumps(book, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
