"""Build a public FY24 funding tree. Run from the project root. See README for sources."""

import csv
import io
import json
from collections import defaultdict
from decimal import Decimal
from pathlib import Path
from zipfile import ZipFile
import re

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / ".state" / "usaid"
DATE = "2026-12-26"
PUBLIC = ROOT / "public"
EXTRA = set(
    "720BHA24IO00175 720BHA24IO00194 7200GH22IO00003 7200AA21LE00008 720BHA24GR00286 AIDOAAA1700026 72030623CA00002 720BHA23GR00262 7200GH22IO00004 72061524F00003 72011722F00002 AIDOAATO1500004".split()
)
SUB_QUERY = """select broker_subaward_id,unique_award_key,subaward_type,subaward_amount,sub_action_date,sub_awardee_or_recipient_legal_raw,subaward_description,sub_business_types,sub_awardee_or_recipient_uei from subawards where awarding_agency_code='072' and sub_action_date>='2023-10-01' and sub_action_date<'2024-10-01' and broker_subaward_id > {last} order by broker_subaward_id"""
ARCHIVES = {
    k: f"https://files.usaspending.gov/award_data_archive/FY2024_072_{k.title()}_Full_20261206.zip"
    for k in ["assistance", "contracts"]
}
MIRROR = "https://labordata.bunkum.us/usaspending.json"


def fetch():
    import subprocess

    RAW.mkdir(parents=True, exist_ok=True)
    for k, url in ARCHIVES.items():
        subprocess.run(
            ["curl", "-fsSL", url, "-o", str(RAW / (k + ".zip"))], check=True
        )
    last = 0
    for i in range(1, 100):
        response = subprocess.check_output(
            [
                "curl",
                "-fsSLG",
                MIRROR,
                "--data-urlencode",
                "sql=" + SUB_QUERY.format(last=last),
            ]
        )
        page = json.loads(response)
        assert page["ok"]
        (RAW / f"sub{i}.json").write_bytes(response)
        if not page["truncated"]:
            return
        last = page["rows"][-1]["broker_subaward_id"]
    raise ValueError("Partial downstream data")


def cents(x):
    value = Decimal(str(x or 0)) * 100
    assert value == int(value)
    return int(value)


def clean(x, limit=190):
    text = " ".join((x or "").split())
    if re.search(r"@|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b", text):
        return ""
    if text.isupper():
        text = text.capitalize()
    return text if len(text) <= limit else text[:limit].rsplit(" ", 1)[0] + "…"


def organization_id(value, name, business_type):
    """Keep reported organizational UEIs only. Never infer one from a name."""
    if not value or not re.fullmatch(r"[1-9A-HJ-NP-Z][0-9A-HJ-NP-Z]{10}[0-9]", value):
        return None
    if re.search(r"[0-9]{9}", value):
        return None
    name = (name or "").strip().upper()
    kind = (business_type or "").upper()
    if (
        not name
        or hidden(name)
        or not clean(name)
        or re.search(
            r"INDIVIDUAL|SOLE PROPRIET|WITHHELD|REDACTED|UNAVAILABLE|UNKNOWN|MISCELLANEOUS",
            name + " " + kind,
        )
    ):
        return None
    # Some downstream records have no business type and contain personal names.
    # Only retain those with an explicit organizational marker.
    if not kind and not re.search(
        r"\b(CORP|CORPORATION|COMPANY|INC|PLC|LLC|LTD|LIMITED|GMBH|D\.O\.O|"
        r"UNIVERSITY|COLLEGE|INSTITUTE|FOUNDATION|HOSPITAL|ASSOCIATION|"
        r"NGO|ORGANI[ZS]ATION|COUNCIL|DEVELOPMENT|NETWORK|HEALTH|REGION MEDICALE|"
        r"DIRECCAO PROVINCIAL|PLATEFORME DU SECTEUR)\b",
        name,
    ):
        return None
    return value


def primes(*, identities=None):
    groups = defaultdict(dict)
    keys = set()
    totals = {}
    for k in ARCHIVES:
        total = 0
        with ZipFile(RAW / (k + ".zip")) as z:
            rows = csv.DictReader(
                io.TextIOWrapper(z.open(z.namelist()[0]), encoding="utf-8-sig")
            )
            for r in rows:
                assert (
                    r["awarding_agency_code"] == "072"
                    and r["action_date_fiscal_year"] == "2024"
                )
                t = r[k.rstrip("s") + "_transaction_unique_key"]
                assert t and t not in keys
                keys.add(t)
                n = r["recipient_name"]
                if (
                    r.get("sole_proprietorship") == "t"
                    and not re.search(
                        r"\b(LLC|LTD|INC|LIMITED|CORP|COMPANY|PLC|CORPORATION)\b", n
                    )
                ) or "INDIVIDUAL ENTREPRENEUR" in n:
                    n = "Individual or sole proprietor"
                key = r[k.rstrip("s") + "_award_unique_key"]
                assert r["usaspending_permalink"].endswith("/" + key + "/")
                if identities is not None:
                    uei = organization_id(
                        r["recipient_uei"],
                        n,
                        "SOLE PROPRIETOR"
                        if r.get("sole_proprietorship") == "t"
                        else r.get("business_types_description", "CONTRACTOR"),
                    )
                    # Missing or conflicting transaction IDs disqualify the whole key.
                    if identities.setdefault(key, uei) != uei:
                        identities[key] = None
                aid = r["award_id_piid" if k == "contracts" else "award_id_fain"]
                item = groups[n].setdefault(
                    key, dict(awardId=key, id=aid, amount=0, description="", country="")
                )
                amount = cents(r["federal_action_obligation"])
                item["amount"] += amount
                total += amount
                if not item["description"] and n != "Individual or sole proprietor":
                    item["description"] = clean(
                        r["prime_award_base_transaction_description"]
                        or r["transaction_description"]
                    )
                place = r["primary_place_of_performance_country_name"]
                if place:
                    item["country"] = (
                        place.title()
                        if item["country"] in ("", place.title())
                        else "Multiple"
                    )
        totals[k] = total
    return groups, totals, len(keys)


