// Sample the public-domain World Atlas once, so the browser only needs a small
// list of land spans. Equally spaced points along each parallel wrap the sphere.
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import fs from "node:fs";
const atlas = JSON.parse(
  fs.readFileSync("node_modules/world-atlas/land-110m.json"),
);
const land = feature(atlas, atlas.objects.land);
const bands = [];
for (let row = -80; row <= 80; row++) {
  const lat = row * 1.1;
  const count = Math.round(330 * Math.cos((lat * Math.PI) / 180));
  const spans = [];
  let inside = false;
  for (let col = 0; col <= count; col++) {
    const hit =
      col < count &&
      geoContains(land, [((col + 0.5) * 360) / count - 180, lat]);
    if (hit !== inside) spans.push(col);
    inside = hit;
  }
  if (spans.length) bands.push([+lat.toFixed(1), count, ...spans]);
}
fs.writeFileSync(
  "app/land.json",
  "[\n" + bands.map((row) => JSON.stringify(row)).join(",\n") + "\n]\n",
);
