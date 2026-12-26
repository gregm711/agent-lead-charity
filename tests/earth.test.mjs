import { test } from "node:test";
import assert from "node:assert/strict";
import { places, project } from "../app/earth.mjs";
import reviews from "../public/reviews.json" with { type: "json" };
import land from "../app/land.json" with { type: "json" };

test("The original nine globe examples each lead to a published program", () => {
  const ids = places.map(([id]) => id);
  assert.deepEqual(
    ids.sort(),
    reviews.programs
      .filter((x) => x.category !== "Fund" && !x.session)
      .map((x) => x.id)
      .sort(),
  );
});
test("The projection centers a location and hides its antipode", () => {
  for (const [, lon, lat] of places) {
    const a = (lon * Math.PI) / 180,
      b = (lat * Math.PI) / 180;
    const position = [
      Math.sin(a) * Math.cos(b),
      Math.sin(b),
      Math.cos(a) * Math.cos(b),
    ];
    const map = project(lon, lat);
    const [x, y, z] = map(position);
    assert.ok(
      Math.abs(x - 350) < 1e-6 && Math.abs(y - 228) < 1e-6 && z > 0.999,
    );
    assert.ok(map(position.map((x) => -x))[2] < 0);
    assert.ok(project(lon - 360, lat)(position)[2] > 0.999);
  }
});
test("Land bands contain ordered, bounded spans", () => {
  assert.ok(land.length > 100);
  for (const [lat, n, ...spans] of land) {
    assert.ok(Math.abs(lat) < 90);
    assert.equal(spans.length % 2, 0);
    assert.ok(
      spans.every((v, i) => v >= 0 && v <= n && (i === 0 || v > spans[i - 1])),
    );
  }
});
