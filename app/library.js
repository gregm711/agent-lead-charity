"use client";
import { useState } from "react";
import {
  Network,
  ChartScatter,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ArrowDown,
  Check,
  ChevronRight,
  Minus,
  SlidersHorizontal,
  Activity as Wave,
  Compass,
  Landmark,
  Leaf,
  PawPrint,
  GraduationCap,
  Utensils,
  Scale,
  ShieldCheck,
  Sun,
  Moon,
  House,
  HeartPulse,
  Droplets,
  Banknote,
  Baby,
  Building2,
  Layers,
  LockKeyhole,
  CheckCircle2,
} from "lucide-react";
import { Changes } from "./feedback";
import Lookup, { agency } from "./lookup";
import Share from "./share";
import { bands, gradeFor, gradeStyle } from "./grades.mjs";
import { findPrograms } from "./search.mjs";
import { cite, Account, ratio } from "./reports";
import book from "../public/reviews.json";
import { fields, validate } from "./intake.mjs";
const programs = book.programs;
const graded = programs.filter((x) => x.category !== "Fund");
const scoreCount = (n) =>
  graded.filter((x) => x.checks.reduce((a, b) => a + b, 0) === n).length;
const nSources = new Set(
  programs.flatMap((x) =>
    [...x.sources, ...(x.finance?.sources || [])].map((s) => s.url),
  ),
).size;
const actions = programs.reduce(
  (n, x) => n + x.webActions + (x.finance?.webActions ?? 0),
  0,
);
const repo = "https://github.com/gregm711/agent-lead-charity";
const icons = {
  vitamin: Sun,
  seasonal: ShieldCheck,
  nets: Moon,
  chicago: House,
  incentives: HeartPulse,
  ansh: Baby,
  water: Droplets,
  cash: Banknote,
  housing: Building2,
  fund: Layers,
};
export function Heading({ k, title, children }) {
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
function Icon({ x }) {
  const I =
    icons[x.id] ||
    {
      Health: HeartPulse,
      Animals: PawPrint,
      Water: Droplets,
      Housing: House,
      Education: GraduationCap,
      Environment: Leaf,
      Food: Utensils,
      Safety: ShieldCheck,
      Income: Banknote,
    }[x.category] ||
    Layers;
  return (
    <span className={"symbol " + x.id + " " + x.category}>
      <I size={23} strokeWidth={1.7} />
    </span>
  );
}
function Grade({ x, detailed = false }) {
  const score = x.checks.reduce((n, i) => n + i, 0);
  if (x.category === "Fund") return <span className="ungraded">Separate</span>;
  const band = gradeFor(score * 25);
  const label =
    band.letter + " · " + band.label + " evidence · " + score + " of 4 checks";
  return (
    <span
      className={detailed ? "grade detailed" : "grade"}
      style={gradeStyle(band)}
      role="img"
      aria-label={label}
      title={label}
    >
      <b>{band.letter}</b>
      {detailed && (
        <small>
          {band.label} evidence
          <br />
          {score} of 4 checks met
        </small>
      )}
      <span>
        {[1, 2, 3, 4].map((i) => (
          <i key={i} className={score >= i ? "pass" : ""} />
        ))}
      </span>
    </span>
  );
}
function List({ list }) {
  return (
    <div className="directory">
      <div className="drow dhead">
        <span>Organization &amp; program</span>
        <span>Location</span>
        <span>Key figure</span>
        <span>Evidence</span>
        <span />
      </div>
      {list.map((x) => (
        <a key={x.id} className="drow" href={"/reports/" + x.id}>
          <div className="person">
            <Icon x={x} />
            <div>
              <b>{x.name}</b>
              <small>{x.program}</small>
            </div>
          </div>
          <span className="location">{x.place}</span>
          <div className="price">
            <b>{x.metric}</b>
            <small>{x.unit}</small>
          </div>
          <Grade x={x} />
          <ChevronRight size={17} />
        </a>
      ))}
    </div>
  );
}
function Notice() {
  return (
    <p className="foot">
      Figures cover different places, periods and outcomes. Grades measure how
      much evidence we found for a specific program.{" "}
      <a href="#method" className="text">
        How we grade
      </a>
    </p>
  );
}
export function HomeResearch() {
  return (
    <>
      <div className="briefline">
        <a href="#latest">
          <span className="statusdot" /> <b>$10,000 simulation</b>
          <span>Held for better evidence</span>
          <ArrowRight size={16} />
        </a>
        <div>
          <a href="#research">
            <b>{programs.length}</b> programs
          </a>
          <a href="#activity">
            <b>{nSources}</b> sources
          </a>
          <a href="#record">
            <b>$0</b> given
          </a>
        </div>
      </div>
      <div className="doors">
        <a href="#live">
          <Wave />
          <div>
            <b>Watch the research</b>
            <small>Replay the agents’ work</small>
          </div>
          <ArrowRight />
        </a>
        <a href="#funding">
          <Landmark />
          <div>
            <b>Follow the money</b>
            <small>Funding and public claims</small>
          </div>
          <ArrowRight />
        </a>
        <a href="#discover">
          <Compass />
          <div>
            <b>Under the radar</b>
            <small>Explore the agents’ picks</small>
          </div>
          <ArrowRight />
        </a>
      </div>
      <div className="fieldLinks">
        <a href="/usaid" className="link text homeChart">
          <Network size={18} /> Explore the USAID funding tree{" "}
          <ArrowRight size={16} />
        </a>
        <a className="link text homeChart" href="#impact">
          <ChartScatter size={18} /> Compare impact and grant size{" "}
          <ArrowRight size={16} />
        </a>
      </div>
      <section className="homeResearch">
        <div className="sectiontop">
          <h2>Program reviews</h2>
          <a href="#research">
            View all {programs.length} <ArrowRight size={16} />
          </a>
        </div>
        <List
          list={["redcross", "stjude", "unicef", "ansh", "habitat"].map((k) =>
            programs.find((x) => x.id === k),
          )}
        />
        <Notice />
      </section>
      <div className="more">
        <div>
          <h2>What could change the decision?</h2>
          <p>Which program would reach people who would otherwise miss out?</p>
          <a className="challengeLink" href="#challenge">
            <SlidersHorizontal size={16} />
            Test a cost estimate
          </a>
        </div>
        <a className="primary" href="#latest">
          Read the decision <ArrowRight size={16} />
        </a>
      </div>
    </>
  );
}
export function Library({ discover = false }) {
  const [cat, set] = useState("All"),
    [q, search] = useState(""),
    [grade, rank] = useState("All");
  const pool = programs.filter((x) => !discover || x.overlooked);
  const categories = ["All", ...new Set(pool.map((x) => x.category).sort())];
  const list = findPrograms(
    pool.filter(
      (x) =>
        (cat === "All" || x.category === cat) &&
        (grade === "All" ||
          (x.category !== "Fund" &&
            x.checks.reduce((a, b) => a + b, 0) === Number(grade))),
    ),
    q,
  );
  return (
    <>
      <Heading
        k="Open research · Dec 26, 2026"
        title={discover ? "Under the radar" : "Program reviews"}
      >
        {discover
          ? "We asked Civilization to find less obvious candidates in eight areas. These are research leads. Each agent explains its choice, the case against it and what it still needs to know. Visibility is a judgment here, not a measured ranking."
          : "Explore " +
            programs.length +
            " programs and funding options. Each grade covers the evidence for one intervention. It does not rate the entire organization."}
      </Heading>
      <div className="indexLinks">
        <a className="link text" href="/usaid">
          <Network size={16} /> USAID funding tree
        </a>
        <a href="#impact" className="link text">
          <ChartScatter size={16} /> Impact chart
        </a>
        <a href={discover ? "#research" : "#discover"} className="link text">
          <Compass size={16} />
          {discover ? "All programs" : "Under the radar"}
        </a>
        <a className="link text" href="#funding">
          <Landmark size={16} />
          Compare financial reports
        </a>
        <a className="link text" href="#method">
          How grades work <ArrowRight size={15} />
        </a>
      </div>
      <div className="tools">
        <div className="tabs">
          {categories.map((k) => (
            <button
              key={k}
              className={k === cat ? "selected" : ""}
              aria-pressed={k === cat}
              onClick={() => set(k)}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="searchLine">
          <Lookup query={q} change={search} pool={list} />
          <select
            aria-label="Evidence grade"
            value={grade}
            onChange={(e) => rank(e.target.value)}
          >
            <option value="All">All grades</option>
            {[4, 3, 2, 1, 0]
              .filter((v) => scoreCount(v))
              .map((v) => (
                <option key={v} value={v}>
                  {gradeFor(v * 25).letter} · {v}/4
                </option>
              ))}
          </select>
        </div>
      </div>
      <div className="between">
        <small aria-live="polite">
          {list.length} of {pool.length} reviews
        </small>
        <a className="link text" href="#side">
          <Scale size={16} /> Compare two
        </a>
      </div>
      {list.length ? (
        discover ? (
          <div className="discoveries">
            {list.map((x) => (
              <article key={x.id}>
                <div className="between">
                  <Icon x={x} />
                  <Grade x={x} />
                </div>
                <h2>
                  <a href={"#" + x.id}>{x.name}</a>
                </h2>
                <small>
                  {x.program} · {x.place}
                </small>
                <p>{cite(x.overlooked, x.sources)}</p>
                <a className="link text" href={"#" + x.id}>
                  Inspect the evidence <ArrowRight size={16} />
                </a>
              </article>
            ))}
          </div>
        ) : (
          <List list={list} />
        )
      ) : (
        <div className="card">
          {q.trim() && findPrograms([agency], q).length ? (
            <a href="/usaid" className="link text">
              USAID · Open the funding tree <ArrowRight size={16} />
            </a>
          ) : (
            <h3>No matching reviews</h3>
          )}
          <p>
            Try a different search or{" "}
            <a className="text" href="#submit">
              submit a program
            </a>
            .
          </p>
          <button
            className="link text"
            onClick={() => {
              set("All");
              rank("All");
              search("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      <Notice />
      <div className="between">
        <a href="/reviews.json" download className="link">
          <ArrowDown size={15} />
          Download all reviews
        </a>
        <a href="#submit" className="link text">
          Submit a program <ArrowRight size={16} />
        </a>
      </div>
    </>
  );
}
function Checks({ x }) {
  return (
    <div className="checks">
      {book.rubric.map((k, i) => (
        <div key={k} className={x.checks[i] ? "yes" : ""}>
          {x.checks[i] ? <Check size={16} /> : <Minus size={16} />}{" "}
          <span>
            {k}
            {x.reasons && <small>{cite(x.reasons[i], x.sources)}</small>}
          </span>
          <small>{x.checks[i] ? "Supported" : "Open"}</small>
        </div>
      ))}
    </div>
  );
}
export function Profile({ x }) {
  const i = programs.indexOf(x);
  const next = programs[(i + 1) % programs.length];
  const previous = programs[(i + programs.length - 1) % programs.length];
  return (
    <article>
      <div className="reviewNav">
        <a className="link" href="#research">
          <ArrowLeft size={16} />
          Program reviews
        </a>
        <div>
          <a
            aria-label={"Previous review, " + previous.name}
            href={"#" + previous.id}
            title={previous.name}
          >
            <ArrowLeft size={16} />
          </a>
          <span>
            {i + 1} / {programs.length}
          </span>
          <a
            aria-label={"Next review, " + next.name}
            href={"#" + next.id}
            title={next.name}
          >
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
      <Heading k={x.category + " · " + x.place} title={x.name}>
        {x.program}
      </Heading>
      <Share x={x} />
      <Changes x={x} />
      <section className="card prose">
        <div className="person">
          <Icon x={x} />
          <div className="grow">
            <b>{x.metric}</b>
            <small>{x.unit}</small>
          </div>
          <Grade x={x} detailed />
        </div>
        <small className="period">{x.period}</small>
        {x.verdict && (
          <div className="callout">
            <b>Agent assessment</b>
            <p>{cite(x.verdict, x.sources)}</p>
          </div>
        )}
        {x.overlooked && (
          <>
            <h3>Why this stood out</h3>
            <p>{cite(x.overlooked, x.sources)}</p>
          </>
        )}
        {x.finance && (
          <a className="link text jump" href={"#" + x.id + "/accounts"}>
            Financial report and claim check <ArrowRight size={16} />
          </a>
        )}
        <p>{cite(x.claim, x.sources)}</p>
        <h3>What the estimate covers</h3>
        <p>{cite(x.evidence, x.sources)}</p>
        {x.comparison && (
          <>
            <h3>What changed for recipients?</h3>
            <p>{cite(x.comparison, x.sources)}</p>
          </>
        )}
        <h3>The strongest objection</h3>
        <p>{cite(x.risk, x.sources)}</p>
        <h3>Can another $10,000 help?</h3>
        <p>{cite(x.gap, x.sources)}</p>
        <div className="callout">
          <b>Our question for {x.name}</b>
          <p>{x.question}</p>
          <a className="link text" href={"#submit/" + x.id}>
            Provide evidence <ArrowRight size={16} />
          </a>
        </div>
        <h3>Evidence checks</h3>
        <Checks x={x} />
        <a className="link text" href="#method">
          See the grading method <ArrowRight size={16} />
        </a>
        <div className="sources">
          <h3>Sources</h3>
          {x.sources.map((s, i) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
              <span>
                [{i + 1}] {s.title}
              </span>{" "}
              <ArrowUpRight size={15} />
            </a>
          ))}
          <small>
            AI-assisted program review · Dec 26, 2026 · {x.webActions} web
            actions including repeated visits. Figures can change. Some source
            websites require a browser check.
          </small>
        </div>
      </section>
      {x.finance && <Account f={x.finance} />}
      <div className="between">
        <a className="link" href={"#side/" + x.id}>
          Compare with another <Scale size={16} />
        </a>
        <a className="link text" href={"#" + next.id}>
          Next · {next.name} <ArrowRight size={16} />
        </a>
      </div>
    </article>
  );
}
const average = { vitamin: 3500, seasonal: 4000, incentives: 4500, nets: 5500 };
function CommonBasis({ both }) {
  if (both.every((x) => average[x.id]))
    return (
      <div className="callout basis">
        <b>Same evaluator, outcome and period</b>
        <p>
          GiveWell’s modeled average cost per life saved across grants directed
          in 2022–24. Lower means a lower modeled cost. These historical
          averages differ from the individual grants below.
        </p>
        {both.map((x) => (
          <div className="costBar" key={x.id}>
            <div>
              {x.name}
              <b>${average[x.id].toLocaleString("en-US")}</b>
            </div>
            <div>
              <span
                style={{
                  width: average[x.id] / 55 + "%",
                  background:
                    average[x.id] ===
                    Math.min(...both.map((p) => average[p.id]))
                      ? "var(--blue)"
                      : "#9daadf",
                }}
              />
            </div>
          </div>
        ))}
        <a
          className="link text"
          href="https://www.givewell.org/charities/top-charities"
          rel="noreferrer"
          target="_blank"
        >
          Source and assumptions <ArrowUpRight size={15} />
        </a>
      </div>
    );
  if (both.every((x) => ["ansh", "prevention"].includes(x.id)))
    return (
      <div className="callout">
        <b>Too close to rank</b>
        <p>
          Both estimates model newborn deaths averted in India. A $5 difference
          is tiny next to the uncertainty in mortality assumptions, the quality
          of existing care and how many hospitals could use a new gift.
        </p>
      </div>
    );
  if (both.every((x) => x.finance?.government != null))
    return (
      <div className="callout basis">
        <b>Same filing definition · grants as a share of revenue</b>
        {both.map(({ name, finance: f, id }) => (
          <div className="costBar" key={id}>
            <div>
              {name} · {f.year}
              <b>{ratio(f.government, f.revenue)}</b>
            </div>
            <div>
              <span
                style={{
                  width: (100 * f.government) / f.revenue + "%",
                  background: "var(--blue)",
                }}
              />
            </div>
          </div>
        ))}
        <p>
          Both ratios use Form 990 Part VIII line 1e divided by line 12. Check
          the fiscal periods and entities. These figures describe funding mix.
          They do not rank results or include all government contracts.
        </p>
      </div>
    );
  return (
    <div className="callout">
      {both.every((x) => x.unit.includes("death averted"))
        ? "Both figures model mortality. The populations, periods and assumptions differ. No current funding gap has been verified."
        : "These measures use different units or lack a comparable estimate. We leave them unranked."}
    </div>
  );
}
export function Side({ id }) {
  const [a, first] = useState(reviewFor(id) || reviewFor("vitamin"));
  const [b, second] = useState(
    reviewFor(
      {
        ansh: "prevention",
        prevention: "ansh",
        seasonal: "nets",
        redcross: "ymca",
        irc: "care",
        chicago: "evictions",
        watercharity: "worldvision",
        care: "irc",
        stjude: "cancer",
        vitamin: "seasonal",
      }[a.id],
    ) ||
      programs.find((p) => p.id !== a.id && p.category === a.category) ||
      programs[0],
  );
  const both = [a, b];
  return (
    <>
      <a href="#research" className="link">
        <ArrowLeft size={16} /> Program reviews
      </a>
      <Heading k="Compare" title="Side by side">
        Read the unit and period before comparing estimates. A lower cost only
        matters if the outcomes are comparable.
      </Heading>
      <div className="chips pairNav">
        {[
          ["Global health", "vitamin", "seasonal"],
          ["Newborn care", "ansh", "prevention"],
          ["Housing", "chicago", "evictions"],
          ["Government funding", "irc", "care"],
          ["Water access", "worldvision", "watercharity"],
        ].map(([label, left, right]) => (
          <button
            key={label}
            aria-pressed={left === a.id && right === b.id}
            onClick={() => {
              first(reviewFor(left));
              second(reviewFor(right));
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="duo">
        {both.map((x, i) => (
          <label key={i}>
            Program {i + 1}
            <select
              value={x.id}
              onChange={(e) =>
                (i ? second : first)(
                  programs.find((p) => p.id === e.target.value),
                )
              }
            >
              {programs.map((p) => (
                <option
                  disabled={both[1 - i].id === p.id}
                  key={p.id}
                  value={p.id}
                >
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <CommonBasis both={both} />
      <div className="card comparison">
        {[
          "Program figure",
          "Evidence",
          "Why it matters",
          "Agent assessment",
          "Funding need",
          "Main risk",
          "Next question",
          "Reporting entity",
          "Government grants / revenue · 990",
          "Program share of expenses",
          "Full review",
        ].map((title, j) => (
          <div className="block" key={j}>
            <small>{title}</small>
            <div className="duo">
              {both.map((x) => (
                <div key={x.id}>
                  {
                    [
                      <>
                        <b>{x.metric}</b>
                        <small>
                          {x.unit} · {x.period}
                        </small>
                      </>,
                      <Grade x={x} />,
                      cite(x.claim, x.sources),
                      cite(x.verdict || x.evidence, x.sources),
                      cite(x.gap, x.sources),
                      cite(x.risk, x.sources),
                      x.question,
                      x.finance
                        ? x.finance.entity + " · " + x.finance.year
                        : "Not reviewed",
                      ratio(x.finance?.government, x.finance?.revenue),
                      ratio(x.finance?.program, x.finance?.expenses),
                      <a href={"#" + x.id} className="link text">
                        {x.name} <ArrowRight size={15} />
                      </a>,
                    ][j]
                  }
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
export function Method() {
  const notes = [
    "Is there a documented implementation, transfer or allocation with a place, amount or time period?",
    "Has someone outside the provider assessed this intervention? A funder can count here and may still have an interest in the finding.",
    "Is there a cost for a health, welfare or environmental outcome? Purchasing an asset or making a transfer alone does not qualify.",
    "Is there a dated, still-unfunded opportunity with a specific use and commitments from other donors accounted for?",
  ];
  return (
    <article>
      <Heading k="Open method · Version 1" title="What a grade means">
        The grade shows how much of a funding case we can document. It says
        nothing about an organization’s integrity.
      </Heading>
      <section className="card prose">
        <h2>Four checks, one point each</h2>
        {book.rubric.map((x, i) => (
          <section key={x}>
            <h3>
              {i + 1}. {x}
            </h3>
            <p>{notes[i]}</p>
          </section>
        ))}
        <div className="callout">
          <div className="methodGrades">
            {bands.toReversed().map((band, index) => (
              <div key={band.letter} style={gradeStyle(band)}>
                <b>{band.letter}</b> {band.label}{" "}
                <small>{4 - index} of 4</small>
              </div>
            ))}
          </div>
          <p>
            Missing evidence earns no point. F means a review found no checks
            met. Unreviewed work stays unscored. A pooled fund delegates
            decisions across interventions, so we show its checks separately
            without a letter grade. We never score a charity’s worth.
          </p>
        </div>
        <h3>What can $10,000 change?</h3>
        <p>
          We ask what would happen without the gift. If another donor already
          covered the need, a strong historical estimate alone cannot justify
          the same allocation today. We compare like outcomes and show the
          underlying units for everything else.
        </p>
        <h3>Reading the result</h3>
        <p>
          Across {graded.length} graded interventions, {scoreCount(4)} met all
          four checks, {scoreCount(3)} met three, {scoreCount(2)} met two and{" "}
          {scoreCount(1)} met one. The most common missing evidence was a
          specific use for additional money after other donors’ commitments. An
          open question does not prove a program is fully funded.
        </p>
        <h3>How this batch was made</h3>
        <p>
          We began with ten reviews. For the next 32, we selected widely
          recognized US charities and international NGOs across causes. These
          are examples, not a complete list or a measured popularity ranking. We
          specified one intervention per name and Civilization researched six at
          a time. Separate AI reviewers checked key numbers and sources. The
          site also shows a second investigation into each reporting entity, and
          a search for less familiar organizations in eight areas. These
          sessions share a model family and may repeat a source or mistake. The
          separate $10,000 simulation predates this survey.
        </p>
        <h3>Can I compare scores?</h3>
        <p>
          Yes for evidence coverage. A D can mean that the only study we located
          tested a related program elsewhere. A C can include an external
          assessment without a control group. Neither letter establishes
          causality or distinguishes harm from benefit. Compare cost per outcome
          only when scope, population, time horizon and counterfactual match.
          Financial ratios are separate from the grade.
        </p>
        <a href="#live" className="link text">
          See the research process <ArrowRight size={15} />
        </a>
        <h3>What remains private?</h3>
        <p>
          We publish our assessments, source links, open questions and decision
          history. Contact information, unreviewed submissions, private
          correspondence, credentials and raw model sessions stay off the site.
          No organization can buy a grade.{" "}
          <a href="#submit" className="text">
            Submit evidence
          </a>{" "}
          to challenge a finding.
        </p>
        <div className="sources">
          <a href="/reviews.json" download>
            Reviews and checks · JSON <ArrowDown size={15} />
          </a>
          <a href={repo + "/tree/main/research"}>
            Research instructions and code <ArrowUpRight size={15} />
          </a>
          <a href="#charter">
            Read the charter <ArrowRight size={15} />
          </a>
        </div>
      </section>
    </article>
  );
}
export function Latest() {
  return (
    <article>
      <Heading k="Dec 26, 2026 · Simulation" title="Why we held $10,000">
        The agents found credible programs. The missing piece was what another
        gift would pay for after existing commitments.
      </Heading>
      <section className="card prose">
        <div className="stats">
          <div>
            <small>Scenario</small>
            <h2>$10,000</h2>
          </div>
          <div>
            <small>Proposed</small>
            <h2>$0</h2>
          </div>
          <div>
            <small>Paid</small>
            <h2>$0</h2>
          </div>
        </div>
        <h3>How the decision changed</h3>
        <p>
          The early comparison favored{" "}
          <a href="#vitamin" className="text">
            vitamin A
          </a>{" "}
          on historical costs. Once allowed to search outside the catalog, the
          model found{" "}
          <a href="#incentives" className="text">
            New Incentives
          </a>{" "}
          and an expansion target that might overlap with an existing
          commitment.
        </p>
        <h3>Three investigations in parallel</h3>
        <div className="branches">
          {[
            ["Existing programs", "seasonal"],
            ["Pooled funds", "fund"],
            ["Other options", "ansh"],
          ].map(([k, id]) => (
            <a key={k} href={"#" + id}>
              {k}
              <ArrowUpRight size={15} />
            </a>
          ))}
        </div>
        <p>
          Civilization chose three lines of inquiry. After comparing the
          results, it favored the{" "}
          <a href="#fund" className="text">
            Top Charities Fund
          </a>{" "}
          for flexibility.{" "}
          <a href="#ansh" className="text">
            Ansh
          </a>{" "}
          was the strongest direct alternative. The worker used five Codex calls
          and 56 web actions. The reviews in the directory are a subsequent,
          separate exercise.
        </p>
        <h3>The strongest case for giving now</h3>
        <p>
          A pooled fund can move money to emerging needs without waiting for a
          public campaign budget. Waiting could miss a deadline. We found no
          specific deadline that would establish a loss from a short delay.
        </p>
        <div className="callout">
          <b>Proposed review · Jan 9, 2027</b>
          <p>
            Can the fund document additional 2027 capacity? Would a hospital
            otherwise lose newborn care staff? A dated answer could change the
            decision.
          </p>
        </div>
        <p>
          The model could recommend a gift outside the catalog. It chose to
          wait. Separately, the system could only authorize proposals for
          verified openings, and none were configured. Any real gift requires
          owner approval.
        </p>
        <div className="sources">
          <a href="#decision">
            Original $1,000 example and sensitivity test{" "}
            <ArrowRight size={15} />
          </a>
          <a href="#record">
            Financial record <ArrowRight size={15} />
          </a>
        </div>
      </section>
    </article>
  );
}
export function Activity() {
  return (
    <article>
      <Heading k="Public record · Dec 26, 2026" title="Research log">
        These are completed experiments. Updates appear here after review.
      </Heading>
      <section className="card prose">
        {[
          [
            programs.length + " program reviews and funding options",
            actions +
              " recorded web actions in the published research, including repeat searches. Inspect " +
              nSources +
              " distinct links, study limitations and unresolved questions.",
            "research",
          ],
          [
            "Inside Civilization",
            "Follow a recorded survey from its first six investigations through the last returned draft.",
            "live",
          ],
          [
            "Under the radar",
            "The agents searched for overlooked alternatives in eight areas. Read the case and counterargument for each.",
            "discover",
          ],
          [
            "$10,000 · Three parallel investigations",
            "The planner chose its own branches. The final assessment favored a pooled fund for further review and proposed holding the full amount.",
            "latest",
          ],
          [
            "$10,000 · Open discovery",
            "One Codex call and 27 web actions surfaced New Incentives and a pooled fund. The earlier catalog checker would have rejected both.",
            "incentives",
          ],
          [
            "$10,000 · Fixed evidence",
            "Codex and Claude independently favored vitamin A for further investigation. Their packet allowed no positive grants, so holding was forced.",
            "vitamin",
          ],
          [
            "$1,000 · Scripted baseline",
            "Four scripted calls compared historical evidence. Test the assumption that changes the result.",
            "decision",
          ],
        ].map(([h, p, id]) => (
          <a className="event" href={"#" + id} key={h}>
            <b>
              {h} <ArrowRight size={16} />
            </b>
            <p>{p}</p>
          </a>
        ))}
      </section>
      <section className="card prose">
        <h2>Would Civilization do this unprompted?</h2>
        <p>
          We ran a separate experiment without a list of charities or required
          research steps. We asked which well-known and overlooked organizations
          deliver results, and how a donor could compare them fairly.
        </p>
        <h3>First answer · one model call</h3>
        <p>
          With 20 calls available, the agent chose to answer alone. It recorded
          21 web actions and drew useful comparisons in global health. It left
          12 familiar organizations ungraded, with little investigation of their
          public funding. Our first check accepted any nonempty answer.
        </p>
        <h3>What the reviewer caught</h3>
        <p>
          We replayed that same proposal and asked a fresh session whether it
          answered the question. It rejected the gaps. The next attempt recorded
          40 more web actions. The second review flagged an inconsistent grade
          and the narrow scope of the government-funded examples. More searching
          alone did not resolve those problems.
        </p>
        <h3>Final outcome · rejected</h3>
        <p>
          The investigator again worked alone. Another 34 web actions brought
          its total to 95, plus ten by the checking sessions. The third review
          still found missing public funding amounts and overlooked studies. For
          example, the draft relied on a 2005 cohort for Doctors Without
          Borders. Our{" "}
          <a href="#msf" className="text">
            published program review
          </a>{" "}
          examines the later randomized trial involving 2,399 children and
          explains what that comparison can establish.
        </p>
        <p>
          We stopped after three assessments. The proposal stayed private. This
          single test shows that a broad goal and spare capacity did not
          reliably produce thorough research. It does not establish whether more
          agents would solve that problem.
        </p>
        <p>
          This test is separate from the published directory. The directory used
          assigned cases, independently checked by other AI sessions. We keep
          review of new proposals separate from permission to publish or give
          money.
        </p>
        <a
          className="link text jump"
          href={repo + "/blob/main/research/inquiry.py"}
        >
          Read the objective and experiment <ArrowUpRight size={16} />
        </a>
      </section>
      <section className="card prose">
        <h2>When the cheapest option costs more</h2>
        <p>
          We also tested a fictional $10,000 allocation where two programs
          shared a $7,200 limit. Giving Orchard its full $4,000 left too little
          for River’s $4,000 minimum. The model chose a different split.
        </p>
        {[
          ["Cheapest first", [4000, 0, 6000]],
          ["Model and exact calculation", [2000, 4000, 4000]],
        ].map(([label, split]) => (
          <div className="allocation" key={label}>
            <b>{label}</b>
            <div aria-hidden="true">
              {split.map((v, i) => (
                <span key={i} style={{ width: v / 100 + "%" }} />
              ))}
            </div>
            <small>
              {split
                .map(
                  (v, i) =>
                    ["Orchard", "River", "Hills"][i] +
                    " $" +
                    v.toLocaleString("en-US"),
                )
                .join(" · ")}
            </small>
          </div>
        ))}
        <p>
          We assumed one outcome cost $3,500 at Orchard, $4,000 at River and
          $5,500 at Hills. Dividing each gift by its cost and adding the results
          gives 2.234 versus 2.299 expected outcomes. An exhaustive calculation
          matched the model. The 2.91% gain applies only to this fictional
          example.
        </p>
      </section>
      <div className="between">
        <a className="link text" href="#record">
          Financial record <ArrowRight size={16} />
        </a>
        <a className="link" href="#method">
          Evaluation method <ArrowRight size={16} />
        </a>
      </div>
    </article>
  );
}
export function Submit({ id }) {
  const item = programs.find((x) => x.id === id);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [receipt, done] = useState("");
  async function send(e) {
    e.preventDefault();
    if (busy) return;
    const draft = Object.fromEntries(new FormData(e.currentTarget));
    draft.confirm = draft.confirm === "on";
    setBusy(true);
    setError("");
    try {
      validate(draft);
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(draft),
      });
      const result = await res.json();
      if (!res.ok || !result.receipt)
        throw Error(result.error || "Please retry later.");
      done(result.receipt);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(
        err instanceof TypeError || err instanceof SyntaxError
          ? "Could not connect. Please retry."
          : err.message,
      );
    } finally {
      setBusy(false);
    }
  }
  if (receipt)
    return (
      <article>
        <Heading k="Submission received" title="Thank you for the evidence.">
          Your entry is in the private review queue. Keep this receipt for your
          records.
        </Heading>
        <div className="card prose">
          <CheckCircle2 color="#297155" />
          <p className="receipt">{receipt}</p>
          <p>
            A reviewer screens entries before research or publication. A
            submission does not guarantee a review or funding.
          </p>
          <a className="link text" href="#research">
            Browse programs <ArrowRight size={16} />
          </a>
        </div>
      </article>
    );
  return (
    <article>
      <Heading
        k="Open submissions"
        title={item ? "Update a review" : "Submit a program"}
      >
        Share public evidence about a program. To correct a review,{" "}
        <a className="text" href="#research">
          open its report
        </a>{" "}
        and select “Suggest a correction”. There is no fee, and we make no
        promise of funding.
      </Heading>
      <a className="link text" href="#question">
        Ask the swarm a research question <ArrowRight size={16} />
      </a>
      <form className="card intake" onSubmit={send}>
        {item && (
          <div className="callout">
            <b>Our open question</b>
            <p>{item.question}</p>
          </div>
        )}
        {fields.map(([key, label, max, min, type, placeholder]) => (
          <div className="field" key={key}>
            <label htmlFor={key}>{label}</label>
            {type === "textarea" ? (
              <textarea
                id={key}
                name={key}
                minLength={min}
                maxLength={max}
                placeholder={placeholder}
                required
              />
            ) : (
              <input
                id={key}
                name={key}
                type={type}
                placeholder={placeholder}
                required={!!min}
                minLength={min}
                maxLength={max}
                defaultValue={
                  item?.[
                    {
                      organization: "name",
                      program: "program",
                      place: "place",
                    }[key]
                  ] || ""
                }
              />
            )}
          </div>
        ))}
        <input name="fax" tabIndex="-1" autoComplete="off" hidden />
        <div className="privacy">
          <LockKeyhole size={16} />
          Contact emails stay private. We may use yours for follow-up.
        </div>
        <label className="switch">
          <input type="checkbox" name="confirm" required />I can share this
          material. It contains no personal or beneficiary details outside the
          contact field. I understand that screened program information may be
          evaluated by AI and published.
        </label>
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy ? "Submitting…" : "Submit for review"} <ArrowRight size={17} />
        </button>
      </form>
    </article>
  );
}
export function reviewFor(page) {
  return programs.find((x) => x.id === page);
}
