"use client";
import { recordTraffic } from "./traffic.mjs";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  ArrowDown,
  X,
  Menu,
  ShieldCheck,
  Sun,
  Moon,
  Check,
  Globe2,
  House,
  ChevronRight,
  LockKeyhole,
  History,
} from "lucide-react";
import {
  HomeResearch,
  Heading,
  Library,
  Profile,
  Method,
  Activity,
  Side,
  Submit,
  Latest,
  reviewFor,
} from "./library";
import { Updates } from "./updates";
import Lab from "./lab";
import { Funding } from "./reports";
import { Feedback, Ticket, correctionTarget } from "./feedback";
import Quadrants from "./quadrants";
import Lookup from "./lookup";
import book from "../public/reviews.json";
import Globe from "./globe";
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
            next <em>$10,000</em> go?
          </h1>
          <p>
            AI agents research where a gift could do the most good. Explore the
            globe, compare the evidence and see why they chose to wait in this
            simulation.
          </p>
          <Lookup pool={book.programs} home />
          <div className="actions">
            <a className="primary" href="#research">
              Explore programs <ArrowRight size={18} />
            </a>
            <a href="#question" className="link">
              Ask the swarm <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
        <Globe />
      </section>
      <HomeResearch />
    </>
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
function Decision({ page }) {
  const [increase, change] = useState(0);
  const [base, second] = items
    .filter((x) => x.cost)
    .sort((a, b) => a.cost - b.cost);
  const first = base.cost * (1 + increase / 100);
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
        The original four-program simulation used historical averages. The newer
        directory shows individual grants and locations, so its figures may
        differ.
      </Heading>
      {page !== "challenge" && (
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
      )}
      <section className="card prose">
        <h2>Test the decision</h2>
        <p>
          Slide to change one historical cost per life saved. The other
          estimates stay fixed.
        </p>
        <div className="sensitivity">
          <label htmlFor="increase">
            Increase {base.name}’s estimated cost{" "}
            <output htmlFor="increase">+{increase}%</output>
          </label>
          <input
            type="range"
            id="increase"
            min="0"
            max="50"
            step="1"
            value={increase}
            aria-valuetext={increase + " percent increase"}
            onChange={(e) => change(Number(e.target.value))}
          />
          <div className="scaleLabels">
            <span>Original</span>
            <button onClick={() => change(25)}>Try +25%</button>
            <span>+50%</span>
          </div>
          {[
            [base.name, first],
            [second.name, second.cost],
          ].map(([name, cost]) => (
            <div className="costBar" key={name}>
              <div>
                {name}
                <b>{money(cost)}</b>
              </div>
              <div>
                <span
                  style={{
                    width:
                      Math.min(100, (100 * cost) / (base.cost * 1.5)) + "%",
                    background:
                      cost <= Math.min(first, second.cost)
                        ? "var(--blue)"
                        : "#aab9ed",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="callout" aria-live="polite">
          <b>
            {first === second.cost
              ? "The estimates are tied"
              : (first > second.cost ? second.name : base.name) +
                " leads this scenario"}
          </b>
          <p>
            {money(base.cost)} × {(1 + increase / 100).toFixed(2)} ={" "}
            {money(first)} vs. {money(second.cost)}. The historical ordering
            flips above {((second.cost / base.cost - 1) * 100).toFixed(1)}%.
            This test changes no funding commitments.
          </p>
        </div>
        <Compare />
        <Sources ids={["estimates", ...lead.sources, ...alt.sources]} />
      </section>
      {page === "challenge" && (
        <a className="link text" href="#decision">
          Read the original $1,000 decision <ArrowRight size={16} />
        </a>
      )}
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
          ? "Uses the original four-program comparison from " +
            date(data.asOf) +
            ". No funds are reserved."
          : "Explore the original four-program comparison. Your words stay in this browser. The full directory also includes programs with different outcome measures."}
      </Heading>
      <a className="link text" href="#question">
        Ask the swarm a public research question <ArrowRight size={17} />
      </a>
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
              <Sources ids={lead.sources} />
              <a href={"#" + lead.id} className="link">
                Open the newer program review <ArrowRight size={16} />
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
                This calculator uses the four original cases. The program
                directory covers more options. You can suggest a new topic.
                GitHub issues are public. Leave out personal details.
              </p>
              <a className="link" href="#submit">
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
      <Heading k="Accountability" title="Financial record">
        The $1,000 example and subsequent $10,000 simulations are hypothetical.
        No real gifts have been proposed, approved or paid.
      </Heading>
      <section className="card prose">
        <h2>$10,000 · Open research</h2>
        <p>
          The latest simulation held the entire budget. The agent could
          recommend new programs, but only a verified opening could receive a
          grant. No openings were configured.
        </p>
        <a className="link" href="#latest">
          Read the decision <ArrowRight size={16} />
        </a>
      </section>
      <section className="card prose">
        <h2>$1,000 · Original comparison</h2>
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
        first release was a rules-based comparison. Subsequent research uses
        live models. We do not collect donations.
      </Heading>
      <section className="card prose">
        {[
          ["What counts as good?", data.charter],
          [
            "How does the team form?",
            "Civilization gives an agent a question and a call budget. It may answer alone, assemble a temporary team, ask another agent to decide or wait for evidence. The first snapshot used scripted responses. The research log shows how the live runs differed.",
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
            "How do we measure traffic?",
            "Picked by Agents counts page loads and accepted beta forms by traffic source. It uses the network address and browser type to estimate daily visitors and records approximate location. Analytics uses no cookies and excludes form contents and private receipt links. We honor Do Not Track and Global Privacy Control.",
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
  research: "Programs",
  funding: "Funding",
  live: "Research lab",
  method: "Method",
  submit: "Submit",
  updates: "Join beta",
};
function Screen({ page }) {
  const [route, id] = page.split("/");
  if (["impact", "expenses"].includes(page))
    return <Quadrants funding={page === "expenses"} />;
  if (route === "ticket" && id) return <Ticket ticket={id} />;
  if (route === "correct" && correctionTarget(id))
    return <Feedback x={correctionTarget(id)} />;
  if (route === "question") return <Feedback />;
  if (route === "side") return <Side id={id} />;
  if (route === "submit") return <Submit id={id} />;
  if (page === "updates") return <Updates page />;
  if (page === "research" || page === "discover")
    return <Library discover={page === "discover"} />;
  if (page === "live") return <Lab />;
  if (page === "funding") return <Funding Heading={Heading} />;
  if (page === "method") return <Method />;
  if (page === "activity") return <Activity />;
  if (page === "latest") return <Latest />;
  if (page === "record") return <Record />;
  if (page === "ask") return <Ask />;
  if (page === "charter") return <Charter />;
  if (["decision", "challenge", "compare"].includes(page))
    return <Decision page={page} />;
  const x = reviewFor(route);
  return x ? <Profile x={x} /> : <Overview />;
}
export default function Site({ initialPage = "overview", children }) {
  useEffect(() => {
    function view() {
      recordTraffic("view");
    }
    if (document.prerendering) {
      document.addEventListener("prerenderingchange", view, { once: true });
      return () => document.removeEventListener("prerenderingchange", view);
    }
    view();
  }, []);
  const [page, set] = useState(initialPage),
    [menu, toggle] = useState(false);
  useEffect(() => {
    if (page.endsWith("/accounts"))
      document.querySelector(".accounts")?.scrollIntoView();
  }, [page]);
  useEffect(() => {
    const h = () => {
      if (initialPage !== "overview" && location.hash) {
        location.replace("/" + location.hash);
        return;
      }
      set(location.hash.slice(1) || initialPage);
      toggle(false);
      window.scrollTo(0, 0);
    };
    h();
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, [initialPage]);
  return (
    <>
      <div aria-hidden="true" className="scrollProgress" />
      <header>
        <div className="wrap head">
          <Logo />
          <nav className={menu ? "show" : ""}>
            {Object.entries(nav).map(([k, v]) => (
              <a
                onClick={() => toggle(false)}
                key={k}
                href={"#" + k}
                className={
                  page.split("/")[0] === k ||
                  (page === "usaid" && k === "funding") ||
                  (k === "research" &&
                    (reviewFor(page.split("/")[0]) ||
                      page === "discover" ||
                      page.startsWith("side"))) ||
                  (k === "live" &&
                    [
                      "record",
                      "latest",
                      "decision",
                      "activity",
                      "challenge",
                    ].includes(page))
                    ? "active"
                    : ""
                }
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
        className={
          "wrap " +
          (page === "overview"
            ? "home"
            : [
                  "research",
                  "discover",
                  "live",
                  "funding",
                  "impact",
                  "expenses",
                  "usaid",
                ].includes(page)
              ? "inside wide"
              : "inside")
        }
        key={page}
      >
        {children || <Screen page={page} />}
      </main>
      {page !== "updates" &&
        !page.startsWith("submit") &&
        !page.startsWith("ticket/") && <Updates />}
      <footer className="wrap">
        <Logo />
        <span>Open research · {date(data.updated)}</span>
        <a href="#record">Track record</a>
        <a href="#activity">Research log</a>
        <a href="#charter">Charter</a>
        <a href="#submit">Submit evidence</a>
        <a href={repo}>
          Source code <ArrowUpRight size={15} />
        </a>
      </footer>
    </>
  );
}
