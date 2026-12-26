"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Network,
  GitMerge,
  Landmark,
} from "lucide-react";
import { gradeFor, gradeStyle } from "../grades.mjs";
import { findPrograms } from "../search.mjs";
import { awardURL, subURL, dollars, label, points, rollup } from "../usaid.mjs";
import { CopyLink } from "../share";
import { origin } from "../card.mjs";
import { examplePaths, partnerNodes, partnerScores } from "./routes.mjs";

const num = (n) => n.toLocaleString("en-US");
const plural = (n, what) => num(n) + " " + what + (n === 1 ? "" : "s");
const demoTitles = {
  "720BHA23CA00003": "Food relief in Ethiopia",
  "720BHA24GR00286": "Cash assistance in Sudan",
};
const careId = "V3GBUCJUJ6Y4";
const modes = ["Example", "By recipient", "Shared partners"];

function Grade({ value }) {
  const band = gradeFor(value);
  return band ? (
    <span
      className="flowGrade"
      style={gradeStyle(band)}
      title={band.label + " evidence · " + Number(value.toFixed(1)) + "/100"}
    >
      {band.letter}
    </span>
  ) : (
    <span
      className="flowGrade pending"
      title="No evidence grade"
      aria-label="No evidence grade"
    >
      —
    </span>
  );
}

function Pager({ name, offset, size, total, set }) {
  if (total <= size) return null;
  return (
    <div className="flowPager">
      <button
        disabled={!offset}
        aria-label={"Previous " + name}
        onClick={() => set(Math.max(0, offset - size))}
      >
        <ChevronLeft size={16} />
      </button>
      <span>
        {offset + 1}–{Math.min(total, offset + size)} of {num(total)} {name}
      </span>
      <button
        disabled={offset + size >= total}
        aria-label={"Next " + name}
        onClick={() => set(offset + size)}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

function Picker({ items, selected, choose, kind }) {
  const [query, set] = useState(""),
    [open, toggle] = useState(false);
  const [limit, more] = useState(10);
  const results = useMemo(() => findPrograms(items, query), [items, query]);
  function pick(item) {
    toggle(false);
    set("");
    choose(item);
  }
  return (
    <div
      className="flowPicker"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") toggle(false);
        if (
          e.key === "Enter" &&
          e.target.tagName === "INPUT" &&
          results.length
        ) {
          e.preventDefault();
          pick(results[0]);
        }
        if (e.key === "ArrowDown" && e.target.tagName === "INPUT") {
          e.preventDefault();
          e.currentTarget.querySelector("button")?.focus();
        }
      }}
    >
      <Search size={17} />
      <input
        type="search"
        aria-label={"Find " + kind + " by name"}
        value={open ? query : selected.name}
        maxLength={90}
        placeholder={"Find " + kind + " by name"}
        onFocus={() => toggle(true)}
        onClick={() => toggle(true)}
        onChange={(e) => {
          set(e.target.value);
          toggle(true);
          more(10);
        }}
      />
      {open && (
        <div className="flowOptions">
          {!results.length && <p>No matches. Try a shorter name.</p>}
          {results.slice(0, limit).map((entry, i) => (
            <button key={i} onClick={() => pick(entry)}>
              {entry.name}
              <small>
                {entry.g
                  ? plural(entry.g.awards.length, "award")
                  : plural(entry.count, "direct recipient")}
              </small>
            </button>
          ))}
          {results.length > limit && (
            <button onClick={() => more(limit + 20)}>Show more results</button>
          )}
        </div>
      )}
    </div>
  );
}

// Node centers lie on an evenly spaced grid. A wire always has an explicit
// parent and child, even when multiple awards converge on a single partner.
function Wires({ from, to, focus }) {
  return (
    <svg
      className="flowWires"
      aria-hidden="true"
      viewBox="0 0 1000 64"
      preserveAspectRatio="none"
    >
      {to.flatMap((child, j) =>
        from.map((parent, i) => {
          if (!child.parents.includes(parent.id)) return null;
          const x = (1000 * (i + 0.5)) / from.length,
            y = (1000 * (j + 0.5)) / to.length;
          const shared = child.parents.length > 1;
          const on = !focus || (focus.has(parent.id) && focus.has(child.id));
          return (
            <g
              key={i + "-" + j}
              className={(shared ? "merge " : "") + (on ? "" : "dim")}
            >
              <path d={`M${x},0 C${x},34 ${y},24 ${y},64`} />
              <path
                className="flowPulse"
                d={`M${x},0 C${x},34 ${y},24 ${y},64`}
              />
            </g>
          );
        }),
      )}
    </svg>
  );
}

