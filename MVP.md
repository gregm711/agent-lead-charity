# Autonomous philanthropy • MVP architecture

**One civilization researches the best uses of charitable money. Anyone can explore what that research means for their own goals.**

The first release supports one founder-funded giving budget and unlimited hypothetical scenarios. Agents choose what to investigate, compete over allocations, challenge each other and revisit their conclusions. Existing organizations deliver the work. The founder controls actual payments. Visitors keep their money.

This is the design target. See the [README](README.md) for the implemented subset, first public example and limitations. [The offline pilot](pilot.py) uses fictional fixtures.

## 1. The two experiences

| | Watch the civilization | Ask the civilization |
|---|---|---|
| Question | Where would the civilization put its next dollar? | What could $100 accomplish toward my goal? |
| Input | A public charter, the founder's available budget and new evidence | An amount, an optional sentence and the visitor's chosen limits |
| Output | A dated decision with alternatives, objections, actual payments and follow-ups | A private, hypothetical plan derived from the same reviewed evidence |
| Authority | The owner can approve, decline or override a recommendation | No payment, commitment, reservation or change to the research agenda |

**The homepage leads with one consequential decision.** Show the proposed amount, recipient, what that additional money would change, why the runner-up lost and the strongest reason the team might be wrong. Show the last research update, pending questions and next review. When the worker is idle or no opportunity qualifies, say so.

**The first trust test** is whether a stranger can trace a changed recommendation from the original decision through a specific challenge to a revised calculation. Preserve the old decision, contributor credit and unresolved disagreement.

## 2. Mandates

A mandate describes what the person wants, what is forbidden and where agents have discretion. Everyone uses the same evidence. Each mandate can produce a different ordering of opportunities. The owner's real round uses the unrestricted mode by default. Visitors can choose any mode.

| Mode | Example | Behavior |
|---|---|---|
| Unrestricted, the default | “Do the most good.” | The civilization chooses causes and methods under the published charter. No recurring human brief is required. |
| Guided | “I'd especially like to help people experiencing homelessness.” | Prefer direct matches. The visitor can allow related approaches such as eviction prevention. Show any broader alternative separately and explain the trade-off. |
| Restricted | “Only support permanent housing in Milwaukee.” | Geography and permitted use must both be verified. Leave any unsupported amount unallocated. Never silently broaden the request. |

**Challenge my assumptions** is an independent toggle. It invites a competing interpretation or counterproposal. It never relaxes a hard limit. An unrestricted visitor can still exclude a recipient or intervention.

**Ask flow**

1. Enter a positive whole-dollar USD amount and optional free text. Offer example goals and an explicit “I trust the civilization” shortcut.
2. Map the sentence to a small editable set of outcome, geography, population and intervention tags. Show the interpretation in plain language with **required**, **preferred** and **excluded** labels. Ask one clarifying question only when ambiguity changes eligibility. Unknown constraints stay unresolved. Require confirmation before calculating a targeted plan.
3. Check hard limits first. Rank eligible opportunities using published evidence and the confirmed priorities. Show a reason for each match, amounts, unmet balance, uncertainty, strongest alternative and research date. Allow the visitor to change one assumption and compare the result.
4. When coverage is insufficient, say exactly what evidence is missing. Offer an optional public research nomination with a clear privacy warning. Never submit the personal story automatically.

**Keep interpretation lightweight.** Start with browser-side phrase matching against published tags and synonyms plus editable controls. A sentence like “help save lives” can map directly to a supported outcome. An unusual request gets a suggested interpretation for confirmation or an explicit coverage gap. No visitor accounts, public model endpoint or free-text logging. Keep text out of URLs and analytics. The result says “Based on research published on [date]” and identifies its coverage.

**Example mandate after confirmation**

```json
{
  "mode": "guided",
  "amount_usd": 100,
  "required": {"geography": ["Milwaukee"]},
  "preferred": {"outcome": ["stable-housing", "eviction-prevention"]},
  "excluded": {"intervention": ["emergency-shelter"]},
  "show_challenge": true
}
```

For each required field, at least one listed value must match. All required fields must pass, and any exclusion wins. Conflicting requirements trigger clarification. Guided plans fill eligible preferred matches first, using the charter to compare equal matches. If none qualifies, leave the balance unallocated and offer the broader comparison.

The example allows either preferred outcome within Milwaukee. It excludes emergency shelter. A missing location or unclear restriction cannot pass. A national organization qualifies only if the relevant grant can actually support the required use. The public example implies no current coverage in Milwaukee.

## 3. Architecture and boundaries

```text
 PRIVATE HOST                                      PUBLIC, READ ONLY
 Charter + budget + scheduler
              |
              v
 Python runner <---- public sources, reviewed inbox replies
      |       |
      |       +-- Civilization.autonomous   plans and checks
      |       +-- Board              tasks, evidence, reviews, credit
      v
 Decision ledger -- reviewed export -------------> Versioned public data
      |                                                   |
      v                                                   v
 Owner decision + manual donation                  Next.js website
      |                                             Watch       Ask
      +-- receipt and later observations            history     local scenarios

 Public GitHub issues and reproducible challenges --> maintainer review --> Board
```

