import test from "node:test";
import assert from "node:assert/strict";
import tree from "../public/usaid-tree.json" with { type: "json" };
import report from "../public/usaid.json" with { type: "json" };
import { describe, rollup } from "../app/usaid.mjs";
import {
  examplePaths,
  partnerNodes,
  sharedPartners,
  partnerScores,
} from "../app/usaid/routes.mjs";

test("Featured grants converge on CARE and GOAL, with a separate grade for every report", () => {
  const paths = examplePaths(tree.groups);
  assert.equal(paths.length, 2);
  const children = partnerNodes(paths);
  const common = children.filter((c) => c.paths.length > 1);
  assert.deepEqual(common.map((n) => n.name).sort(), ["CARE", "GOAL"]);
  const reports = children.flatMap((p) => p.paths.flatMap((q) => q.reports));
  assert.equal(new Set(reports.map((s) => s.ref)).size, 23);
  assert.equal(reports.length, 23);
  for (const s of reports) assert.ok(report.partners[s.ref]);
  const care = common.find((n) => n.name === "CARE");
  assert.deepEqual(partnerScores(care, report.partners), {
    count: 5,
    reviewed: 5,
    scores: [0, 25],
  });
  assert.equal(partnerScores(care, {}).scores.length, 0);
});
test("Only distinct eligible prime identities count toward shared partners", () => {
  const shared = sharedPartners(tree.groups);
  assert.equal(shared.size, 261);
  assert.equal(shared.get("V3GBUCJUJ6Y4").count, 4);
  assert.equal(shared.get("V2BDJK5JZU56").count, 9);
  const refs = [...shared.values()].flatMap((p) =>
    p.paths.flatMap((q) => q.reports.map((s) => s.ref)),
  );
  assert.equal(refs.length, 1134);
  assert.equal(new Set(refs).size, refs.length);
  const group = (name, prime, partner, amount = 1) => ({
    name,
    awards: [
      {
        uei: prime,
        subs: [{ uei: partner, ref: 123, name: "Same name", amount }],
      },
    ],
  });
  const initial = group("first", "one", "target");
  for (const row of [
    group("first", "two", "target"),
    group("alias", "one", "target"),
    group("second", "two", "other"),
    group("second", "two", "two"),
    group("second", "two", null),
    group("second", null, "target"),
    group("second", "two", "target", 0),
    group("second", "two", "target", -1),
  ])
    assert.equal(sharedPartners([initial, row]).size, 0);
});
test("A second filing cannot double the review effort or flow into the parent's grade", () => {
  const review = { reviewGroup: "joint", webActions: 8, checks: [1, 1, 1, 1] };
  const info = {
    awards: { a: { checks: [1, 0, 0, 0], webActions: 10 } },
    partners: { x: review, y: review },
    agency: {},
  };
  const result = describe(
    { groups: [{ awards: [{ awardId: "a", amount: 20 }] }] },
    info,
  );
  assert.equal(result.actions, 18);
  assert.equal(result.summary.weighted, 25);
  const adjustment = rollup([{ awardId: "a", amount: 0 }], info.awards);
  assert.equal(adjustment.weighted, null);
  assert.equal(adjustment.reviewed, 1);
  assert.equal(adjustment.count, 0);
});

test("All four CARE paths carry separate parent and partner reviews", () => {
  const care = sharedPartners(tree.groups).get("V3GBUCJUJ6Y4");
  assert.equal(care.paths.length, 4);
  assert.equal(care.paths.flatMap((p) => p.reports).length, 7);
  for (const path of care.paths) {
    assert.ok(report.awards[path.a.awardId]);
    for (const s of path.reports)
      assert.equal(report.partners[s.ref].parent, path.a.awardId);
  }
});
