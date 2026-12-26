export const fields = [
  ["organization", "Organization", 110, 2, "text", "Full public name"],
  [
    "program",
    "Program",
    140,
    2,
    "text",
    "Which intervention should we evaluate?",
  ],
  ["place", "Where do you work?", 120, 2, "text", "City, region or countries"],
  ["website", "Program website", 500, 10, "url", "https://…"],
  [
    "effect",
    "What changes for the people you serve?",
    1500,
    25,
    "textarea",
    "Describe the outcome, who benefits, and what you measured.",
  ],
  [
    "need",
    "What could additional funding do?",
    1500,
    25,
    "textarea",
    "Share the amount, deadline, existing commitments and what would go unfunded.",
  ],
  [
    "source",
    "Public evidence",
    500,
    10,
    "url",
    "https://…  Evaluation, budget or annual report",
  ],
  [
    "contact",
    "Contact email (optional)",
    180,
    0,
    "email",
    "An organizational address for follow-up",
  ],
];
export function validate(data) {
  if (!data || data.confirm !== true || data.fax)
    throw Error("Confirm the publication terms before submitting.");
  const clean = {};
  for (const [key, label, max, min, type] of fields) {
    const value = typeof data[key] === "string" ? data[key].trim() : "";
    if (
      value.length > max ||
      value.length < min ||
      /[\x00-\x08\x0b-\x1f\x7f]/.test(value) ||
      (type !== "textarea" && /\n/.test(value))
    )
      throw Error(label + " needs " + min + "–" + max + " characters.");
    if (type === "url") {
      let u;
      try {
        u = new URL(value);
      } catch {}
      if (
        !u ||
        u.protocol !== "https:" ||
        !u.hostname.includes(".") ||
        u.username ||
        u.password ||
        /\s/.test(value)
      )
        throw Error(label + " needs a public HTTPS link.");
    }
    if (
      type === "email" &&
      value &&
      !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value)
    )
      throw Error("Check the contact email.");
    clean[key] = value;
  }
  return clean;
}
