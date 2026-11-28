// Chart color helpers: charts pull their palette from CSS custom properties
// so they follow the active theme, plus the shared Chart.js style fragments
// that keep every chart on the dashboard reading as one family.

export function cssVar(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

export function chartColors() {
  return {
    grid: cssVar("--chart-grid"),
    text: cssVar("--chart-text"),
    dayMarker: cssVar("--chart-day-marker"),
    tooltipBg: cssVar("--chart-tooltip-bg"),
    tooltipBorder: cssVar("--chart-tooltip-border"),
    tooltipText: cssVar("--chart-tooltip-text"),
  };
}

// Canvas cannot resolve var(), so the mono stack is spelled out here. Keep
// in sync with --font-mono (themes.css) — covered by tests/fonts.test.js.
export function chartTickFont() {
  return { size: 11, family: "'SF Mono', Menlo, Consolas, monospace" };
}

export function chartTooltip(colors, callbacks) {
  return {
    backgroundColor: colors.tooltipBg,
    borderColor: colors.tooltipBorder,
    borderWidth: 1,
    titleColor: colors.tooltipText,
    bodyColor: colors.tooltipText,
    callbacks: callbacks,
  };
}

// Resolve a CSS color expression to a canvas-safe rgb() string by letting the
// browser compute it on a throwaway element (handles var()/color-mix(), which
// canvas fillStyle may not accept directly). Returns the input unchanged
// without a DOM, so config builders stay testable under node:test.
export function resolveCssColor(expr) {
  if (typeof document === "undefined" || !document.body) {
    return expr;
  }
  const probe = document.createElement("span");
  probe.style.display = "none";
  probe.style.color = expr;
  document.body.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  document.body.removeChild(probe);
  return resolved || expr;
}

// Categorical palette for series and label chips: the --data-1..8 tokens
// from themes.css (Arco's data families at each theme's text-safe tier),
// resolved through the computed style so charts and chips follow the theme.
// Outside a browser (node tests) the computed style does not exist, so the
// light-theme literals stand in — the values are only asserted for shape
// and determinism there, never rendered.
const DATA_FALLBACK = [
  "#206ccf",
  "#a64500",
  "#006622",
  "#551db0",
  "#03616c",
  "#a11069",
  "#8a0993",
  "#4e5969",
];
const PALETTE = DATA_FALLBACK.map((_, i) => `--data-${i + 1}`);

function dataPalette() {
  if (typeof getComputedStyle !== "function") return [...DATA_FALLBACK];
  const resolved = PALETTE.map((name) => cssVar(name));
  return resolved.every(Boolean) ? resolved : [...DATA_FALLBACK];
}

export function barColors() {
  return dataPalette();
}

// Deterministic label -> palette color (djb2), so a label keeps one color
// across the usage charts and every chip on the dashboard.
export function labelColor(label) {
  let hash = 5381;
  const text = String(label || "");
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  }
  return dataPalette()[Math.abs(hash) % PALETTE.length];
}

// Inline style string for a usage-label chip (drives --label-color).
export function labelChipStyle(label) {
  return "--label-color: " + labelColor(label);
}
