from uuid import uuid4
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
import json

from research.desk import Desk
from research.inbox import screen, draft, send


class TestIntake(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.desk = Desk(self.root)
        self.key = str(uuid4())
        (self.root / "inbox").mkdir()
        self.entry = dict(
            organization="Example",
            program="Housing",
            place="Example city",
            website="https://example.org",
            source="https://example.org/research",
            effect="Public claim",
            need="A funding gap",
            contact="office@example.org",
        )
        (self.root / "inbox" / f"{self.key}.json").write_text(json.dumps(self.entry))

    def facts(self):
        with self.desk.db() as c:
            return self.desk.facts(c)

    def test_private_until_screened(self):
        self.assertNotIn("submissions", self.facts())
        screen(self.desk, self.key, "Public reply")
        leads = self.facts()["submissions"]
        self.assertEqual(leads[0]["public_update"], "Public reply")
        for private in [self.key, "contact", "office@example.org"]:
            self.assertNotIn(private, json.dumps(leads))
        self.assertEqual(self.facts()["openings"], {})
        with self.assertRaises(ValueError):
            screen(self.desk, self.key, "office@example.org")
        screen(self.desk, self.key, retire=True)
        self.assertNotIn("submissions", self.facts())

    @patch.dict(
        "os.environ",
        MAIL_FROM="project@example.org",
        SMTP_HOST="example.org",
        SMTP_USER="local",
        SMTP_PASSWORD="test",
    )
    @patch("research.inbox.smtplib.SMTP_SSL")
    def test_send_once(self, conn):
        with self.assertRaises(ValueError):
            draft(self.desk, self.key, question="Public URL?")
        screen(self.desk, self.key)
        message, code = draft(self.desk, self.key, question="Public URL?")
        self.assertEqual(message["to"], "office@example.org")
        self.desk.set("paused", True)
        with self.assertRaises(ValueError):
            send(self.desk, code)
        self.desk.set("paused", False)
        conn.assert_not_called()
        send(self.desk, code)
        with self.assertRaises(ValueError):
            send(self.desk, code)
        conn.return_value.__enter__.return_value.send_message.assert_called_once()

    def test_modified_draft(self):
        with self.assertRaises(ValueError):
            draft(self.desk, "ansh", "a@example.org\nCc:b@example.org")
        msg, code = draft(self.desk, "ansh", "a@example.org")
        self.assertIn("Rajasthan", msg["body"])
        (self.root / "outbox" / f"{code}.json").write_text("{}")
        with self.assertRaisesRegex(ValueError, "Draft changed"):
            send(self.desk, code)
