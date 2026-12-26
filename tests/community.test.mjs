import { test } from "node:test";
import assert from "node:assert/strict";
import book from "../public/reviews.json" with { type: "json" };
import { findPrograms } from "../app/search.mjs";
import { card } from "../app/card.mjs";
import {
  correction,
  decision,
  isTicket,
  question,
} from "../app/correction.mjs";
test("Organization matches tolerate punctuation, reordered words, typos and acronyms", () => {
  for (const [q, id] of [
    ["Red Cros", "redcross"],
    ["americna red croos", "redcross"],

    ["st judes", "stjude"],
    ["Saint Jude", "stjude"],
    ["Médecins sans frontieres", "msf"],
    ["MSF", "msf"],
    ["WWF", "wwf"],
    ["Habitat Humanity", "habitat"],
    ["cross red", "redcross"],
    ["givedirectley", "cash"],
    ["uniceff", "unicef"],
    ["redcross", "redcross"],
  ]) {
    assert.equal(findPrograms(book.programs, q)[0]?.id, id, q);
  }
  for (const other of ["53-0196605", "530196605", "Kankakee", "smoke alarms"])
    assert.deepEqual(findPrograms(book.programs, other), []);
  assert.equal(findPrograms(book.programs, "WWF").length, 1);
  assert.equal(findPrograms(book.programs, "notanyorganization").length, 0);
  assert.equal(findPrograms(book.programs, "").length, book.programs.length);
});
test("Program-specific preview URLs and honest grade scope", () => {
  const cards = book.programs.map(card);
  assert.equal(new Set(cards.map((c) => c.path)).size, cards.length);
  for (const [i, c] of cards.entries()) {
    const x = book.programs[i];
    assert.ok(c.url.endsWith("/reports/" + x.id));
    assert.equal(
      c.grade,
      x.category === "Fund"
        ? null
        : ["–", "D", "C", "B", "A"][x.checks.filter(Boolean).length],
    );
    assert.ok(c.description.includes(x.metric));
  }
});
const claim = {
  program: "ansh",
  field: "Evidence and grade",
  confirm: true,
  proposal: "Please compare the figure from table 3 instead.",
  source: "https://example.org/study",
};
test("Only consented public evidence enters the research queue", () => {
  assert.deepEqual(correction({ ...claim, email: "secret" }, book), claim);
  for (const patch of [
    { confirm: false },
    { program: "bad" },
    { field: "Financial report" },
    { proposal: "Contact info here abc@example.org" },
    ...[
      "http://bad.org",
      "https://[::1]/",
      "https://user@x.org",
      "https://127.0.0.1",
      "https://foo.local",
      "https://x.org/?token=s",
      "file:///tmp",
    ].map((source) => ({ source })),
  ])
    assert.throws(() => correction({ ...claim, ...patch }, book));
  assert.equal(isTicket("a".repeat(64)), true);
  assert.equal(isTicket("../public/file"), false);
});
test("Giving questions require public consent and plain text", () => {
  const text = "Which charities provide malaria prevention?";
  assert.equal(question({ question: text, confirm: true }).question, text);
  for (const extra of [
    "https://example.org",
    "@users",
    "000-555-1234",
    "[link](data:)",
    " <img>",
  ])
    assert.throws(() => question({ question: text + extra, confirm: true }));
  assert.throws(() => question({ question: text }));
});
test("Unverified claims and split decisions leave evidence unresolved", () => {
  const a = {
    actions: 1,
    reason: "A direct comparison",
    verdict: "supported",
    sources: [claim.source],
  };
  assert.equal(decision([a, a]), "supported");
  for (const r of [
    { ...a, verdict: "declined" },
    { ...a, sources: [] },
    { ...a, actions: 0 },
  ])
    assert.equal(decision([a, r]), "uncertain");
  assert.equal(decision([a]), "uncertain");
});
