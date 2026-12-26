// Each of the five possible check counts has its own band. Averages can fall between counts.
export const bands = [
  {
    min: 0,
    letter: "F",
    label: "Minimal",
    color: "#ff8585",
    ink: "#691323",
    tint: "#ffebeb",
  },
  {
    min: 20,
    letter: "D",
    label: "Limited",
    color: "#ffac66",
    ink: "#783007",
    tint: "#ffefdf",
  },
  {
    min: 40,
    letter: "C",
    label: "Partial",
    color: "#ffda57",
    ink: "#624600",
    tint: "#fff6cf",
  },
  {
    min: 60,
    letter: "B",
    label: "Strong",
    color: "#b1e979",
    ink: "#28500b",
    tint: "#ecf9da",
  },
  {
    min: 80,
    letter: "A",
    label: "Extensive",
    color: "#50e3ad",
    ink: "#034b37",
    tint: "#d8f9ec",
  },
];

export function gradeFor(score) {
  if (!Number.isFinite(score) || score < 0 || score > 100) return null;
  // Assign the grade at the same precision readers see.
  const displayed = Number(score.toFixed(1));
  return bands.findLast((band) => displayed >= band.min);
}

export function gradeStyle(band) {
  return {
    "--grade-color": band.color,
    "--grade-ink": band.ink,
    "--grade-tint": band.tint,
  };
}
