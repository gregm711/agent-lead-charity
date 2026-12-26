"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  MoveHorizontal,
} from "lucide-react";
import { draw, places } from "./earth.mjs";
import book from "../public/reviews.json";

const tour = places.map(([id]) => book.programs.find((x) => x.id === id));
const wrap = (n) => (n + places.length) % places.length;
const delta = (n) => n - 360 * Math.round(n / 360);
const target = (i) => [places[i][1] - 39, 12 + places[i][2] * 0.54];

export default function Globe() {
  const canvas = useRef(null),
    control = useRef(null);
  const [index, select] = useState(0),
    [playing, play] = useState(false);
  const program = tour[index];
  useEffect(() => {
    const el = canvas.current,
      ctx = el.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let running = !motion.matches,
      hover = false,
      visible = false;
    let lon = 18,
      lat = 22,
      time = 0,
      age = 0,
      i = 0,
      frame = 0,
      last = 0;
    let drag = null,
      pins = [],
      compact = false,
      width = 0;
    let aim = target(i),
      dirty = true;
    play(running);
    function paint() {
      pins = draw(ctx, lon, lat, time, i, !!drag?.moved, compact);
      dirty = false;
    }
    function request() {
      if (!frame && visible && !document.hidden)
        frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      frame = 0;
      if (!visible || document.hidden) return;
      const auto = running && !hover && !drag;
      const elapsed = now - last;
      if (!aim && !drag && elapsed < 30 && !dirty) {
        request();
        return;
      }
      const dt = Math.min(0.064, elapsed * 0.001);
      last = now;
      if (auto) {
        time += dt;
        age += dt;
        if (age >= 8) choose(i + 1, false);
        if (!aim) lon += dt * 1.8;
      }
      if (aim && !drag) {
        const dx = delta(aim[0] - lon),
          dy = aim[1] - lat;
        const k =
          motion.matches || Math.abs(dx) + Math.abs(dy) < 0.3
            ? 1
            : 1 - Math.exp(-dt * 3.7);
        lon += dx * k;
        lat += dy * k;
        if (k === 1) aim = null;
      }
      paint();
      if (auto || (aim && !drag)) request();
    }
    function changeRun(on) {
      running = on;
      play(on);
      if (!on) aim = null;
      else {
        age = 0;
        aim = target(i);
      }
      dirty = true;
      request();
    }
    function choose(next, manual = true) {
      if (manual) changeRun(false);
      i = wrap(next);
      select(i);
      age = 0;
      aim = target(i);
      dirty = true;
      request();
    }
    function hit(e) {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) * 700) / r.width,
        y = ((e.clientY - r.top) * 500) / r.height;
      let best = -1,
        dist = compact ? 32 : 16;
      pins.forEach(([px, py, z], idx) => {
        const d = Math.hypot(x - px, y - py);
        if (z > 0.04 && d < dist) {
          best = idx;
          dist = d;
        }
      });
      return best;
    }
    function down(e) {
      if (e.button !== 0 || !e.isPrimary) return;
      el.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        lon,
        lat,
        moved: false,
      };
    }
    function move(e) {
      if (!drag) {
        const dot = hit(e);
        el.style.cursor = dot < 0 ? "grab" : "pointer";
        el.title =
          dot < 0 ? "Drag to rotate" : tour[dot].name + " · " + tour[dot].place;
        hover = dot >= 0;
        request();
        return;
      }
      if (e.pointerId !== drag.id) return;
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(x, y) < 5) return;
      // Preserve normal vertical scrolling when a swipe begins on the globe.
      if (!drag.moved && e.pointerType === "touch" && Math.abs(y) > Math.abs(x))
        return;
      if (!drag.moved) {
        drag.moved = true;
        el.dataset.dragging = "true";
        changeRun(false);
      }
      lon = drag.lon - (x * 225) / width;
      lat = Math.max(-66, Math.min(70, drag.lat + (y * 170) / width));
      dirty = true;
      request();
    }
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      hover = false;
      delete el.dataset.dragging;
      if (!moved && e.type === "pointerup") {
        const idx = hit(e);
        if (idx >= 0) choose(idx);
        else changeRun(!running);
      } else if (moved) {
        paint();
        let best = 0.04;
        pins.forEach(([, , z], idx) => {
          if (z > best) {
            i = idx;
            best = z;
          }
        });
        select(i);
      }
      dirty = true;
      request();
    }
    function leave() {
      hover = false;
      request();
    }
    function preference() {
      changeRun(!motion.matches);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      request();
    });
    const resize = new ResizeObserver(() => {
      width = el.getBoundingClientRect().width;
      if (!width) return;
      compact = width < 455;
      const scale = (Math.min(devicePixelRatio || 1, 2.5) * width) / 700;
      el.width = Math.round(scale * 700);
      el.height = Math.round(scale * 500);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      paint();
    });
    control.current = {
      next: (step) => choose(i + step),
      toggle: () => changeRun(!running),
      hold: (value) => {
        hover = value;
        request();
      },
    };
    observer.observe(el);
    resize.observe(el);
    document.addEventListener("visibilitychange", request);
    motion.addEventListener("change", preference);
    const events = {
      pointerdown: down,
      pointermove: move,
      pointerup: end,
      pointercancel: end,
      lostpointercapture: end,
      pointerleave: leave,
    };
    for (const [name, fn] of Object.entries(events))
      el.addEventListener(name, fn);
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", request);
      motion.removeEventListener("change", preference);
      for (const [name, fn] of Object.entries(events))
        el.removeEventListener(name, fn);
    };
  }, []);
  return (
    <section
      className="globe"
      aria-label="Explore program locations"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          control.current?.next(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <canvas width="700" height="500" aria-hidden="true" ref={canvas} />
      <a
        className="mapCard"
        href={"#" + program.id}
        aria-label={
          "Read the review of " +
          program.name +
          ", " +
          program.program +
          ", " +
          program.place
        }
        aria-live={playing ? "off" : "polite"}
        onMouseEnter={() => control.current?.hold(true)}
        onMouseLeave={() => control.current?.hold(false)}
        onFocus={() => control.current?.hold(true)}
        onBlur={() => control.current?.hold(false)}
      >
        <span key={program.id}>
          <small>{program.place}</small>
          <b>{program.program}</b>
        </span>
        <ArrowUpRight size={17} />
      </a>
      <div className="mapControls">
        <button
          aria-label="Previous location"
          title="Previous location"
          onClick={() => control.current?.next(-1)}
        >
          <ChevronLeft size={16} />
        </button>
        <span>
          <MoveHorizontal size={14} /> Drag to rotate
        </span>
        <button
          aria-label="Next location"
          title="Next location"
          onClick={() => control.current?.next(1)}
        >
          <ChevronRight size={16} />
        </button>
        <button
          aria-label={playing ? "Pause globe" : "Play globe"}
          title={playing ? "Pause globe" : "Play globe"}
          onClick={() => control.current?.toggle()}
        >
          {playing ? (
            <Pause fill="currentColor" size={13} />
          ) : (
            <Play fill="currentColor" size={13} />
          )}
        </button>
      </div>
    </section>
  );
}
