import test from "node:test";
import assert from "node:assert/strict";
import tree from "../public/usaid-tree.json" with { type: "json" };
import report from "../public/usaid.json" with { type: "json" };
import { points, rollup, describe, withAgency } from "../app/usaid.mjs";
const all = tree.groups.flatMap((g) => g.awards);
const sum = (values) => values.reduce((a, b) => a + b, 0);

test("USAID reconciles to separate federal FY2024 transaction archives in cents", () => {
  assert.equal(tree.stats.transactions, 15869);
  assert.equal(new Set(all.map((a) => a.awardId)).size, 10488);
  assert.equal(all.length, 10494);
  for (const g of tree.groups)
    assert.equal(g.amount, sum(g.awards.map((a) => a.amount)));
  assert.equal(
    sum(all.filter((a) => a.awardId.startsWith("ASST_")).map((a) => a.amount)),
    2280270053900,
  );
  assert.equal(
    sum(all.filter((a) => a.awardId.startsWith("CONT_")).map((a) => a.amount)),
    750641149106,
  );
  assert.equal(
    sum(tree.groups.map((g) => g.amount)),
    sum(Object.values(tree.stats.totals)),
  );
  assert.equal(tree.groups.filter((g) => !g.hidden).length, tree.stats.names);
});
test("Each downstream report has one unambiguous link and never counts twice", () => {
  const subs = all.flatMap((a) => a.subs || []);
  assert.equal(tree.stats.linked, subs.length);
  assert.equal(tree.stats.unmatched + subs.length, 6127);
  assert.equal(new Set(subs.map((s) => s.ref)).size, subs.length);
  const keys = new Map();
  for (const a of all) keys.set(a.awardId, (keys.get(a.awardId) || 0) + 1);
  for (const a of all.filter((a) => a.subs)) {
    assert.equal(keys.get(a.awardId), 1);
    for (const s of a.subs) {
      assert.ok(s.date >= "2023-10-01" && s.date < "2024-10-01");
      if (report.partners[s.ref])
        assert.equal(report.partners[s.ref].parent, a.awardId);
    }
  }
  assert.equal(
    subs.filter((s) => report.partners[s.ref]).length,
    Object.keys(report.partners).length,
  );
  for (const s of subs)
    if (report.partners[s.ref])
      assert.equal(report.partners[s.ref].recipient, s.name);
});
test("Reviewed sample covers named awards above threshold. Missing grades remain unknown", () => {
  const { summary } = describe(tree, report);
  const positive = all.filter((a) => a.amount > 0 && report.awards[a.awardId]);
  const scores = positive.map((a) => points(report.awards[a.awardId]));
  assert.equal(summary.count, positive.length);
  assert.equal(summary.reviewed, Object.keys(report.awards).length);
  assert.equal(summary.covered, sum(positive.map((a) => a.amount)));
  assert.ok(summary.covered >= 1080197872134);
  assert.equal(
    summary.weighted,
    sum(positive.map((a, i) => scores[i] * a.amount)) / summary.covered,
  );
  assert.equal(summary.equal, sum(scores) / scores.length);
  assert.deepEqual(
    summary.checks,
    [0, 1, 2, 3].map((i) =>
      sum(positive.map((a) => report.awards[a.awardId].checks[i])),
    ),
  );
  assert.equal(
    rollup([{ awardId: "unused", amount: 1 }], report.awards).weighted,
    null,
  );
  for (const g of tree.groups.filter((g) => !g.hidden))
    for (const a of g.awards)
      if (a.amount >= 1e10) assert.ok(report.awards[a.awardId]);
  for (const key of Object.keys(report.awards))
    assert.equal(all.filter((a) => a.awardId === key).length, 1);
});
test("Every evidence check has reasons, links and a specific correction target", () => {
  const combined = withAgency({ programs: [] }, report);
  assert.equal(
    new Set(combined.programs.map((x) => x.id)).size,
    1 + Object.keys(report.awards).length + Object.keys(report.partners).length,
  );
  for (const r of [
    ...Object.values(report.agency),
    ...Object.values(report.awards),
    ...Object.values(report.partners),
  ]) {
    assert.ok(r.webActions > 0 && r.sources.length >= 2);
    if (r.reasons) {
      assert.equal(r.reasons.length, 4);
      assert.ok([0, 25, 50, 75, 100].includes(points(r)));
      assert.equal(r.checks.length, 4);
    }
    for (const s of r.sources) assert.equal(new URL(s.url).protocol, "https:");
    for (const [, i] of [r.finding, r.limit, ...(r.reasons || [])]
      .join(" ")
      .matchAll(/\[(\d+)\]/g))
      assert.ok(r.sources[+i - 1]);
  }
});
