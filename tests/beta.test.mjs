import test from "node:test";
import assert from "node:assert/strict";
import { subscriber } from "../app/beta.mjs";
test("Opt in to beta updates, normalize addresses and ignore extra fields", () => {
  assert.deepEqual(
    subscriber({ email: " Me+Beta@Example.COM ", consent: true, phone: "123" }),
    { email: "me+beta@example.com", consent: "beta-and-research-v1" },
  );
});
test("Reject opt-out, bot and malformed beta submissions", () => {
  for (const email of [
    "",
    undefined,
    "example",
    "a@@example.org",
    "a@x.com\ncc:b@y.org",
    "a@foo..com",
    "hi@example",
    "a@-.com",
    "a".repeat(65) + "@example.org",
  ])
    assert.throws(() => subscriber({ email, consent: true }));
  for (const extra of [{}, { consent: "true" }, { consent: true, fax: "junk" }])
    assert.throws(() => subscriber({ email: "test@example.org", ...extra }));
});
