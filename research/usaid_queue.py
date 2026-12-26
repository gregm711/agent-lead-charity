"""Codex-only USAID research queue. Everything generated here stays in .state.

Run once or resume with python -m research.usaid_queue run --all.
Use export to regenerate drafts.json from saved responses without model calls.
The dedicated Ethiopia and Sudan reviews own the RESERVED subaward branches.
"""

import argparse
import fcntl
import json
import re
from collections import Counter
from hashlib import sha256
from pathlib import Path
from shutil import disk_usage
from tempfile import NamedTemporaryFile
from urllib.parse import urlsplit

from civ import meters

from .desk import Desk
from .field import run
from .usaid import AWARDS
from .usaid_data import PUBLIC, RAW

BATCH = "usaid-backlog"
RESERVE = 15  # Never start a batch near the owner's remaining quota reserve.
MIN_DISK = 5 * 1024**3
PROMPT = (
    AWARDS
    + """
For each URL you will cite, open that exact HTTPS URL and use find-in-page on it. Use [1] etc in both finding and limit, and give a citation for each positive check. Prefer sources on delivery, not just federal records. Cite the award or program record for identifiers where necessary. Use the exact federal URL provided if citing USAspending. Never invent a source or URL. Do not extrapolate from a parent award to a partner or another award."""
)
RESERVED = {"720BHA23CA00003", "720BHA24GR00286"}


def read(path):
    return json.loads(path.read_text())


def tasks(tree, report):
    counts = Counter(a["awardId"] for g in tree["groups"] for a in g["awards"])
    first, later = [], []
    for g in sorted(tree["groups"], key=lambda g: -g["amount"]):
        if g["hidden"]:
            continue
        covered = any(a["awardId"] in report["awards"] for a in g["awards"])
        for a in sorted(g["awards"], key=lambda a: -a["amount"]):
            key = a["awardId"]
            if counts[key] != 1:
                continue
            if key not in report["awards"] and a["amount"] > 0:
                (later if covered else first).append((g, a, None))
                covered = True
            if a["id"] in RESERVED:
                continue
            for s in a.get("subs", ()):
                if str(s["ref"]) in report["partners"] or s["amount"] <= 0:
                    continue
                if (
                    s["name"] in ("Name unavailable", "Individual or name withheld")
                    or "MISCELLANEOUS FOREIGN" in s["name"]
                ):
                    continue
                later.append((g, a, s))
    yield from first
    yield from sorted(later, key=lambda row: -(row[2] or row[1])["amount"])


def task(row):
    g, a, s = row
    key = a["awardId"]
    url = "https://www.usaspending.gov/award/" + key + "/"
    if s is None:
        ident = "a" + sha256(key.encode()).hexdigest()[:20]
        name = g["name"]
        text = f"USAID {a['id']}, FY2024 net obligation ${a['amount'] / 100:,.2f}. {a['description']}"
    else:
        ident = "s" + str(s["ref"])
        # Missing organizational IDs can indicate a personal name. Restrict
        # the inquiry to the public award record in that case.
        name = s["name"] if s.get("uei") else "USAID downstream partner"
        description = (
            s["description"]
            if s.get("uei")
            else "No confirmed organizational identifier. Verify the exact report before attributing any work. Do not search for individual names."
        )
        text = f"Evaluate ONLY this downstream partner's work, USAID prime {a['id']} held by {g['name']}. FY24 subaward report {s['ref']} dated {s['date']} for ${s['amount'] / 100:,.2f}. {description} No credit for unrelated or consortium-wide results."
    return ident, (name, text + " Federal record " + url, "")


def normal(url):
    return url.partition("#")[0].rstrip("/")


def text(value):
    if (
        not isinstance(value, str)
        or not value.strip()
        or re.search(r"@|://|<|>||", value)
    ):
        raise ValueError("missing or unsafe prose")
    return value.strip()


def validate(row, answer, events):
    """Check structure, attribution and exact visit traces. A visit does not prove a claim."""
    if not isinstance(events, list) or not events:
        raise ValueError("no web activity")
    seen = {
        normal(e["action"]["url"])
        for e in events
        if e.get("action", {}).get("type") in {"open_page", "find_in_page"}
        and e["action"].get("url")
    }
    sources = []
    urls = set()
    if not 2 <= len(answer["sources"]) <= 4:
        raise ValueError("expected 2–4 sources")
    for source in answer["sources"]:
        url = source["url"]
        parts = urlsplit(url)
        if (
            not url.startswith("https://")
            or not parts.hostname
            or "." not in parts.hostname
            or re.search(r"[\s\\@<>]", url)
            or normal(url) in urls
        ):
            raise ValueError("invalid or duplicate source")
        if (
            parts.hostname.endswith("usaspending.gov")
            and "/award/" in url
            and parts.path.rstrip("/") != "/award/" + row[1]["awardId"]
        ):
            raise ValueError("different federal award")
        urls.add(normal(url))
        sources.append({"title": text(source["title"]), "url": url})
    checks, reasons = answer["checks"], answer["reasons"]
    if (
        len(checks) != 4
        or len(reasons) != 4
        or not isinstance(checks, list)
        or not isinstance(reasons, list)
        or any(type(i) is not int or i not in (0, 1) for i in checks)
    ):
        raise ValueError("invalid four-check rubric")
    if checks[3] and not checks[2]:
        raise ValueError("cost per attributable outcome needs causal evidence")

    def paragraph(value, require=True):
        value = re.sub(r"\[(\d+),\s*(\d+)\]", r"[\1][\2]", text(value))
        refs = re.findall(r"\[(\d+)\]", value)
        if (
            (require and not refs)
            or any(not 1 <= int(n) <= len(sources) for n in refs)
            or re.search(r"\[|\]", re.sub(r"\[\d+\]", "", value))
        ):
            raise ValueError("missing or invalid reference")
        return re.sub(r"(?<=\.)\[", " [", value)

    result = dict(
        title=text(answer["title"]),
        finding=paragraph(answer["finding"]),
        limit=paragraph(answer["limit"]),
        sources=sources,
        checks=checks,
        reasons=[paragraph(r, n) for r, n in zip(reasons, checks)],
        webActions=len(events),
    )
    if row[2]:
        result.update(parent=row[1]["awardId"], recipient=row[2]["name"])
    return result, sorted(urls - seen)


