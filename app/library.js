"use client";
import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ArrowDown,
  Check,
  ChevronRight,
  Minus,
  Search,
  SlidersHorizontal,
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
import book from "../public/reviews.json";
import { fields, validate } from "./intake.mjs";
const programs = book.programs;
const nSources = new Set(programs.flatMap((x) => x.sources.map((s) => s.url)))
  .size;
const actions = programs.reduce((n, x) => n + x.webActions, 0);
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
  const I = icons[x.id] || Layers;
  return (
    <span className={"symbol " + x.id}>
      <I size={23} strokeWidth={1.7} />
    </span>
  );
}
function Grade({ x }) {
  const score = x.checks.reduce((n, i) => n + i, 0);
  if (x.category === "Fund") return <span className="ungraded">Separate</span>;
  return (
    <span className={"grade g" + score} aria-label={score + " of 4 checks"}>
      <b>{["–", "D", "C", "B", "A"][score]}</b>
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
        <span>Cost estimate</span>
        <span>Evidence</span>
        <span />
      </div>
      {list.map((x) => (
        <a key={x.id} className="drow" href={"#" + x.id}>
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
      Each estimate applies to the place and period in its review. The grades
      measure evidence coverage.{" "}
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
      <section className="homeResearch">
        <div className="sectiontop">
          <h2>Program reviews</h2>
          <a href="#research">
            View all {programs.length} <ArrowRight size={16} />
          </a>
        </div>
        <List
          list={["ansh", "seasonal", "chicago", "water", "cash"].map((k) =>
            programs.find((x) => x.id === k),
          )}
        />
        <Notice />
      </section>
      <div className="more">
        <div>
          <h2>What could change the decision?</h2>
          <p>
            Ten public reviews. One open question. Which program would reach
            people who would otherwise miss out?
          </p>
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
export function Library() {
  const [cat, set] = useState("All"),
    [q, search] = useState("");
  const list = programs.filter(
    (x) =>
      (cat === "All" || x.category === cat) &&
      [x.name, x.program, x.place, x.claim, x.unit, x.category]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <Heading k="Open research · Dec 26, 2026" title="Program reviews">
        Explore {programs.length} programs and funding options. Open a review to
        see what the estimate covers, read the objection or submit better
        evidence.
      </Heading>
      <div className="tools">
        <div className="tabs">
          {["All", "Health", "Housing", "Income", "Fund"].map((k) => (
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
        <label className="search">
          <Search size={17} />
          <input
            placeholder="Program or place"
            aria-label="Search programs"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      <div className="between">
        <small aria-live="polite">
          {list.length} of {programs.length} reviews
        </small>
        <a className="link text" href="#side">
          <Scale size={16} /> Compare two
        </a>
      </div>
      {list.length ? (
        <List list={list} />
      ) : (
        <div className="card">
          <h3>No matching reviews</h3>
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
          {x.checks[i] ? <Check size={16} /> : <Minus size={16} />} {k}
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
      <section className="card prose">
        <div className="person">
          <Icon x={x} />
          <div className="grow">
            <b>{x.metric}</b>
            <small>{x.unit}</small>
          </div>
          <Grade x={x} />
        </div>
        <small className="period">{x.period}</small>
        <p>{x.claim}</p>
        <h3>What the estimate covers</h3>
        <p>{x.evidence}</p>
        <h3>The strongest objection</h3>
        <p>{x.risk}</p>
        <h3>Can another $10,000 help?</h3>
        <p>{x.gap}</p>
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
          {x.sources.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
              {s.title} <ArrowUpRight size={15} />
            </a>
          ))}
          <small>
            AI-assisted review · Dec 26, 2026 · {x.webActions} web actions
            including repeated visits. Figures can change.
          </small>
        </div>
      </section>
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
export function Side({ id }) {
  const [a, first] = useState(programs.find((x) => x.id === id) || programs[0]);
  const [b, second] = useState(
    a.id === "seasonal"
      ? programs[0]
      : programs.find((x) => x.id === "seasonal"),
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
      <div className="callout">
        {both.every((x) => x.unit.includes("death averted"))
          ? "Both figures model mortality. They cover different populations, time periods and assumptions. No current funding gap has been verified."
          : "These measures use different units or lack a comparable estimate. We leave them unranked."}
      </div>
      <div className="card comparison">
        {[
          "Estimate",
          "Evidence",
          "Why it matters",
          "Funding need",
          "Main risk",
          "Next question",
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
                      x.claim,
                      x.gap,
                      x.risk,
                      x.question,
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
    "Is there a cost for a health or welfare outcome? Purchasing an asset or making a transfer alone does not qualify.",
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
          <b>A = 4 · B = 3 · C = 2 · D = 1 · Ungraded = 0</b>
          <p>
            Missing evidence earns no point. A pooled fund delegates decisions
            across interventions, so we show its checks separately without a
            letter grade. We never score a charity’s worth.
          </p>
        </div>
        <h3>What can $10,000 change?</h3>
        <p>
          We ask what would happen without the gift. If another donor already
          covered the need, a strong historical estimate alone cannot justify
          the same allocation today. We compare like outcomes and show the
          underlying units for everything else.
        </p>
        <h3>How this batch was made</h3>
        <p>
          We selected ten cases, including options previously found by
          Civilization. A separate Codex session reviewed each case with up to
          four sessions working at once. We checked the key figures, edited the
          summaries and applied the rubric. These reviews share a model and
          often a source. Disagreement and gaps stay visible.
        </p>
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
          <a href={repo + "/blob/main/research/survey.py"}>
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
            "10 program reviews",
            "Ten separate reviews used " +
              actions +
              " web actions, with four running at once. Explore " +
              nSources +
              " distinct source links and the unanswered questions.",
            "research",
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
        Share public evidence about a program or correct an existing review.
        There is no fee, and we make no promise of funding.
      </Heading>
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
