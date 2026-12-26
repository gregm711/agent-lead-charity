import { notFound } from "next/navigation";
import Site from "../../site";
import book from "../../../public/reviews.json";
import { card, origin } from "../../card.mjs";

export const dynamicParams = false;
export const generateStaticParams = () =>
  book.programs.map(({ id }) => ({ id }));
async function report(params) {
  const { id } = await params;
  return book.programs.find((x) => x.id === id) ?? notFound();
}
export async function generateMetadata({ params }) {
  const { title, description, url, path, summary } = card(await report(params));
  const images = [
    {
      url: origin + path,
      width: 1200,
      height: 630,
      alt: title + " · " + summary,
    },
  ];
  return {
    title: title + " | Common Good",
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: "Common Good",
      title,
      description,
      url,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export default async function Report({ params }) {
  return <Site initialPage={(await report(params)).id} />;
}
