import { gradeFor } from "./grades.mjs";
export const origin = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://agent-lead-charity.vercel.app"
).replace(/\/$/, "");
export function card(x) {
  const count = x.checks.reduce((s, n) => s + n, 0);
  const band = x.category === "Fund" ? null : gradeFor(count * 25);
  const grade = band?.letter ?? null;
  const title = x.name + " · " + x.program;
  const summary = grade
    ? "Program evidence " + grade + " (" + count + "/4 checks)."
    : "Pooled fund · assessed separately.";
  return {
    count,
    band,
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
