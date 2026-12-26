export const topics = [
  "Key figure or date",
  "Evidence and grade",
  "Claim or conclusion",
  "Financial report",
  "Missing context",
];
export const isTicket = (t) =>
  typeof t === "string" && /^[a-f0-9]{64}$/.test(t);
export function publicSource(source) {
  if (
    typeof source !== "string" ||
    source.length > 650 ||
    /[\s\\@]/.test(source)
  )
    return false;
  try {
    const u = new URL(source);
    return (
      u.protocol === "https:" &&
      !u.port &&
      !u.username &&
      !u.password &&
      /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) &&
      !/\.(local|localhost|internal|invalid|test|example|lan|home|arpa|onion)$/i.test(
        u.hostname,
      ) &&
      !/(token|secret|key|password|signature|auth|session|email)=|%40/i.test(
        source,
      )
    );
  } catch {
    return false;
  }
}
export function correction(data, book) {
  const x = book.programs.find((x) => x.id === data?.program);
  if (
    !x ||
    !topics.includes(data.field) ||
    (data.field === topics[3] && !x.finance)
  )
    throw Error("Select a report and a section.");
  if (data.fax || data.confirm !== true)
    throw Error("Confirm that the evidence is public.");
  const proposal =
    typeof data.proposal === "string" ? data.proposal.trim() : "";
  if (
    proposal.length < 25 ||
    proposal.length > 1200 ||
    /[<>@\x00-\x08\x0b-\x1f]|https?:|www\./i.test(proposal)
  )
    throw Error(
      "Describe the correction in 25–1,200 characters. Keep URLs in the source field and leave out contact details.",
    );
  if (!publicSource(data.source))
    throw Error(
      "Use a public HTTPS source without credentials or tracking tokens.",
    );
  return {
    program: x.id,
    field: data.field,
    proposal,
    source: data.source,
    confirm: true,
  };
}
export function decision(reviews) {
  if (
    reviews?.length !== 2 ||
    reviews.some(
      (r) =>
        !r.sources?.length ||
        !r.sources.every(publicSource) ||
        !r.actions ||
        !r.reason,
    ) ||
    reviews[0].verdict !== reviews[1].verdict
  )
    return "uncertain";
  return ["declined", "supported"].includes(reviews[0].verdict)
    ? reviews[0].verdict
    : "uncertain";
}
export const stages = {
  queued: [
    "Correction received",
    "Your evidence is in the research queue. Two separate AI sessions will check the disputed claim against public sources.",
  ],
  reviewing: [
    "Checking the evidence",
    "The agents are examining the original review and your proposed correction.",
  ],
  retry: [
    "Review delayed",
    "The research service could not complete both checks. Your submission is saved.",
  ],
  supported: [
    "Correction supported",
    "Both reviews support a change. The public report stays as written until an editor verifies and publishes the revision.",
  ],
  declined: [
    "Correction declined",
    "Both reviews found evidence against the proposed change. The report remains unchanged.",
  ],
  uncertain: [
    "More evidence needed",
    "The reviews did not establish a shared, verifiable conclusion. The report remains unchanged. You can submit another source below.",
  ],
  changed: [
    "Report has changed",
    "The report changed after submission. Check the current version and resubmit if the issue remains.",
  ],
  published: [
    "Correction published",
    "The updated report and change history are now public.",
  ],
};

export function question(data) {
  const text =
    typeof data?.question === "string"
      ? data.question.trim().replace(/\s+/g, " ")
      : "";
  if (data?.confirm !== true || data.fax)
    throw Error("Agree to public research before submitting.");
  if (
    text.length < 15 ||
    text.length > 450 ||
    /[<>`@#\\\[\]{}]|\p{C}|\w\.\p{L}{2,}|:\/\/|(?:\d[ .()+-]*){8}/u.test(text)
  )
    throw Error(
      "Use 15–450 characters of plain text without links, markup, contact details or long numbers.",
    );
  return { question: text, confirm: true };
}
export const issueBase =
  "https://github.com/gregm711/agent-lead-charity/issues/";
export const questionStages = {
  queued: [
    "Question received",
    "When the research computer wakes, the agents will screen your question for privacy and scope before opening a public GitHub issue.",
  ],
  reviewing: [
    "Research in progress",
    "The agents are investigating the question. Follow this page for the result.",
  ],
  declined: [
    "Outside the research scope",
    "We could not safely turn this into a public charity research question. Try a general question without personal details.",
  ],
  answered: [
    "Research complete",
    "Read both AI assessments below. Check the source links and assumptions before acting.",
  ],
  uncertain: [
    "More evidence needed",
    "The agents could not verify enough public evidence for a recommendation.",
  ],
  retry: stages.retry,
};
