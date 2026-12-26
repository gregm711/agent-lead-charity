"""Screen private leads locally and approve individual requests for information."""

import argparse
from email.message import EmailMessage
import hashlib
import json
import os
from pathlib import Path
import re
import smtplib
import ssl
from uuid import UUID

from .desk import Desk, ROOT, stamp


def read(desk, receipt):
    return json.loads((desk.root / "inbox" / f"{UUID(receipt)}.json").read_text())


def screened(desk):
    with desk.db() as c:
        return desk.setting(c, "submissions", {})


def screen(desk, receipt, note="", retire=False):
    entry = read(desk, receipt)
    queue = screened(desk)
    if retire:
        queue.pop(receipt, None)
    else:
        lead = {
            k: entry[k]
            for k in (
                "organization",
                "program",
                "place",
                "website",
                "effect",
                "need",
                "source",
            )
        }
        if note:
            if len(note) > 3000:
                raise ValueError("Use a shorter public summary")
            lead["public_update"] = note
        if "@" in json.dumps(lead):
            raise ValueError("Remove contact details before screening")
        queue[receipt] = lead
    desk.set("submissions", queue)


def address(value):
    if not re.fullmatch(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}", value):
        raise ValueError("Specify one organizational email address")
    return value


def draft(desk, item, recipient=None, question=None):
    programs = json.loads((ROOT / "public/reviews.json").read_text())["programs"]
    program = next((p for p in programs if p["id"] == item), None)
    if program:
        question = question or program["question"]
    else:
        if item not in screened(desk):
            raise ValueError("Use a reviewed program ID or a screened receipt")
        program = read(desk, item)
        recipient = recipient or program["contact"]
    if not question or not question.strip() or len(question) > 1800:
        raise ValueError("Specify a focused question")
    message = dict(
        to=address(recipient or ""),
        subject="Research question about " + program["program"],
        body=f"""Hello,

Common Good is an open, AI-assisted research project comparing charitable programs. We are looking into {program["program"]}.

{question.strip()}

A public link or a brief response we may cite would help. Please omit personal information. This inquiry does not promise funding.

Thank you,
Common Good research""",
    )
    raw = json.dumps(message, ensure_ascii=False, indent=2).encode()
    code = hashlib.sha256(raw).hexdigest()
    folder = desk.root / "outbox"
    folder.mkdir(exist_ok=True, mode=0o700)
    (folder / f"{code}.json").write_bytes(raw)
    return message, code


def send(desk, code):
    if desk.paused() or not re.fullmatch("[0-9a-f]{64}", code):
        raise ValueError("Paused or invalid approval")
    folder = desk.root / "outbox"
    raw = (folder / f"{code}.json").read_bytes()
    if hashlib.sha256(raw).hexdigest() != code:
        raise ValueError("Draft changed")
    message = json.loads(raw)
    mail = EmailMessage()
    mail["From"] = address(os.environ["MAIL_FROM"])
    mail["To"] = address(message["to"])
    mail["Subject"] = message["subject"]
    mail.set_content(message["body"])
    marker = folder / f"{code}.attempt"
    if marker.exists():
        raise ValueError("Already attempted. Verify delivery in the mailbox.")
    with smtplib.SMTP_SSL(
        os.environ["SMTP_HOST"], 465, context=ssl.create_default_context(), timeout=30
    ) as smtp:
        smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        if desk.paused():
            raise ValueError("Paused")
        with marker.open("x") as log:
            log.write("attempt " + stamp() + "\n")
            log.flush()
            smtp.send_message(mail)
            log.write("accepted by SMTP " + stamp() + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list")
    for name in ["show", "screen", "retire"]:
        p = sub.add_parser(name)
        p.add_argument("receipt")
        if name == "screen":
            p.add_argument("--public-update", type=Path)
    p = sub.add_parser("draft")
    p.add_argument("item")
    p.add_argument("--to")
    group = p.add_mutually_exclusive_group()
    group.add_argument("--question")
    group.add_argument("--round", type=int)
    sub.add_parser("send").add_argument("--approve", required=True)
    args = parser.parse_args()
    desk = Desk()
    if args.command == "list":
        active = screened(desk)
        for file in sorted((desk.root / "inbox").glob("*.json")):
            row = read(desk, file.stem)
            print(
                file.stem,
                row["received"],
                "active" if file.stem in active else "inactive",
                ascii(row["organization"]),
            )
    elif args.command == "show":
        print(json.dumps(read(desk, args.receipt), indent=2))
    elif args.command == "screen":
        screen(
            desk,
            args.receipt,
            args.public_update.read_text() if args.public_update else "",
        )
    elif args.command == "retire":
        screen(desk, args.receipt, retire=True)
    elif args.command == "draft":
        question = (
            desk.read(args.round)["trace"]["result"]["question"]
            if args.round
            else args.question
        )
        message, code = draft(desk, args.item, args.to, question)
        print(json.dumps(message, indent=2, ensure_ascii=False))
        print("Unsent. Approval code", code)
    else:
        send(desk, args.approve)
        print("Accepted by SMTP")


if __name__ == "__main__":
    main()
