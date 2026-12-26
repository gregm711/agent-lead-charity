// Only these fields can cross from the private observer to the public site.
export function publicRun(value, ids, now = Date.now()) {
  if (
    !value ||
    !Number.isSafeInteger(value.at) ||
    Math.abs(now - value.at) > 90000 ||
    !Array.isArray(value.jobs)
  )
    return null;
  const jobs = value.jobs
    .filter(
      (j) =>
        j &&
        ids.has(j.id) &&
        Number.isSafeInteger(j.start) &&
        j.start <= now &&
        (j.end === null ||
          (Number.isSafeInteger(j.end) && j.end >= j.start && j.end <= now)),
    )
    .map(({ id, start, end }) => ({ id, start, end }));
  if (
    !jobs.some((j) => !j.end) ||
    jobs.length > ids.size ||
    new Set(jobs.map((j) => j.id)).size !== jobs.length
  )
    return null;
  return { at: value.at, jobs };
}
export function frame(jobs, now) {
  const completed = jobs
    .filter((x) => x.end && x.end <= now)
    .sort((a, b) => b.end - a.end);
  const active = jobs
    .filter((x) => x.start <= now && (!x.end || x.end > now))
    .sort((a, b) => a.start - b.start);
  return { completed, active };
}
