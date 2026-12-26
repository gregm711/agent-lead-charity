import argparse
import json
import time
from pathlib import Path
from .desk import Desk, ROOT


def main():
    p = argparse.ArgumentParser(
        description="Private research desk. All payment entries are records only."
    )
    p.add_argument(
        "command",
        choices="run watch show refresh pause resume config brief review decline paid note draft export".split(),
    )
    p.add_argument("id", type=int, nargs="?")
    p.add_argument("--models", nargs="+", choices=["codex", "claude", "gemini"])
    p.add_argument("--text")
    p.add_argument("--file", type=Path)
    p.add_argument("--override", type=json.loads)
    p.add_argument("--item")
    args = p.parse_args()
    desk = Desk()
    cmd = args.command
    rid = args.id
    if cmd in ("pause", "resume"):
        return desk.set("paused", cmd == "pause")
    if cmd in ("config", "brief") and not args.file:
        p.error("Provide --file")
    if cmd == "config":
        return desk.configure(json.loads(args.file.read_text()))
    if cmd == "brief":
        return desk.set("brief", args.file.read_text()[:15000])
    if cmd == "refresh":
        return desk.refresh()
    if cmd in ("run", "watch"):
        while True:
            with desk.db() as c:
                paused = desk.setting(c, "paused")
            if not paused:
                if cmd == "watch":
                    desk.refresh()
                n = desk.run(args.models or ())
                r = desk.read(n)
                print(
                    json.dumps(
                        {"round": n, "state": r["state"], "calls": r["trace"]["calls"]}
                    ),
                    flush=True,
                )
            if cmd == "run":
                return "paused" if paused else None
            time.sleep(21600)
    if not rid:
        p.error("Provide a round number")
    if cmd == "draft":
        print(desk.draft(rid, args.item))
        return
    if cmd == "show":
        return desk.read(rid)
    if cmd == "export":
        return desk.export(
            rid,
            ROOT / "public",
            json.loads(args.file.read_text()) if args.file else None,
        )
    if not args.text:
        p.error("Provide --text")
    if cmd == "paid":
        return desk.paid(rid, args.item, args.text)
    if cmd == "note":
        return desk.observe(rid, args.text)
    return desk.review(rid, args.text, args.override, cmd == "decline")


if __name__ == "__main__":
    result = main()
    if result is not None:
        print(json.dumps(result, indent=2))
