import { put } from "@vercel/blob";
import { createHmac, randomUUID } from "node:crypto";
import { validate } from "../../intake.mjs";

const error = (message, status) =>
  Response.json({ error: message }, { status });
export async function POST(req) {
  let origin;
  try {
    origin = new URL(req.headers.get("origin"));
  } catch {
    return error("Open the submission page and try again.", 403);
  }
  if (
    origin.host !== req.headers.get("host") ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return error("Please submit from this website.", 403);
  if (Number(req.headers.get("content-length") || 0) > 24000)
    return error("Submission too large.", 413);
  const body = await req.text();
  if (body.length > 12000) return error("Submission too large.", 413);
  let data;
  try {
    data = validate(JSON.parse(body));
  } catch (e) {
    return error(
      e instanceof SyntaxError ? "Invalid submission." : e.message,
      400,
    );
  }
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return error("Intake unavailable. Try again later.", 503);
  // One write per source per minute. Never store raw addresses or serve a read route.
  const ip =
    req.headers.get("x-vercel-forwarded-for") ||
    req.headers.get("x-forwarded-for") ||
    "local";
  const slot = createHmac("sha256", token)
    .update(ip + ":" + Math.floor(Date.now() / 60000))
    .digest("hex");
  const receipt = randomUUID();
  try {
    await put(
      "submissions/" + slot + ".json",
      JSON.stringify({
        receipt,
        received: new Date().toISOString(),
        version: 1,
        ...data,
      }),
      {
        access: "private",
        allowOverwrite: false,
        addRandomSuffix: false,
        contentType: "application/json",
        token,
      },
    );
  } catch (e) {
    if (/already exists|overwrite|conflict/i.test(e.message))
      return error("Please wait a minute before submitting again.", 429);
    return error("We couldn't save your entry. Please retry shortly.", 503);
  }
  return Response.json(
    { receipt },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
