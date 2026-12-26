"use client";
import { useRef, useState } from "react";
import {
  Share2,
  Link2,
  Download,
  X,
  MessageSquarePlus,
  ArrowUpRight,
} from "lucide-react";
import { card } from "./card.mjs";

export function CopyLink({ url, label = "Copy link" }) {
  const [status, set] = useState("");
  return (
    <>
      <button
        className="link"
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set("Copied");
          } catch {
            set("Select link");
          }
        }}
      >
        <Link2 size={16} />
        <span aria-live="polite">{status || label}</span>
      </button>
      {status === "Select link" && (
        <input
          readOnly
          aria-label="Link to copy"
          onFocus={(e) => e.target.select()}
          value={url}
        />
      )}
    </>
  );
}
export default function Share({ x }) {
  const ref = useRef(null);
  const { url, title, path, summary } = card(x);
  const encoded = encodeURIComponent(url);
  const text = title + " · " + summary;
  return (
    <>
      <div className="reportTools">
        <button className="primary" onClick={() => ref.current.showModal()}>
          <Share2 size={17} /> Share report card
        </button>
        <a href={"#correct/" + x.id} className="link text">
          <MessageSquarePlus size={16} /> Suggest a correction
        </a>
      </div>
      <dialog
        className="shareBox"
        ref={ref}
        aria-label="Share report card"
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <section>
          <div className="between">
            <b>Share report card</b>
            <button aria-label="Close" onClick={() => ref.current.close()}>
              <X size={20} />
            </button>
          </div>
          <img
            width="1200"
            height="630"
            src={path}
            alt={text + " " + x.metric + " " + x.unit}
          />
          <div className="shareActions">
            <CopyLink url={url} />
            <a
              href={
                "https://twitter.com/intent/tweet?text=" +
                encodeURIComponent(text) +
                "&url=" +
                encoded
              }
              target="_blank"
              rel="noreferrer"
            >
              Post on X <ArrowUpRight size={15} />
            </a>
            <a
              href={
                "https://www.linkedin.com/sharing/share-offsite/?url=" + encoded
              }
              target="_blank"
              rel="noreferrer"
            >
              LinkedIn <ArrowUpRight size={15} />
            </a>
            <a href={path} download={"common-good-" + x.id + ".png"}>
              <Download size={16} /> Save PNG
            </a>
          </div>
        </section>
      </dialog>
    </>
  );
}
