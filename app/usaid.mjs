// Monetary values in both feeds are integer cents. Never roll downstream amounts into obligations.
export const rubric = [
  "Documented delivery",
  "Outside audit or evaluation",
  "Credible causal benefit",
  "Cost per attributable outcome",
];
export const points = (r) => r.checks.reduce((a, b) => a + b, 0) * 25;
export function rollup(awards, reviews) {
  const checks = [0, 0, 0, 0];
  let weighted = 0,
    covered = 0,
    count = 0,
    scoreSum = 0,
    positive = 0;
  for (const a of awards) {
    if (a.amount <= 0) continue;
    positive += a.amount;
    const r = reviews[a.awardId];
    if (!r) continue;
    const score = points(r);
    weighted += a.amount * score;
    covered += a.amount;
    count++;
    scoreSum += score;
    r.checks.forEach((n, i) => (checks[i] += n));
  }
  return {
    count,
    covered,
    positive,
    checks,
    weighted: covered ? weighted / covered : null,
    equal: count ? scoreSum / count : null,
  };
}
const labels = {
  "INTERNATIONAL BANK FOR RECONSTRUCTION AND DEVELOPMENT": "World Bank · IBRD",
  "UNITED NATIONS WORLD FOOD PROGRAMME": "World Food Programme",
  "THE GLOBAL FUND TO FIGHT AIDS, TUBERCULOSIS AND MALARIA (THE GLOBAL FUND)":
    "The Global Fund",
  "CATHOLIC RELIEF SERVICES - UNITED STATES CONFERENCE OF CATHOLIC BISHOPS":
    "Catholic Relief Services",
  "FAMILY HEALTH INTERNATIONAL": "FHI 360",
  "COOPERATIVE FOR ASSISTANCE AND RELIEF EVERYWHERE, INC.": "CARE",
  "INTERNATIONAL ORGANIZATION FOR MIGRATION":
    "International Organization for Migration",
  "CONSORTIUM FOR ELECTIONS & POLITICAL PROCESS STRENGTHENING": "CEPPS",
};
export function label(name) {
  return (
    labels[name] ||
    name.replace(/[A-Z]{2,}/g, (t) =>
      [
        "LLC",
        "USA",
        "US",
        "UN",
        "DAI",
        "ABT",
        "NTT",
        "NATO",
        "PATH",
        "CEVA",
        "WHO",
        "CARE",
        "PSI",
        "HIV",
        "AIDS",
        "UNICEF",
        "WHO",
        "UNAIDS",
        "USAID",
        "GAVI",
        "UNDP",
        "UNESCO",
        "UNOPS",
        "UNHCR",
        "UNFPA",
        "UNRWA",
        "PEPFAR",
      ].includes(t)
        ? t
        : ["AND", "THE", "FOR", "OF"].includes(t)
          ? t.toLowerCase()
          : t[0] + t.slice(1).toLowerCase(),
    )
  );
}
export const awardURL = (key) =>
  "https://www.usaspending.gov/award/" + encodeURIComponent(key) + "/";
export const dollars = (cents, full = false) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: full ? "standard" : "compact",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(cents / 100);
export const percentage = (n, d) =>
  d ? ((100 * n) / d).toFixed(1) + "%" : "—";
export function describe(tree, report) {
  const summary = rollup(
    tree.groups.flatMap((g) => g.awards),
    report.awards,
  );
  const actions = [report.agency, report.awards, report.partners]
    .flatMap((r) => Object.values(r))
    .reduce((s, r) => s + r.webActions, 0);
  return { ...report, stats: tree.stats, summary, actions };
}

// Preserve the existing program receipt hashes. Institution disputes use the exact reviewed scope.
export function withAgency(book, report) {
  const entries = [
    {
      id: "usaid",
      name: "USAID",
      program: "FY2024 agency assessment",
      href: "/usaid",
      findings: report.agency,
    },
  ];
  for (const [key, r] of Object.entries(report.awards))
    entries.push({
      id: "usaid-" + key,
      name: "USAID",
      program: r.title,
      href: "/usaid?award=" + key,
      award: key,
      ...r,
    });
  for (const [ref, r] of Object.entries(report.partners))
    entries.push({
      id: "usaid-" + ref,
      name: "USAID",
      program: r.title,
      href: "/usaid?award=" + r.parent,
      subaward: ref,
      ...r,
    });
  return { ...book, programs: book.programs.concat(entries) };
}
