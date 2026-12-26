import test from "node:test";
import assert from "node:assert/strict";
import { gradeFor } from "../app/grades.mjs";
import { card } from "../app/card.mjs";

test("Evidence grades follow the displayed score at every boundary", () => {
  for (const [score, letter] of [
    [0, "F"],
    [19.9, "F"],
    [20, "D"],
    [39.9, "D"],
    [39.99, "C"],
    [40, "C"],
    [59.9, "C"],
    [60, "B"],
    [79.9, "B"],
    [80, "A"],
    [100, "A"],
  ])
    assert.equal(gradeFor(score).letter, letter);
  assert.equal(gradeFor(40).label, "Partial");
});

test("Missing evidence reviews stay distinct from a reviewed zero and a pooled fund", () => {
  for (const value of [null, undefined, NaN, -1, 101, "0"])
    assert.equal(gradeFor(value), null);
  const checks = [0, 0, 0, 0];
  assert.equal(card({ checks }).grade, "F");
  assert.equal(card({ checks, category: "Fund" }).grade, null);
});