function focusPath(rows, id) {
  if (!id) return null;
  const set = new Set([id]);
  for (const row of [...rows].reverse())
    for (const n of row)
      if (set.has(n.id)) for (const p of n.parents) set.add(p);
  const below = new Set([id]);
  for (const row of rows)
    for (const n of row)
      if (n.parents.some((p) => below.has(p))) {
        below.add(n.id);
        set.add(n.id);
      }
  return set;
}

function Reports({ node, report }) {
  return node.paths.map(({ g, a, reports }) => (
    <div key={a.awardId} className="flowRecords">
      <b>
        {label(g.name)} ·{" "}
        <a href={awardURL(a.awardId)} target="_blank" rel="noreferrer">
          {a.id} ↗
        </a>
      </b>
      <p>{report.awards[a.awardId]?.title || a.description || a.country}</p>
      {reports.map((s) => {
        const r = report.partners[s.ref];
        return (
          <details key={s.ref}>
            <summary>
              <Grade value={r ? points(r) : null} /> {dollars(s.amount, true)} ·{" "}
              {s.date} · Report {s.ref}
            </summary>
            <p>
              {s.name} · {s.description || "No description supplied."}
            </p>
            {r && (
              <p>
                <b>
                  {gradeFor(points(r)).label} evidence · {points(r)}/100
                </b>
              </p>
            )}
            {s.uei && (
              <a
                className="sourceRow"
                href={subURL(s.ref)}
                target="_blank"
                rel="noreferrer"
              >
                Original subaward report ↗
              </a>
            )}
            {r ? (
              <a href={"?award=" + a.awardId + "&record=" + s.ref}>
                See the review and sources →
              </a>
            ) : (
              <p>No separate evidence review yet.</p>
            )}
          </details>
        );
      })}
    </div>
  ));
}

