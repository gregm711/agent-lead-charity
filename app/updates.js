"use client";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { recordTraffic } from "./traffic.mjs";
import { subscriber } from "./beta.mjs";

export function Updates({ page = false }) {
  const [status, set] = useState(""),
    [error, fail] = useState("");
  async function join(event) {
    event.preventDefault();
    if (status === "busy") return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.consent = true;
    fail("");
    try {
      subscriber(data);
    } catch {
      fail("Enter a valid email address.");
      return;
    }
    set("busy");
    try {
      const res = await fetch("/api/beta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        fail(result.error || "Try again in a moment.");
        set("");
        return;
      }
      set("done");
      recordTraffic("form");
    } catch {
      fail("Couldn’t save your email. Please try again.");
      set("");
    }
  }
  const Title = page ? "h1" : "h2";
  return (
    <section
      className={page ? "signup standalone" : "signup wrap"}
      aria-label="Beta and research updates"
    >
      <div>
        <div className="eyebrow">
          <Mail size={15} /> Early access
        </div>
        <Title>Follow the research</Title>
        <p>
          Join the beta list for invitations, new reviews and updates when the
          evidence changes our minds.
        </p>
      </div>
      {status === "done" ? (
        <div role="status" className="joined">
          <CheckCircle2 size={22} />
          You’re on the beta list. Thank you!
        </div>
      ) : (
        <form onSubmit={join}>
          <div className="subscribeRow">
            <input
              name="email"
              required
              type="email"
              maxLength="254"
              autoComplete="email"
              placeholder="Your email address"
              aria-label="Your email address"
            />
            <input name="fax" hidden tabIndex="-1" autoComplete="off" />
            <button className="primary" disabled={status === "busy"}>
              {status === "busy" ? "Saving…" : "Join the beta"}{" "}
              <ArrowRight size={16} />
            </button>
          </div>
          <small>
            By joining, you agree to occasional Common Good emails. Your address
            stays private. You can opt out by replying to any update.
          </small>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </section>
  );
}
