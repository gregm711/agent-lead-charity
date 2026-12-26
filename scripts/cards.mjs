import { gradeFor } from "../app/grades.mjs";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { describe, dollars } from "../app/usaid.mjs";
import { card } from "../app/card.mjs";
const book = JSON.parse(readFileSync("public/reviews.json"));
mkdirSync("public/cards", { recursive: true });
for (const [alias, file] of [
  ["DM", "@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal"],
  ["News", "@fontsource/newsreader/files/newsreader-latin-400-normal"],
]) {
  if (!GlobalFonts.registerFromPath("node_modules/" + file + ".woff2", alias))
    throw Error(file);
}
const navy = "#122458",
  blue = "#294bd8",
  ink = "#171d30",
  paper = "#fafaf6",
  gray = "#555e74";
for (const x of book.programs) {
  const { grade, count, path, band } = card(x);
  const c = createCanvas(1200, 630),
    g = c.getContext("2d");
  function label(text, left, y, size, max, color = ink, font = "600 DM") {
    const [weight, family] = font.split(" ");
    do {
      g.font = weight + " " + size-- + "px " + family;
    } while (g.measureText(text).width > max && size > 17);
    if (g.measureText(text).width > max) throw Error(text);
    g.fillStyle = color;
    g.fillText(text, left, y);
  }
  function circle(a, b, r, color) {
    g.beginPath();
    g.arc(a, b, r, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  g.fillStyle = paper;
  g.fillRect(0, 0, 1200, 630);
  g.fillStyle = navy;
  g.fillRect(810, 0, 390, 630);
  g.fillStyle = blue;
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(83, 73);
    g.rotate((i * Math.PI) / 2);
    g.beginPath();
    g.moveTo(-2, -2);
    g.bezierCurveTo(-14, 0, -23, -4, -22, -16);
    g.bezierCurveTo(-11, -17, -4, -11, -2, -2);
    g.fill();
    g.restore();
  }
  label("Common Good", 123, 85, 36, 310);
  label(book.asOf, 610, 81, 23, 150, gray);
  label(x.category.toUpperCase() + "   /   " + x.place, 60, 161, 23, 690, blue);
  const words = x.name.split(" ");
  g.font = "400 74px News";
  let lines = [x.name];
  if (g.measureText(x.name).width > 694 && words.length > 1) {
    const pairs = words
      .slice(1)
      .map((_, i) => [
        words.slice(0, i + 1).join(" "),
        words.slice(i + 1).join(" "),
      ]);
    const width = (l) => Math.max(...l.map((t) => g.measureText(t).width));
    lines = pairs.sort((a, b) => width(a) - width(b))[0];
  }
  lines.forEach((line, i) =>
    label(
      line,
      57,
      lines.length === 1 ? 273 : 244 + i * 70,
      76,
      700,
      ink,
      "400 News",
    ),
  );
  label(x.program, 61, 365, 34, 696, gray, "400 DM");
  g.fillStyle = "#cbd0d7";
  g.fillRect(60, 403, 690, 2);
  label(x.metric, 60, 485, 56, 695, blue);
  label(x.unit.replaceAll("₂", "2"), 61, 531, 28, 700);
  label(x.period, 61, 578, 22, 690, gray, "400 DM");
  g.textAlign = "center";
  circle(1005, 231, 149, "#465788");
  circle(1005, 231, 143, navy);
  if (grade) {
    g.beginPath();
    g.arc(1005, 231, 146, -Math.PI / 2, ((count - 1) * Math.PI) / 2);
    g.strokeStyle = band.color;
    g.lineWidth = 9;
    g.lineCap = "round";
    g.stroke();
  }

  label(grade ? "PROGRAM EVIDENCE" : "POOLED FUND", 1005, 58, 23, 330, paper);
  label(grade || "—", 1005, 303, 200, 275, band?.color ?? paper, "400 News");
  label(
    grade ? count + " of 4 checks met" : "Assessed separately",
    1005,
    428,
    30,
    340,
    paper,
  );
  for (let i = 0; i < 4 && grade; i++) {
    g.fillStyle = i < count ? band.color : "#465788";
    g.fillRect(869 + i * 71, 459, 60, 12);
  }
  label(
    grade ? band.label + " evidence" : "No program grade for",
    1005,
    542,
    24,
    350,
    paper,
    "400 DM",
  );
  label(
    grade ? "for this program" : "a portfolio of grants",
    1005,
    575,
    24,
    350,
    paper,
    "400 DM",
  );
  writeFileSync("public" + path, await c.encode("png"));
}

const report = describe(
  JSON.parse(readFileSync("public/usaid-tree.json")),
  JSON.parse(readFileSync("public/usaid.json")),
);
const c = createCanvas(1200, 630),
  g = c.getContext("2d");
g.fillStyle = paper;
g.fillRect(0, 0, 1200, 630);
g.fillStyle = navy;
g.fillRect(780, 0, 420, 630);
function line(t, x, y, font, color = ink) {
  g.font = font;
  g.fillStyle = color;
  g.fillText(t, x, y);
}
line("Common Good   /   FY2024", 62, 92, "600 32px DM", blue);
line("Inside USAID", 55, 249, "400 109px News");
line("Where did the money go?", 62, 313, "400 43px DM", gray);
for (const [i, [key, v]] of Object.entries(
  Object.entries(report.stats.totals),
)) {
  const y = 405 + 85 * Number(i);
  line(
    key === "contracts" ? "Contracts & vehicles" : "Financial assistance",
    62,
    y,
    "600 27px DM",
  );
  line(dollars(v), 542, y, "600 27px DM");
  g.fillStyle = "#e4e8f4";
  g.fillRect(62, y + 18, 610, 10);
  g.fillStyle = blue;
  g.fillRect(
    62,
    y + 18,
    (610 * v) /
      (report.stats.totals.assistance + report.stats.totals.contracts),
    10,
  );
}
g.textAlign = "center";
const band = gradeFor(report.summary.weighted);
line("SAMPLE EVIDENCE", 990, 91, "600 27px DM", paper);
for (const n of [100, report.summary.weighted]) {
  g.beginPath();
  g.arc(990, 302, 155, -Math.PI / 2, (Math.PI * 2 * n) / 100 - Math.PI / 2);
  g.strokeStyle = n === 100 ? "#465788" : band.color;
  g.lineWidth = 11;
  g.stroke();
}
line(band.letter, 990, 338, "700 182px DM", band.color);
line(
  report.summary.weighted.toFixed(1) + " / 100",
  990,
  393,
  "600 30px DM",
  paper,
);
line(band.label + " evidence", 990, 527, "700 39px DM", band.color);
line(
  report.summary.count + " awards · Dollar weighted",
  990,
  572,
  "400 24px DM",
  paper,
);
writeFileSync("public/cards/usaid.png", await c.encode("png"));
