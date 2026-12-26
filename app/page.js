"use client";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  ArrowLeft,
  CircleHelp,
  X,
  Menu,
  Search,
  ShieldCheck,
  Sun,
  Moon,
  BookOpen,
  Check,
  CircleDashed,
  Globe2,
  House,
  ScanSearch,
  ChevronRight,
  Scale,
  LockKeyhole,
  History,
  TriangleAlert,
} from "lucide-react";
import data from "../public/snapshot.json";
import { interpret, calculate, tags } from "./plan.mjs";
const repo = "https://github.com/gregm711/agent-lead-charity";
const money = (n) =>
  "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
const date = (s) =>
  new Date(s).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
const items = data.items;
const memo = data.memo;
const lead = items.find((x) => x.id === data.lead),
  alt = items.find((x) => x.id === data.alternative);
const icons = {
  vitamin: Sun,
  seasonal: ShieldCheck,
  chicago: House,
  nets: Moon,
};
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const feeds =
  data.mode === "models"
    ? [
        [
          Scale,
          "Reviewed a model proposal",
          "Decision",
          "record",
          "Check proposed, approved and paid amounts separately.",
        ],
        [ScanSearch, lead.name, "Research lead", lead.id, lead.question],
        [BookOpen, alt.name, "Alternative", alt.id, alt.risk],
      ]
    : [
        [
          Scale,
          sum(data.proposed) ? "Allocation proposed" : "Held the full $1,000",
          "Decision",
          "decision",
          "No transfer follows automatically. Current funding capacity needs separate verification.",
        ],
        [
          TriangleAlert,
          "Challenged the funding assumption",
          "Challenge",
          "challenge",
          "A historical estimate cannot tell us whether the next campaign would go unfunded without this gift.",
        ],
        [
          ScanSearch,
          "Compared three health programs",
          "Analysis",
          "compare",
          "A shared historical measure lets us compare three programs. They all rely on estimates from one evaluator.",
        ],
        [
          BookOpen,
          "Added a Chicago housing case",
          "Research",
          "chicago",
          "The provider describes flexible support. Its report alone cannot establish how many additional evictions a gift prevents.",
        ],
      ];
