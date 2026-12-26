"use client";
import { useEffect, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  Search,
  BookOpen,
  Activity,
  Check,
} from "lucide-react";
import book from "../public/reviews.json";
import { frame } from "./timeline.mjs";

const all = book.programs;
const byId = Object.fromEntries(all.map((p) => [p.id, p]));
const recorded = all
  .filter((p) => p.session && !p.overlooked)
  .map((p) => ({
    id: p.id,
    start: Date.parse(p.session.start),
    end: Date.parse(p.session.end),
  }));
const first = Math.min(...recorded.map((r) => r.start));
const last = Math.max(...recorded.map((r) => r.end));
const stamp = (t) => new Date(t).toISOString().slice(11, 19);
const clock = (t) =>
  Math.floor(t / 60000) +
  ":" +
  String(Math.floor(t / 1000) % 60).padStart(2, "0");
export default function Lab() {
  const [at, time] = useState(first + 1000),
    [running, set] = useState(false),
    [live, connect] = useState(null);
  useEffect(() => {
    let stop = false;
    set(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    async function refresh() {
      if (document.hidden) return;
      try {
        const data = await (
          await fetch("/api/lab", {
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
          })
        ).json();
        if (!stop)
          connect(
            data.run && Date.now() - data.run.at < 100000 ? data.run : null,
          );
      } catch {
        if (!stop) connect(null);
      }
    }
    refresh();
    const interval = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stop = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  useEffect(() => {
    if (live || !running) return;
    const id = setInterval(() => {
      if (!document.hidden) time((t) => Math.min(t + 2000, last));
    }, 160);
    return () => clearInterval(id);
  }, [running, live]);
  useEffect(() => {
    if (at === last) set(false);
  }, [at]);
  const jobs = live?.jobs || recorded;
  const now = live?.at || at;
  const { active, completed } = frame(jobs, now);
  const end = !live && at === last;
  const playing = !!live || running;
  const feed = completed.slice(0, 6);
  const cards = active.concat(completed).slice(0, 6);
  return (
    <>
      <div className="labHead">
        <div className="heading">
          <div className="eyebrow">
            <span className="bar" /> Research lab
          </div>
          <h1>Inside Civilization</h1>
          <p>
            Follow up to six parallel sessions as agents work through{" "}
            {recorded.length} questions. Open any organization to inspect the
            published evidence.
          </p>
        </div>
        <a className="link text" href="#activity">
          Research log <ArrowRight size={16} />
        </a>
      </div>
      <section className={"stage" + (playing ? " moving" : "")}>
        <div className="labHead">
          <b className={"runState" + (live ? " live" : "")}>
            <Activity size={16} />
            {live ? "Live survey" : "Recorded replay"}
          </b>
          <small>
            {new Date(now).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}{" "}
            · {stamp(now)} UTC
          </small>
        </div>
        <div className="network">
          <svg
            viewBox="0 0 1000 300"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {cards.map((j, i) => (
              <path
                key={i}
                className={active.includes(j) ? "working" : ""}
                d={`M500 150 C${i < 3 ? 406 : 594} 150 ${i < 3 ? 400 : 600} ${50 + (i % 3) * 100} ${i < 3 ? 295 : 705} ${50 + (i % 3) * 100}`}
              />
            ))}
          </svg>
          <div className="nucleus">
            <b>{active.length}</b>
            <span>{end ? "Finished" : "Researching"}</span>
          </div>
          {cards.map((j, i) => (
            <a
              key={j.id}
              className={"node " + (active.includes(j) ? "active" : "")}
              href={"#" + j.id}
              style={{ gridColumn: i < 3 ? 1 : 3, gridRow: (i % 3) + 1 }}
            >
              {active.includes(j) ? <Search size={16} /> : <Check size={16} />}
              <span>
                <b>{byId[j.id].name}</b>
                <small>
                  {active.includes(j) ? byId[j.id].program : "Draft returned"}
                </small>
              </span>
            </a>
          ))}
        </div>
        <div className="scrub">
          {!live && (
            <>
              <button
                aria-label={
                  end
                    ? "Restart replay"
                    : running
                      ? "Pause replay"
                      : "Play replay"
                }
                onClick={() => {
                  if (end) time(first);
                  set(!running);
                }}
              >
                {end ? (
                  <RotateCcw size={17} />
                ) : running ? (
                  <Pause size={16} />
                ) : (
                  <Play size={16} />
                )}
              </button>
              <input
                type="range"
                aria-label="Replay position"
                aria-valuetext={clock(at - first)}
                min={first}
                max={last}
                step="1000"
                value={at}
                onChange={(e) => {
                  set(false);
                  time(+e.target.value);
                }}
              />
              <small>
                {clock(at - first)} / {clock(last - first)}
              </small>
            </>
          )}
          <b>
            {completed.length} of {recorded.length} finished
          </b>
        </div>
      </section>
      <p className="labNote">
        {live
          ? "Times come from the survey worker. This page refreshes every 30 seconds."
          : "No live survey signal. This accelerated replay uses recorded start and finish times."}{" "}
        Each session used Codex. The lines show work assigned to the same batch.
        A finished draft still needs checking before publication.
      </p>
      <div className="labBottom">
        <section>
          <h2>{live ? "Recent activity" : "Activity in this replay"}</h2>
          {feed.length ? (
            feed.map((j) => (
              <a key={j.id} className="feedRow" href={"#" + j.id}>
                <time>{stamp(j.end)}</time>
                <b>{byId[j.id].name}</b>
                <small>
                  {live
                    ? "Draft ready"
                    : byId[j.id].webActions + " web actions"}
                </small>
                <ArrowRight size={14} />
              </a>
            ))
          ) : (
            <p className="labNote">
              The first six sessions have begun. Their drafts will appear here
              as they finish.
            </p>
          )}
        </section>
        <section className="flow">
          <h2>How it works</h2>
          <h3>
            <Search size={16} />
            1. Choose a question
          </h3>
          <p>
            In this survey we supplied a list of organizations. In an open
            inquiry the agents can choose their own leads and divide the work.
          </p>
          <h3>
            <BookOpen size={16} />
            2. Check the case
          </h3>
          <p>
            Research sessions read reports and look for comparisons. A separate
            review checks claims, sources and what the numbers count.
          </p>
          <h3>
            <Check size={16} />
            3. Publish the gaps
          </h3>
          <p>
            A documented service can still lack evidence of impact. A grade
            records which checks passed. An owner must approve any real gift.
          </p>
          <a className="link text" href="#method">
            See the grading rules <ArrowRight size={15} />
          </a>
        </section>
      </div>
      <div className="between">
        <a className="link" href="/reviews.json" download>
          Download the data and timing
        </a>
        <a className="link text" href="#research">
          See every review <ArrowRight size={16} />
        </a>
      </div>
    </>
  );
}
