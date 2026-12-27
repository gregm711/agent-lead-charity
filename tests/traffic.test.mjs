import test from "node:test";
import assert from "node:assert/strict";
import { trafficEvent } from "../app/traffic.mjs";
import reviews from "../public/reviews.json" with { type: "json" };

const site = "https://agent-lead-charity.vercel.app";
const event = (path, from = "", nav = {}, kind = "view") =>
  trafficEvent(new URL(path, site), from, nav, kind);
test("Search referrals keep only the public landing path and known search host", () => {
  for (const path of [
    "/",
    "/usaid",
    ...reviews.programs.map((x) => "/reports/" + x.id),
  ]) {
    const e = event(
      path + "?q=private&recipient=private#correct/private",
      "https://www.google.ch/search?q=private",
    );
    assert.equal(e.path, path);
    assert.equal(e.referrer, "https://www.google.ch/");
    assert.equal(e.kind, "view");
    assert.match(e.id, /^[a-f0-9]{16}$/);
    assert.ok(!JSON.stringify(e).includes("private"));
  }
  assert.equal(
    event("/", "https://duckduckgo.com/?q=private").referrer,
    "https://duckduckgo.com/",
  );
  assert.equal(
    event("/", "https://www.bing.com/search?q=private").referrer,
    "https://www.bing.com/",
  );
  assert.equal(
    event("/", "https://chatgpt.com/c/private").referrer,
    "https://chatgpt.com/",
  );
  assert.equal(
    event("/", "https://private.example.com/foo").path,
    "/?utm_source=referral",
  );
  assert.equal(event("/", site + "/usaid?private").referrer, "");
  assert.equal(event("/", "bad url").path, "/");
});
test("ad tagging is retained without passing ad identifiers or free text", () => {
  for (const key of ["gclid", "gbraid", "wbraid", "msclkid"])
    assert.equal(event("/?" + key + "=secret").path, "/?" + key + "=1");
  assert.equal(
    event("/?utm_medium=cpc&utm_source=google&email=secret").path,
    "/?utm_medium=paid&utm_source=google",
  );
  assert.equal(event("/?utm_source=secret&utm_campaign=secret").path, "/");
  assert.equal(event("/#beta", "", "", "form").kind, "form");
  assert.equal(
    event("/?utm_source=pba-check", "https://google.com/").referrer,
    "",
  );
});
test("Skip private tickets, previews, automation and privacy opt-outs", () => {
  for (const path of [
    "/#ticket/secret",
    "/api/beta",
    "/?pba-probe=abc",
    "/?internal",
    "http://localhost:3000/",
    "https://preview.vercel.app/",
  ])
    assert.equal(event(path), null);
  for (const nav of [
    { webdriver: true },
    { userAgent: "Googlebot" },
    { doNotTrack: "1" },
    { globalPrivacyControl: true },
  ])
    assert.equal(event("/", "", nav), null);
  assert.equal(event("/", "", {}, "email"), null);
});
