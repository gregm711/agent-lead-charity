import { test } from "node:test";
import assert from "node:assert/strict";
import { validate } from "../app/intake.mjs";
import { readFileSync } from "node:fs";

const entry = {
  organization: " Example program ",
  program: "Test",
  place: "City",
  website: "https://example.org",
  effect: "Public information about delivery",
  need: "What a new grant could cover",
  source: "https://example.org/report",
  confirm: true,
};
test("Only expected fields survive intake", () => {
  const data = validate({ ...entry, grade: "A", receipt: "fake" });
  assert.equal(data.organization, "Example program");
  assert.equal(data.contact, "");
  assert.equal(data.receipt, undefined);
  assert.equal(data.grade, undefined);
});
test("Refuse unsafe or incomplete inputs", () => {
  for (const fields of [
    { confirm: false },
    { fax: "bot" },
    { contact: "a@b.org\nCc:d@e.org" },
    { source: "javascript:document.domain" },
    { source: "https://a:b@example.org" },
    { effect: "x".repeat(1501) },
    { need: 123 },
  ]) {
    assert.throws(() => validate({ ...entry, ...fields }));
  }
});
test("Every published grade has check results, sources and a specific question", () => {
  const { programs, rubric } = JSON.parse(
    readFileSync("public/reviews.json", "utf8"),
  );
  assert.equal(new Set(programs.map((x) => x.id)).size, programs.length);
  for (const x of programs) {
    assert.equal(x.checks.length, rubric.length);
    assert.ok(x.checks.every((n) => [0, 1].includes(n)));
    assert.ok(
      x.sources.length > 0 &&
        x.sources.every((s) => new URL(s.url).protocol === "https:"),
    );
    assert.ok(x.question && x.gap && x.period && x.risk);
    assert.ok(!("contact" in x));
  }
});
