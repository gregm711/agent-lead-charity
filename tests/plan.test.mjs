import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calculate, interpret } from "../app/plan.mjs";
const data = JSON.parse(
  readFileSync(new URL("../public/snapshot.json", import.meta.url)),
);
const plan = (text, options = {}) => {
  const parsed = interpret(text);
  return calculate(data, {
    ...parsed,
    mode: parsed.strict
      ? "Restricted"
      : parsed.match.length
        ? "Guided"
        : "Unrestricted",
    amount: 100,
    ...options,
  });
};
test("the default comparison flips when vitamin A costs rise", () => {
  assert.equal(plan("").lead.id, "vitamin");
  assert.equal(plan("help save lives", { stress: true }).lead.id, "seasonal");
  assert.equal(plan("help save lives").held, 100);
});
test("housing does not borrow a mortality estimate", () => {
  const r = plan("Help prevent homelessness");
  assert.equal(r.lead.id, "chicago");
  assert.equal(r.held, 100);
  assert.deepEqual(r.scenarios, []);
});
test("prevention alone never implies eviction prevention", () => {
  const r = plan("Only malaria prevention");
  assert.equal(r.lead.id, "seasonal");
  assert.equal(r.held, 100);
  assert.match(r.reason, /restricted/);
});
test("unsupported terms, conflicting constraints and out of scope amounts", () => {
  assert.equal(plan("Only permanent housing in Milwaukee").lead, undefined);
  assert.equal(plan("Malaria but not malaria").lead, undefined);
  assert.equal(plan("Only housing in Chicago").held, 100);
  assert.match(plan("", { amount: 10001 }).reason, /limit/);
  assert.equal(plan("", { amount: 1.3 }).lead, undefined);
});
test("exclusions survive comparison", () => {
  const r = plan("Save lives without nutrition");
  assert.equal(r.lead.id, "seasonal");
  assert.ok(!r.choices.some((x) => x.id === "vitamin"));
  assert.equal(plan("no malaria", { stress: true }).lead.id, "vitamin");
});
