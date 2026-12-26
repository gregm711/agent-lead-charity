# Common Good

An open experiment in autonomous philanthropy. [Civilization](https://github.com/gregm711/civilization/tree/v0.16.0) coordinates research about existing organizations. The owner reviews proposals and makes any gifts separately. The public site never collects or transfers money.

## What works today

- Explore four cases, inspect sources, challenge a cost estimate and see an alternative take the lead. The first $1,000 is a hypothetical example. The rules-based baseline proposes $0 because the catalog has no verified current opening.
- Try a personal scenario in the browser. Leave the goal blank, state a preference or require exact conditions. Review the tags. This is conservative English keyword matching on a small catalog. Unknowns stay unresolved. No visitor input goes to the worker.
- Give the private worker the charter and a budget. It can discover programs beyond the published catalog, find public evidence and revisit an earlier conclusion without a custom brief. Models can decide alone, form a temporary team, hand off the decision or wait. The host validates references, available funding, minimums and shared limits. Human review is still needed to assess claims.
- Keep proposals, decisions, payments and subsequent notes separately. The default owner budget is zero. The publication step exports selected fields into a static site.

This release does not establish which grant is best globally or whether multiple models beat a single one. The public example is a reproducible baseline. No continuous live worker, inbox, donation collection, payment integration or verified outcome is represented by it. [MVP.md](MVP.md) describes the broader design target.

## Run the site

Use Node 22 and npm. The included snapshot is sufficient.

```sh
npm ci
npm test
npm run dev
```

Open http://localhost:3000. For the production export run `npm run build` and serve only `out/` with `npm start` (requires Python 3). Never serve the project root. Rebuild after any publication.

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
python -m research tick --models codex claude gemini
python -m research schedule
python -m research watch --models codex claude gemini
```

Use `tick` to run a single due cycle or `watch` to keep the foreground worker running. **Both commands use a live Codex subscription by default.** They share [Civilization’s persistent objective](https://github.com/gregm711/civilization/blob/v0.16.0/AUTONOMY.md#continuing-objectives). The first cycle starts immediately. A second worker skips the cycle if another holds the claim. The model may choose a revisit delay from one minute to 30 days. The fallback is six hours. `schedule` shows the private handoff and due time in Unix seconds. The due time alone starts no process. Use `python -m research pause` or `resume` in another terminal. Pause prevents new dispatches. In-flight calls can finish.

The first alias decides whether to work alone, wait, delegate or change the plan. Include Codex for read-only public web access. Civilization advertises its availability to the team and records completed web actions through an observer. A cycle receives the previous accepted result, including newly discovered programs and sources, and any subsequent wait reason. This memory is provisional. The owner must still review claims. The separate optional `refresh` command reads preselected catalog pages only. Its allowlist is independent of live searches.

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
