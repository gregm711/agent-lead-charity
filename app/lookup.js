"use client";
import { useId, useState, useRef } from "react";
import { Search, X, ArrowUpRight } from "lucide-react";
import { findPrograms } from "./search.mjs";

export const agency = {
  id: "usaid",
  name: "USAID",
  finance: { entity: "United States Agency for International Development" },
  program: "Funding tree · FY2024",
};
const destination = (x) => (x.id === "usaid" ? "/usaid" : "/reports/" + x.id);
export default function Lookup({ pool, query, change, home = false }) {
  const [term, set] = useState("");
  const value = query ?? term;
  const update = change ?? set;
  const [open, show] = useState(false);
  const [index, select] = useState(-1);
  const id = useId(),
    input = useRef(null);
  const matches = findPrograms(
    value.trim() ? [...pool, agency] : pool,
    value,
  ).slice(0, 5);
  const visible = open && !!value.trim();
  const active = visible ? matches[index] : undefined;
  function edit(text) {
    update(text);
    show(true);
    select(-1);
  }
  function key(e) {
    if (e.key === "Escape") {
      show(false);
      select(-1);
      return;
    }
    if (!value.trim() || !matches.length || e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && visible) {
      e.preventDefault();
      location.href = destination(active || matches[0]);
    } else if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      show(true);
      select(
        e.key === "ArrowDown"
          ? (index + 1) % matches.length
          : index <= 0
            ? matches.length - 1
            : index - 1,
      );
    }
  }
  return (
    <div
      className={"lookup" + (home ? " homeLookup" : "")}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
    >
      <div className="search">
        <Search size={19} />
        <input
          ref={input}
          role="combobox"
          aria-expanded={visible}
          aria-controls={visible ? id : undefined}
          aria-autocomplete="list"
          aria-activedescendant={active ? id + index : undefined}
          autoComplete="off"
          aria-label="Search organizations"
          maxLength={100}
          placeholder="Search by organization name"
          value={value}
          onFocus={() => show(true)}
          onClick={() => show(true)}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={key}
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              edit("");
              input.current.focus();
            }}
          >
            <X size={17} />
          </button>
        )}
      </div>
      {visible && (
        <div className="suggestions">
          <div role="listbox" id={id} aria-label="Matching organizations">
            {matches.map((x, i) => (
              <a
                role="option"
                aria-selected={active === x}
                id={id + i}
                key={x.id}
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => select(i)}
                href={destination(x)}
              >
                <div>
                  <b>{x.name}</b>
                  <small>{x.program}</small>
                </div>
                <ArrowUpRight size={17} />
              </a>
            ))}
          </div>
          {!matches.length && (
            <p role="status">
              No matches{home ? "" : " with these filters"}.{" "}
              <a className="text" href="#submit">
                Suggest a program
              </a>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
