import { get } from "@vercel/blob";
import book from "../../../public/reviews.json";
import { publicRun } from "../../timeline.mjs";
const ids = new Set(book.programs.map((x) => x.id));
export async function GET() {
  let run = null;
  try {
    const obj = await get("lab/current.json", {
      access: "private",
      useCache: false,
    });
    if (obj?.statusCode === 200)
      run = publicRun(await new Response(obj.stream).json(), ids);
  } catch {
    /* A missing heartbeat always falls back to the recorded run. */
  }
  return Response.json(
    { run },
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=10" } },
  );
}
