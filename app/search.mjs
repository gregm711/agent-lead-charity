const aliases = {
  msf: "MSF Médecins Sans Frontières",
  irc: "IRC",
  wfp: "WFP World Food Program",
  wwf: "WWF World Wide Fund for Nature",
  heart: "AHA",
  cancer: "ACS",
  wck: "WCK",
  nets: "AMF",
  redcross: "ARC",
  vitamin: "Helen Keller International HKI",
  veterans: "WWP",
  clubs: "BGCA",
  nature: "TNC",
  stjude: "Saint Jude St Judes",
  unhcr: "UN Refugee Agency",
  unicef: "United Nations Children's Fund",
  aspca: "American Society for the Prevention of Cruelty to Animals",
};
const normalize = (s) =>
  (s || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f.'’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const compact = (s) => normalize(s).replaceAll(" ", "");

// Optimal string alignment distance, including an adjacent transposition.
function near(a, b) {
  const max = a.length < 4 ? 0 : a.length < 8 ? 1 : 2;
  if (!max || Math.abs(a.length - b.length) > max || a.length > 60)
    return false;
  let before,
    row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + Number(a[i - 1] !== b[j - 1]),
      );
      if (i > 1 && j > 1 && a[i - 2] === b[j - 1] && a[i - 1] === b[j - 2])
        next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row;
    row = next;
  }
  return row[b.length] <= max;
}
function rank(x, q, flat) {
  const name = compact(x.name);
  if (name === flat || String(x.finance?.ein || "").replace(/-/g, "") === flat)
    return 0;
  const names = normalize([x.name, aliases[x.id], x.finance?.entity].join(" "));
  if (name.startsWith(flat) || names.split(" ").includes(q)) return 1;
  if (name.includes(flat) || names.includes(q)) return 2;
  const words = names.split(" ");
  const tokens = q.split(" ");
  if (tokens.every((t) => words.some((w) => w.startsWith(t)))) return 3;
  if (
    near(flat, name) ||
    tokens.every((t) => words.some((w) => w.startsWith(t) || near(t, w)))
  )
    return 4;
  const details = normalize(
    [names, x.program, x.place, x.category, x.unit, x.claim].join(" "),
  );
  if (details.includes(q) || tokens.every((t) => details.includes(t))) return 5;
  return null;
}
export function findPrograms(pool, query) {
  const q = normalize(query.slice(0, 100));
  if (!q) return pool;
  const flat = compact(q);
  return pool
    .map((x) => ({ x, r: rank(x, q, flat) }))
    .filter((m) => m.r !== null)
    .sort((a, b) => a.r - b.r)
    .map((m) => m.x);
}
