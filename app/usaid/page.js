import Site from "../site";
import Explorer from "./explorer";
import { origin } from "../card.mjs";
import { gradeFor } from "../grades.mjs";
import tree from "../../public/usaid-tree.json";
import { describe } from "../usaid.mjs";
import report from "../../public/usaid.json";
import "./tree.css";
import "./flow.css";
const review = describe(tree, report);
const { weighted, count } = review.summary;
const grade = gradeFor(weighted);
const title = "USAID · Where did the money go?";
const description =
  "Follow FY2024 federal commitments to recipients, awards and reported subawards. Compare the evidence behind the largest programs.";
const url = origin + "/usaid",
  images = [
    {
      url: origin + "/cards/usaid.png",
      width: 1200,
      height: 630,
      alt:
        title +
        " " +
        grade.letter +
        " · " +
        grade.label +
        " evidence (" +
        weighted.toFixed(1) +
        "/100) across " +
        count +
        " reviewed awards, weighted by dollars.",
    },
  ];
export const metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, url, description, images },
  twitter: { title, description, images, card: "summary_large_image" },
};
export default function Agency() {
  return (
    <Site initialPage="usaid">
      <Explorer report={review} />
    </Site>
  );
}
