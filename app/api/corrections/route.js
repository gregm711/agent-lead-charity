import { put, get } from "@vercel/blob";
import { createHash, createHmac, randomUUID } from "node:crypto";
import base from "../../../public/reviews.json";
import institution from "../../../public/usaid.json";
import { withAgency } from "../../usaid.mjs";
const book = withAgency(base, institution);
import history from "../../../public/corrections.json";
import {
  correction,
  question,
  isTicket,
  publicSource,
} from "../../correction.mjs";

const reply = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const hash = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex");
async function read(path) {
  const file = await get(path, { access: "private", useCache: false });
  if (!file) return null;
  if (file.statusCode !== 200) throw Error("Cannot read");
  return new Response(file.stream).json();
}
async function status(ticket) {
  const missing = () =>
    reply(
      { error: "Tracking link not found. Check the link and try again." },
      404,
    );
  if (!isTicket(ticket)) return missing();
  const entry = await read("corrections/" + ticket + ".json");
  if (!entry) return missing();
  const result = await read("decisions/" + ticket + ".json");
  const change = history.find(
    (h) => h.key === hash(entry.receipt) && h.program === entry.program,
  );
  const report = book.programs.find((x) => x.id === entry.program);
  const state = entry.question
    ? result?.state || "queued"
    : change
      ? "published"
      : hash(report ?? null) !== entry.revision
        ? "changed"
        : result?.state || "queued";
  return reply({
    kind: entry.question ? "question" : "correction",
    issue: result?.issue,
    program: entry.program,
    field: entry.field,
    received: entry.received,
    state,
    change,
    reviews: result?.reviews?.map(({ reason, verdict, actions, sources }) => ({
      reason,
      verdict,
      actions,
      sources: sources.filter(publicSource),
    })),
  });
}
export async function POST(req) {
  const origin = URL.canParse(req.headers.get("origin"))
    ? new URL(req.headers.get("origin"))
    : null;
  if (
    origin?.host !== req.headers.get("host") ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return reply({ error: "Please submit from this website." }, 403);
  if (Number(req.headers.get("content-length")) > 12000)
    return reply({ error: "Entry too large." }, 413);
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return reply({ error: "Review service unavailable." }, 503);
  let data;
  try {
    const body = await req.text();
    if (body.length > 6000) return reply({ error: "Entry too large." }, 413);
    data = JSON.parse(body);
    if (data?.ticket === undefined)
      data =
        data?.kind === "question" ? question(data) : correction(data, book);
  } catch (e) {
    return reply(
      { error: e instanceof SyntaxError ? "Invalid submission." : e.message },
      400,
    );
  }
  try {
    if (data.ticket !== undefined) return await status(data.ticket);
    // The unguessable rate slot doubles as the private tracking capability.
    const ip =
      req.headers.get("x-vercel-forwarded-for") ||
      req.headers.get("x-forwarded-for") ||
      "local";
    const ticket = createHmac("sha256", token)
      .update("correction:" + ip + ":" + Math.floor(Date.now() / 60000))
      .digest("hex");
    const entry = {
      ...data,
      received: new Date().toISOString(),
      version: 1,
      receipt: randomUUID(),
      revision: data.question
        ? null
        : hash(book.programs.find((x) => x.id === data.program)),
    };
    await put("corrections/" + ticket + ".json", JSON.stringify(entry), {
      access: "private",
      allowOverwrite: false,
      addRandomSuffix: false,
      contentType: "application/json",
    });
    return reply({ ticket }, 201);
  } catch (e) {
    if (/already exists|overwrite|conflict/i.test(e.message))
      return reply(
        { error: "Please wait a minute before submitting again." },
        429,
      );
    return reply(
      { error: "Review service unavailable. Try again shortly." },
      503,
    );
  }
}
