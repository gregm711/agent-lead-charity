// Private, local owner process. A new record is the queue entry. The site cannot send mail.
import { get, list } from "@vercel/blob";
import { mkdir, writeFile, access, rename } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { subscriber } from "../app/beta.mjs";
import { validate } from "../app/intake.mjs";

process.umask(0o077);
const owner = process.env.ALERT_OWNER;
const folder = ".state/alerts";
const exportOnly = process.argv[2] === "export";
const contacts = [];
const pending = [];
if (!exportOnly && !owner)
  throw Error("Set ALERT_OWNER to the local Gmail account");
await mkdir(folder, { recursive: true, mode: 0o700 });
for (const prefix of exportOnly ? ["beta/"] : ["beta/", "submissions/"]) {
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 500 });
    for (const blob of page.blobs) {
      if (
        !/^(beta|submissions)\/[0-9a-f]{64}\.json$/.test(blob.pathname) ||
        blob.size > 30000
      )
        continue;
      const marker = folder + "/" + blob.pathname.replace("/", "-") + ".sent";
      if (
        !exportOnly &&
        (await access(marker).then(
          () => true,
          () => false,
        ))
      )
        continue;
      const file = await get(blob.pathname, {
        access: "private",
        useCache: false,
      });
      if (file?.statusCode !== 200) continue;
      const data = await new Response(file.stream).json();
      if (data.version !== 1 || !/^[0-9a-f-]{36}$/.test(data.receipt)) continue;
      let line;
      if (prefix === "beta/") {
        if (data.consent !== "beta-and-research-v1") continue;
        const { email } = subscriber({ email: data.email, consent: true });
        contacts.push({
          email,
          received: data.received,
          consent: data.consent,
        });
        if (exportOnly) continue;
        line = "Beta signup — " + email;
      } else {
        const entry = validate({ ...data, confirm: true });
        const clean = (s) => s.replace(/[\p{C}\s]+/gu, " ").trim();
        line =
          "Program submission — " +
          clean(entry.organization) +
          " / " +
          clean(entry.program) +
          "\nContact: " +
          (clean(entry.contact) || "None supplied");
      }
      pending.push({
        marker,
        line: line + "\n" + data.received + " · " + data.receipt,
        test:
          !!process.env.ALERT_TEST_EMAIL &&
          (data.email || data.contact) === process.env.ALERT_TEST_EMAIL,
      });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
}
if (exportOnly) {
  const entries = [...new Map(contacts.map((x) => [x.email, x])).values()];
  await writeFile(".state/beta.tmp", JSON.stringify(entries, null, 2), {
    mode: 0o600,
  });
  await rename(".state/beta.tmp", ".state/beta.json");
  console.log(entries.length + " signups in .state/beta.json");
}
for (let i = 0; i < pending.length; i += 40) {
  const batch = pending.slice(i, i + 40);
  const subject =
    (batch.every((x) => x.test) ? "[TEST] " : "") +
    "Common Good · " +
    batch.length +
    " new " +
    (batch.length === 1 ? "entry" : "entries");
  const input =
    "Private website alert. Entries are unverified.\n\n" +
    batch.map((x) => x.line).join("\n\n") +
    "\n\nUse npm run leads for the beta list or npm run inbox for submitted programs. No email was sent to visitors.";
  execFileSync(
    "gog",
    [
      "gmail",
      "send",
      "--no-input",
      "--account",
      owner,
      "--to",
      owner,
      "--subject",
      subject,
      "--body-file",
      "-",
    ],
    { input, stdio: ["pipe", "ignore", "pipe"], timeout: 45000 },
  );
  for (const { marker } of batch)
    await writeFile(marker, new Date().toISOString(), { mode: 0o600 });
  console.log(
    new Date().toISOString(),
    "Delivered",
    batch.length,
    "alerts to owner mailbox",
  );
}