function Mark() {
  return (
    <svg
      viewBox="0 0 40 40"
      width="34"
      height="34"
      fill="currentColor"
      aria-hidden="true"
    >
      {[0, 90, 180, 270].map((a) => (
        <path
          key={a}
          transform={"rotate(" + a + " 20 20)"}
          d="M18 18C8 19 1 15 2 7c8-1 15 3 16 11M18 18C19 8 15 1 7 2c-1 8 3 15 11 16"
        />
      ))}
    </svg>
  );
}
function Git() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .8a11.5 11.5 0 0 0-3.64 22.4c.58.11.79-.25.79-.55v-2.13c-3.2.7-3.88-1.35-3.88-1.35-.52-1.33-1.27-1.68-1.27-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.76 1.19 1.76 1.19 1.03 1.75 2.7 1.24 3.36.95.1-.74.4-1.24.73-1.53-2.56-.29-5.25-1.28-5.25-5.69 0-1.25.45-2.29 1.2-3.09-.12-.29-.52-1.46.11-3.05 0 0 .96-.31 3.16 1.18a10.96 10.96 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05.75.8 1.2 1.84 1.2 3.09 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.06.78 2.15v3.11c0 .3.21.67.8.55A11.5 11.5 0 0 0 12 .8Z" />
    </svg>
  );
}
function Logo() {
  return (
    <a href="#overview" className="brand">
      <Mark />
      Common Good
    </a>
  );
}
function Tag({ children }) {
  return <span className="tag">{children}</span>;
}
function Symbol({ item }) {
  const I = icons[item.id] || Globe2;
  return (
    <span className={"symbol " + item.id}>
      <I size={24} strokeWidth={1.65} />
    </span>
  );
}
function Sources({ ids }) {
  return (
    <div className="sources">
      <h3>Sources</h3>
      {[...new Set(ids)].map((k) => (
        <a key={k} href={data.sources[k][1]} target="_blank" rel="noreferrer">
          {data.sources[k][0]} <ArrowUpRight size={16} />
        </a>
      ))}
      <small>Reviewed {date(data.asOf)} · Source claims may change.</small>
    </div>
  );
}
function Rows({ list = items }) {
  return (
    <div className="rows">
      {list.map((x) => (
        <a key={x.id} href={"#" + x.id}>
          <Symbol item={x} />
          <div className="grow">
            <b>{x.name}</b>
            <small>{x.program}</small>
          </div>
          <div className="amount">
            {x.cost ? money(x.cost) : "Unknown"}
            <small>{x.cost ? "per life saved¹" : "per eviction avoided"}</small>
          </div>
          <ChevronRight size={17} />
        </a>
      ))}
    </div>
  );
}
function Log({ full = false }) {
  return (
    <div className={"log " + (full ? "full" : "")}>
      {feeds.map(([I, title, label, page, detail]) => (
        <a href={"#" + page} key={title}>
          <span className={"bubble " + page}>
            <I size={17} />
          </span>
          <div className="grow">
            <b>{title}</b>
            <small>
              {label} · {date(data.asOf)}
            </small>
            {full && <p>{detail}</p>}
          </div>
          {full && <ChevronRight size={18} />}
        </a>
      ))}
    </div>
  );
}
function Compare() {
  return (
    <>
      <Rows list={items.filter((x) => x.cost)} />
      <p className="foot">
        ¹ GiveWell’s modeled average cost per life saved for grants directed in
        2022–24. These figures describe past funding, with no guarantee of
        future results.
      </p>
    </>
  );
}
function Overview() {
  return (
    <>
      <section className="hero">
        <div className="intro">
          <div className="eyebrow">
            <span className="bar" /> Autonomous philanthropy
          </div>
          <h1>
            Where should the
            <br />
            next <em>$1,000</em> go?
          </h1>
          <p>
            We’re building an AI research collective to find where giving can do
            the most good. Follow the evidence or explore your own priorities.
          </p>
          <div className="actions">
            <a className="primary" href="#decision">
              Explore the decision <ArrowRight size={18} />
            </a>
            <a href="#charter" className="link">
              How it works <CircleHelp size={17} />
            </a>
          </div>
        </div>
        <div className="globe" aria-hidden="true">
          <img src="/globe.svg" alt="" />
          <i />
          <i />
          <i />
        </div>
      </section>
      <section className="gridline">
        <div>
          <div className="sectiontop">
            <h2>Current decision</h2>
            <Tag>
              {data.mode === "rules" ? "Rules-based example" : "Model research"}
            </Tag>
          </div>
          <div className="card pick">
            <div className="pickhead">
              <Symbol item={lead} />
              <div className="grow">
                <b>{lead.name}</b>
                <small>{lead.program}</small>
              </div>
              <div className="amount">
                $1,000<small>Scenario</small>
              </div>
            </div>
            <p>{memo?.case || lead.case}</p>
            <div className="note">
              <CircleDashed size={18} />{" "}
              {sum(data.paid)
                ? "Payment recorded"
                : sum(data.approved)
                  ? "Approved"
                  : sum(data.proposed)
                    ? "Proposed"
                    : "On hold"}{" "}
              · {sum(data.paid) ? "See payment record" : "No funds sent"}
            </div>
            <div className="line">
              <a href="#decision">
                Read the full case <ArrowUpRight size={17} />
              </a>
              <small>
                Round {String(data.round).padStart(2, "0")} · {date(data.asOf)}
              </small>
            </div>
          </div>
        </div>
        <div>
          <div className="sectiontop">
            <h2>Research activity</h2>
            <a href="#activity">
              View all <ArrowRight size={16} />
            </a>
          </div>
          <div className="card">
            <Log />
          </div>
        </div>
      </section>
      <section className="lower">
        <div className="sectiontop">
          <h2>Under review</h2>
          <a href="#research">
            All research <ArrowRight size={16} />
          </a>
        </div>
        <div className="card">
          <Rows />
        </div>
        <p className="foot">
          ¹ Historical estimates from GiveWell’s 2022–24 grants. Housing uses a
          separate outcome.
        </p>
      </section>
    </>
  );
}
function Heading({ k, title, children }) {
  return (
    <div className="heading">
      <div className="eyebrow">
        <span className="bar" />
        {k}
      </div>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}
function CTA() {
  return (
    <aside>
      <h3>What matters to you?</h3>
      <p>Compare a personal goal with the collective’s research.</p>
      <a className="primary" href="#ask">
        Explore my goals <ArrowRight size={16} />
      </a>
    </aside>
  );
}
function Research() {
  const [cat, set] = useState("All"),
    [q, search] = useState("");
  const list = items.filter(
    (x) =>
      (cat === "All" || cat === x.category) &&
      [x.name, x.program, x.place, ...x.tags]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <Heading k="Research library" title="Explore the evidence">
        Open each case to see its sources, the strongest objection and the next
        unanswered question.
      </Heading>
      <div className="tools">
        <div className="tabs">
          {["All", "Health", "Housing"].map((k) => (
            <button
              key={k}
              className={cat === k ? "selected" : ""}
              onClick={() => set(k)}
            >
              {k}
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={17} />
          <input
            value={q}
            aria-label="Search research"
            onChange={(e) => search(e.target.value)}
            placeholder="Search programs"
          />
        </label>
      </div>
      <div className="card">
        {list.length ? (
          <Rows list={list} />
        ) : (
          <p>
            No matching cases.{" "}
            <button
              className="text"
              onClick={() => {
                set("All");
                search("");
              }}
            >
              Clear filters
            </button>
          </p>
        )}
      </div>
      <p className="foot">
        ¹ GiveWell estimates for 2022–24 grants. No verified incremental
        capacity for these programs in this review.
      </p>
      <a className="link" href="#compare">
        Compare estimates <ArrowRight size={16} />
      </a>
    </>
  );
}
function Item({ x }) {
  return (
    <article>
      <a href="#research" className="link">
        <ArrowLeft size={16} /> Research
      </a>
      <Heading k={x.place} title={x.name}>
        {x.program}
      </Heading>
      <section className="card prose">
        <div className="pickhead">
          <Symbol item={x} />
          <b>{x.category}</b>
          <Tag>Under review</Tag>
        </div>
        <h3>Why it matters</h3>
        <p>{x.case}</p>
        {x.cost && (
          <p>
            GiveWell modeled <b>{money(x.cost)} per life saved</b> on average
            for 2022–24 grants. That figure cannot predict the effect of a new
            donation.
          </p>
        )}
        <h3>The strongest objection</h3>
        <p>{x.risk}</p>
        <h3>What would change our view?</h3>
        <p>{x.question}</p>
        <Sources ids={x.sources} />
      </section>
      <CTA />
    </article>
  );
}
function Decision({ page }) {
  const [stress, change] = useState(false);
  const [base, second] = items
    .filter((x) => x.cost)
    .sort((a, b) => a.cost - b.cost);
  const first = base.cost * (stress ? 1.25 : 1);
  return (
    <article>
      <Heading
        k={
          "Round " +
          String(data.round).padStart(2, "0") +
          " · " +
          date(data.asOf)
        }
        title={
          page === "challenge"
            ? "What could change the decision?"
            : page === "compare"
              ? "Compare the estimates"
              : "The next $1,000"
        }
      >
        A research scenario. The charter prioritizes preventing premature deaths
        when outcomes are comparable.
      </Heading>
      <section className="card prose">
        <div className="pickhead">
          <Symbol item={lead} />
          <div className="grow">
            <b>{lead.name}</b>
            <small>{lead.program}</small>
          </div>
          <Tag>{sum(data.proposed) ? "Proposed" : "On hold"}</Tag>
        </div>
        <h3>First pass</h3>
        <p>
          {memo?.case || lead.case} The alternative is {alt.name}
          {alt.cost
            ? " at a historical " + money(alt.cost) + " per life saved"
            : ""}
          . We do not convert housing stability into deaths prevented.
        </p>
        <h3>The challenge</h3>
        <p>
          {memo?.dissent || lead.risk} Even if the original estimate holds,
          another funder might cover the entire need.
        </p>
        <h3>After checking capacity</h3>
        <p>
          {memo
            ? memo.decision
            : sum(data.proposed)
              ? "See the track record for proposed amounts."
              : "Hold the $1,000. We could not establish a current funding gap or verify how a new gift would be used. That changes the proposed transfer from a hypothetical $1,000 to $0."}
        </p>
        <h3>Next review · {date(data.review)}</h3>
        <p>{memo?.question || lead.question}</p>
      </section>
      <section className="card prose">
        <h2>Test the decision</h2>
        <p>Change one assumption while holding the other estimates constant.</p>
        <label className="switch">
          <input
            type="checkbox"
            checked={stress}
            onChange={(e) => change(e.target.checked)}
          />{" "}
          Raise {base.name}’s historical estimate by 25%
        </label>
        <div className="callout" aria-live="polite">
          <b>
            {first > second.cost ? second.name : base.name} leads this scenario
          </b>
          <p>
            {money(base.cost)} × {stress ? "1.25" : "1.00"} = {money(first)} vs.{" "}
            {money(second.cost)}. The historical ordering flips above{" "}
            {((second.cost / base.cost - 1) * 100).toFixed(1)}%. This test
            changes no funding commitments.
          </p>
        </div>
        <Compare />
        <Sources ids={["estimates", ...lead.sources, ...alt.sources]} />
      </section>
      <CTA />
    </article>
  );
}
function Ask() {
  const [amount, amountTo] = useState("100"),
    [text, say] = useState(""),
    [mode, pick] = useState("Unrestricted"),
    [match, choose] = useState([]),
    [exclude, ban] = useState([]),
    [unknown, unclear] = useState([]),
    [challenge, object] = useState(false),
    [stage, set] = useState(0),
    [stress, change] = useState(false);
  function parse(t) {
    say(t);
    const r = interpret(t);
    choose(r.match);
    ban(r.exclude);
    unclear(r.unknown);
    pick(r.strict ? "Restricted" : r.match.length ? "Guided" : "Unrestricted");
  }
  const toggle = (a, k, f) =>
    f(a.includes(k) ? a.filter((x) => x !== k) : a.concat(k));
  const result = calculate(data, {
    amount: +amount,
    mode,
    match,
    exclude,
    unknown,
    stress,
  });
  const lead = result.lead;
  const valid = /^[1-9]\d{0,8}$/.test(amount) && +amount <= 100000000;
  return (
    <article>
      <Heading
        k="Personal scenario"
        title={stage ? "Your research plan" : "What would you like to change?"}
      >
        {stage
          ? "Based on the published comparison from " +
            date(data.asOf) +
            ". No funds are reserved."
          : "Explore how your priorities change the answer. Your words stay in this browser."}
      </Heading>
      {stage === 0 ? (
        <form
          className="card form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || match.some((t) => exclude.includes(t))) return;
            set(1);
            window.scrollTo(0, 0);
          }}
        >
          <div className="field">
            <label htmlFor="amount">Hypothetical amount · USD</label>
            <div className="dollar">
              $
              <input
                id="amount"
                inputMode="numeric"
                value={amount}
                onChange={(e) => amountTo(e.target.value)}
              />
            </div>
            {!valid && <small>Enter 1–100,000,000 whole dollars.</small>}
          </div>
          <div className="field">
            <label htmlFor="hope">What do you hope to accomplish?</label>
            <textarea
              id="hope"
              spellCheck={false}
              autoComplete="off"
              placeholder="Do the most good possible"
              maxLength={450}
              value={text}
              onChange={(e) => parse(e.target.value)}
            />
            <div className="chips">
              {[
                "Save lives",
                "Help prevent homelessness",
                "Only malaria prevention",
                "Do the most good",
              ].map((x) => (
                <button key={x} type="button" onClick={() => parse(x)}>
                  {x}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <b>How much discretion?</b>
            <div className="modes">
              {[
                ["Unrestricted", "Use the charter"],
                ["Guided", "Prefer my goals"],
                ["Restricted", "Only exact matches"],
              ].map(([k, label]) => (
                <button
                  className={mode === k ? "chosen" : ""}
                  type="button"
                  key={k}
                  onClick={() => {
                    pick(k);
                    if (k === "Unrestricted") {
                      choose([]);
                      unclear([]);
                      say("");
                    }
                  }}
                >
                  <b>{k}</b>
                  <small>{label}</small>
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <b>Check the interpretation</b>
            <p>
              {mode === "Unrestricted"
                ? "All researched programs are in scope, except exclusions."
                : mode === "Guided"
                  ? "Prefer all selected tags. Broader alternatives appear separately."
                  : "Require every selected tag and verified use of funds."}{" "}
              This matches keywords only. Check for missing details.
            </p>
            {unknown.length > 0 && (
              <div className="notice">
                Unresolved terms · {unknown.join(", ")}. Rephrase or explore the
                coverage gap.
              </div>
            )}
            <div className="chips">
              {tags.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={match.includes(k)}
                  onClick={() => {
                    toggle(match, k, choose);
                    if (mode === "Unrestricted") pick("Guided");
                  }}
                >
                  {match.includes(k) && <Check size={14} />} {k}
                </button>
              ))}
            </div>
          </div>
          <details open={exclude.length > 0}>
            <summary>Exclude programs by tag ({exclude.length})</summary>
            <div className="chips">
              {tags.map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={exclude.includes(k)}
                  onClick={() => toggle(exclude, k, ban)}
                >
                  {k}
                </button>
              ))}
            </div>
          </details>
          {match.some((x) => exclude.includes(x)) && (
            <p role="alert">Remove the conflicting tags before continuing.</p>
          )}
          <label className="switch">
            <input
              type="checkbox"
              checked={challenge}
              onChange={(e) => object(e.target.checked)}
            />
            Challenge my assumptions
          </label>
          <button
            className="primary"
            disabled={!valid || match.some((x) => exclude.includes(x))}
          >
            Confirm and compare <ArrowRight size={16} />
          </button>
          <p className="privacy">
            <LockKeyhole size={14} /> No account, transfers or saved personal
            information.
          </p>
        </form>
      ) : (
        <div className="card prose">
          <button
            className="link"
            onClick={() => {
              set(0);
              change(false);
            }}
          >
            <ArrowLeft size={16} /> Edit scenario
          </button>
          <h2>
            {money(+amount)} · {mode}
          </h2>
          <p>
            {match.join(" + ") || "Charter priorities"}
            {exclude.length ? " · Excluding " + exclude.join(", ") : ""}
          </p>
          <div className="callout">
            <b>
              {lead
                ? (result.held
                    ? "Research lead · "
                    : money(+amount) + " scenario · ") + lead.name
                : "No eligible allocation"}
            </b>
            <p>{result.reason}</p>
            {result.held > 0 && <b>{money(result.held)} unallocated</b>}
          </div>
          {lead && (
            <>
              <h3>{lead.program}</h3>
              <p>{lead.case}</p>
              <p>{lead.risk}</p>
              <a href={"#" + lead.id} className="link">
                Review sources <ArrowRight size={16} />
              </a>
            </>
          )}
          {result.choices.length > 1 && (
            <>
              <h3>Matching programs</h3>
              <Rows list={result.choices} />
              <p className="foot">
                ¹ Historical cost estimates for 2022–24. No forecast of the next
                grant.
              </p>
            </>
          )}
          {mode === "Guided" && result.broader && (
            <p>
              Outside your preference, for comparison only ·{" "}
              <a className="text" href={"#" + result.broader.id}>
                {result.broader.name}
              </a>
            </p>
          )}
          {challenge && (
            <>
              <h3>Counterargument</h3>
              <p>
                {lead
                  ? lead.question
                  : "More precise evidence is needed before we can compare options. Your constraints remain in force."}
              </p>
              {result.scenarios.length > 1 &&
                result.scenarios.some((x) => x.id === data.lead) && (
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={stress}
                      onChange={(e) => change(e.target.checked)}
                    />
                    Stress test · raise{" "}
                    {items.find((x) => x.id === data.lead).name}’s estimated
                    cost 25%
                  </label>
                )}
            </>
          )}
          {!lead && (
            <>
              <p>
                We cover three health programs and one Chicago housing program.
                You can suggest a new topic. GitHub issues are public. Leave out
                personal details.
              </p>
              <a
                className="link"
                href={repo + "/issues/new?template=evidence.md"}
                target="_blank"
                rel="noreferrer"
              >
                Nominate research <ArrowUpRight size={16} />
              </a>
            </>
          )}
        </div>
      )}
    </article>
  );
}
function Record() {
  return (
    <article>
      <Heading k="Accountability" title="Decision record">
        Trace proposals, approvals and payments separately. Research scenarios
        never count as money given.
      </Heading>
      <section className="card prose">
        <div className="pickhead">
          <History />
          <b>Round {data.round}</b>
          <Tag>
            {data.mode === "rules" && data.state === "proposed"
              ? "Simulation"
              : data.state}
          </Tag>
        </div>
        <div className="stats">
          {["proposed", "approved", "paid"].map((k) => (
            <div key={k}>
              <small>{k}</small>
              <h2>{money(sum(data[k]))}</h2>
            </div>
          ))}
        </div>
        <p>
          Published {date(data.updated)}.{" "}
          {data.mode === "rules"
            ? "Scripted comparison on a reviewed catalog. No live model session."
            : "Model-assisted research."}{" "}
          No verified outcomes yet.
        </p>
        <a className="link" href="#decision">
          Inspect the decision <ArrowRight size={16} />
        </a>
        {items
          .filter(
            (x) =>
              data.proposed[x.id] || data.approved[x.id] || data.paid[x.id],
          )
          .map((x) => (
            <p key={x.id}>
              <b>{x.name}</b> · Proposed {money(data.proposed[x.id] || 0)} ·
              Approved {money(data.approved[x.id] || 0)} · Paid{" "}
              {money(data.paid[x.id] || 0)}
            </p>
          ))}
        <h3>What we ruled out</h3>
        <p>
          “The cheapest historical program automatically deserves the next
          $1,000.” We rejected this shortcut because historical averages leave
          today’s additional funding needs unanswered.
        </p>
        <a className="link" href="/snapshot.json" download>
          Download research snapshot <ArrowDown size={16} />
        </a>
      </section>
    </article>
  );
}
function Charter() {
  return (
    <article>
      <Heading k="Charter 1.0" title="How it works">
        Common Good is an open-source experiment in autonomous philanthropy. The
        first research release is a rules-based comparison with no donation
        collection.
      </Heading>
      <section className="card prose">
        {[
          ["What counts as good?", data.charter],
          [
            "How does the team form?",
            "Civilization gives an agent a question and a call budget. It may answer alone, assemble a temporary team, ask another agent to decide or wait for evidence. Our first snapshot uses scripted responses to exercise that workflow.",
          ],
          [
            "What counts as evidence?",
            "A named source, a date and a checkable claim. Multiple readings of one report still represent one source. Funding capacity, delivery and additional benefit are separate questions.",
          ],
          [
            "Who makes the decision?",
            "Only the owner can approve a real donation. Agents can propose revisions to this charter. They cannot move funds. Visitor scenarios are calculated from published data in your browser.",
          ],
          [
            "How can I contribute?",
            "Follow a source, reproduce a calculation or dispute an assumption. Include the case ID, source and correction. GitHub submissions are public. Omit personal information.",
          ],
        ].map(([h, p]) => (
          <section key={h}>
            <h3>{h}</h3>
            <p>{p}</p>
          </section>
        ))}
        <a
          className="primary"
          href={repo + "/issues/new?template=evidence.md"}
          target="_blank"
          rel="noreferrer"
        >
          Submit a finding <ArrowUpRight size={16} />
        </a>
      </section>
    </article>
  );
}
const nav = {
  overview: "Overview",
  research: "Research",
  activity: "Activity",
  record: "Track record",
  charter: "Charter",
};
function Screen({ page }) {
  if (page === "research") return <Research />;
  if (page === "record") return <Record />;
  if (page === "ask") return <Ask />;
  if (page === "charter") return <Charter />;
  if (page === "activity")
    return (
      <article>
        <Heading k="Round log" title="Research activity">
          The latest published round, with supporting research.{" "}
          {data.mode === "rules"
            ? "This is a rules-based replay, with no live AI activity."
            : ""}
        </Heading>
        <div className="card">
          <Log full />
        </div>
        <p className="foot">
          Last export · {date(data.updated)} · {data.calls} calls ·{" "}
          {data.plan.join(" → ")} tasks per plan
        </p>
      </article>
    );
  if (["decision", "challenge", "compare"].includes(page))
    return <Decision page={page} />;
  const x = items.find((x) => x.id === page);
  return x ? <Item x={x} /> : <Overview />;
}
export default function Site() {
  const [page, set] = useState("overview"),
    [menu, toggle] = useState(false);
  useEffect(() => {
    const h = () => {
      set(location.hash.slice(1) || "overview");
      toggle(false);
      window.scrollTo(0, 0);
    };
    h();
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  return (
    <>
      <header>
        <div className="wrap head">
          <Logo />
          <nav className={menu ? "show" : ""}>
            {Object.entries(nav).map(([k, v]) => (
              <a
                onClick={() => toggle(false)}
                key={k}
                href={"#" + k}
                className={page === k ? "active" : ""}
              >
                {v}
              </a>
            ))}
          </nav>
          <div className="controls">
            <a
              className="github"
              target="_blank"
              rel="noreferrer"
              href={repo}
              aria-label="View source on GitHub"
            >
              <Git />
            </a>
            <a href="#ask" className="primary">
              Ask Common Good <ArrowUpRight size={16} />
            </a>
            <button
              className="menu"
              aria-expanded={menu}
              aria-label="Navigation"
              onClick={() => toggle(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main
        className={"wrap " + (page === "overview" ? "home" : "inside")}
        key={page}
      >
        <Screen page={page} />
      </main>
      <footer className="wrap">
        <Logo />
        <span>Open research · {date(data.updated)}</span>
        <a href="#charter">How to contribute</a>
        <a href={repo}>
          Source code <ArrowUpRight size={15} />
        </a>
      </footer>
    </>
  );
}
