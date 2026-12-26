import { publicNotes } from "./notes.mjs";
// Private Mac worker. No GitHub or model credentials are needed on the web server.
import { get, put, list } from "@vercel/blob";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import {
  isTicket,
  decision,
  correction,
  publicSource,
  question,
  issueBase,
} from "../app/correction.mjs";
process.umask(0o077);
import { withAgency, rubric } from "../app/usaid.mjs";
const book = withAgency(
  JSON.parse(readFileSync("public/reviews.json")),
  JSON.parse(readFileSync("public/usaid.json")),
);
const history = JSON.parse(readFileSync("public/corrections.json"));
const hash = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex");
const repo = "gregm711/agent-lead-charity";
const day = new Date().toISOString().slice(0, 10);
const dir = ".state/reviews/";
mkdirSync(dir, { recursive: true });
const env = Object.fromEntries(
  [
    "HOME",
    "PATH",
    "TMPDIR",
    "LANG",
    "USER",
    "LOGNAME",
    "SHELL",
    "LC_ALL",
    "XDG_CONFIG_HOME",
  ]
    .filter((k) => process.env[k])
    .map((k) => [k, process.env[k]]),
);
function run(cmd, args, input) {
  return execFileSync(cmd, args, {
    input,
    env,
    timeout: 2550000,
    stdio: ["pipe", "pipe", "pipe"],
    encoding: "utf8",
  }).trim();
}
const python = (input) =>
  JSON.parse(
    run(
      ".venv/bin/python",
      ["-m", "research.corrections"],
      JSON.stringify(input),
    ),
  );
