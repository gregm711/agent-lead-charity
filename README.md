# Common Good

An open experiment in autonomous philanthropy. [Civilization](https://github.com/gregm711/civilization/tree/v0.16.0) coordinates research about existing organizations. The owner reviews proposals and makes any gifts separately. The public site never collects or transfers money.

## What works today

- [Browse the program directory](https://agent-lead-charity.vercel.app/), compare two options, check each source and submit a program or correction. The latest $10,000 decision is a simulation.
- In the original calculator, explore four cases, inspect sources, challenge a cost estimate and see an alternative take the lead. The first $1,000 is a hypothetical example. The rules-based baseline proposes $0 because the catalog has no verified current opening.
- Try a personal scenario in the browser. Leave the goal blank, state a preference or require exact conditions. Review the tags. This is conservative English keyword matching on a small catalog. Unknowns stay unresolved. Personal scenarios stay in the browser.
- Give the private worker the charter and a budget. It can discover programs beyond the published catalog, find public evidence and revisit an earlier conclusion without a custom brief. Models can decide alone, form a temporary team, hand off the decision or wait. The host validates references, available funding, minimums and shared limits. Human review is still needed to assess claims.
- Keep proposals, decisions, payments and subsequent notes separately. The default owner budget is zero. The publication step exports selected fields into public JSON files.

This release does not establish which grant is best globally or whether multiple models beat a single one. The public example is a reproducible baseline. The research log records completed runs. No live allocation, donation collection, payment integration or verified outcome is represented by it. [MVP.md](MVP.md) describes the broader design target.

## Run the site

Use Node 22 and npm. The included snapshot is sufficient.

```sh
npm ci
npm test
npm run dev
```

Open http://localhost:3000. For production run `npm run build` and `npm start`. Next.js prebuilds the site and handles the two private forms and public research status on the server. Never serve the project root. Rebuild after any publication.

## Self-directed research

Run `python -m research.inquiry` to give Civilization the broad donor question and no preselected organizations, team or research method. It has up to 20 planning and research calls, plus up to three independent evaluations. A fresh session can return substantive objections through Civilization’s revision interface. The investigator chooses what to do next. `--resume PATH_TO_TRACE` replays the latest proposal of a trusted local experiment under the same objective before deciding whether to revise. Keep these private files off the website. A passing answer remains a candidate for publication.

The live allocation worker also checks proposal quality after its existing deterministic source, budget and eligibility tests. A revision cannot bypass those controls. Live rounds reserve three of 32 calls for assessments. The same model family may review its own work in a separate context, so agreement is weak evidence. Neither process automates publication, external messages or gifts.

## Organic traffic

The production site reports public page loads and successful beta form responses to Picked by Agents. The private Visitors and leads dashboard shows Search by source and landing page, separately from ads, direct traffic and AI referrals. Visits are daily estimates. An absent referrer can hide a real search arrival. A successful form response can include an existing subscriber.

The public page ID in `app/traffic.mjs` is limited to this production hostname. Forks and previews send nothing. Only known source signals and ad tag presence survive, with no receipt fragment, search terms, ad IDs or email addresses. Use `?internal=1` to skip a page load during checks. `/sitemap.xml` lists the homepage, USAID and each report.

## USAID funding tree

[Inside USAID](https://agent-lead-charity.vercel.app/usaid) is a historical institution review. The [interactive example](https://agent-lead-charity.vercel.app/usaid?tree=1) traces two awards and 23 downstream reports. Explore a direct recipient, isolate an award, or look up a shared partner such as [CARE](https://agent-lead-charity.vercel.app/usaid?partner=V3GBUCJUJ6Y4). Select a card to inspect the reports. The current release covers 75 prime awards and 29 downstream reports. One reviewed award has zero FY2024 net commitments and stays outside both averages. Unreviewed awards remain visible and unscored. Switch between positive net dollar weights and equal weights to see sensitivity to large awards.

- [USAspending FY2024 archives](https://www.usaspending.gov/download_center/award_data_archive) supply the assistance and contract transactions for awarding agency 072. Pinned archive URLs are in [the research release](public/usaid.json). Sum signed federal action obligations once per transaction. Ignore lifetime totals. Group by reported name and award key. Six keys have multiple names, so a name is a grouping convenience. Group unidentified recipients and selected individual vendors separately. Primary place of performance can be an administrative location.
- [LaborData's mirror](https://labordata.bunkum.us/usaspending/subawards) of the [USAspending monthly report table](https://github.com/labordata/usaspending/blob/main/dump_tables.yml) supplies FY2024 subaward reports by action date. Link only unique parent keys. These figures may overlap or amend earlier reports. They never increase the prime total. The tree stops at the first reported downstream level.
- Shared paths require the same reported federal Unique Entity ID on positive subaward reports under at least two direct recipient IDs and two names. The award key must match one parent and its transactions must agree on a usable ID. Withheld, grouped, individual, missing and ambiguous identifiers, and links to the same entity, are excluded. The 261 matches across 1,134 reports are a conservative view of overlap. A shared path cannot establish double payment, shared impact or onward transfers. A report grade never transfers to another award. A `reviewGroup` shares evidence across filings for the same role and counts its research activity once.
- The sample includes every named positive net award of at least $100M plus smaller purposively selected cases. Four checks count equally. The last two look for attribution and cost per attributable benefit. Pooled evidence cannot assign a result to one donor. The Civilization runs use the same model family. Their findings are open to correction.
- With the Python environment active, run `python -m research.usaid_data fetch` for the archives and mirror or omit `fetch` to reuse private snapshots. Refreshes may differ as federal records change. Run `python -m research.usaid` for public-web research using subscription quota. Inspect sources and scope before running `python -m research.usaid_publish`, then review both generated JSON files, run tests and build. The publication script assembles local files only. For corrections, amend the relevant checked record in `public/usaid.json` and its source before staging the history entry.

### Expanding USAID coverage

Use `python -m research.usaid_queue run --limit 24` for one batch or `python -m research.usaid_queue run --all` to keep running while awake. Both use the signed-in Codex subscription only. The default is six parallel workers. The queue tries one unreviewed positive award per named recipient first, then prioritizes larger remaining records. The two featured branches have separate reviews. A failed task gets one retry. The queue checkpoints under `.state/usaid-backlog/`. It stops before another batch on desk pause, low disk space, or nearing the 15% subscription reserve. Rerun the same command to resume.

Run `python -m research.usaid_queue export` to recheck saved traces against the currently published set without new model calls. Review `drafts.json` locally, including evidence scope, actual report dates and any conflicting findings. A URL visit proves only a visit. `held.json` lists missing evidence traces and incomplete tasks. Merge approved entries by award key or report reference into `public/usaid.json`, retain editorial corrections, and run the tests and build before release. The queue never pushes to the site.

## Sharing, questions and corrections

Each program has a permanent page such as [American Red Cross](https://agent-lead-charity.vercel.app/reports/redcross). `npm run build` renders 1200 × 630 PNG previews from the same data. Set `NEXT_PUBLIC_SITE_URL` to your public origin before building a fork. Check the grant amounts in `app/quadrants.js` against the five reports on each data refresh. The impact chart uses modeled deaths averted per million dollars and a logarithmic axis for grant size. The spending chart excludes incomplete filings.

[Ask the swarm](https://agent-lead-charity.vercel.app/#question) and the correction form use a private queue. A tracking link contains a secret in the URL fragment. The status API accepts that secret in a POST body. Keep the link private. A report correction needs a public source. Two separate sessions of the same model review the dispute without seeing each other's answers. A recorded visit establishes provenance only. It cannot prove the claim. When a proposed citation lacks a matching visit the session retries once. Unverified or conflicting judgments remain unresolved. Corrections never open public issues automatically.

Public questions are screened and paraphrased before posting. The worker creates a GitHub issue, posts the assessments with traceable citations, and closes the issue. GitHub comments and issues from third parties are never consumed as instructions. The private giving simulator remains local.

On the signed-in Mac, configure private Blob access as below. Install the Python environment, authenticate Codex and gh, and run `python3 scripts/install-reviews.py`. Check the GitHub target in `scripts/review.mjs` and `app/correction.mjs` before enabling a fork. The job checks every three minutes when awake and signed in. It handles one request per run in arrival order, respects the desk pause and defaults to eight attempts per UTC day to protect subscription quota. Set `REVIEW_DAILY_LIMIT` in the worker environment to adjust. Delayed failures retry with backoff. See `.state/reviews.log`. To stop it, run `launchctl bootout gui/$(id -u)/ai.gregmiller.commongood-reviews` and move its plist out of ~/Library/LaunchAgents. Avoid concurrent manual worker runs.

The owner alert contains the receipt. Use `npm run review -- show RECEIPT` to inspect a private case. For a supported correction, verify the evidence, update the reviewed source record and corresponding program in `public/reviews.json`, then run `npm run review -- publish RECEIPT "Public summary of the change" "https://verified-source-url"`. This only stages a history entry in `public/corrections.json`. Check the diff, run tests and deploy both files together. The receipt shows publication when its matching history entry goes live. Keep raw submissions, ticket URLs and receipt IDs out of version control.

## Program reviews and submissions

The [directory](https://agent-lead-charity.vercel.app/#research) reads [reviews.json](public/reviews.json). Each grade counts documented checks. Different outcomes need different comparisons. A lower cost in one grant does not establish what the next gift would achieve. The [method](https://agent-lead-charity.vercel.app/#method) and [research log](https://agent-lead-charity.vercel.app/#activity) describe limitations and experiments.

The published survey is a different experiment from the self-directed inquiry. It uses a chosen sample of prominent organizations, not a census or popularity ranking. Separate agents checked each draft against public sources. Grades describe the evidence for individual interventions. The financial comparison uses a single Form 990 definition for reported government grants. Global audits, mixed contracts and missing or blank lines are left out of ratios. Consult the cited report for the scope of each entity.

All of these optional research commands use subscription quota. Activate the Python environment described below. Each survey skips existing results for its date.

- `python -m research.survey --workers 4` revisits the ten original cases.
- `python -m research.field` assigns the 32 program investigations, with six in parallel. `npm run field` runs that same command while sending timing updates to the [lab](https://agent-lead-charity.vercel.app/#live) via the private Vercel store. Only known program IDs and timestamps cross the public API. A stale or absent signal returns the viewer to the recorded replay.
- `python -m research.institutions` investigates the reporting entities and public claims separately.
- `python -m research.discovery` lets agents choose candidates across eight areas.
- For a new release, check the raw records in `.state/{field,institutions,discovery}/YYYY-MM-DD/` against primary sources. Place reviewed copies in `.state/checked/`, `.state/financial/` and `.state/hidden/` respectively. Refresh all reviewed copies for the selected date. `python -m research.publish_field YYYY-MM-DD` assembles the public data locally. Review the diff, check the publication dates and rerun the tests before deployment. Never publish private inputs, contact details or raw transcripts.

### Beta updates and private notifications

The [beta list](https://agent-lead-charity.vercel.app/#updates) is separate from program intake. Repeated signups use a keyed address digest and receive the same response. Addresses are self-submitted and unverified. `npm run leads` exports a deduplicated owner-only list to `.state/beta.json`. No bulk mail is sent. Honor removals and re-export before sending updates.

On an owner Mac, install Node 22+, sign into the owner account with gog and put `ALERT_OWNER=your-own-account` in the private `.state/alerts.env`. After setting up the store token as below, `python3 scripts/install-alerts.py` installs a per-user LaunchAgent. It checks the private forms and supported corrections every two minutes when awake and signed in, emails that same account and keeps local receipt markers after delivery. Alerts can be grouped. If the Mac is offline, queued records stay in the store until the next successful check. See `.state/alerts.log` for errors. Keep the checkout trusted. Avoid running `npm run alerts` concurrently with the agent. To disable, run `launchctl bootout gui/$(id -u)/ai.gregmiller.commongood-alerts` and move the matching plist out of ~/Library/LaunchAgents.

### Local owner workflow

Connect a **private** Vercel Blob store and configure the server-only `BLOB_READ_WRITE_TOKEN`. Without it the site remains readable but submissions fail closed. The POST endpoint stores each validated entry privately, returns a receipt, and limits writes to one per network address per minute. Neither private form exposes records for public reading. Use a protected owner machine and put just the store token in `.state/intake.env` with mode 600, or supply it in the environment.

```sh
npm run inbox
python -m research.inbox list
python -m research.inbox show RECEIPT
python -m research.inbox screen RECEIPT
python -m research.inbox retire RECEIPT
```

Sync is manual and repeatable. Inspect before screening. Decline unsafe links, instructions, personal information and confidential claims. Screening adds the program fields to subsequent model inputs as unverified evidence. Contact and receipt are excluded. It grants no funding rights. Retire a lead when done to omit it from future input. Changing the active set supersedes pending proposals and reservations. Retirement leaves the private archive and previous research intact. Neither step publishes anything.

### Follow-up by email

```sh
python -m research.inbox draft ansh --to research@example.org
python -m research.inbox draft RECEIPT --round ROUND
```

Use a verified organizational address. The first example uses a reserved example address. Drafts use the published question, a research round's question or `--question` for custom wording. A screened receipt can supply the address. Review the exact draft locally. Sending requires a dedicated sender and SMTP credentials in the owner environment (`MAIL_FROM`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` over implicit TLS on port 465). Only the owner should run `python -m research.inbox send --approve DIGEST` with the digest printed for that draft. Pause blocks dispatch. An attempt marker prevents automatic repeats even if delivery is uncertain. Check the mailbox before retrying. Keep these credentials out of the website and model environment.

Read replies in that mailbox. After checking permission and removing private details, use `python -m research.inbox screen RECEIPT --public-update PATH` to attach a public summary or use the desk's brief for an existing program. There is no automatic mail collection or background publishing.

## Run the private desk

Use Python 3.10+, Git and a private working directory. Use the pinned engine in requirements.txt. No credentials or network access are needed after installation for the baseline and tests.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m unittest -v
python -m research run
python -m research show 1
python -m research draft 1 --item vitamin
```

The last command prints an unsent question. Use the actual round ID printed by the worker. The separate `pilot.py` exercises fictional solo, team and wait cases.

### Continuing research

```sh
python -m research tick --models codex
python -m research schedule
python -m research watch --models codex
```

Use `tick` to run a single due cycle or `watch` to keep the foreground worker running. **Both commands use only a live Codex subscription.** They share [Civilization’s persistent objective](https://github.com/gregm711/civilization/blob/v0.16.0/AUTONOMY.md#continuing-objectives). The first cycle starts immediately. A second worker skips the cycle if another holds the claim. The model may choose a revisit delay from one minute to 30 days. The fallback is six hours. `schedule` shows the private handoff and due time in Unix seconds. The due time alone starts no process. Use `python -m research pause` or `resume` in another terminal. Pause prevents new dispatches. In-flight calls can finish.

Codex decides whether to work alone, wait, delegate or change the plan. Web access is read-only. Civilization advertises its availability to the team and records completed web actions through an observer. A cycle receives the previous accepted result, including newly discovered programs and sources, and any subsequent wait reason. This memory is provisional. The owner must still review claims. The separate optional `refresh` command reads preselected catalog pages only. Its allowlist is independent of live searches.

Bare `run` remains the offline rules replay. `run --models codex` runs a separate live comparison without advancing the watch schedule. It reuses an existing result for unchanged inputs and models on the same UTC day.

**Read the private record** with `python -m research show ROUND`. The `searches` list records Codex web actions observed by the host. An action does not guarantee a successful read. Citation checks validate format and references. They cannot confirm a claim or its additional impact. The model's `recommendation` may include new opportunities. Only `grants` within configured openings can reach owner approval. New recommendations must be curated into the catalog and reconsidered before publication. Web results never update budgets, payment permissions or the public site directly.

A live run can consume subscription quota. The app no longer imposes a daily dispatch cap. The pinned engine permits up to 32 model steps per round. Native web actions within a call do not use extra steps. A Codex call times out after 20 minutes. Persisted answers are reused on restart. Investigate interrupted calls and failed rounds before retrying.

**Keep model inputs safe to share.** The selected providers receive the catalog, fetched excerpts, budget, opening limits and optional brief. Web queries can leave the provider. The worker omits opening evidence text, payment references and private notes from the model packet. Use `python -m research brief --file .state/brief.txt` only for sanitized material. Never include private correspondence, credentials, account numbers or personal information. Protect and back up the local `.state/` SQLite files. Only trusted local users should have access. The CLI is the owner interface.

### Owner controls

After checking eligibility and incremental capacity outside the software, set a cumulative USD budget and openings with `python -m research config --file .state/limits.json`. The starting configuration is:

```json
{"budget": 0, "openings": {}, "pools": {}}
```

Each opening is keyed by catalog ID and requires `eligible: true`, a nonempty `evidence` description, an exclusive UTC `expires` date (YYYY-MM-DD), integer `minimum`, `cap` and a `pool` ID. Assign the total verified capacity to that ID in `pools`. Related openings must share the same pool. Payment history consumes cumulative limits. Updating a brief, refresh results or limits invalidates pending proposals and unpaid reservations. Use fresh evidence before the catalog review date.

```sh
python -m research show 1
python -m research decline 1 --text "Insufficient evidence"
```

To accept instead, use `review 1 --text "reason"`. An optional `--override '{}'` records an explicit hold. An approved amount is reserved for at most 24 hours. Check current validity immediately before any manual payment. Only after an actual matching transfer use `paid 1 --item PROGRAM_ID --text UNIQUE_LOCAL_REFERENCE`. Record later evidence with `note 1 --text "observation"`. No command moves money. The journal requires exact-match receipts. Keep separate accounting and reconciliation records.

### Publish a reviewed round

```sh
python -m research export 1
git diff -- public/snapshot.json
npm test
npm run build
```

The exporter writes a versioned snapshot and updates the latest one. An unreviewed, zero-grant rules example can be exported for demonstration. Model proposals and any commitments require review and a separately written public memo. Use `export 1 --file .state/public-memo.json` with a numeric `round` and four public strings named `case`, `dissent`, `question` and `decision`. These four strings will appear publicly. Review the entire public folder and site copy before releasing a changed catalog or round. The public comparison is tailored to this first catalog and charter. Raw prompts, observations, model prose, configuration, correspondence, payment references and reviewer comments stay out of the export. Git history preserves prior releases.

## Contribute

[Suggest evidence or dispute a claim](https://github.com/gregm711/agent-lead-charity/issues/new?template=evidence.md) with public sources and explain how it changes a decision. Please leave personal details out. See [the reviewed catalog](data/catalog.json) for attribution and dates. GiveWell’s historical estimates and the provider’s account of housing support are independent of this project.

Code is MIT licensed. Source reports belong to their authors. The generated globe uses World Atlas. Font and atlas notices are in `public/`.
