import argparse
import json
from pathlib import Path
from .desk import Desk, ROOT


def main():
    p = argparse.ArgumentParser(
        description="Private research desk. All payment entries are records only."
    )
    p.add_argument(
        "command",
        choices="run watch tick schedule show refresh pause resume config brief review decline paid note draft export".split(),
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
    if cmd == "schedule":
        return desk.objective().state()
    if cmd in ("run", "watch", "tick"):
        models = args.models or (() if cmd == "run" else ["codex"])

        def step(continuation=None):
            n = desk.run(models, continuation=continuation)
            r = desk.read(n)
            print(
                json.dumps(
                    {
                        "round": n,
                        "state": r["state"],
                        "calls": r["trace"]["calls"],
                        "web_actions": len(r["searches"]),
                    }
                ),
                flush=True,
            )
            return r["trace"]

        if cmd == "watch":
            desk.objective().watch(step, paused=desk.paused)
        elif desk.paused():
            return "paused"
        elif cmd == "tick":
            if desk.objective().run(step) is None:
                return "not due or already running"
        else:
            step()
        return None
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
