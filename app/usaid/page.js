import Site from "../site";
import Explorer from "./explorer";
import { origin } from "../card.mjs";
import tree from "../../public/usaid-tree.json";
import { describe } from "../usaid.mjs";
import report from "../../public/usaid.json";
import "./tree.css";
const title = "USAID · Where did the money go?";
const description =
  "Follow FY2024 federal commitments to recipients, awards and reported subawards. Compare the evidence behind the largest programs.";
const url = origin + "/usaid",
  images = [
    { url: origin + "/cards/usaid.png", width: 1200, height: 630, alt: title },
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
      <Explorer report={describe(tree, report)} />
    </Site>
  );
}