export default function FundingFlow({ data, report, weight, request, index }) {
  const partners = useMemo(
    () =>
      [...index.values()].sort(
        (a, b) => b.count - a.count || a.name.localeCompare(b.name),
      ),
    [index],
  );
  const groups = useMemo(
    () =>
      data.groups.map((g) => ({
        g,
        name: label(g.name),
        finance: { entity: g.name },
      })),
    [data],
  );
  const example = useMemo(() => examplePaths(data.groups), [data]);
  const [mode, choose] = useState(0),
    [selected, select] = useState(null),
    [page, setPage] = useState(0),
    [leaf, setLeaf] = useState(0);
  const [inspect, show] = useState(null),
    [hover, point] = useState(null);
  const [narrow, resize] = useState(false);
  const detail = useRef(null),
    top = useRef(null);
  const base = origin + "/usaid";
  function go(m, item, start = 0, scroll = true) {
    choose(m);
    select(item);
    setPage(start);
    setLeaf(0);
    show(null);
    point(null);
    if (scroll)
      requestAnimationFrame(() =>
        top.current?.scrollIntoView({ block: "start" }),
      );
  }
  useEffect(() => {
    const mq = matchMedia("(max-width: 700px)");
    const update = () => {
      resize(mq.matches);
      setPage(0);
      setLeaf(0);
      show(null);
    };
    update();
    mq.addEventListener("change", update);
    const params = new URLSearchParams(location.search);
    const partner = index.get(params.get("partner"));
    const group = groups.find((r) => r.g.name === params.get("recipient"));
    const focus = params.get("focus");
    if (partner)
      go(
        2,
        partner,
        Math.max(
          0,
          partner.paths.findIndex((p) => p.a.awardId === focus),
        ),
      );
    else if (
      group &&
      params.has("single") &&
      group.g.awards.some((a) => a.awardId === focus)
    )
      go(1, {
        ...group,
        single: group.g.awards.find((a) => a.awardId === focus),
      });
    else if (group)
      go(
        1,
        group,
        Math.max(
          0,
          group.g.awards.findIndex((a) => a.awardId === focus),
        ),
      );
    else if (params.has("tree")) go(0, null);
    return () => mq.removeEventListener("change", update);
  }, [index, groups]);
  useEffect(() => {
    if (!request) return;
    if (request.partner && index.has(request.partner))
      go(2, index.get(request.partner));
    else if (request.g)
      go(1, { ...groups.find((e) => e.g === request.g), single: request.a });
  }, [request, groups, index]);

  const paths = useMemo(() => {
    if (mode === 0) return example;
    if (mode === 2) return selected.paths;
    if (selected.single) return [{ g: selected.g, a: selected.single }];
    return selected.g.awards.map((a) => ({ g: selected.g, a }));
  }, [mode, selected, example]);
  const width = narrow ? 2 : mode === 2 ? 4 : 3,
    leaves = narrow ? 2 : 4;
  const shown = paths.slice(page, page + (mode ? width : 2));
  const primes = [...new Set(shown.map((p) => p.g))];
  const children = partnerNodes(shown, mode === 2 ? selected.uei : null);
  // Lead with a real convergence and keep the two outside branches on their own sides.
  const common = children.filter((c) => c.paths.length > 1);
  const singles = children.filter((c) => c.paths.length === 1);
  const first = singles.find((c) => c.paths[0].a === shown[0]?.a);
  const last = singles.find(
    (c) => c.paths[0].a === shown.at(-1)?.a && c !== first,
  );
  const priority =
    mode === 0
      ? [
          ...(!narrow ? [first] : []),
          ...common,
          ...(!narrow ? [last] : []),
        ].filter(Boolean)
      : [];
  const ordered = [...new Set([...priority, ...children])];
  const visible = ordered.slice(leaf, leaf + leaves);
  const { stats, summary } = report;
  const total = stats.totals.assistance + stats.totals.contracts;
  const rows = [
    [
      {
        id: "usaid",
        name: "USAID",
        role: "Awarding agency",
        value: summary[weight],
        amount: total,
        meta: "FY2024 · " + summary.count + " awards scored",
        parents: [],
      },
    ],
    primes.map((g, i) => {
      const stats = rollup(g.awards, report.awards);
      return {
        g,
        id: "g" + i,
        role: "Direct recipient",
        name: label(g.name),
        value: stats[weight],
        amount: g.amount,
        meta:
          plural(g.awards.length, "award") +
          " · " +
          stats.reviewed +
          " reviewed" +
          (stats.reviewed && !stats.count ? " · No positive net award" : ""),
        parents: ["usaid"],
      };
    }),
    shown.map(({ g, a }, i) => {
      const r = report.awards[a.awardId];
      return {
        g,
        a,
        id: "a" + i,
        role: "Prime award",
        name: demoTitles[a.id] || r?.title || a.description || a.id,
        amount: a.amount,
        value: r ? points(r) : null,
        meta: plural(a.subs?.length || 0, "report") + " downstream",
        parents: ["g" + primes.indexOf(g)],
      };
    }),
  ];
  if (visible.length)
    rows.push(
      visible.map((p) => {
        const { scores, count, reviewed } = partnerScores(p, report.partners);
        const paths = p.paths;
        return {
          ...p,
          role: paths.length > 1 ? "Shared partner" : "Partner",
          values: scores,
          meta: plural(count, "report") + " · " + reviewed + " reviewed",
          parents: paths.map(
            ({ a }) => "a" + shown.findIndex((r) => r.a === a),
          ),
        };
      }),
    );
  const current = rows.flat().find((n) => n.id === inspect);
  const focus = focusPath(rows, hover || inspect);
  const route =
    (mode === 2
      ? "partner=" + selected.uei
      : mode === 1
        ? "recipient=" + encodeURIComponent(selected.g.name)
        : "tree=1") +
    (page || selected?.single
      ? "&focus=" + encodeURIComponent(shown[0].a.awardId)
      : "") +
    (selected?.single ? "&single=1" : "");
  const jump = (n) => {
    show(n.id === inspect ? null : n.id);
    if (n.id !== inspect)
      requestAnimationFrame(() =>
        detail.current?.scrollIntoView({ block: "nearest" }),
      );
  };
  return (
    <section ref={top} id="tree" className="flow" aria-label="Funding tree">
      <div className="flowTop">
        <div className="flowModes">
          {modes.map((name, i) => (
            <button
              key={name}
              aria-pressed={mode === i}
              onClick={() =>
                go(
                  i,
                  [
                    null,
                    groups.find((x) => x.g === example[0].g),
                    index.get(careId) || partners[0],
                  ][i],
                  0,
                  false,
                )
              }
            >
              {name}
            </button>
          ))}
        </div>
        <CopyLink key={route} url={base + "?" + route} label="Share tree" />
      </div>
      <div className="flowTools">
        {mode === 0 ? (
          <p>
            Follow two grants to their shared partners. Select a card to see the
            evidence. Amounts show FY2024 net commitments.
          </p>
        ) : (
          <>
            <Picker
              key={mode}
              items={mode === 1 ? groups : partners}
              selected={selected}
              kind={mode === 1 ? "recipient" : "shared partner"}
              choose={(v) => go(mode, v, 0, false)}
            />
            <Pager
              name="awards"
              offset={page}
              size={width}
              total={paths.length}
              set={(v) => go(mode, selected, v, false)}
            />
            {selected.single && (
              <button
                className="text link"
                onClick={() =>
                  go(
                    1,
                    groups.find((e) => e.g === selected.g),
                    0,
                    false,
                  )
                }
              >
                Show all awards <ArrowRight size={15} />
              </button>
            )}
            {mode === 2 && (
              <b>
                {plural(selected.count, "direct recipient")} ·{" "}
                {plural(paths.length, "award")}
              </b>
            )}
          </>
        )}
      </div>
      <div className="flowPlot" onMouseLeave={() => point(null)}>
        {rows.map((row, depth) => (
          <div key={depth}>
            {depth > 0 && (
              <Wires from={rows[depth - 1]} to={row} focus={focus} />
            )}
            <div className={"flowRow level" + depth}>
              {row.map((n) => (
                <div className="flowCell" key={n.id}>
                  <button
                    className={
                      "flowNode" +
                      (n.parents.length > 1 ? " shared" : "") +
                      (focus && !focus.has(n.id) ? " faded" : "")
                    }
                    onClick={() => jump(n)}
                    onMouseEnter={() => point(n.id)}
                    onFocus={() => point(n.id)}
                    onBlur={() => point(null)}
                    aria-pressed={n.id === inspect}
                    title={n.name}
                  >
                    <span className="nodeRole">
                      {depth === 0 ? (
                        <Landmark size={15} />
                      ) : n.parents.length > 1 ? (
                        <GitMerge size={14} />
                      ) : null}
                      {n.role}
                    </span>
                    <span className="nodeName">{n.name}</span>
                    <span className="nodeFacts">
                      {n.amount !== undefined && (
                        <strong>{dollars(n.amount)}</strong>
                      )}
                      {(n.values?.length ? n.values : [n.value]).map((v) => (
                        <Grade key={String(v)} value={v} />
                      ))}
                    </span>
                    <small>{n.meta}</small>
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
        {!visible.length && (
          <p className="flowEnd">
            No matching subaward reports here. Further transfers are unknown.
          </p>
        )}
        <Pager
          name="partners"
          offset={leaf}
          size={leaves}
          total={ordered.length}
          set={(v) => {
            setLeaf(v);
            show(null);
            point(null);
          }}
        />
      </div>
      <div className="flowKey">
        <span>
          <i /> Award path
        </span>
        <span>
          <i /> Shared path
        </span>
        <span>
          Grades apply to each report · F = no checks verified · — No grade
        </span>
      </div>
      {current && (
        <section className="flowDetail" ref={detail} aria-live="polite">
          <button
            className="flowClose"
            aria-label="Close details"
            onClick={() => {
              show(null);
              point(null);
            }}
          >
            <X size={18} />
          </button>
          <h3>{current.name}</h3>
          {current.paths ? (
            <>
              <p>
                {current.values.length > 1 &&
                  "The grades differ across these reports. "}
                Grades apply to individual reports. Repeated reports may amend
                earlier amounts. Open a row for its description.
              </p>
              {index.has(current.uei) && mode !== 2 && (
                <button
                  className="text link"
                  onClick={() => go(2, index.get(current.uei))}
                >
                  Trace all {index.get(current.uei).count} direct recipients{" "}
                  <ArrowRight size={15} />
                </button>
              )}
              {current.uei === careId && (
                <p>
                  <b>How the evidence differs.</b> CARE’s{" "}
                  <a
                    className="text"
                    href="https://www.care.org/wp-content/uploads/2024/12/2024-CARE-Consolidated-FS-and-UG-Audit-Report_Final.pdf#page=35"
                    target="_blank"
                    rel="noreferrer"
                  >
                    audited schedule ↗
                  </a>{" "}
                  lists $19.88 million in Ethiopia through Catholic Relief
                  Services. For Sudan, the reviewed sources could not isolate
                  CARE’s delivery during the award window. Each route keeps its
                  own grade.
                </p>
              )}
              <Reports key={current.id} node={current} report={report} />
            </>
          ) : current.a ? (
            <>
              <p>
                {current.a.id} · {dollars(current.amount, true)} net ·{" "}
                {current.a.description}
              </p>
              {report.awards[current.a.awardId] && (
                <p>
                  {gradeFor(current.value).label} evidence · {current.value}/100
                  · {current.value / 25} of 4 checks met
                </p>
              )}
              <div className="bLinks">
                {current.a.subs && !selected?.single && (
                  <button
                    className="link text"
                    onClick={() =>
                      go(1, {
                        ...groups.find((e) => e.g === current.g),
                        single: current.a,
                      })
                    }
                  >
                    Isolate this award <ArrowRight size={14} />
                  </button>
                )}
                <a href={"?award=" + current.a.awardId}>
                  Inspect award and sources →
                </a>
                <a
                  href={awardURL(current.a.awardId)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Federal record ↗
                </a>
              </div>
            </>
          ) : current.g ? (
            <>
              <p>
                {current.g.name} · {dollars(current.amount, true)} net. The
                grade covers only reviewed positive awards for this reported
                name.
              </p>
              <p>
                {current.value === null
                  ? "No positive awards reviewed yet."
                  : gradeFor(current.value).label +
                    " evidence · " +
                    Number(current.value.toFixed(1)) +
                    "/100 · " +
                    (weight === "weighted"
                      ? "Weighted by dollars"
                      : "Equal per award")}
              </p>
              <button
                className="link text"
                onClick={() =>
                  go(
                    1,
                    groups.find((e) => e.g === current.g),
                  )
                }
              >
                Explore {plural(current.g.awards.length, "award")}{" "}
                <ArrowRight size={15} />
              </button>
            </>
          ) : (
            <p>
              {num(stats.names)} named groups · {num(stats.awards)} award IDs ·{" "}
              {num(stats.linked)} matched subaward reports. The grade covers{" "}
              {summary.count} reviewed prime awards with positive net
              commitments.
            </p>
          )}
        </section>
      )}
      <div className="flowNote">
        <Network size={23} />
        <div>
          <b>
            {num(partners.length)} partners appear through multiple direct
            recipients.
          </b>
          <p>
            {mode === 0
              ? "CARE and GOAL both appear under the Ethiopia and Sudan grants. The same partner can do different work in each country. "
              : ""}
            A shared partner can expose several programs to the same risk. These
            records alone cannot establish duplicate payments or shared
            outcomes.
          </p>
          {mode === 2 && selected.uei === careId && (
            <p>
              <b>Where the trail stops.</b> CARE’s{" "}
              <a
                className="text"
                href="https://www.care.org/wp-content/uploads/2024/12/2024-CARE-Consolidated-FS-and-UG-Audit-Report_Final.pdf#page=36"
                target="_blank"
                rel="noreferrer"
              >
                audited schedule ↗
              </a>{" "}
              lists both Save the Children and the University of Arizona as
              pass-through entities for award 72DFFP19LA00001. The linked
              federal reports do not establish a transfer between them, so the
              map leaves that connection open.
            </p>
          )}
          {mode === 2 ? (
            <button className="link text" onClick={() => go(0, null)}>
              Back to the two grants <ArrowRight size={15} />
            </button>
          ) : (
            <button
              className="link text"
              onClick={() => go(2, index.get(careId) || partners[0])}
            >
              Follow CARE’s routes <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
