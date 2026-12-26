// Pull private submissions for local screening. Never follow submitted URLs.
import { get, list } from "@vercel/blob";
import { mkdir, writeFile } from "node:fs/promises";
import { validate } from "../app/intake.mjs";
const folder = ".state/inbox";
await mkdir(folder, { recursive: true, mode: 0o700 });
let cursor,
  added = 0;
do {
  const page = await list({ prefix: "submissions/", cursor });
  for (const blob of page.blobs) {
    if (
      !/^submissions\/[a-f0-9]{64}\.json$/.test(blob.pathname) ||
      blob.size > 30000
    )
      continue;
    const file = await get(blob.pathname, { access: "private" });
    if (file?.statusCode !== 200) throw Error("Unable to read submission");
    const data = await new Response(file.stream).json();
    const { receipt, received } = data;
    if (!/^[0-9a-f-]{36}$/.test(receipt) || data.version !== 1)
      throw Error("Unexpected record");
    const record = {
      receipt,
      received,
      ...validate({ ...data, confirm: true }),
    };
    try {
      await writeFile(
        folder + "/" + receipt + ".json",
        JSON.stringify(record, null, 2),
        { flag: "wx", mode: 0o600 },
      );
      added++;
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
    }
  }
  cursor = page.hasMore ? page.cursor : undefined;
} while (cursor);
console.log(
  added + " new submissions. Review with python -m research.inbox list",
);