def hidden(name):
    return (
        "UNDISCLOSED" in name
        or "MISCELLANEOUS FOREIGN" in name
        or name.startswith("Individual or")
    )


def cases(groups):
    tasks = {}
    for n, items in groups.items():
        if hidden(n):
            continue
        for a in items.values():
            aid = a["id"]
            if a["amount"] >= 10_000_000_000 or aid in EXTRA:
                tasks["a" + aid.lower()] = (
                    n,
                    f"USAID {aid} FY2024 net obligation ${a['amount'] / 100:,.2f}. "
                    + a["description"],
                    "",
                )
    return tasks


def subs(groups, identities=None):
    bykey = defaultdict(list)
    for items in groups.values():
        for key, a in items.items():
            bykey[key].append(a)
    stats = defaultdict(int)
    last = 0
    for i in range(1, 100):
        page = json.loads((RAW / f"sub{i}.json").read_text())
        for r in page["rows"]:
            assert (
                r["broker_subaward_id"] > last
                and "2023-10-01" <= r["sub_action_date"] < "2024-10-01"
            )
            last = r["broker_subaward_id"]
            targets = bykey[r["unique_award_key"]]
            if len(targets) != 1:
                stats["unmatched"] += 1
                continue
            name = r["sub_awardee_or_recipient_legal_raw"] or "Name unavailable"
            if "INDIVIDUAL" in (r["sub_business_types"] or "") or "@" in name:
                name = "Individual or name withheld"
            entry = dict(
                name=name,
                date=r["sub_action_date"],
                amount=cents(r["subaward_amount"]),
                ref=last,
            )
            if identities is not None:
                if prime := identities.get(r["unique_award_key"]):
                    targets[0]["uei"] = prime
                if partner := organization_id(
                    r["sub_awardee_or_recipient_uei"], name, r["sub_business_types"]
                ):
                    entry["uei"] = partner
            entry["description"] = clean(r["subaward_description"], 135)
            targets[0].setdefault("subs", []).append(entry)
            stats["linked"] += 1
        if not page["truncated"]:
            return dict(stats)
    raise ValueError("Partial subaward data")


def publish():
    identities = {}
    groups, totals, transactions = primes(identities=identities)
    subcounts = subs(groups, identities)
    tree = []
    for name, items in groups.items():
        awards = sorted(items.values(), key=lambda x: -x["amount"])
        for a in awards:
            if a.get("subs"):
                a["subs"].sort(key=lambda x: -x["amount"])
        tree.append(
            dict(
                name=name,
                hidden=hidden(name),
                amount=sum(a["amount"] for a in awards),
                awards=awards,
            )
        )
    tree.sort(key=lambda x: -x["amount"])
    stats = dict(
        totals=totals,
        transactions=transactions,
        awards=len({k for items in groups.values() for k in items}),
        names=sum(not x["hidden"] for x in tree),
        **subcounts,
    )
    print(stats)
    (PUBLIC / "usaid-tree.json").write_text(
        json.dumps(dict(stats=stats, groups=tree), ensure_ascii=False, indent=1) + "\n"
    )


if __name__ == "__main__":
    import sys

    if "fetch" in sys.argv:
        fetch()
    publish()

# Purposeful case studies within the selected branches, not a random sample.
SUB_CASES = {9729493, 6558669, 2144176, 8224027, 2142295, 6583824, 6683253}


def subcases():
    tasks = {}
    for path in RAW.glob("sub[0-9]*.json"):
        for r in json.loads(path.read_text())["rows"]:
            ref = r["broker_subaward_id"]
            if ref not in SUB_CASES:
                continue
            tasks["s" + str(ref)] = (
                r["sub_awardee_or_recipient_legal_raw"],
                f"Evaluate only this downstream partner's role under USAID prime {r['unique_award_key']}. FY24 subaward record for {r['sub_action_date']}. Do not award evidence points for unrelated prime or consortium results. {r['subaward_description'][:360]}",
                "",
            )
    return tasks
