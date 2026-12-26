// Start an explicit program survey and broadcast only start/finish times.
import { put } from "@vercel/blob";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { publicRun } from "../app/timeline.mjs";
const ids = new Set(
  JSON.parse(readFileSync("public/reviews.json"))
    .programs.filter((x) => x.session && !x.overlooked)
    .map((x) => x.id),
);
const dir = ".state/field/" + new Date().toISOString().slice(0, 10);
const env = { ...process.env };
for (const key of Object.keys(env))
  if (/^(BLOB_|VERCEL_|SMTP_|ALERT_|MAIL_)/.test(key)) delete env[key];
const worker = spawn(
  process.env.PYTHON || ".venv/bin/python",
  ["-m", "research.field"],
  { stdio: "inherit", env },
);
let finished = false;
worker.on("exit", (code) => {
  finished = true;
  process.exitCode = code ?? 1;
});
async function post() {
  const jobs = [];
  for (const id of ids) {
    try {
      const rec = JSON.parse(readFileSync(dir + "/" + id + ".time.json"));
      jobs.push({
        id,
        start: Date.parse(rec.start),
        end: rec.end ? Date.parse(rec.end) : null,
      });
    } catch {}
  }
  const snapshot = finished ? null : publicRun({ at: Date.now(), jobs }, ids);
  await put("lab/current.json", JSON.stringify(snapshot), {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}
while (!finished) {
  await new Promise((resolve) => setTimeout(resolve, 15000));
  try {
    await post();
  } catch {
    console.error("Lab heartbeat unavailable");
  }
}
