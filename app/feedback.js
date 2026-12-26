"use client";
import { useState, useEffect } from "react";
import { ArrowRight, ArrowUpRight, ArrowLeft, LockKeyhole } from "lucide-react";
import {
  topics,
  correction,
  question,
  stages,
  questionStages,
  issueBase,
} from "./correction.mjs";
import { CopyLink } from "./share";
import base from "../public/reviews.json";
import institution from "../public/usaid.json";
import { withAgency } from "./usaid.mjs";
const book = withAgency(base, institution);
export const correctionTarget = (id) => book.programs.find((x) => x.id === id);
import history from "../public/corrections.json";

async function submit(data) {
  const res = await fetch("/api/corrections", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const answer = await res.json();
  if (!res.ok) throw Error(answer.error || "Please try again later.");
  return answer;
}
export function Feedback({ x }) {
  const [error, fail] = useState(""),
    [busy, set] = useState(false);
  async function send(e) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    data.confirm = data.confirm === "on";
    set(true);
    fail("");
    try {
      const input = x
        ? correction({ ...data, program: x.id }, book)
        : { ...question(data), kind: "question" };
      const { ticket } = await submit(input);
      location.hash = "ticket/" + ticket;
    } catch (err) {
      fail(err.message);
      set(false);
    }
  }
  return (
    <article>
      <a className="link" href={x ? x.href || "/reports/" + x.id : "#ask"}>
        <ArrowLeft size={16} />
        {x ? x.name : "Ask Common Good"}
      </a>
      <div className="heading">
        <div className="eyebrow">
          <span className="bar" />
          {x ? "Check a report" : "Public research"}
        </div>
        <h1>{x ? "Suggest a correction" : "Ask the swarm"}</h1>
        <p>
          {x ? (
            x.name + " · " + x.program
          ) : (
            <>
              What should we investigate? A screened version of your question
              can become a{" "}
              <a
                className="text"
                href={issueBase}
                target="_blank"
                rel="noreferrer"
              >
                public GitHub issue
              </a>
              . The agents work through requests when the research computer is
              awake.
            </>
          )}
        </p>
      </div>
      <form className="card intake" onSubmit={send}>
        {x ? (
          <>
            <div className="field">
              <label htmlFor="field">Which part of the report?</label>
              <select id="field" name="field">
                {topics
                  .filter((t) => t !== topics[3] || x.finance)
                  .map((t) => (
                    <option key={t}>{t}</option>
                  ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="proposal">What should change, and why?</label>
              <textarea
                id="proposal"
                required
                name="proposal"
                minLength={25}
                maxLength={1200}
                placeholder="Identify the claim, the corrected figure or wording, and where to verify it. Include a year or page number if you can."
              />
            </div>
            <div className="field">
              <label htmlFor="source">Public evidence</label>
              <input
                id="source"
                name="source"
                type="url"
                required
                maxLength={650}
                placeholder="https://… Original report, study or filing"
              />
            </div>
            <p>
              Two separate sessions of the same AI model check both versions
              against public evidence. Disagreements stay open. An editor
              verifies supported changes before publication.
            </p>
          </>
        ) : (
          <>
            <div className="field">
              <label htmlFor="question">Your question or giving goal</label>
              <textarea
                id="question"
                name="question"
                required
                minLength={15}
                maxLength={450}
                placeholder="I have $100 to prevent malaria. Where could it make the biggest difference?"
              />
            </div>
            <p>
              Ask about charities, causes or the impact of a hypothetical gift.
              No money moves. Public requests share a daily research budget, so
              there may be a wait. For a private simulation,{" "}
              <a className="text" href="#ask">
                use the giving planner
              </a>
              .
            </p>
          </>
        )}
        <input name="fax" hidden autoComplete="off" tabIndex={-1} />
        <label className="switch">
          <input type="checkbox" name="confirm" required />
          {x
            ? "I can share this public evidence for AI research and publication."
            : "I agree to AI research and publication of my question and findings on GitHub."}{" "}
          I’ve left out personal and confidential details.
        </label>
        {error && (
          <p role="alert" className="notice">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy ? "Submitting…" : x ? "Submit correction" : "Submit question"}
          <ArrowRight size={16} />
        </button>
      </form>
    </article>
  );
}
export function Ticket({ ticket }) {
  const [result, set] = useState(),
    [error, fail] = useState("");
  useEffect(() => {
    let stopped = false,
      timer;
    async function check() {
      try {
        const r = await submit({ ticket });
        if (stopped) return;
        set(r);
        if (["queued", "reviewing", "supported", "retry"].includes(r.state))
          timer = setTimeout(check, 60000);
      } catch (e) {
        if (!stopped) fail(e.message);
      }
    }
    check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [ticket]);
  if (error)
    return (
      <article>
        <p role="alert">{error}</p>
        <button className="link" onClick={() => location.reload()}>
          Retry
        </button>
      </article>
    );
  if (!result) return <p role="status">Checking status…</p>;
  const { kind, program, field, received, state, change, reviews, issue } =
    result;
  const ask = kind === "question";
  const [title, detail] = (ask ? questionStages : stages)[state];
  const x = book.programs.find((x) => x.id === program);
  return (
    <article>
      <div className="heading">
        <div className="eyebrow">
          <span className="bar" />{" "}
          {new Date(received).toLocaleDateString("en-US")} ·{" "}
          {ask ? "Research request" : x?.name + " / " + field}
        </div>
        <h1>{title}</h1>
        <p>{detail}</p>
      </div>
      <section className="card tracking">
        <h3>
          <LockKeyhole size={16} /> Keep this private link
        </h3>
        <p>
          Bookmark this page or save the link to check progress. Anyone with the
          link can see the review status.
        </p>
        <CopyLink url={location.href} label="Copy tracking link" />
        {issue && (
          <a
            className="link text"
            target="_blank"
            rel="noreferrer"
            href={issueBase + issue}
          >
            Follow issue #{issue} <ArrowUpRight size={15} />
          </a>
        )}
      </section>
      {change && <p>{change.summary}</p>}
      {reviews?.map((r, i) => (
        <section className="card tracking" key={i}>
          <b>
            Review {i + 1} · {r.verdict} · {r.actions} web actions
          </b>
          <p>{r.reason}</p>
          {r.sources.map((s) => (
            <a
              key={s}
              className="link text"
              href={s}
              target="_blank"
              rel="noreferrer"
            >
              {new URL(s).hostname}
              <ArrowUpRight size={15} />
            </a>
          ))}
        </section>
      ))}
      {x && (
        <div className="between">
          <a className="link text" href={x.href || "/reports/" + x.id}>
            Read report <ArrowRight size={15} />
          </a>
          <a className="link" href={"#correct/" + x.id}>
            Submit more evidence
          </a>
        </div>
      )}
    </article>
  );
}
export function Changes({ x }) {
  const items = history.filter((t) => t.program === x.id);
  return !items.length ? null : (
    <section className="card prose">
      <h3>Correction history</h3>
      {items.map((t) => (
        <p key={t.key}>
          {t.date} · {t.summary}{" "}
          <a className="text" href={t.source} rel="noreferrer" target="_blank">
            Source
          </a>
        </p>
      ))}
    </section>
  );
}
