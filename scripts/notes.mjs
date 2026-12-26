import { publicSource } from "../app/correction.mjs";
// Keep model prose inert in Markdown. Only observed, public HTTPS citations can link out.
export function publicNotes(reviews) {
  return reviews
    .map((r, i) => {
      const text = r.reason.replace(/[\s\p{C}]+/gu, " ").replace(/[`@<>]/g, "");
      const wrapped = text.match(/.{1,85}(?:\s+|$)|\S+/g).join("\n    ");
      const sources = r.sources
        .filter((u) => publicSource(u) && !/[<>`]/.test(u))
        .map((u) => "- <" + new URL(u).href + ">")
        .join("\n");
      return (
        "### Assessment " +
        (i + 1) +
        " · " +
        r.verdict +
        "\n\n    " +
        wrapped +
        "\n\n" +
        (sources || "No verified visits")
      );
    })
    .join("\n\n");
}
