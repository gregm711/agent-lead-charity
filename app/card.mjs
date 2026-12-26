export const origin = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://agent-lead-charity.vercel.app"
).replace(/\/$/, "");
export function card(x) {
  const count = x.checks.reduce((s, n) => s + n, 0);
  const grade = x.category === "Fund" ? null : ["–", "D", "C", "B", "A"][count];
  const title = x.name + " · " + x.program;
  const summary = grade
    ? "Program evidence " + grade + " (" + count + "/4 checks)."
    : "Pooled fund · assessed separately.";
  return {
    count,
    grade,
    title,
    summary,
    url: origin + "/reports/" + x.id,
    path: "/cards/" + x.id + ".png",
    description:
      summary +
      " " +
      x.metric +
      " " +
      x.unit +
      ". See the sources, limitations and funding questions.",
  };
}
