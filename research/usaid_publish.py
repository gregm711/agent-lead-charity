"""Prepare source-linked drafts for editorial review. No network writes."""

from .usaid_data import DATE, RAW, PUBLIC, ARCHIVES, cases, primes, SUB_CASES
import json
import re
from urllib.parse import urlsplit


def load(folder, key, award=None):
    directory = RAW.parent / f"usaid-{folder}" / DATE
    data = json.loads((directory / f"{key}.json").read_text())
    events = json.loads((directory / f"{key}.events.json").read_text())
    assert events
    result = {k: data[k] for k in ("finding", "limit", "sources")}
    result["webActions"] = len(events)
    if folder != "agency":
        for field in ("title", "checks", "reasons"):
            result[field] = data[field]
        assert len(result["checks"]) == len(result["reasons"]) == 4
        assert all(x in (0, 1) for x in result["checks"])
    for s in result["sources"]:
        host = urlsplit(s["url"]).hostname
        assert host and s["url"].startswith("https://")
        if award and host in (
            "www.evalcommunity.com",
            "www.usaspending.gov",
            "govtribe.com",
            "www.highergov.com",
            "darkgov.org",
        ):
            s.update(
                title="USAspending · " + award.split("_")[2],
                url="https://www.usaspending.gov/award/" + award + "/",
            )
        if host == "reproductive-health-journal.biomedcentral.com":
            s["url"] = "https://doi.org/10.1186/s12978-025-02146-3"

    def tidy(t):
        text = re.sub(r"\[(\d+)[,–-]\s*(\d+)\]", r"[\1][\2]", t)
        text = re.sub(r"(?<=\.)\[", " [", text)
        for ref in re.findall(r"\[(\d+)\]", text):
            assert 0 < int(ref) <= len(result["sources"])
        return text

    for field in ["finding", "limit"]:
        result[field] = tidy(result[field])
    if "reasons" in result:
        result["reasons"] = list(map(tidy, result["reasons"]))
    return result


def assemble():
    groups = primes()[0]
    ids = cases(groups)
    awards = {}
    for items in groups.values():
        for key, a in items.items():
            task = "a" + a["id"].lower()
            if task in ids:
                awards[key] = load("checks", task, key)
    assert len(awards) == len(ids)
    partners = {str(k): load("partners", "s" + str(k)) for k in sorted(SUB_CASES)}
    tree = json.loads((PUBLIC / "usaid-tree.json").read_text())
    for g in tree["groups"]:
        for a in g["awards"]:
            for s in a.get("subs", []):
                if s["ref"] in SUB_CASES:
                    partners[str(s["ref"])].update(
                        parent=a["awardId"], recipient=s["name"]
                    )
    assert all("parent" in p for p in partners.values())
    agency = {
        k: load("agency", k) for k in ("mandate", "outcomes", "controls", "value")
    }
    agency["mandate"]["finding"] = (
        "USAID was the main U.S. agency for humanitarian relief and development. It worked through partners including nonprofits, contractors and international institutions. On July 1, 2025, the State Department took responsibility for remaining programming [1][3]. USAID retained closeout duties [3]."
    )
    agency["mandate"]["limit"] = (
        "A transfer of responsibility does not tell us which services continued or how well they worked. The historical funding tree should not be read as a list of active projects."
    )
    agency["mandate"]["sources"][0] = dict(
        title="GAO · Foreign assistance changes and decision guidance",
        url="https://www.gao.gov/products/gao-26-108607",
    )
    agency["outcomes"]["finding"] = (
        "The strongest case for benefit comes from health. A study of 133 countries associated more USAID funding with lower mortality over 2001–2021 [1]. Other comparisons found lower child mortality in heavily funded countries [2] and after rollout of the multi-agency President’s Malaria Initiative [3]. These results are more persuasive about the direction of benefit than the precise number of lives saved."
    )
    report = dict(
        asOf=DATE, archives=ARCHIVES, agency=agency, awards=awards, partners=partners
    )
    # A replay of the initial research must preserve subsequent reviews and corrections.
    destination = PUBLIC / "usaid.json"
    if destination.exists():
        published = json.loads(destination.read_text())
        if published["archives"] != ARCHIVES:
            raise ValueError("Review the change of archive before reusing findings")
        for section in ("awards", "partners", "agency"):
            report[section].update(published[section])
        report["asOf"] = max(report["asOf"], published["asOf"])
    destination.write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    )


if __name__ == "__main__":
    assemble()
