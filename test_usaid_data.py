import json
from unittest import TestCase

from research.usaid_data import PUBLIC, organization_id


class TestUSAIDIdentifiers(TestCase):
    def test_organization_status_and_identifier_are_both_required(self):
        uei = "V3GBUCJUJ6Y4"
        self.assertEqual(organization_id(uei, "Example LLC", None), uei)
        self.assertEqual(organization_id(uei, "Example", "NONPROFIT ORGANIZATION"), uei)
        for name, kind in (
            ("Example", None),
            ("Individual or name withheld", "NONPROFIT ORGANIZATION"),
            ("Example LLC", "SOLE PROPRIETOR"),
            ("Undisclosed", "CONTRACTOR"),
            ("MISCELLANEOUS FOREIGN AWARDEES", "CONTRACTOR"),
            ("Name unavailable", "OTHER"),
            ("name@example.org", "CONTRACTOR"),
        ):
            with self.subTest(name=name):
                self.assertIsNone(organization_id(uei, name, kind))
        for invalid in (
            None,
            "",
            "INVALID",
            "000000000000",
            "Q123456789A9",
            "12O3456789A1",
        ):
            with self.subTest(identifier=invalid):
                self.assertIsNone(organization_id(invalid, "Example LLC", None))

    def test_public_identifiers_link_specific_awards_to_named_partners(self):
        tree = json.loads((PUBLIC / "usaid-tree.json").read_text())
        care = {}
        for group in tree["groups"]:
            for award in group["awards"]:
                if "uei" in award:
                    self.assertFalse(group["hidden"])
                    self.assertTrue(award.get("subs"))
                for sub in award.get("subs", []):
                    if "uei" not in sub:
                        continue
                    self.assertEqual(
                        organization_id(sub["uei"], sub["name"], "ORGANIZATION"),
                        sub["uei"],
                    )
                    if sub["ref"] in (6683253, 4352726):
                        self.assertGreater(sub["amount"], 0)
                        self.assertEqual(sub["uei"], "V3GBUCJUJ6Y4")
                        self.assertNotEqual(award["uei"], sub["uei"])
                        care[award["id"]] = award["uei"]
        self.assertEqual(set(care), {"720BHA23CA00003", "720BHA24GR00286"})
        self.assertEqual(len(set(care.values())), 2)
