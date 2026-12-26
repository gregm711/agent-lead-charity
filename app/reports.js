import { ArrowUpRight, ArrowRight } from "lucide-react";
import { useState } from "react";
import book from "../public/reviews.json";

export function cite(text, src) {
  if (!text) return null;
  return text
    .replace(/\[(\d+),\s*(\d+)\]/g, "[$1][$2]")
    .split(/(\[\d+\])/g)
    .map((v, i) => {
      const ref = /^\[(\d+)\]$/.exec(v),
        item = ref && src[Number(ref[1]) - 1];
      return item ? (
        <a
          className="ref"
          key={i}
          href={item.url}
          target="_blank"
          rel="noreferrer"
          title={item.title}
          aria-label={item.title}
        >
          {v}
        </a>
      ) : (
        v
      );
    });
}
const money = (v, c) =>
  v == null
    ? "Unknown"
    : new Intl.NumberFormat("en-US", {
        currency: c,
        style: "currency",
        maximumFractionDigits: 0,
      }).format(v);
export function ratio(v, total) {
  if (v == null || !total || total < 0) return "Unknown";
  const n = (v / total) * 100;
  return n > 0 && n < 0.05 ? "<0.1%" : n.toFixed(1) + "%";
}
export function Account({ f }) {
  if (!f) return null;
  const fmt = (v) => money(v, f.currency);
  return (
    <section className="card prose accounts">
      <div className="eyebrow">
        <span className="bar" /> Behind the name
      </div>
      <h2>{f.entity}</h2>
      <small>
        {f.year} · {f.basis === "990" ? "IRS Form 990" : f.basis}
      </small>
      <p>{cite(f.scope, f.sources)}</p>
      <div className="ledger">
        {[
          ["Total revenue", f.revenue],
          ["Total expenses", f.expenses],
          ["Government grants · 990 line 1e", f.government],
        ].map(([label, n]) => (
          <div key={label}>
            <small>{label}</small>
            <b>{fmt(n)}</b>
          </div>
        ))}
      </div>
      {f.program != null && f.expenses > 0 && (
        <>
          <h3>Where expenses went</h3>
          <div className="shares" aria-hidden="true">
            {["program", "management", "fundraising"].map((k) => (
              <span
                key={k}
                style={{ width: (100 * f[k]) / f.expenses + "%" }}
              />
            ))}
          </div>
          <div className="shareLabels">
            {["program", "management", "fundraising"].map((k) => (
              <span key={k}>
                {k} <b>{ratio(f[k], f.expenses)}</b>
              </span>
            ))}
          </div>
          <small>
            Shares of reported expenses. They cannot establish how much good a
            dollar did.
          </small>
        </>
      )}
      <h3>What the accounts tell us</h3>
      <p>{cite(f.finding, f.sources)}</p>
      <div className="callout">
        <b>Public claim · paraphrased</b>
        <p>{cite(f.pitch, f.sources)}</p>
      </div>
      <h3>What holds up?</h3>
      <p>{cite(f.reality, f.sources)}</p>
      <div className="sources">
        <h3>Organization sources</h3>
        {f.sources.map((s, i) => (
          <a href={s.url} target="_blank" rel="noreferrer" key={i}>
            [{i + 1}] {s.title}
            <ArrowUpRight size={15} />
          </a>
        ))}
      </div>
      <a href="#funding" className="link text">
        Compare financial reports <ArrowRight size={15} />
      </a>
    </section>
  );
}
export function Funding({ Heading }) {
  const [order, sort] = useState("Name");
  const rows = book.programs.filter((x) => x.finance);
  const score = ({ finance: f }) =>
    order === "Revenue"
      ? f.revenue
      : order === "Grant share"
        ? f.government == null
          ? -1
          : f.government / f.revenue
        : (f.government ?? -1);
  const known = rows.filter((x) => x.finance.government != null);
  return (
    <>
      <Heading k="Financial records" title="Who funds the work?">
        Follow the money behind {rows.length} familiar names. Open a row to see
        the reporting entity, the accounts, a fundraising claim and the evidence
        behind it.
      </Heading>
      <div className="fieldLinks">
        <a className="link text" href="/usaid">
          Explore the USAID funding tree <ArrowRight size={16} />
        </a>
        <a className="link text" href="#expenses">
          Chart funding and spending <ArrowRight size={16} />
        </a>
      </div>
      <div className="findings">
        <a href="#smile/accounts">
          <b>
            Why 77% and 63.5% can both be right <ArrowRight size={14} />
          </b>
          <p>
            Operation Smile’s audit includes donated services and facilities
            that change the program share. Compare the two statements.
          </p>
        </a>
        <a href="#stjude/accounts">
          <b>
            Who pays for fundraising? <ArrowRight size={14} />
          </b>
          <p>
            St. Jude’s hospital reports zero fundraising expense. Its separate
            fundraising organization changes how to read that number.
          </p>
        </a>
      </div>
      <div className="callout">
        <b>
          {known.length} of {rows.length} reports have a comparable government
          grant figure
        </b>
        <p>
          We divide IRS Form 990 Part VIII line 1e by total revenue on line 12.
          Government contracts, reimbursements and some pass-through funds may
          be outside that line. Unknown means we could not verify a comparable
          amount. It never means zero. Check entity, year and in-kind donations
          before comparing.
        </p>
        <a
          className="link text"
          href="https://www.irs.gov/instructions/i990"
          target="_blank"
          rel="noreferrer"
        >
          IRS reporting instructions <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="between">
        <div className="chips">
          {["Name", "Revenue", "Gov. grants", "Grant share"].map((k) => (
            <button key={k} onClick={() => sort(k)} aria-pressed={order === k}>
              {k}
            </button>
          ))}
        </div>
        <a href="#side/irc" className="link text">
          Compare two <ArrowRight size={16} />
        </a>
      </div>
      <div className="directory moneyTable">
        <div className="moneyRow dhead">
          <span>Organization</span>
          <span>Revenue</span>
          <span>Gov. grants</span>
          <span>Share of revenue</span>
          <span>Program share of expenses</span>
        </div>
        {rows
          .sort((a, b) =>
            order === "Name"
              ? a.name.localeCompare(b.name)
              : score(b) - score(a),
          )
          .map(({ name, id, finance: f }) => {
            const pct = ratio(f.government, f.revenue);
            return (
              <a className="moneyRow" key={id} href={"#" + id + "/accounts"}>
                <div>
                  <b>{name}</b>
                  <small>
                    {f.year} · {f.basis === "990" ? "Form 990" : f.basis}
                  </small>
                </div>
                <span>
                  <small>Revenue</small>
                  {money(f.revenue, f.currency)}
                </span>
                <span>
                  <small>Gov. grants</small>
                  {money(f.government, f.currency)}
                </span>
                <span>
                  <small>Grant share</small>
                  {pct}
                  {pct !== "Unknown" && (
                    <i>
                      <i
                        style={{
                          width:
                            Math.min(100, (100 * f.government) / f.revenue) +
                            "%",
                        }}
                      />
                    </i>
                  )}
                </span>
                <span>
                  <small>Program share</small>
                  {ratio(f.program, f.expenses)}
                </span>
              </a>
            );
          })}
      </div>
    </>
  );
}
