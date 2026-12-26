import bands from "./land.json" with { type: "json" };

// Representative locations for the reviewed examples, not delivery addresses.
// The pooled fund has no single geography.
export const places = [
  ["ansh", 74, 27],
  ["water", 34, 1],
  ["cash", 33, -14],
  ["nets", 21, -3],
  ["seasonal", 13, 12],
  ["incentives", 6, 12],
  ["vitamin", -11, 10],
  ["chicago", -87.63, 41.88],
  ["housing", 25, 63],
];
const rad = Math.PI / 180,
  tau = Math.PI * 2;
const cx = 350,
  cy = 228,
  radius = 203;
const blue = "#284bd8";

function xyz(lon, lat) {
  const r = Math.cos(lat * rad);
  return [
    r * Math.sin(lon * rad),
    Math.sin(lat * rad),
    r * Math.cos(lon * rad),
  ];
}

const land = [];
for (const [lat, count, ...spans] of bands) {
  for (let i = 0; i < spans.length; i += 2) {
    for (let col = spans[i]; col < spans[i + 1]; col++)
      land.push(xyz(((col + 0.5) * 360) / count - 180, lat));
  }
}
const sites = places.map(([, lon, lat]) => xyz(lon, lat));
const grid = [];
for (let lat = -75; lat <= 75; lat += 15) {
  grid.push(Array.from({ length: 121 }, (_, j) => xyz(j * 3, lat)));
}
for (let lon = 0; lon < 360; lon += 15) {
  grid.push(Array.from({ length: 61 }, (_, j) => xyz(lon, j * 3 - 90)));
}

export function project(lon, lat) {
  const s = Math.sin(lon * rad),
    c = Math.cos(lon * rad);
  const u = Math.sin(lat * rad),
    v = Math.cos(lat * rad);
  return ([x, y, z]) => {
    const a = x * c - z * s,
      b = z * c + x * s,
      h = b * u - y * v;
    return [
      cx + radius * (0.985 * a + 0.174 * h),
      cy + radius * (0.985 * h - 0.174 * a),
      b * v + y * u,
    ];
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fillStyle = fill;
  ctx.fill();
}

function orbits(ctx, t) {
  for (const [w, h, angle, phase, speed] of [
    [342, 91, -18, 3.3, 0.13],
    [308, 136, 29, 4.14, -0.085],
    [246, 179, -52, 0.35, 0.1],
  ]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle * rad);
    ctx.strokeStyle = "#3659d53b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, w, h, 0, 0, tau);
    ctx.setLineDash(angle === -18 ? [3, 5] : []);
    ctx.stroke();
    const a = t * speed + phase,
      x = w * Math.cos(a),
      y = h * Math.sin(a);
    ctx.setLineDash([]);
    for (let i = 1; i <= 22; i++) {
      const b = a - i * speed * 0.07;
      circle(
        ctx,
        w * Math.cos(b),
        h * Math.sin(b),
        1.45 - i * 0.05,
        `rgba(50,90,228,${0.45 - i * 0.02})`,
      );
    }
    circle(ctx, x, y, 12, "#4365e216");
    circle(ctx, x, y, 6.8, "white");
    circle(ctx, x, y, 4.7, blue);
    ctx.restore();
  }
  for (const [x, y] of [
    [72, 310],
    [578, 329],
    [557, 54],
    [104, 106],
    [636, 200],
    [165, 409],
    [585, 395],
  ]) {
    ctx.strokeStyle = "#5474db8c";
    const r = 3.7 + 1.3 * Math.sin(t * 1.7 + y);
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
    ctx.stroke();
  }
}

export function draw(ctx, lon, lat, t, index, dragging, compact) {
  ctx.clearRect(0, 0, 700, 500);
  orbits(ctx, t);
  const map = project(lon, lat);
  const sea = ctx.createRadialGradient(268, 114, 24, 339, 211, 231);
  sea.addColorStop(0, "#fffefa");
  sea.addColorStop(0.65, "#f5f8ff");
  sea.addColorStop(0.92, "#e2eaff");
  sea.addColorStop(1, "#c8d7ff");
  circle(ctx, cx, cy, radius, sea);
  ctx.strokeStyle = "#b7c7f6";
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  for (const line of grid) {
    let visible = false;
    for (const point of line) {
      const [x, y, z] = map(point);
      if (z > 0) {
        if (visible) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      visible = z > 0;
    }
  }
  ctx.strokeStyle = "#3a5fc822";
  ctx.lineWidth = 0.85;
  ctx.stroke();

  const ink = ctx.createLinearGradient(240, 22, 418, 440);
  ink.addColorStop(0, "#4c73f9");
  ink.addColorStop(0.55, "#2546da");
  ink.addColorStop(1, "#142eb3");
  ctx.fillStyle = ink;
  ctx.beginPath();
  for (const point of land) {
    const [x, y, z] = map(point);
    if (z <= 0) continue;
    const r = (compact ? 1.86 : 1.63) * Math.sqrt(0.17 + 0.83 * z);
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, tau);
  }
  ctx.fill();
  ctx.restore();

  const pins = sites.map(map);
  const [px, py, pz] = pins[index];
  if (!dragging && pz > 0.04) {
    // A fine line joins the highlighted region to the program link.
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(
      px + 80,
      py - 32,
      compact ? 490 : 528,
      compact ? 424 : 364,
    );
    ctx.strokeStyle = "#ffffffce";
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.strokeStyle = "#274ddaab";
    ctx.lineWidth = 1.45;
    ctx.stroke();
  }
  const order = pins
    .map((_, i) => i)
    .filter((i) => i !== index)
    .concat(index);
  for (const i of order) {
    const [x, y, z] = pins[i];
    if (z < 0.04) continue;
    const active = i === index && !dragging;
    const r = (active ? 8 : 5.5) * (compact ? 1.38 : 1);
    if (active) {
      const phase = (t * 0.55) % 1;
      circle(
        ctx,
        x,
        y,
        r * (1.9 + 1.8 * phase),
        `rgba(255,160,22,${(1 - phase) * 0.36})`,
      );
    }
    circle(ctx, x, y, r + 4.5, "#1635b435");
    circle(ctx, x, y, r + 2.2, "#fff");
    circle(ctx, x, y, r, active ? "#ff9817" : blue);
    if (active) circle(ctx, x, y, 2.7, "#fff");
  }
  return pins;
}
