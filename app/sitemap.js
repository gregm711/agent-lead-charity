import { card, origin } from "./card.mjs";
import book from "../public/reviews.json";

export default function sitemap() {
  return [
    { url: origin + "/" },
    { url: origin + "/usaid" },
    ...book.programs.map((x) => ({ url: card(x).url })),
  ];
}