def snapshot(rows, folder):
    """Recover from private per-step files, including days before this process started."""
    done, attempts, problems = {}, Counter(), {}
    for path in sorted(folder.glob("????-??-??/*.time.json")):
        step = path.name.removesuffix(".time.json")
        key = step.split("-retry")[0]
        if key not in rows:
            continue
        attempts[key] += 1
        if key in done:
            continue
        try:
            result, missing = validate(
                rows[key],
                read(path.with_name(step + ".json")),
                read(path.with_name(step + ".events.json")),
            )
            if missing:
                problems[key] = dict(
                    step=step, issue="missing URL traces", urls=missing
                )
                continue
            done[key] = result
            problems.pop(key, None)
        except (OSError, KeyError, AttributeError, TypeError, ValueError) as exc:
            problems[key] = dict(
                step=step,
                issue="incomplete" if isinstance(exc, OSError) else str(exc)[:160],
            )
    return done, attempts, problems


def write(path, data):
    with NamedTemporaryFile("w", dir=path.parent, delete=False) as out:
        json.dump(data, out, ensure_ascii=False, indent=2)
        out.write("\n")
    Path(out.name).replace(path)


def stage(rows, folder, state):
    done, attempts, problems = state
    drafts = {"awards": {}, "partners": {}}
    for key, result in done.items():
        _, a, s = rows[key]
        if s is None:
            drafts["awards"][a["awardId"]] = result
        else:
            drafts["partners"][str(s["ref"])] = result
    summary = dict(
        eligible=len(rows),
        attempted=len(attempts),
        held=len(problems),
        **{k: len(d) for k, d in drafts.items()},
    )
    write(folder / "drafts.json", drafts)
    write(folder / "held.json", problems)
    write(folder / "progress.json", summary)
    print(summary, flush=True)


def available(folder):
    if Desk().paused():
        return "desk paused"
    if disk_usage(folder).free < MIN_DISK:
        return "less than 5 GiB of free disk space"
    _, usage = meters.inspect({"provider": "codex"})
    if usage["blocked"] or any(
        w["left"] <= RESERVE + 1 for w in usage["windows"] if w["applies"]
    ):
        return f"Codex subscription limit or approaching {RESERVE}% reserve"
    return None


def select(rows, state, size):
    done, attempts, _ = state
    # One retry per task at most, with the original trace kept intact.
    pending = [k for k in rows if k not in done and attempts[k] < 2]
    return pending[:size]


def process(rows, folder, limit, workers):
    while True:
        if disk_usage(folder).free < MIN_DISK:
            print("Stopped: less than 5 GiB of free disk space")
            break
        state = snapshot(rows, folder)
        stage(rows, folder, state)
        if limit == 0:
            break
        keys = select(rows, state, min(24, limit))
        if not keys:
            print("No more runnable tasks. Check held.json before publication.")
            break
        stop = available(folder)
        if stop:
            print("Stopped:", stop)
            break
        steps = {k + ("-retry" if state[1][k] else ""): task(rows[k])[1] for k in keys}
        run(steps, PROMPT, BATCH, workers)
        limit -= len(keys)
        if not any(any(folder.glob("????-??-??/" + step + ".json")) for step in steps):
            stage(rows, folder, snapshot(rows, folder))
            raise SystemExit(
                "No drafts returned by this batch. Check Codex access before resuming."
            )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("export", "run"))
    parser.add_argument("--workers", type=int, choices=range(1, 9), default=6)
    amount = parser.add_mutually_exclusive_group()
    amount.add_argument("--limit", type=int, default=24)
    amount.add_argument(
        "--all",
        action="store_true",
        help="Continue in batches until exhausted or paused.",
    )
    args = parser.parse_args()
    if args.limit <= 0:
        parser.error("limit must be positive")
    rows = {
        task(row)[0]: row
        for row in tasks(read(PUBLIC / "usaid-tree.json"), read(PUBLIC / "usaid.json"))
    }
    folder = RAW.parent / BATCH
    folder.mkdir(exist_ok=True, parents=True)
    if args.action == "export":
        stage(rows, folder, snapshot(rows, folder))
        return
    with (folder / "worker.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit("USAID queue already running") from None
        process(rows, folder, 2 * len(rows) if args.all else args.limit, args.workers)


if __name__ == "__main__":
    main()
