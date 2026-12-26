import { geoOrthographic, geoGraticule, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import fs from "node:fs";
const atlas = JSON.parse(
  fs.readFileSync("node_modules/world-atlas/land-50m.json"),
);
const land = feature(atlas, atlas.objects.land);
const p = geoOrthographic()
  .rotate([18, -20, -10])
  .translate([350, 248])
  .scale(213)
  .precision(0.45);
const path = geoPath(p);
let graphic = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 500" fill="none">
<defs>
<radialGradient id="o" cx=".28" cy=".23" r=".78"><stop stop-color="#fffefa"/><stop offset=".7" stop-color="#f1f5f8"/><stop offset="1" stop-color="#dfe7ff"/></radialGradient>
<linearGradient id="b" x2="0.86" y2="1"><stop stop-color="#2345cf"/><stop offset=".55" stop-color="#3258ea"/><stop offset="1" stop-color="#102fba"/></linearGradient>
<pattern id="dot" width="4.35" height="4.35" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.54" fill="white"/></pattern>
<mask id="h"><rect width="700" height="500" fill="url(#dot)"/></mask>
</defs>
<g stroke="#244acc" stroke-opacity=".22" stroke-width=".9">
<ellipse cx="350" cy="248" rx="344" ry="92" transform="rotate(-18 350 248)" stroke-dasharray="3 4"/>
<ellipse cx="350" cy="248" rx="302" ry="138" transform="rotate(29 350 248)"/>
<ellipse cx="350" cy="248" rx="260" ry="175" transform="rotate(-52 350 248)"/>
</g>
<circle cx="350" cy="248" r="213" fill="url(#o)" stroke="#b4c3f3"/>
<path d="${path(geoGraticule().step([15, 15])())}" stroke="#3651bd" stroke-opacity=".18" stroke-width=".8"/>
<path d="${path(land)}" fill="url(#b)" mask="url(#h)"/>
<g stroke="#2e52dc" stroke-width="1.15" stroke-opacity=".78">`;
const pts = [
  [-87, 42],
  [-0.2, 51],
  [9, 9],
  [36, -1],
  [-49, -15],
  [-17, 14],
  [31, 30],
].map(p);
for (const [i, j, lift] of [
  [0, 1, 95],
  [0, 5, 51],
  [1, 2, 36],
  [5, 4, 50],
  [3, 4, 27],
  [2, 3, 22],
  [1, 6, 22],
  [0, 4, 65],
]) {
  const [x, y] = pts[i],
    [u, v] = pts[j];
  graphic += `<path d="M${x} ${y} Q${(x + u) / 2 + (v - y) * 0.16} ${(y + v) / 2 - lift} ${u} ${v}"/>`;
}
graphic += '</g><g fill="#244bdf">';
for (const [x, y] of pts)
  graphic += `<circle cx="${x}" cy="${y}" r="11" fill="#274def" opacity=".18"/><circle cx="${x}" cy="${y}" r="5.5" stroke="white" stroke-width="2"/>`;
for (const [x, y] of [
  [70, 304],
  [592, 310],
  [551, 64],
  [103, 119],
  [620, 216],
  [142, 412],
  [596, 404],
]) {
  graphic += `<path d="M${x - 4} ${y}h8m-4 -4v8" stroke="#526cd5" opacity=".62"/>`;
}
graphic += "</g></svg>";
fs.writeFileSync("public/globe.svg", graphic);
