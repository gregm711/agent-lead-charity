const patterns = {
  "Saving lives":
    /\b(sav(?:e|ing) (?:a |more |human )?(?:life|lives)|lives|mortality|deaths?|health|healthcare)\b/i,
  Children: /\b(kids?|children|child|infants?|babies)\b/i,
  Malaria: /\bmalaria\b/i,
  Nutrition: /\b(nutrition|vitamin a|malnutrition)\b/i,
  "Bed nets": /\b(?:bed ?nets?|mosquito nets?)\b/i,
  "Preventive medicine": /\b(preventive medicine|seasonal)\b/i,
  "Housing stability":
    /\b(homeless(?:ness)?|unhoused|housing|housed|renters?)\b/i,
  "Eviction prevention": /\bevictions?\b/i,
  Chicago: /\bchicago\b/i,
  "United States": /\b(united states|usa|us only|america)\b/i,
};
export const tags = Object.keys(patterns);
export function interpret(text) {
  const match = [],
    exclude = [];
  const strict = /\b(only|strictly|must|exclusively)\b/i.test(text);
  const pieces = text
    .toLowerCase()
    .split(/\b(?:avoid|excluding|except|not|without|exclude|no)\b/);
  for (const [k, p] of Object.entries(patterns)) {
    if (p.test(pieces[0])) match.push(k);
    if (pieces.slice(1).some((t) => p.test(t))) exclude.push(k);
  }
  let rest = text.toLowerCase();
  for (const p of Object.values(patterns))
    rest = rest.replace(new RegExp(p.source, "gi"), " ");
  const unknown = rest
    .replace(/[^a-z0-9\u0080-\uffff ]/g, " ")
    .split(/\s+/)
    .filter(
      (t) =>
        t &&
        !"i the a an in on to with do most good possible anywhere where best help improve reduce situation of for protect support prevent preventing prevention by funding programs around are who people would like want me please only my at and or toward this about strictly must exclusively avoid excluding except not without exclude no give save it use should is from trying through as can you all"
          .split(" ")
          .includes(t),
    );
  return { match, exclude, unknown: [...new Set(unknown)], strict };
}
export function calculate(
  data,
  { amount, mode, match, exclude, unknown, stress = false },
) {
  const empty = (reason) => ({
    held: amount,
    reason,
    choices: [],
    scenarios: [],
  });
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100000000)
    return empty("Enter a positive whole-dollar amount up to $100 million.");
  if (unknown.length)
    return empty("We don’t have evidence covering every part of this request.");
  if (match.some((t) => exclude.includes(t)))
    return empty("A goal is also excluded. Edit your conditions.");
  if (mode !== "Unrestricted" && !match.length)
    return empty("Choose a supported goal first.");
  const allowed = data.items.filter(
    (x) => !exclude.some((t) => x.tags.includes(t)),
  );
  const eligible = allowed.filter((x) =>
    match.every((t) => x.tags.includes(t)),
  );
  const cost = (x) =>
    x.cost ? x.cost * (stress && x.id === data.lead ? 1.25 : 1) : Infinity;
  const choices = eligible.sort((x, y) => cost(x) - cost(y));
  if (!choices.length)
    return empty("No researched program matches all these conditions.");
  const lead = choices[0];
  const scenarios = choices
    .filter((x) => x.cost)
    .map((x) => ({ ...x, estimate: cost(x) }));
  const held = amount;
  const reason =
    mode === "Restricted"
      ? "We haven’t verified that gifts can be restricted to these terms. The full amount stays open."
      : amount > data.scope
        ? "This request exceeds the $10,000 research scenario limit. Larger grants need fresh evidence."
        : !lead.cost
          ? "There is a relevant program, but its additional impact per dollar is unknown."
          : "A historical comparison points to this program. Current funding needs still require confirmation.";
  return {
    held,
    reason,
    choices,
    scenarios,
    lead,
    broader: allowed.find((x) => !eligible.includes(x)),
  };
}
