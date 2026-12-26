"use client";
import { useState } from "react";
import { ArrowRight, ArrowLeft } from "lucide-react";
import book from "../public/reviews.json";

// Amounts quoted in the evidence paragraphs of the five matching grant reviews, USD millions.
const millions = {
  ansh: 1.976578,
  incentives: 15.3,
  seasonal: 9.9,
  vitamin: 1.95,
  nets: 276,
};
const lives = book.programs
  .filter((p) => millions[p.id])
  .map((p) => {
    const cost = Number(p.metric.replace(/[$,]/g, ""));
    const a = millions[p.id],
      b = 1e6 / cost;
    return {
      p,
      x: (100 * Math.log10(a)) / Math.log10(400),
      y: (b - 200) / 2.25,
      a: "$" + Number(a.toFixed(2)) + "M",
      b: "≈ " + Math.round(b),
    };
  });
const accounts = book.programs
  .filter(
    ({ finance: f }) =>
      f?.government != null &&
      f.program != null &&
      f.expenses > 0 &&
      f.revenue > 0,
  )
  .map((p) => {
    const f = p.finance,
      a = (100 * f.government) / f.revenue,
      b = (100 * f.program) / f.expenses;
    return {
      p,
      x: (100 * a) / 60,
      y: (100 * (b - 70)) / 25,
      a: a.toFixed(1) + "%",
      b: b.toFixed(1) + "%",
    };
  });
export default function Quadrants({ funding }) {
  const data = funding ? accounts : lives;
  const [id, set] = useState(funding ? "care" : "incentives");
  const dot = data.find((d) => d.p.id === id) || data[0];
  const { p } = dot;
  const xTitle = funding
    ? "Government grants / revenue"
    : "Grant size · USD, log scale";
  const yTitle = funding
    ? "Program expenses / total expenses"
    : "Modeled deaths averted per $1M";
  const xt = funding ? ["0%", "30%", "60%"] : ["$1M", "$20M", "$400M"];
  const yt = funding ? ["95%", "82.5%", "70%"] : ["425", "312.5", "200"];
  return (
    <>
      <a href={funding ? "#funding" : "#research"} className="link">
        <ArrowLeft size={16} />
        {funding ? "Funding" : "Program reviews"}
      </a>
      <div className="heading">
        <div className="eyebrow">
          <span className="bar" />
          Compare the evidence
        </div>
        <h1>{funding ? "Who pays, where it goes" : "Impact at scale"}</h1>
        <p>
          {funding
            ? "Compare government funding with the share of expenses classified as program services. Neither percentage measures how much good a dollar did."
            : "Which grants combine a larger budget with more modeled lives saved per dollar? Higher means more modeled lives per dollar. Farther right means a larger grant. These historical estimates can’t tell us where the next gift will help most."}
        </p>
      </div>
      <div className="tabs chartTabs">
        <a className={!funding ? "selected" : ""} href="#impact">
          Lives saved
        </a>
        <a className={funding ? "selected" : ""} href="#expenses">
          Funding & spending
        </a>
      </div>
      <div className="plotBox">
        <section>
          <b>↑ {yTitle}</b>
          <div className="plot">
            {yt.map((label, i) => (
              <small key={label} className="yt" style={{ top: i * 50 + "%" }}>
                {label}
              </small>
            ))}
            {xt.map((label, i) => (
              <small key={label} className="xt" style={{ left: i * 50 + "%" }}>
                {label}
              </small>
            ))}
            {data.map((d) => (
              <button
                key={d.p.id}
                type="button"
                aria-label={d.p.name + ", " + d.a + ", " + d.b}
                aria-pressed={p === d.p}
                onFocus={() => set(d.p.id)}
                onMouseEnter={() => set(d.p.id)}
                onClick={() => set(d.p.id)}
                style={{ left: d.x + "%", bottom: d.y + "%" }}
              >
                <i />
                {!funding && (
                  <span className={d.x > 72 ? "leftLabel" : ""}>
                    {d.p.name}
                  </span>
                )}
              </button>
            ))}
          </div>
          <b>{xTitle} →</b>
        </section>
        <section className="plotKey">
          <label htmlFor="plotted">
            Explore {data.length} {funding ? "filers" : "grants"}
          </label>
          <select
            id="plotted"
            value={p.id}
            onChange={(e) => set(e.target.value)}
          >
            {data.map((d) => (
              <option key={d.p.id} value={d.p.id}>
                {d.p.name}
              </option>
            ))}
          </select>
          <div aria-live="polite">
            <small>
              {funding ? p.finance.year : p.place + " · " + p.period}
            </small>
            <div className="plotStat">
              <span>{funding ? "Grant share" : "Grant size"}</span>
              <b>{dot.a}</b>
            </div>
            <div className="plotStat">
              <span>{funding ? "Program share" : "Lives per $1M"}</span>
              <b>{dot.b}</b>
            </div>
            <p>
              {funding
                ? p.finance.entity
                : p.program + " · " + p.metric + " " + p.unit}
            </p>
            <a
              href={funding ? "#" + id + "/accounts" : "/reports/" + id}
              className="link text"
            >
              See the evidence <ArrowRight size={16} />
            </a>
          </div>
        </section>
      </div>
      <p className="foot">
        {funding
          ? "Only filings that report both measures are shown. Missing government grants are excluded, while reported zeros count. Figures use Form 990 line 1e and the entity and fiscal year on each report."
          : "Five GiveWell grant estimates with both a grant amount and a modeled cost per death averted. We divide $1 million by that reported cost. Places, years, age groups and model assumptions vary. Small differences may be rounding. Each half of the horizontal axis represents a 20-fold increase."}{" "}
        Dashed lines mark axis midpoints.
      </p>
      <a className="link text" href="#question">
        Ask the swarm to investigate <ArrowRight size={15} />
      </a>
    </>
  );
}