const gh = (...args) => run("gh", ["issue", ...args, "--repo", repo]);
async function read(path) {
  const f = await get(path, { access: "private", useCache: false });
  if (!f) return null;
  if (f.statusCode !== 200) throw Error("Read failed");
  return new Response(f.stream).json();
}
function openIssue(title, key) {
  const file = dir + key + ".issue";
  if (existsSync(file)) return +readFileSync(file, "utf8");
  const marker = "Common Good request " + key.slice(0, 16);
  const recent = JSON.parse(
    gh(
      "list",
      "--state",
      "all",
      "--limit",
      "100",
      "--author",
      "@me",
      "--json",
      "number,body",
    ),
  );
  let n = recent.find((i) => i.body.endsWith(marker))?.number;
  if (!n) {
    const url = gh(
      "create",
      "--title",
      "Research · " + title,
      "--body",
      "Public research request from Common Good, screened and paraphrased by AI. Two independent runs will check public evidence. No funds are being allocated.\n\n" +
        marker,
    );
    if (!url.startsWith(issueBase)) throw Error("Unexpected issue URL");
    n = Number(url.slice(issueBase.length));
  }
  if (!Number.isSafeInteger(n) || n < 1) throw Error("Invalid issue");
  writeFileSync(file, String(n));
  return n;
}
function finishIssue(issue, reviews) {
  if (
    gh("view", String(issue), "--json", "state", "--jq", ".state") === "CLOSED"
  )
    return;
  const body = publicNotes(reviews);
  gh(
    "close",
    String(issue),
    "--comment",
    "AI research notes. Verify the evidence before making a gift.\n\n" + body,
  );
}
async function handle(ticket, entry, prev) {
  const path = "decisions/" + ticket + ".json";
  const key = hash(entry.receipt);
  let data = { ...prev, attempts: (prev?.attempts || 0) + 1 };
  async function save(state) {
    data = { ...data, state, updated: new Date().toISOString() };
    await put(path, JSON.stringify(data), {
      access: "private",
      contentType: "application/json",
      allowOverwrite: true,
      addRandomSuffix: false,
    });
    console.log(data.updated, key.slice(0, 12), state, data.issue || "");
  }
  const report = book.programs.find((x) => x.id === entry.program);
  if (!entry.question && (!report || hash(report) !== entry.revision))
    return save("changed");
  await save("reviewing");
  try {
    let input;
    if (entry.question) {
      const { question: text } = question(entry);
      if (!data.title) {
        const { title } = python({ screen: text });
        if (!title || typeof title !== "string" || title.length > 160)
          return save("declined");
        try {
          data.title = question({ question: title, confirm: true }).question;
        } catch {
          return save("declined");
        }
      }
      data.issue ??= openIssue(data.title, key);
      await save("reviewing");
      input = { question: data.title };
    } else {
      const { field, proposal, source } = correction(entry, book);
      input = {
        report,
        rubric: report.href ? rubric : book.rubric,
        field,
        proposal,
        source,
      };
    }
    data.reviews ??= python(input);
    for (const r of data.reviews) r.sources = r.sources.filter(publicSource);
    if (entry.question) {
      await save("reviewing");
      finishIssue(data.issue, data.reviews);
      await save(
        data.reviews.every(
          (r) => r.verdict === "assessment" && r.sources.length,
        )
          ? "answered"
          : "uncertain",
      );
    } else await save(decision(data.reviews));
  } catch (e) {
    console.error(
      "Worker failure",
      e.status ?? e.name,
      e.stderr?.toString().split("\n").filter(Boolean).at(-1)?.slice(0, 120),
    );
    await save("retry");
  }
}
async function main() {
  const [mode, id] = process.argv.slice(2);
  const budget = dir + day + ".count";
  let count = existsSync(budget) ? Number(readFileSync(budget)) : 0;
  if (
    !mode &&
    (count >= Number(process.env.REVIEW_DAILY_LIMIT || 8) ||
      run(".venv/bin/python", [
        "-c",
        "from research.desk import Desk; print(Desk().paused())",
      ]) !== "False")
  )
    return;
  let cursor;
  const jobs = [];
  do {
    const page = await list({ prefix: "corrections/", cursor, limit: 500 });
    for (const { pathname, uploadedAt } of page.blobs) {
      const ticket = pathname.split("/")[1].split(".")[0];
      if (isTicket(ticket) && (mode || !existsSync(dir + ticket + ".done")))
        jobs.push({ ticket, uploadedAt });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  for (const { ticket } of jobs.sort((a, b) => a.uploadedAt - b.uploadedAt)) {
    const prev = await read("decisions/" + ticket + ".json");
    if (!mode && prev) {
      if (!["retry", "reviewing"].includes(prev.state)) {
        writeFileSync(dir + ticket + ".done", prev.state);
        continue;
      }
      if (
        Date.now() - Date.parse(prev.updated) <
        (prev.state === "reviewing"
          ? 1500000
          : Math.min(86400000, 600000 * 2 ** Math.min(prev.attempts, 8)))
      )
        continue;
    }
    const entry = await read("corrections/" + ticket + ".json");
    if (!entry) continue;
    if (mode === "show" && entry.receipt === id) {
      console.log(JSON.stringify({ entry, decision: prev }, null, 2));
      return;
    }
    if (mode === "show") continue;
    if (mode === "publish") {
      if (entry.receipt !== id) continue;
      const key = hash(id);
      const summary = process.argv[4],
        source = process.argv[5];
      const report = book.programs.find((x) => x.id === entry.program);
      if (
        prev?.state !== "supported" ||
        !report ||
        hash(report) === entry.revision ||
        history.some((h) => h.key === key) ||
        !summary ||
        !publicSource(source) ||
        !prev.reviews.some((r) => r.sources.includes(source))
      )
        throw Error(
          "Require supported finding, edited report, change summary and verified source",
        );
      history.push({ key, date: day, program: entry.program, summary, source });
      writeFileSync(
        "public/corrections.json",
        JSON.stringify(history, null, 2) + "\n",
      );
      return;
    }
    if (mode) throw Error("Unknown command");
    writeFileSync(budget, String(++count));
    return handle(ticket, entry, prev);
  }
  if (mode) throw Error("Unknown receipt");
}
main().catch((e) => {
  console.error("Queue failed", e.name);
  process.exitCode = 1;
});
