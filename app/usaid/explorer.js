"use client";
import { useState, useEffect, useMemo } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Search,
  Check,
  Minus,
  Download,
  X,
} from "lucide-react";
import FundingFlow from "./flow";
import { sharedPartners } from "./routes.mjs";
import { bands, gradeFor, gradeStyle } from "../grades.mjs";
import { findPrograms } from "../search.mjs";
import { cite } from "../reports";
import { Changes } from "../feedback";
import { CopyLink } from "../share";
import { origin } from "../card.mjs";
import {
  awardURL,
  subURL,
  dollars,
  label,
  percentage,
  points,
  rollup,
  rubric,
} from "../usaid.mjs";
const num = (n) => n.toLocaleString("en-US");
const themes = {
  mandate: "What did USAID do?",
  outcomes: "What changed for people?",
  controls: "What went wrong?",
  value: "Was USAID itself essential?",
};
const agencyRoute = origin + "/usaid";
const reference = (a) =>
  agencyRoute + "?award=" + encodeURIComponent(a.awardId);
function Dispute({ id }) {
  return (
    <>
      <a className="text link" href={"/#correct/" + id}>
        Suggest a correction <ArrowRight size={14} />
      </a>
      <Changes x={{ id }} />
    </>
  );
}
function Proof({ r }) {
  return (
    <section className="proof">
      <p>{cite(r.finding, r.sources)}</p>
      <p>
        <strong>Limits</strong> · {cite(r.limit, r.sources)}
      </p>
      {r.reasons?.map((t, i) => (
        <div key={i} className="proofCheck">
          {r.checks[i] ? (
            <Check size={16} />
          ) : (
            <Minus size={16} className="openCheck" />
          )}
          <p>
            <strong>
              {rubric[i]} · {r.checks[i] ? "+25" : "Open"}
            </strong>{" "}
            {cite(t, r.sources)}
          </p>
        </div>
      ))}
      <details>
        <summary>
          Sources ({r.sources.length}) · {r.webActions} web actions
        </summary>
        {r.sources.map(({ url, title }, i) => (
          <a key={i} target="_blank" rel="noreferrer" href={url}>
            [{i + 1}] {title} ↗
          </a>
        ))}
      </details>
    </section>
  );
}
function Branch({ header, children, initial = false, level = "" }) {
  const [open, set] = useState(initial);
  return (
    <div className={"branch " + level}>
      <button className="bRow" aria-expanded={open} onClick={() => set(!open)}>
        <ChevronRight size={18} />
        {header}
      </button>
      {open && <div className="limb">{children}</div>}
    </div>
  );
}
function Score({ value }) {
  const band = gradeFor(value);
  if (!band) return <span className="bScore emptyScore">Unscored</span>;
  const score = Number(value.toFixed(1));
  return (
    <span
      className="bScore"
      style={gradeStyle(band)}
      aria-label={
        band.letter + " · " + band.label + " evidence · " + score + "/100"
      }
      role="img"
    >
      <b>{band.letter}</b>
      <span>
        {band.label}
        <small>{score}/100</small>
      </span>
    </span>
  );
}
function EvidenceCard({ summary, weight, pick }) {
  const score = summary[weight];
  const band = gradeFor(score);
  if (!band)
    return <section className="uScore">Unscored · No reviewed awards</section>;
  return (
    <section
      className="uScore"
      style={gradeStyle(band)}
      aria-label="Sample evidence grade"
    >
      <div className="uGrade" aria-live="polite">
        <div className="uDial" style={{ "--score": score + "%" }}>
          <span>
            <strong>{band.letter}</strong>
            <span>
              <b>{score.toFixed(1)}</b> / 100
            </span>
          </span>
        </div>
        <div>
          <h3>{band.label} evidence</h3>
          <p>
            {summary.count} positive awards · {dollars(summary.covered)}
          </p>
          <p>
            <b>{(score / 25).toFixed(1)} of 4</b> checks met on average
          </p>
          <select
            aria-label="Aggregate score weighting"
            value={weight}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="weighted">Weighted by dollars</option>
            <option value="equal">Equal per award</option>
          </select>
        </div>
      </div>
      <div className="uScale" aria-label="Evidence grade thresholds">
        {bands.map((item) => (
          <span
            key={item.letter}
            style={gradeStyle(item)}
            aria-current={band === item ? "true" : undefined}
            title={item.label + " evidence"}
          >
            <b>{item.letter}</b> {item.min}+
          </span>
        ))}
      </div>
      <div className="uChecks">
        <div className="uCheckHead">
          <b>Awards meeting each check</b>
        </div>
        {rubric.map((t, i) => (
          <div key={t} className="uCheck">
            <span>{t}</span>
            <span aria-hidden="true">
              <i
                style={{ width: percentage(summary.checks[i], summary.count) }}
              />
            </span>
            <b>
              {summary.checks[i]} / {summary.count}
            </b>
          </div>
        ))}
      </div>
    </section>
  );
}
function Batch({ list, render, step = 12 }) {
  const [count, setCount] = useState(step);
  return (
    <>
      {list.slice(0, count).map(render)}
      {list.length > count && (
        <button
          className="bMore"
          onClick={() => setCount((current) => current + step)}
        >
          Show {Math.min(step, list.length - count)} more ·{" "}
          {num(list.length - count)} remaining
        </button>
      )}
    </>
  );
}
function Sub({ s, r, trace, initial }) {
  return (
    <Branch
      level="sub"
      initial={initial}
      header={
        <>
          <span>
            <b>{label(s.name)}</b>
            <small>
              Reported {s.date} · record {s.ref}
            </small>
          </span>
          <span>{dollars(s.amount)}</span>
          <Score value={r ? points(r) : null} />
        </>
      }
    >
      <div className="bLinks">
        {s.uei && (
          <a href={subURL(s.ref)} target="_blank" rel="noreferrer">
            Subaward record <ArrowUpRight size={14} />
          </a>
        )}
        {trace && (
          <button className="text link" onClick={trace}>
            Trace shared partner <ArrowRight size={15} />
          </button>
        )}
      </div>
      <p>{s.description || "No public description in this view."}</p>
      {r && (
        <>
          <Proof r={r} />
          <Dispute id={"usaid-" + s.ref} />
        </>
      )}
    </Branch>
  );
}
function Award({ a, report, initial, g, map, index }) {
  const pinned = initial
    ? Number(new URLSearchParams(location.search).get("record"))
    : null;
  const r = report.awards[a.awardId];
  const subs = a.subs || [];
  const sorted = [...subs].sort(
    (x, y) =>
      Number(y.ref === pinned) - Number(x.ref === pinned) ||
      Number(Boolean(report.partners[y.ref])) -
        Number(Boolean(report.partners[x.ref])),
  );
  const kind = a.awardId.startsWith("ASST")
    ? "Assistance"
    : a.awardId.startsWith("CONT_IDV")
      ? "Contract vehicle"
      : "Contract";
  return (
    <Branch
      initial={initial}
      level="award"
      header={
        <>
          <span>
            <b>{r?.title || a.description || a.id}</b>
            <small>
              {kind} · {a.id}{" "}
              {subs.length > 0 && " · " + subs.length + " subawards"}
            </small>
          </span>
          <span title={dollars(a.amount, true)}>{dollars(a.amount)}</span>
          <Score value={r ? points(r) : null} />
        </>
      }
    >
      <div className="bLinks">
        <a href={awardURL(a.awardId)} target="_blank" rel="noreferrer">
          Federal record <ArrowUpRight size={14} />
        </a>
        <button className="text link" onClick={() => map({ g, a })}>
          Map award <ArrowRight size={14} />
        </button>
        <CopyLink url={reference(a)} />
      </div>
      <p>
        {dollars(a.amount, true)} net · {a.country || "Unspecified"} (recorded
        place of performance)
      </p>
      {r ? (
        <>
          <Proof r={r} />
          <Dispute id={"usaid-" + a.awardId} />
        </>
      ) : (
        <p>
          No outcome review yet. The description comes from the award record.
        </p>
      )}
      {subs.length ? (
        <>
          <h4>Reported subawards ({subs.length})</h4>
          <p>
            Reported separately. Amounts may overlap or reflect earlier
            commitments.
          </p>
          <Batch
            list={sorted}
            render={(s) => (
              <Sub
                key={s.ref}
                s={s}
                initial={s.ref === pinned}
                trace={
                  a.uei && s.amount > 0 && a.uei !== s.uei && index.has(s.uei)
                    ? () => map({ partner: s.uei })
                    : null
                }
                r={report.partners[s.ref]}
              />
            )}
          />
        </>
      ) : (
        <p>
          No matching FY2024 subawards in this dataset. Other partners may
          exist.
        </p>
      )}
    </Branch>
  );
}
function names(name) {
  const alias = {
    "UNITED NATIONS WORLD FOOD PROGRAMME": "WFP",
    "INTERNATIONAL ORGANIZATION FOR MIGRATION": "IOM",
    "WORLD HEALTH ORGANIZATION": "WHO",
    "CATHOLIC RELIEF SERVICES - UNITED STATES CONFERENCE OF CATHOLIC BISHOPS":
      "CRS",
  }[name];
  return { name: label(name), finance: { entity: name + " " + (alias || "") } };
}
function Directory({ data, report, weight, map, index }) {
  const [q, search] = useState(""),
    [view, change] = useState(() =>
      location.search === "?rank=1" ? "Evidence rank" : "All recipients",
    ),
    [target, select] = useState(() =>
      new URLSearchParams(location.search).get("award"),
    );
  const rows = useMemo(
    () =>
      data.groups.map((g) => ({
        ...names(g.name),
        g,
        stats: rollup(g.awards, report.awards),
      })),
    [data, report],
  );
  const [children, show] = useState(false);
  const subset = useMemo(() => {
    const pool = rows.flatMap((row) => {
      let awards = row.g.awards;
      if (target) awards = awards.filter((a) => a.awardId === target);
      else if (view === "Reviewed")
        awards = awards.filter((a) => report.awards[a.awardId]);
      else if (view === "Subawards")
        awards = awards.filter((a) => a.subs?.length);
      if (q.trim() && children) {
        awards = awards.flatMap((a) => {
          if (!a.subs) return [];
          const subs = findPrograms(
            a.subs.map((s) => ({ ...names(s.name), s })),
            q,
          ).map((m) => m.s);
          return subs.length ? [{ ...a, subs }] : [];
        });
      }
      if (!awards.length) return [];
      if (view === "Evidence rank" && !row.stats.count) return [];
      if (view === "Evidence rank")
        awards = [...awards].sort(
          (a, b) =>
            (report.awards[b.awardId] ? points(report.awards[b.awardId]) : -1) -
            (report.awards[a.awardId] ? points(report.awards[a.awardId]) : -1),
        );
      return [{ ...row, awards }];
    });
    if (view === "Evidence rank")
      pool.sort((a, b) => (b.stats[weight] ?? -1) - (a.stats[weight] ?? -1));
    return children ? pool : findPrograms(pool, q);
  }, [rows, view, target, q, children, weight, report]);
  function clear() {
    window.history.replaceState(null, "", "/usaid");
    select(null);
    search("");
    show(false);
    change("All recipients");
  }
  return (
    <>
      <div className="bTools">
        <div className="search">
          <Search size={18} />
          <input
            type="search"
            aria-label="Search USAID organizations"
            value={q}
            maxLength={80}
            placeholder={
              children ? "Search subrecipient names" : "Search recipient names"
            }
            onChange={(e) => {
              if (target) clear();
              search(e.target.value);
            }}
          />
        </div>
        <select
          aria-label="Funding tree view"
          value={view}
          onChange={(e) => {
            if (target) clear();
            window.history.replaceState(
              null,
              "",
              e.target.value === "Evidence rank" ? "/usaid?rank=1" : "/usaid",
            );
            change(e.target.value);
          }}
        >
          {["All recipients", "Reviewed", "Evidence rank", "Subawards"].map(
            (v) => (
              <option key={v}>{v}</option>
            ),
          )}
        </select>
        <label>
          <input
            type="checkbox"
            checked={children}
            onChange={(e) => {
              if (target) clear();
              show(e.target.checked);
            }}
          />{" "}
          Search downstream
        </label>
      </div>
      <div className="treeHint">
        <span aria-live="polite">
          {num(subset.length)} recipient groups ·{" "}
          {target
            ? "Linked award"
            : view === "Evidence rank"
              ? "By evidence score, then net size"
              : "By net commitment"}
        </span>
        {(target || q || children || view !== "All recipients") && (
          <button className="link text" onClick={clear}>
            <X size={15} /> Reset
          </button>
        )}
      </div>
      {children && q.trim() && (
        <p>
          Only matching subrecipient names are shown. Parent totals and scores
          still cover each full branch.
        </p>
      )}
      <div className="gradeHint">
        <b>
          Evidence for reviewed awards ·{" "}
          {weight === "weighted" ? "Weighted by dollars" : "Equal per award"}
        </b>
        {bands.map((item) => (
          <span key={item.letter} style={gradeStyle(item)}>
            <b>{item.letter}</b> {item.label}
          </span>
        ))}
      </div>
      <div
        className="treeList"
        key={JSON.stringify([target, q, view, children])}
      >
        <Batch
          list={subset}
          step={18}
          render={({ g, stats, awards }) => (
            <Branch
              key={g.name}
              initial={!!target || (!!q.trim() && subset.length === 1)}
              level="prime"
              header={
                <>
                  <span>
                    <b>{label(g.name)}</b>
                    <small>
                      {g.hidden
                        ? "Grouped or unnamed recipients"
                        : num(g.awards.length) +
                          " award" +
                          (g.awards.length === 1 ? "" : "s")}{" "}
                      ·{" "}
                      {stats.reviewed
                        ? stats.reviewed +
                          " reviewed" +
                          (!stats.count ? " · No positive awards reviewed" : "")
                        : "No reviews"}
                    </small>
                    <i
                      style={{
                        width:
                          Math.max(
                            0,
                            (100 * g.amount) / data.groups[0].amount,
                          ) + "%",
                      }}
                    />
                  </span>
                  <span title={dollars(g.amount, true)}>
                    {dollars(g.amount)}
                  </span>
                  <Score value={stats[weight]} />
                </>
              }
            >
              <button className="link text" onClick={() => map({ g })}>
                Map recipient <ArrowRight size={14} />
              </button>
              <p className="primeName">
                {g.name} · {dollars(g.amount, true)} net
              </p>
              {stats.count > 0 && (
                <p>
                  {dollars(stats.covered)} reviewed ·{" "}
                  {percentage(stats.covered, stats.positive)} of positive
                  commitments in this branch.
                </p>
              )}
              <Batch
                list={awards}
                render={(a) => (
                  <Award
                    key={a.awardId}
                    a={a}
                    g={g}
                    map={map}
                    index={index}
                    report={report}
                    initial={
                      !!target ||
                      (children && !!q.trim() && awards.length === 1)
                    }
                  />
                )}
              />
            </Branch>
          )}
        />
        {!subset.length && (
          <p className="noMatches">
            No matching recipients. Try a shorter name or switch between direct
            and downstream search.
          </p>
        )}
      </div>
    </>
  );
}
export default function Explorer({ report }) {
  const [data, set] = useState(null),
    [weight, pick] = useState("weighted"),
    [error, fail] = useState(false);
  const { stats, summary } = report;
  const total = stats.totals.assistance + stats.totals.contracts;
  const [request, map] = useState(null);
  const index = useMemo(
    () => (data ? sharedPartners(data.groups) : null),
    [data],
  );
  useEffect(() => {
    const ac = new AbortController();
    fetch("/usaid-tree.json", { signal: ac.signal })
      .then((r) => r.json())
      .then((d) => {
        set(d);
        if (
          location.search === "?rank=1" ||
          new URLSearchParams(location.search).get("award")
        )
          requestAnimationFrame(() =>
            (
              document.querySelector(".sub > [aria-expanded=true]") ||
              document.querySelector(".gradeHint")
            )?.scrollIntoView(),
          );
      })
      .catch((e) => {
        if (e.name !== "AbortError") fail(true);
      });
    return () => ac.abort();
  }, []);
  return (
    <div className="usa">
      <div className="eyebrow">
        <span className="bar" />
        Institution review · FY2024
      </div>
      <h1>
        Inside <em>USAID</em>
      </h1>
      <div className="uLead">
        <p>
          The U.S. Agency for International Development funded emergency relief,
          health, education and economic development. Follow the money through
          its last full fiscal year before the State Department took over
          remaining programs in July 2025.{" "}
          <a
            href="https://www.gao.gov/products/gao-26-108607"
            target="_blank"
            rel="noreferrer"
            className="text"
          >
            GAO ↗
          </a>
        </p>
        <div className="jumpLinks">
          <button
            className="link text"
            onClick={() => document.querySelector("#tree")?.scrollIntoView()}
          >
            Explore tree ↓
          </button>
          <a className="link text" href="/usaid?rank=1">
            Rank evidence ↓
          </a>
          <CopyLink url={agencyRoute} label="Copy link" />
        </div>
      </div>
      <div className="sectiontop">
        <h2>Funding tree</h2>
        <button
          className="link text"
          onClick={() => document.querySelector(".uRoot")?.scrollIntoView()}
        >
          All records ↓
        </button>
      </div>
      {data ? (
        <FundingFlow
          data={data}
          report={report}
          weight={weight}
          index={index}
          request={request}
        />
      ) : (
        <p role="status">
          {error ? "Funding tree unavailable." : "Loading award records…"}
        </p>
      )}
      <div className="uTop">
        <section className="uRead">
          <div className="eyebrow">The swarm’s assessment</div>
          <h2>Real benefits, uneven proof.</h2>
          <p>
            We’d put the most confidence in health delivery.{" "}
            <a href="?award=CONT_AWD_AIDOAATO1500007_7200_AIDOAAI1500004_7200">
              HIV medicine procurement
            </a>{" "}
            combines recorded deliveries with a model of lives saved. The model
            assumes the supplies reach patients.{" "}
            <a href="?award=ASST_NON_7200EE22IO00002_072">
              Ukraine budget support
            </a>{" "}
            kept public services funded, but auditors found gaps in payment
            checks.
          </p>
          <p>
            We couldn’t establish a single return per dollar for USAID or show
            that another administrator would have done better. The scores
            measure how much evidence we found for the work.
          </p>
          <details>
            <summary>Read the case for and against</summary>
            {Object.entries(themes).map(([k, t]) => (
              <div key={k}>
                <h3>{t}</h3>
                <Proof r={report.agency[k]} />
              </div>
            ))}
          </details>
        </section>
        <EvidenceCard summary={summary} weight={weight} pick={pick} />
      </div>
      <details className="uMethod">
        <summary>
          How we score · {percentage(summary.covered, summary.positive)} of
          positive commitments reviewed
        </summary>
        <p>
          Each documented check adds 25 points. A single award earns A for four
          checks, B for three, C for two, D for one and F for zero. For
          averages, each letter spans 20 points. For example, 40/100 is a C, or
          1.6 checks met on average. The score tells you how much we could
          verify. It cannot tell you what fraction of the money helped people.
        </p>
        <p>
          {" "}
          Outside evaluation counts even when critical. Benefit requires a
          credible comparison or a model with explicit assumptions. Value
          requires cost per attributable outcome. A missing check means
          insufficient evidence. A zero score means none of these checks cleared
          our bar. It cannot establish zero impact.
        </p>
        <p>
          We reviewed every named award with net FY2024 commitments of at least
          $100 million and selected smaller cases across sectors. Award evidence
          can span the program’s full life, including earlier or later work.
          FY2024 refers to the funding records. We count evidence for the
          matching program, including pooled programs. Their outcomes cannot be
          credited entirely to USAID. The funding question in our current
          donation grades is replaced here by the historical benefit check.
        </p>
        <p>
          The coverage denominator is {dollars(summary.positive)} in positive
          commitments after netting adjustments within each recipient and award
          pair. The tree total also includes negative balances. Switch weighting
          to compare each reviewed award equally or by positive net dollars.
          Unscored work stays outside both averages.{" "}
          {num(Object.keys(report.partners).length)} downstream reports have
          their own reviews and never count again toward the parent. This is a
          selected sample from one model family. It cannot establish a
          portfolio-wide impact ranking.
        </p>
      </details>
      <div className="sectiontop">
        <h2>All records</h2>
        <a href="/usaid-tree.json" download>
          <Download size={15} /> Data
        </a>
      </div>
      <p className="uRoot">
        {dollars(total)} net across {num(stats.awards)} award IDs ·{" "}
        {num(stats.names)} named recipient groups · {num(stats.linked)} linked
        reports
      </p>
      <p>
        {summary.reviewed} awards and {num(Object.keys(report.partners).length)}{" "}
        subaward reports reviewed. Only the {summary.count} reviewed awards with
        positive net commitments enter the agency average.
      </p>
      <div className="uSplit">
        {Object.entries(stats.totals).map(([k, v]) => (
          <div key={k}>
            <span>
              {k === "contracts"
                ? "Contracts & vehicles"
                : "Financial assistance"}
            </span>{" "}
            <b>{dollars(v)}</b>
            <div>
              <i style={{ width: percentage(v, total) }} />
            </div>
          </div>
        ))}
      </div>
      <p>
        Open a recipient, then an award to see its work, score and reported
        partners. Try{" "}
        <a className="text" href="?award=ASST_NON_720BHA23CA00003_072">
          Ethiopia food relief
        </a>{" "}
        to follow a grant through several partners. Obligations are commitments
        after adjustments. They can be negative and differ from payments.
      </p>
      {error ? (
        <p role="alert">
          The tree could not load.{" "}
          <a className="text" href="/usaid">
            Try again
          </a>
        </p>
      ) : data ? (
        <Directory
          data={data}
          report={report}
          weight={weight}
          index={index}
          map={map}
        />
      ) : (
        <p role="status">Loading award records…</p>
      )}
      <section className="uFoot">
        <h3>What the records cover</h3>
        <p>
          We summed {num(stats.transactions)} USAspending actions dated October
          1, 2023 through September 30, 2024 with USAID as awarding agency. This
          covers prime awards and contract vehicles, excluding other agency
          spending. Grouping uses the reported name, which can combine entities
          or split affiliates. Six award IDs appear under multiple names. Each
          transaction counts once. Undisclosed awards and certain individual
          vendors are grouped separately.
        </p>
        <p>
          We matched {num(stats.linked)} reported subawards to a single branch
          by federal award key. We left out {num(stats.unmatched)} with no
          unique parent in this year’s files. Subaward reports may repeat or
          amend previous figures, draw on prior funding or omit other transfers.
          Never add these to prime amounts. Descriptions are shortened. Open the
          federal record for details.
        </p>
        <p>
          The diagram stops at the first reported subaward. For shared paths we
          require positive reports with the same federal Unique Entity ID under
          at least two distinct direct recipient IDs and names. We exclude
          self-links, ambiguous IDs, individuals and grouped recipients. Missing
          IDs can hide other connections. Independent awards to a partner do not
          show how it used someone else’s award. Letters on a partner card cover
          the displayed reports only. Several filings for the same role may
          share one review.
        </p>
        <div className="bLinks">
          {Object.entries(report.archives).map(([k, url]) => (
            <a href={url} key={k}>
              {k === "contracts" ? "Contracts" : "Assistance"} ZIP{" "}
              <Download size={14} />
            </a>
          ))}
          <a href="https://www.usaspending.gov/download_center/award_data_archive">
            Federal archive ↗
          </a>
          <a href="https://labordata.bunkum.us/usaspending/subawards">
            Subaward mirror ↗
          </a>
          <a href="/usaid.json" download>
            Research JSON ↓
          </a>
        </div>
        <p>
          Reviewed {report.asOf} · {report.actions} web actions, including
          repeat visits. Some sites limit automated access. AI assessments can
          contain mistakes.
        </p>
        <Dispute id="usaid" />{" "}
        <a href="/#question" className="link text">
          Request a follow-up investigation <ArrowRight size={16} />
        </a>
      </section>
    </div>
  );
}