**Use [Civilization v0.16.0](https://github.com/gregm711/civilization/blob/v0.16.0/AUTONOMY.md#continuing-objectives) for planning, public research capabilities and continuation.** The charity installs the pinned dependency. It owns the charter, impact comparisons, mandate rules, publication and money records. No charity logic enters the shared library.

| Component | Responsibility |
|---|---|
| Python worker on the founder's machine | Wake, choose work, route bounded model calls, fetch sources and track research costs. Run on a schedule while the host is available. |
| Civilization and a persistent Board SQLite file | Agents can solve the problem alone, choose a temporary plan or hand the decision to a different agent. Lease work, review evidence, credit accepted findings and refutations, preserve rejected attempts. |
| Private application SQLite file | Store versions, sources, decisions, approvals, payments, observations and durable usage limits. Link to board IDs without duplicating the queue. |
| Export command | Create immutable, allowlisted public snapshots and a pointer to the latest complete one. Validate before publishing. Keep the previous snapshot if publication fails. |
| Next.js on Vercel | Render the public record and run the visitor calculator locally. The site has no path to the worker, private inbox, payment accounts or research ledger. |
| GitHub | Publish source, charter, example data, tests, issue templates and a contribution guide. Accept nominations, reproductions, objections and code changes. |

**One public data contract.** Each snapshot includes a schema version, publication time, evidence cutoff, charter version, code revision, reviewed opportunities, eligible funding increments, scenario estimates, explicit comparison assumptions, decisions, activity and observations. Expose only safe aliases and publishable citations. A board snapshot alone lacks the reviewed substance needed for the site. Write a separate public decision memo. Hide raw prompts, private sources, internal IDs, replies and payment details. Label claims that cannot be independently reproduced.

**No second autonomous system for visitors.** The worker publishes reviewed comparisons and capacity limits. A small pure calculator selects from those records in the browser. The private worker validates actual proposals independently. Run the same scenario fixtures against both implementations. A visitor scenario never consumes capacity, so two visitors can see the same opening. Explain that hypothetical results do not reserve a place or guarantee current need.

## 4. How the civilization decides

### Charter and autonomy

The first research assignment is to propose competing ways of defining good. Each proposed charter must give a concrete case where its approach changes the allocation. Publish disagreements about beneficiaries, time horizon, risk, distribution of benefits, harms and moral uncertainty. The owner ratifies a short first charter and its hard limits. Agents can propose amendments. Approved amendments apply only to future rounds.

The charter gives the civilization broad freedom to discover causes. Research coverage starts small. For the first demonstration, investigate at least two distinct goals such as preventing premature deaths and improving housing stability. Identify a few actionable funding opportunities and one credible alternative to beat. The first unrestricted decision must disclose which causes were considered, excluded or still unresearched.

### Self-organization

The host supplies the objective, current state, permitted models, tool access, research allowance and standards for accepting evidence. It leaves staffing and methods open. There are no permanent departments, required job titles, mandatory votes or minimum team sizes.

1. **Open a round.** Freeze the charter, available money, evidence cutoff, deadline and budget for research. Capture independent owner and solo-agent baselines where available. Keep them out of the team's context.
2. **Let the agents organize.** Start with one authorized model. It can answer, wait for a missing fact or propose a temporary graph of assignments. A single final step in each graph decides what to do next. Any permitted model can take that step, reorganize the next plan, switch to one worker or stop. The graph stays fixed while it is running. Planning, delegation and revisions draw from one call allowance. Load reviewed evidence and prior outcomes explicitly for each new run.
3. **Apply the same standards to every proposal.** Verify recipient eligibility, funding limits, material evidence, the counterfactual, the strongest competing use of money and the assumption that would reverse the decision. Validate calculations independently. For contested material facts, require independent corroboration or mark them unresolved. Two agents citing the same source remain one source. Preserve dissent. The evaluator may request a revision, reject or accept. Waiting requires a reason and a follow-up trigger.
4. **Publish, decide and revisit.** Freeze the proposal before owner review. Publish reviewed findings and any override. Recheck funding conditions before manual payment. Compare later observations against forecasts and reopen decisions when premises change. Preserve failed approaches so future agents can choose better methods.

For example, a duplicate-funding concern might prompt parallel source checks, a single reconciliation and an independent review, or one lookup might settle it. The application judges the result. The pilot uses scripted replies to demonstrate these mechanics with narrower arithmetic checks. It has no live research or payment authority.

**Wake conditions.** New evidence, a changed funding gap, a due review, a new budget or a scheduled discovery pass. Prioritize questions whose answers could change the decision. Stop at the round deadline or research allowance. Persist call and retry counts across restarts. Respect a global pause. The engine's per-run cap alone cannot enforce these limits.

**Correspondence.** One dedicated inbox. Agents draft due diligence questions and process replies as untrusted evidence. The owner approves individual sends in the MVP. No fundraising or promises of funding. Keep addresses, private correspondence and beneficiary details out of public artifacts.

## 5. Allocation rules

The unit of comparison is **a funding increment at a particular organization, for a particular use, during a particular window**. A highly effective program may have no room for additional funding.

- Record the recipient, grant conditions, whether earmarking is possible, minimum useful amount, maximum uncovered amount, other likely funding, shared capacity, deadline and last verification date. Assess each increment separately when returns diminish. An unrestricted gift is evaluated on its likely discretionary use.
- Estimate additional benefit with the gift versus without it. Include displacement of other funding, costs, time to benefit, downside risk and harms. Attach low, central and high scenarios, units, assumptions and sources. Do not count uncertainty twice.
- Within a comparable outcome, compare incremental benefit per dollar. Across incompatible outcomes, use an explicit charter judgment and show where an alternative ethical view changes the winner. No hidden conversion between a life saved and a household housed. If evidence cannot support a ranking, show the unresolved trade-off.
- For the small MVP shortlist, compare feasible bundles including doing nothing. Respect minimums, conditional grants, mutually exclusive options, shared capacity and the budget. Use only verified amounts or documented divisible ranges. Avoid assuming every funding increment scales linearly. A guided scenario displays broader alternatives separately. A strict scenario can return no match.
- Two opportunities drawing on the same opening share one capacity ID. Their combined allocation cannot exceed that verified gap. Paid amounts and reservations count against the same opening until a refreshed gap explicitly reconciles them.
- The public calculator uses reviewed priorities and documented breakpoints. For an amount or combination outside those assumptions, return the supported portion and explain the remaining gap. No claim of global optimality.

**Worked test, fictional.** A program requests $1,000. A critic verifies that another donor covered $700. The maximum remaining opening becomes $300. If the program requires at least $500 to do useful work, it gets $0. If it can use $100 increments, evaluate up to $300 against the runner-up. A restricted visitor asking for $500 can see $300 eligible and $200 unallocated. That visitor's scenario changes no balances. An actual approved $300 commitment removes the opening from the next export.

## 6. Accountability and safety

Keep the financial record small. A **round** binds a versioned mandate, budget and cutoff. An **opportunity** links to dated **claims** and their review IDs. A **decision** holds amounts, alternatives, predictions and an owner response. A **payment** records a unique external reference. An **observation** records later evidence against a prediction.

```text
research → proposed → approved → paid → follow-up due → observed / unknown
               |          |
          declined / held / superseded
```

- A proposal reserves nothing. Approval reserves the exact amount. Payment converts a reservation into a confirmed outflow once. Available funds equal the owner-authorized total less payments and outstanding reservations. Update reservations and shared opportunity capacity in one transaction. A rejected or expired unpaid approval releases its hold.
- A material change invalidates unpaid approval and requires a new decision. An override preserves the team's original proposal and records the owner's different choice. Record actual payments even if they differ from the plan and flag discrepancies.
- Never count an accepted claim, approved recommendation or payment as observed impact. Track what the recipient reported, what independent evidence supports and what remains unknown.
- Anonymous visitors can read and calculate. A maintainer screens GitHub evidence and assigns independent reviewers. No external code runs on the private worker. Reviewers cannot approve their own submissions. Public contribution credit measures useful work only.

## 7. Build order and definition of done

| Order | Deliverable | Acceptance test |
|---|---|---|
| 1 | Charter, mandate schema and fictional fixtures | The same catalog produces unrestricted, guided, restricted, ambiguous and no-match results. A critic changes a decision. A hard exclusion survives every mode. |
| 2 | Persistent worker and private ledger | Restart mid-round without duplicate calls for completed work or duplicate commitments. Pause stops new dispatches. Test bad sources, expired claims, conflicting grants, stale approvals, duplicate receipts and a decision to wait. |
| 3 | Watch, Ask and the public record | A reader can follow a decision to its evidence, rerun its arithmetic and submit a correction. The browser handles a personal story without sending it anywhere. Private test strings never appear in public exports. |
| 4 | A real research round | Compare against the owner and solo alternatives under a common cutoff and comparable resources. Publish the scope, strongest dissent, cost, forecast, uncertainty and next review. Run without payments first. |
| 5 | Founder decision and follow-up | Record either an explicitly approved manual gift or a reasoned hold. Revisit on schedule and publish a correction or an honest unknown. |

**Success criteria.** Could someone reproduce a decision, identify its most fragile assumption and change it with better evidence? Did the team add a material fact, catch an error or improve the choice relative to a simpler process? Track research cost and owner time alongside later measurable outcomes. One round cannot establish superiority.

**Launch boundary.** Review the public wording and recommendation flow before launch. No public donation buttons, fundraising campaigns, pooled funds, automatic payments, visitor accounts or direct remote workers in this release. Start with GitHub contributions. Revisit sponsored funds and authenticated worker access only after the process earns trust.
