import { test } from "node:test";
import assert from "node:assert/strict";
import { publicRun, frame } from "../app/timeline.mjs";
import book from "../public/reviews.json" with { type: "json" };

test("Only current, public sessions can be shown live", () => {
  const scope = new Set(["a"]);
  const valid = { id: "a", start: 100, end: null };
  const input = {
    at: 110,
    jobs: [
      { ...valid, raw: "private" },
      { id: "secret", start: 0, end: null },
    ],
    secret: 123,
  };
  assert.deepEqual(publicRun(input, scope, 130), { at: 110, jobs: [valid] });
  assert.equal(publicRun(input, scope, 100000), null);
  assert.equal(
    publicRun({ at: 150, jobs: [{ ...valid, end: 130 }] }, scope, 170),
    null,
  );
  assert.deepEqual(frame([valid], 120).active, [valid]);
});
test("Replay is based on a complete bounded survey", () => {
  const rows = book.programs
    .filter((x) => x.session && !x.overlooked)
    .map((x) => ({
      id: x.id,
      start: Date.parse(x.session.start),
      end: Date.parse(x.session.end),
    }));
  assert.equal(rows.length, 32);
  assert.ok(rows.every((x) => x.start < x.end));
  assert.equal(
    Math.max(...rows.map((x) => frame(rows, x.start).active.length)),
    6,
  );
  assert.equal(
    frame(rows, Math.max(...rows.map((x) => x.end))).completed.length,
    32,
  );
});
test("Every cross-reference resolves within its report", () => {
  for (const p of book.programs) {
    for (const row of [p, p.finance].filter(Boolean)) {
      const body = Object.values(row)
        .filter((v) => typeof v === "string")
        .concat(row.reasons || [])
        .join(" ");
      for (const m of body.matchAll(/\[(\d+)\]/g))
        assert.ok(row.sources[Number(m[1]) - 1], p.id);
      assert.ok(
        row.sources.every(
          (s) => s.title && new URL(s.url).protocol === "https:",
        ),
      );
      assert.doesNotMatch(body, /\b[\w.-]+@[\w.-]+\.\w+|\/Users\//);
    }
  }
});
test("Financial reports reconcile and government ratios have one definition", () => {
  const filers = book.programs.filter((p) => p.finance);
  assert.equal(filers.length, 32);
  for (const { id, finance: f } of filers) {
    assert.equal(f.currency, "USD");
    assert.ok(f.revenue > 0 && f.expenses > 0, id);
    if (f.program != null)
      assert.equal(f.program + f.management + f.fundraising, f.expenses, id);
    if (f.government != null) {
      assert.equal(String(f.basis), "990");
      assert.ok(f.government >= 0 && f.government <= f.revenue, id);
    }
  }
});
