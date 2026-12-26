import { label, points } from "../usaid.mjs";

// A route is a uniquely linked award and its reports for one partner.
// Multiple actions may amend a subaward. Keep the records, never sum their dollars.
export function partnersFor(award) {
  const partners = new Map();
  for (const s of award.subs || []) {
    const uei =
      award.uei && s.uei && s.uei !== award.uei && s.amount > 0 ? s.uei : null;
    const id = uei || "record-" + s.ref;
    if (!partners.has(id))
      partners.set(id, { id, uei, name: label(s.name), reports: [] });
    partners.get(id).reports.push(s);
  }
  return [...partners.values()];
}

export function sharedPartners(groups) {
  const index = new Map();
  for (const g of groups) {
    if (g.hidden) continue;
    for (const a of g.awards) {
      if (!a.uei || !a.subs) continue;
      for (const partner of partnersFor(a)) {
        const { uei, name, reports } = partner;
        if (!uei) continue;
        if (!index.has(uei)) index.set(uei, { uei, name, paths: [] });
        index.get(uei).paths.push({ g, a, reports });
      }
    }
  }
  for (const [id, partner] of index) {
    const { paths } = partner;
    partner.count = new Set(paths.map(({ a }) => a.uei)).size;
    if (partner.count < 2 || new Set(paths.map(({ g }) => g.name)).size < 2) {
      index.delete(id);
      continue;
    }
    // Keep each prime's branches adjacent to avoid spurious crossings.
    partner.finance = {
      entity: [
        ...new Set(paths.flatMap((p) => p.reports.map((s) => s.name))),
      ].join(" "),
    };
  }
  return index;
}

export function partnerNodes(paths, only) {
  const nodes = new Map();
  for (const { g, a } of paths) {
    for (const partner of partnersFor(a)) {
      if (only && partner.id !== only) continue;
      if (!nodes.has(partner.id))
        nodes.set(partner.id, {
          id: partner.id,
          name: partner.name,
          uei: partner.uei,
          paths: [],
        });
      nodes.get(partner.id).paths.push({ g, a, reports: partner.reports });
    }
  }
  return [...nodes.values()];
}

// Display the actual grades of the reports, without inheriting the prime grade
// or treating repeated filings as independent evidence.
export function partnerScores(node, reviews) {
  const records = node.paths.flatMap((p) => p.reports);
  const scored = records.map((s) => reviews[s.ref]).filter(Boolean);
  return {
    count: records.length,
    reviewed: scored.length,
    scores: [...new Set(scored.map(points))].sort((a, b) => a - b),
  };
}

export const exampleIds = ["720BHA23CA00003", "720BHA24GR00286"];
export function examplePaths(groups) {
  return groups
    .flatMap((g) =>
      g.awards.filter((a) => exampleIds.includes(a.id)).map((a) => ({ g, a })),
    )
    .sort((x, y) => exampleIds.indexOf(x.a.id) - exampleIds.indexOf(y.a.id));
}
