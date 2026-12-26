import { put } from "@vercel/blob";
import { createHmac, randomUUID } from "node:crypto";
import { subscriber } from "../../beta.mjs";

const fail = (error, status) => Response.json({ error }, { status });
// Bound bursts on a warm instance. A create-only key deduplicates across instances.
const attempts = new Map();
export async function POST(req) {
  let origin;
  try {
    origin = new URL(req.headers.get("origin"));
  } catch {}
  if (
    !origin ||
    origin.host !== req.headers.get("host") ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return fail("Please sign up on the Common Good website.", 403);
  if (Number(req.headers.get("content-length")) > 1024)
    return fail("Request too large.", 413);
  const body = await req.text();
  if (body.length > 1024) return fail("Request too large.", 413);
  let data;
  try {
    data = subscriber(JSON.parse(body));
  } catch {
    return fail("Enter a valid email and opt in to updates.", 400);
  }
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return fail("Signup is temporarily unavailable.", 503);
  const hash = (input) =>
    createHmac("sha256", token).update(input).digest("hex");
  const slot = hash(
    "rate:" +
      Math.floor(Date.now() / 60000) +
      ":" +
      (req.headers.get("x-vercel-forwarded-for") ||
        req.headers.get("x-forwarded-for") ||
        "local"),
  );
  if (attempts.size > 2000) attempts.clear();
  const n = attempts.get(slot) || 0;
  if (n >= 6) return fail("Please wait a minute and try again.", 429);
  attempts.set(slot, n + 1);
  try {
    await put(
      "beta/" + hash("beta:" + data.email) + ".json",
      JSON.stringify({
        version: 1,
        receipt: randomUUID(),
        received: new Date().toISOString(),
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
    if (!/already exists|overwrite|conflict/i.test(e.message))
      return fail("We couldn't save your signup. Try again shortly.", 503);
  }
  return Response.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
