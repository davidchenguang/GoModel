// Guard test for the Arco component specs (DESIGN.md §5, P5).
//
// P5 aligned the checkbox, the switch, the button weight / border, the
// body typography and the toast with the compiled
// @arco-design/web-react@2.66.0 stylesheet. Those metrics are invisible in
// review — a 16px checkbox or a 600-weight button still renders, it just
// stops being an Arco button. This test makes the measured values
// mechanical instead:
//
//   - the checkbox is Arco's 14×14 box with its fill-3 / fill-4 /
//     primary-6 states;
//   - every switch track is 40×24 with a 16px thumb inset 4px and a
//     16px travel, and the OFF track uses Arco's fill-4;
//   - buttons keep Arco's weight (400), height (32px), padding (0 15px),
//     line height (22px) and the filled variants' transparent border;
//   - the body carries Arco's 14px / 1.5715 base typography;
//   - the toast is Arco's Message: a neutral popup surface whose icon
//     alone carries the status hue;
//   - no surface composes a background from the page color (P8): nested
//     bands ride the fill layer, segmented controls use the checked-radio
//     surface, budget bars follow Arco's Progress anatomy, and danger
//     outline buttons use the -1/-2 token pair.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");

const FORMS = readFileSync(join(SRC, "styles/forms.css"), "utf8");
const BUTTONS = readFileSync(join(SRC, "styles/buttons.css"), "utf8");
const BASE = readFileSync(join(SRC, "styles/base.css"), "utf8");
const THEMES = readFileSync(join(SRC, "styles/themes.css"), "utf8");
const TABLES = readFileSync(join(SRC, "styles/tables.css"), "utf8");
const FLASH = readFileSync(
  join(SRC, "lib/components/organisms/FlashMessages.svelte"),
  "utf8",
);
const PAGE_GLOBALS = readFileSync(join(SRC, "styles/page-globals.css"), "utf8");
const PROVIDER_STATUS = readFileSync(
  join(SRC, "pages/overview/ProviderStatusSection.svelte"),
  "utf8",
);
const CONVERSATION = readFileSync(
  join(SRC, "pages/requests/ConversationDrawer.svelte"),
  "utf8",
);

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/**
 * The declarations of the first rule whose selector list is exactly this
 * selector. The whole list must match: a lookup for "body" must not land
 * on "html, body", and a lookup for ".alias-toggle" must not land on
 * ".alias-toggle-track".
 */
function rule(css, selector) {
  const flat = stripComments(css);
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`${escaped}\\s*\\{`, "g");
  const wanted = selector.replace(/\s+/g, " ").trim();
  let m;
  while ((m = re.exec(flat))) {
    // The text between the previous rule boundary and this selector is
    // the rest of the selector list.
    const before = flat.slice(0, m.index);
    const boundary = Math.max(before.lastIndexOf("}"), before.lastIndexOf("{"));
    const prelude = before.slice(boundary + 1);
    const open = flat.indexOf("{", m.index);
    const own = flat.slice(m.index, open).trim().replace(/\s+/g, " ");
    const list = prelude
      .split(",")
      .map((s) => s.trim().replace(/\s+/g, " "))
      .filter(Boolean)
      .concat(own)
      .join(", ");
    if (list !== wanted) continue;
    let depth = 0;
    for (let i = open; i < flat.length; i++) {
      if (flat[i] === "{") depth++;
      else if (flat[i] === "}") {
        depth--;
        if (depth === 0) return flat.slice(open + 1, i);
      }
    }
    return null;
  }
  return null;
}

/** One declaration's value inside a rule body, or undefined. */
function decl(body, property) {
  if (!body) return undefined;
  const m = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(body);
  return m ? m[1].trim() : undefined;
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (full.endsWith(".css") || full.endsWith(".svelte")) out.push(full);
  }
  return out;
}

/** The CSS of a file: a .css file whole, a .svelte file's <style> blocks. */
function cssOf(path) {
  const text = readFileSync(path, "utf8");
  if (!path.endsWith(".svelte")) return text;
  const blocks = [];
  const re = /<style[^>]*>([\s\S]*?)<\/style>/g;
  let m;
  while ((m = re.exec(text))) blocks.push(m[1]);
  return blocks.join("\n");
}

test("the checkbox is Arco's 14×14 box", () => {
  const body = rule(FORMS, 'input[type="checkbox"]');
  assert.ok(body, "forms.css must style input[type=checkbox]");
  assert.equal(decl(body, "appearance"), "none");
  assert.equal(decl(body, "width"), "14px");
  assert.equal(decl(body, "height"), "14px");
  assert.equal(decl(body, "border-radius"), "var(--radius-control)");
  // Arco's unchecked box: a 2px fill-3 border over a bg-2 surface
  // (.arco-checkbox-mask). The app's tokens: --border is fill-3 and
  // --bg-surface is bg-2 (DESIGN.md §4.2 / §4.3).
  assert.equal(decl(body, "border"), "2px solid var(--border)");
  assert.equal(decl(body, "background-color"), "var(--bg-surface)");
});

test("the checkbox keeps Arco's hover and checked states", () => {
  const hover = rule(FORMS, 'input[type="checkbox"]:hover:not(:disabled)');
  assert.ok(hover, "the checkbox must have a hover state");
  // fill-4 on hover (.arco-checkbox:hover .arco-checkbox-mask).
  assert.equal(decl(hover, "border-color"), "var(--border-strong)");

  const checked = rule(
    FORMS,
    'input[type="checkbox"]:checked,\ninput[type="checkbox"]:indeterminate',
  );
  assert.ok(checked, "checked and indeterminate share a rule");
  assert.equal(decl(checked, "border-color"), "transparent");
  assert.equal(decl(checked, "background-color"), "var(--primary)");

  // The glyph is an inline SVG (pseudo-elements do not render on <input>)
  // and its size must be explicit: an SVG without intrinsic dimensions
  // falls back to the 300×150 default object size.
  const tick = rule(FORMS, 'input[type="checkbox"]:checked');
  assert.match(decl(tick, "background-image") || "", /svg\+xml/);
  assert.equal(decl(tick, "background-size"), "10px 8px");
});

test("every switch track is Arco's 40×24 with a 16px thumb", () => {
  const tracks = [
    [FORMS, ".alias-toggle-track", ".alias-toggle-thumb"],
    [PROVIDER_STATUS, ".provider-status-toggle-track", ".provider-status-toggle-thumb"],
    [CONVERSATION, ".conversation-cache-switch", ".conversation-cache-switch-thumb"],
  ];
  for (const [css, trackSelector, thumbSelector] of tracks) {
    const track = rule(css, trackSelector);
    const thumb = rule(css, thumbSelector);
    assert.ok(track, `${trackSelector} must exist`);
    assert.ok(thumb, `${thumbSelector} must exist`);
    // .arco-switch { height: 24px; min-width: 40px }
    assert.equal(decl(track, "width"), "40px");
    assert.equal(decl(track, "height"), "24px");
    // .arco-switch-dot { width: 16px; height: 16px; top: 4px; left: 4px }
    assert.equal(decl(thumb, "width"), "16px");
    assert.equal(decl(thumb, "height"), "16px");
    assert.equal(decl(thumb, "top"), "4px");
    assert.equal(decl(thumb, "left"), "4px");
    // Arco's easing, and no shadow on the knob (.arco-switch-dot has none).
    assert.match(decl(thumb, "transition") || "", /cubic-bezier\(0\.34, 0\.69, 0\.1, 1\)/);
    assert.equal(decl(thumb, "box-shadow"), undefined);
  }
});

test("the switch thumb travels 16px and the OFF track uses fill-4", () => {
  const travel = rule(FORMS, ".alias-toggle.enabled .alias-toggle-thumb");
  assert.ok(travel, "the enabled thumb must move");
  assert.equal(decl(travel, "transform"), "translateX(16px)");

  const off = rule(FORMS, ".alias-toggle-track");
  assert.equal(decl(off, "background"), "var(--switch-track)");
});

test("--switch-track carries Arco's fill-4 in both themes", () => {
  const values = [...THEMES.matchAll(/--switch-track:\s*([^;]+);/g)].map(
    (m) => m[1].trim(),
  );
  assert.equal(values.length, 2, "both themes define the switch track");
  // Arco's fill-4 through the fill layer: light neutral-4 (#C9CDD4), dark a
  // translucent white.
  assert.ok(values.every((v) => v === "var(--fill-4)"), values.join(" | "));
});

test("the dark border is Arco's border-2, not the legacy --color-border", () => {
  // Arco's tables, messages and dropdowns all separate with neutral-3
  // (dark #484849). #333335 is Arco's legacy --color-border token, consumed
  // by no 2.x component — it must not come back as the app's border.
  const dark = stripComments(
    THEMES.slice(0, THEMES.indexOf('[data-theme="light"]')),
  );
  assert.ok(/--border:\s*var\(--neutral-3\)/.test(dark));
  assert.ok(!/#333335/.test(dark));
});

test("buttons keep Arco's weight, height, padding and line height", () => {
  const btn = rule(BUTTONS, ".btn");
  assert.ok(btn, "buttons.css must define .btn");
  assert.equal(decl(btn, "height"), "32px");
  assert.equal(decl(btn, "padding"), "0 15px");
  assert.equal(decl(btn, "font-size"), "14px");
  // .arco-btn { line-height: 1.5715 } on 14px text.
  assert.equal(decl(btn, "line-height"), "22px");
  assert.equal(decl(btn, "font-weight"), undefined);

  // .arco-btn-primary { border: 1px solid transparent }
  const primary = rule(BUTTONS, ".btn-primary");
  assert.equal(decl(primary, "border-color"), "transparent");
  const danger = rule(BUTTONS, ".btn-danger");
  assert.equal(decl(danger, "border-color"), "transparent");
});

test("no button rule re-introduces a 600 weight", () => {
  const offenders = [];
  for (const file of walk(SRC)) {
    const css = stripComments(cssOf(file));
    let selector = "";
    for (const raw of css.split("\n")) {
      const line = raw.trim();
      if (line.endsWith("{")) selector = line.slice(0, -1).trim();
      else if (line === "}") selector = "";
      if (!/\.btn/.test(selector)) continue;
      const m = /font-weight:\s*(\d+)/.exec(line);
      if (m && Number(m[1]) >= 600) {
        offenders.push(
          `${relative(ROOT, file)}: ${selector} { font-weight: ${m[1]} }`,
        );
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    "Arco buttons are 400; a 600 weight must not come back",
  );
});

test("the body carries Arco's base typography", () => {
  const body = rule(BASE, "body");
  assert.ok(body, "base.css must style body");
  assert.equal(decl(body, "font-size"), "14px");
  assert.equal(decl(body, "line-height"), "1.5715");
});

test("the toast is Arco's Message: neutral surface, coloured icon", () => {
  for (const kind of ["success", "error"]) {
    const body = rule(FLASH, `.flash-toast-${kind}`);
    assert.ok(body, `FlashMessages.svelte must style .flash-toast-${kind}`);
    // .arco-message { background-color: var(--color-bg-popup); border: 1px
    // solid var(--color-neutral-3) } and the content keeps text-1.
    assert.equal(decl(body, "background"), "var(--bg-popup)");
    assert.equal(decl(body, "border"), "1px solid var(--border)");
    assert.equal(decl(body, "color"), "var(--text)");
    // The status hue belongs to the icon, not the surface.
    assert.doesNotMatch(decl(body, "background") || "", /success|danger/);
  }
});

test("the table header is Arco's neutral-2 band with full-strength text", () => {
  const body = rule(TABLES, ".data-table th");
  assert.ok(body, "tables.css must define .data-table th");
  // .arco-table-th { color: rgb(var(--gray-10)); background-color:
  // var(--color-neutral-2); font-weight: 500 }. Gray-10 IS text-1, so the
  // header text is full-strength, not muted — and neutral-2 sits LIGHTER
  // than the card in dark (#2E2E30 over bg-2), the opposite direction of
  // the page color, which read as a trench cut into the card.
  assert.equal(decl(body, "background"), "var(--neutral-2)");
  assert.equal(decl(body, "color"), "var(--text)");
  assert.equal(decl(body, "font-weight"), "500");
  assert.equal(decl(body, "font-size"), "14px");
});

test("inputs are Arco's fill fields, not bordered boxes", () => {
  // .arco-input { border: 1px solid transparent; background-color:
  // var(--color-fill-2) } — the grey fill IS the field's boundary. Hover
  // deepens to fill-3, focus clears to bg-2 with a primary-6 border.
  const input = rule(TABLES, 'input:is([type="text"], [type="password"], [type="date"], [type="number"])');
  assert.ok(input, "tables.css must style the text inputs");
  assert.equal(decl(input, "background"), "var(--fill-2)");
  assert.equal(decl(input, "border"), "1px solid transparent");

  const formInput = rule(FORMS, ".form-input");
  assert.equal(decl(formInput, "background"), "var(--fill-2)");
  assert.equal(decl(formInput, "border"), "1px solid transparent");

  const hover = rule(TABLES, 'input:is([type="text"], [type="password"], [type="date"], [type="number"]):hover:not(:disabled)');
  assert.equal(decl(hover, "background"), "var(--fill-3)");

  const focus = rule(
    FORMS,
    ':is(input:not([type="checkbox"], [type="radio"]), textarea, select):focus',
  );
  assert.equal(decl(focus, "border-color"), "var(--primary)");
  // .arco-input:focus { background-color: var(--color-bg-2) }
  assert.equal(decl(focus, "background-color"), "var(--bg-surface)");
});

test("default buttons are Arco's secondary, not page-colored boxes", () => {
  // .arco-btn-secondary { background-color: var(--color-secondary);
  // color: var(--color-text-2); border: 1px solid transparent }
  const btn = rule(BUTTONS, ".btn");
  assert.equal(decl(btn, "background"), "var(--secondary-btn)");
  assert.equal(decl(btn, "color"), "var(--text-secondary)");
  assert.equal(decl(btn, "border"), "1px solid transparent");

  const hover = rule(BUTTONS, ".btn:hover:not(:disabled)");
  assert.equal(decl(hover, "background"), "var(--secondary-btn-hover)");
  const active = rule(BUTTONS, ".btn:active:not(:disabled)");
  assert.equal(decl(active, "background"), "var(--secondary-btn-active)");

  const rowBtn = rule(TABLES, ".table-action-btn");
  assert.equal(decl(rowBtn, "background"), "var(--secondary-btn)");
  assert.equal(decl(rowBtn, "border"), "1px solid transparent");
});

test("the table row hover is Arco's fill-1", () => {
  // .arco-table-hover .arco-table-tr:hover .arco-table-td {
  //   background-color: var(--color-fill-1) }
  const hover = rule(TABLES, ".data-table tr:hover td");
  assert.ok(hover, "tables.css must style the row hover");
  assert.equal(decl(hover, "background"), "var(--fill-1)");
});

test("the sidebar follows Arco's Menu, with no solid-primary pill", () => {
  // .arco-menu-*-item { color: text-2 (light) / text-4 (dark) }, hover and
  // selected both fill-2; selected text is primary-6 (light) / white-0.9
  // (dark) at weight 500. Arco's menu never paints a primary-6 block.
  const SIDEBAR = readFileSync(
    join(SRC, "lib/components/organisms/Sidebar.svelte"),
    "utf8",
  );
  const item = rule(SIDEBAR, ".nav-item");
  assert.equal(decl(item, "color"), "var(--menu-item-text)");
  const hover = rule(SIDEBAR, ".nav-item:hover");
  assert.equal(decl(hover, "background"), "var(--fill-2)");
  assert.equal(decl(hover, "color"), undefined);
  const active = rule(SIDEBAR, ".nav-item.active");
  assert.equal(decl(active, "background"), "var(--fill-2)");
  assert.equal(decl(active, "color"), "var(--menu-selected-text)");
  assert.equal(decl(active, "font-weight"), "500");

  // The theme tokens behind the menu: dark items rest at text-4 with a
  // white-0.9 selected label; light items at neutral-8 with primary-6.
  const dark = THEMES.slice(0, THEMES.indexOf('[data-theme="light"]'));
  const light = THEMES.slice(THEMES.indexOf('[data-theme="light"]'));
  assert.match(dark, /--menu-item-text:\s*rgba\(255, 255, 255, 0\.3\)/);
  assert.match(dark, /--menu-selected-text:\s*var\(--text\)/);
  assert.match(light, /--menu-item-text:\s*var\(--neutral-8\)/);
  assert.match(light, /--menu-selected-text:\s*var\(--primary\)/);
});

test("popup and modal surfaces split like Arco's bg tokens", () => {
  // --color-bg-popup is bg-5 (dark #373739) for Message/dropdown/tooltip,
  // while .arco-modal paints bg-3 — two different surfaces, two tokens.
  const dark = THEMES.slice(0, THEMES.indexOf('[data-theme="light"]'));
  assert.match(dark, /--bg-popup:\s*var\(--bg-5\)/);
  assert.match(dark, /--bg-modal:\s*var\(--bg-3\)/);
  assert.match(dark, /--mask:\s*rgba\(23, 23, 26, 0\.6\)/);
  const light = THEMES.slice(THEMES.indexOf('[data-theme="light"]'));
  assert.match(light, /--mask:\s*rgba\(29, 33, 41, 0\.6\)/);
});

test("chart data colors come from Arco ramps, not the old earth palette", () => {
  // Paid token series and the cache meter take Arco's orange ramp (its
  // data palette paints orange as data-5); the categorical palette is the
  // --data-1..8 tokens, theme-split at each theme's text-safe tier.
  const dark = THEMES.slice(0, THEMES.indexOf('[data-theme="light"]'));
  const light = THEMES.slice(THEMES.indexOf('[data-theme="light"]'));
  for (const [block, input, output, meter] of [
    [dark, "#ff8d1f", "#ffb357", "#a64b0a"],
    [light, "#d25f00", "#ff7d00", "#ff7d00"],
  ]) {
    assert.ok(block.includes(`--token-input: ${input}`));
    assert.ok(block.includes(`--token-output: ${output}`));
    assert.ok(block.includes(`--cache-meter-uncached: ${meter}`));
  }
  // Both themes define the full categorical palette.
  for (const block of [dark, light]) {
    const count = [...block.matchAll(/--data-\d+:/g)].length;
    assert.equal(count, 8);
  }
  // The retired earth palette must not come back anywhere in src.
  const browns = [
    "#d18f52", "#e8bd8b", "#c0824a", "#ddb27a", "#96662f",
    "#30302c", "#68765c", "#b5652d", "#a75a26", "#783f22",
    "#bfa584", "#8b6f4f", "#c2845a", "#7a9e7e", "#d4a574",
    "#b8a98e", "#8b9e6b", "#7d8a97", "#c47a5a", "#6b8e6b",
    "#a09486", "#9b7ea4", "#c49a6c",
  ];
  const offenders = [];
  for (const file of walk(SRC)) {
    const text = readFileSync(file, "utf8").toLowerCase();
    for (const brown of browns) {
      if (text.includes(brown)) offenders.push(`${file}: ${brown}`);
    }
  }
  assert.deepEqual(offenders, [], "the earth palette is retired");
});

test("status chips are Arco's Tags: -1 solid fill, transparent border", () => {
  for (const kind of ["active", "inactive"]) {
    const body = rule(PAGE_GLOBALS, `.auth-key-status-${kind}`);
    assert.ok(body, `.auth-key-status-${kind} must exist`);
    assert.equal(decl(body, "border"), "1px solid transparent");
  }
  // The dark tints are Arco's own -1 ramp solids, not mixes.
  const dark = THEMES.slice(0, THEMES.indexOf('[data-theme="light"]'));
  assert.match(dark, /--success-bg:\s*var\(--success-1\)/);
  assert.match(dark, /--warning-bg:\s*var\(--warning-1\)/);
  assert.match(dark, /--danger-bg:\s*var\(--danger-1\)/);
});

test("status badges never wrap their label", () => {
  // The badge is a 24px-high pill. In the wide auth-keys table the auto
  // layout drops every column to its min-content width once the table
  // overflows its wrapper, and CJK text may break between ANY two
  // characters — so without nowrap the min-content of the badge cell is a
  // single character, the label folds into a 3-line column and ~30px of it
  // spills out below the fixed-height box. The same class also renders
  // the provider-credential and MCP-server status cells.
  const body = rule(PAGE_GLOBALS, ".auth-key-status-badge");
  assert.ok(body, "page-globals.css must define .auth-key-status-badge");
  assert.equal(decl(body, "white-space"), "nowrap");
  assert.equal(decl(body, "height"), "24px");
});

test("no surface composes a background from the page color", () => {
  // P8: the dark "trench" — nested panels, chips, tracks and controls mixed
  // the page color (--bg, bg-1) into card surfaces, so dark cards carried
  // patches darker than themselves. Arco never composes a surface from the
  // page color: nested bands are the fill layer, controls are fill fields,
  // and the page color appears only under the page itself (base.css body).
  const offenders = [];
  for (const file of walk(SRC)) {
    const css = stripComments(cssOf(file));
    if (relative(ROOT, file).endsWith("styles/base.css")) continue;
    const declRe = /(?:^|[;{])\s*(background(?:-color|-image)?)\s*:\s*([^;{}]+)/g;
    let m;
    while ((m = declRe.exec(css))) {
      if (/var\(--bg\)(?![\w-])/.test(m[2])) {
        offenders.push(
          `${relative(ROOT, file)}: ${m[1]}: ${m[2].trim().slice(0, 60)}`,
        );
      }
    }
  }
  assert.deepEqual(offenders, [], "only the page itself paints --bg");
});

test("nested disclosure panels ride the fill layer", () => {
  // Arco's nested surfaces are the fill layer over the local surface —
  // never a page-color mix, which is darker than the card in dark mode.
  // The request-log pane and its active tab stay transparent so the pane
  // blends into the entry band without painting a seam.
  const cases = [
    [join(SRC, "pages/requests/RequestEntryRow.svelte"), ".request-log-entry", "var(--fill-2)"],
    [join(SRC, "styles/usage-requests.css"), ".request-log-pane", "transparent"],
    [join(SRC, "pages/requests/RequestLogPaneTabs.svelte"), ".request-log-pane-tab-active", "transparent"],
    [join(SRC, "pages/guardrails/GuardrailEditor.svelte"), ".guardrail-advanced", "var(--fill-2)"],
    [join(SRC, "styles/page-globals.css"), ".mcp-server-advanced", "var(--fill-2)"],
    [join(SRC, "styles/budgets.css"), ".budget-editor", "var(--fill-2)"],
    [
      join(SRC, "pages/models/ModelDetails.svelte"),
      ".model-details-row :global(td), .model-details-row:hover :global(td)",
      "var(--fill-2)",
    ],
  ];
  for (const [path, selector, value] of cases) {
    const body = rule(cssOf(path), selector);
    assert.ok(body, `${selector} must exist in ${relative(ROOT, path)}`);
    assert.equal(decl(body, "background"), value, `${selector} background`);
  }
  const tab = rule(
    cssOf(join(SRC, "pages/requests/RequestLogPaneTabs.svelte")),
    ".request-log-pane-tab-active",
  );
  assert.equal(decl(tab, "border-bottom-color"), "transparent");
});

test("the calendar's empty cells are the fill layer, not a GitHub grey", () => {
  // #161B22 / #EBEDF0 were GitHub's palette; Arco has no such tier. The
  // empty cell is the same fill layer every other nested surface uses.
  const values = [...THEMES.matchAll(/--cal-level-0:\s*([^;]+);/g)].map(
    (m) => m[1].trim(),
  );
  assert.equal(values.length, 2, "both themes define the empty cell");
  assert.ok(values.every((v) => v === "var(--fill-2)"), values.join(" | "));
});

test("budget bars follow Arco's Progress anatomy", () => {
  // .arco-progress-line-outer { background-color: var(--color-fill-3) } and
  // the success fill is plain success-6 — not a green/blue blend.
  const budgets = readFileSync(join(SRC, "styles/budgets.css"), "utf8");
  const track = rule(budgets, ".budget-bar-track");
  assert.equal(decl(track, "background"), "var(--fill-3)");
  const fill = rule(budgets, ".budget-bar-fill-usage");
  assert.equal(decl(fill, "background"), "var(--success-6)");

  // P9: captions sit below the bar (Arco Progress keeps text off the fill).
  // The period-elapsed fill is ONE hue for every period (Arco's Progress
  // primary) — the period's identity lives on its pill, and a single-hue
  // bar field keeps cross-row comparison legible. The per-period hue
  // variants (purple/cyan/orange/pink/grey) were retired with their
  // helper functions.
  const list = readFileSync(
    join(SRC, "pages/budgets/BudgetList.svelte"),
    "utf8",
  );
  assert.ok(
    !list.includes("budget-bar-text-row"),
    "budget captions ride the meta row, not the fill",
  );
  assert.ok(list.includes("budget-bar-meta"), "the caption row must exist");
  const periodFill = rule(budgets, ".budget-bar-fill-period");
  assert.ok(periodFill, ".budget-bar-fill-period must be styled");
  assert.equal(decl(periodFill, "background"), "var(--primary)");
  for (const suffix of ["monthly", "weekly", "daily", "hourly", "custom"]) {
    assert.equal(
      rule(budgets, `.budget-bar-fill-period-${suffix}`),
      null,
      `.budget-bar-fill-period-${suffix} must stay deleted`,
    );
    assert.equal(
      rule(budgets, `.budget-bar-track-period-${suffix}`),
      null,
      `.budget-bar-track-period-${suffix} must stay deleted`,
    );
  }
});

test("page-local segmented controls follow Arco's checked radio", () => {
  // .arco-radio-button.arco-radio-checked { background-color:
  // var(--color-bg-5); color: rgb(var(--primary-6)); font-weight: 500 } —
  // a bg-5 surface with primary text, never a solid primary-6 block.
  for (const [path, selector] of [
    [join(SRC, "pages/models/ModelsPage.svelte"), ".category-tab.active"],
    [join(SRC, "pages/usage/UsageBreakdownChart.svelte"), ".chart-view-btn.active"],
  ]) {
    const body = rule(cssOf(path), selector);
    assert.ok(body, `${selector} must exist`);
    assert.equal(decl(body, "background"), "var(--bg-popup)");
    assert.equal(decl(body, "color"), "var(--primary-text)");
  }
  // The Models tab carries a border; the chart toggle's base is border:none.
  const cat = rule(
    cssOf(join(SRC, "pages/models/ModelsPage.svelte")),
    ".category-tab.active",
  );
  assert.equal(decl(cat, "border-color"), "transparent");
  const count = rule(
    cssOf(join(SRC, "pages/models/ModelsPage.svelte")),
    ".category-tab .tab-count",
  );
  assert.equal(decl(count, "background"), "var(--fill-3)");
});

test("danger outline buttons use Arco's -1/-2 token pair", () => {
  // .arco-btn-secondary.arco-btn-status-danger paints danger-light-1 with a
  // danger-light-2 hover — solid ramp tiers, not translucent danger mixes.
  const btn = rule(BUTTONS, ".btn-danger-outline");
  assert.equal(decl(btn, "background"), "var(--danger-bg)");
  const hover = rule(BUTTONS, ".btn-danger-outline:hover:not(:disabled)");
  assert.equal(decl(hover, "background"), "var(--danger-bg-hover)");
  const row = rule(TABLES, ".table-action-btn-danger");
  assert.equal(decl(row, "background"), "var(--danger-bg)");
  const values = [...THEMES.matchAll(/--danger-bg-hover:\s*([^;]+);/g)].map(
    (m) => m[1].trim(),
  );
  assert.equal(values.length, 2, "both themes define the danger hover");
  assert.ok(values.every((v) => v === "var(--danger-2)"), values.join(" | "));
});

test("icon glyphs sit on Arco's context-sized ladder", () => {
  // Ladder (DESIGN.md §5 图标行), every tier measured from the compiled
  // output: controls 14 (.arco-menu/.arco-btn/.arco-input prefix svg = 1em),
  // dense affordances 12 (.arco-input-clear-icon/.arco-cascader-arrow-icon),
  // titled banners 18 (.arco-alert-with-title … svg), floating toasts 20
  // (.arco-message-icon). Logos and node seats stay 28; illustrations,
  // emoji glyphs and hit-target boxes are exempt.
  const BUDGETS = cssOf(join(SRC, "styles/budgets.css"));
  const pins = [
    [TABLES, ".table-icon-svg", "14px"],
    [PAGE_GLOBALS, ".nav-icon", "14px"],
    [PAGE_GLOBALS, ".api-key-open-icon", "14px"],
    [PAGE_GLOBALS, ".theme-icon", "14px"],
    [PAGE_GLOBALS, ".auth-dialog-input-icon", "14px"],
    [PAGE_GLOBALS, ".auth-dialog-submit-icon", "14px"],
    [PAGE_GLOBALS, ".alias-create-icon", "14px"],
    [BUDGETS, ".form-action-icon", "14px"],
    [
      cssOf(join(SRC, "pages/requests/RequestEntrySummary.svelte")),
      ".request-log-conversation-trigger :global(.request-log-conversation-trigger-svg)",
      "14px",
    ],
    [
      cssOf(join(SRC, "pages/workflows/WorkflowChart.svelte")),
      ".workflow-node-icon :global(svg)",
      "14px",
    ],
    [BUDGETS, ".budget-scope-icon", "12px"],
    [BUDGETS, ".budget-period-icon", "12px"],
    [
      cssOf(join(SRC, "pages/workflows/WorkflowChart.svelte")),
      ".workflow-flow-ref-mutator :global(svg)",
      "12px",
    ],
    [
      cssOf(join(SRC, "lib/components/organisms/FlashMessages.svelte")),
      ":global(.flash-toast-icon)",
      "20px",
    ],
    [
      cssOf(join(SRC, "lib/components/molecules/UpdateBanner.svelte")),
      ".update-banner :global(.update-banner-icon)",
      "18px",
    ],
    [
      cssOf(join(SRC, "lib/components/molecules/DemoModeBanner.svelte")),
      ".demo-mode-banner-icon",
      "18px",
    ],
  ];
  for (const [css, selector, size] of pins) {
    const body = rule(css, selector);
    assert.ok(body, `${selector} must be styled`);
    assert.equal(decl(body, "width"), size, selector);
    assert.equal(decl(body, "height"), size, selector);
  }
  // The deleted 16px button-icon override must not come back.
  assert.equal(rule(BUTTONS, ".btn-with-icon .table-icon-svg"), null);
});

test("no icon rule carries an off-ladder glyph size", () => {
  // Glyph rules — selectors naming an icon or sizing an svg — may only size
  // at 12/14/18/20/28. Hit-target boxes are not glyph rules and are skipped
  // by name (their selectors carry no icon/svg target); the two known
  // icon-NAMED boxes are exempted explicitly. The CSS loading spinner (a
  // border circle, not an SVG glyph) never matches an svg selector.
  const LADDER = new Set(["12", "14", "18", "20", "28"]);
  const EXEMPT_BOXES = [".table-icon-btn", ".model-kind-icon"];
  for (const file of walk(SRC)) {
    const css = stripComments(cssOf(file));
    const blocks = /([^{}]*)\{([^{}]*)\}/g;
    let m;
    while ((m = blocks.exec(css))) {
      const prelude = m[1];
      const body = m[2];
      if (!/(icon|svg)/i.test(prelude)) continue;
      if (EXEMPT_BOXES.some((s) => prelude.includes(s))) continue;
      for (const d of body.matchAll(
        /(?:^|;)\s*(?:width|height|flex-basis)\s*:\s*(\d+(?:\.\d+)?)px/g,
      )) {
        assert.ok(
          LADDER.has(d[1]),
          `${relative(ROOT, file)}: "${prelude.trim()}" sizes a glyph at ${d[1]}px — the icon ladder is 12/14/18/20/28`,
        );
      }
    }
  }
});

test("dialog close buttons keep the 14px default glyph", () => {
  // DialogCloseButton's iconClass used to default to 14px while three
  // callers passed "" and rendered Lucide's raw 24px attribute. The prop
  // default is the only size now; nothing passes an empty class.
  const component = readFileSync(
    join(SRC, "lib/components/atoms/DialogCloseButton.svelte"),
    "utf8",
  );
  assert.match(component, /iconClass = "table-icon-svg"/);
  for (const file of walk(SRC)) {
    const text = readFileSync(file, "utf8");
    assert.ok(
      !text.includes('iconClass=""'),
      `${relative(ROOT, file)} passes iconClass="" — the 24px close glyph is back`,
    );
  }
  // The date-picker trigger glyph rides the 14px control tier; its chevron
  // is a dense 12px affordance (attributes, not CSS).
  const picker = readFileSync(
    join(SRC, "lib/components/molecules/DatePicker.svelte"),
    "utf8",
  );
  assert.match(picker, /<svg width="14" height="14" viewBox="0 0 16 16"/);
  assert.match(picker, /<svg class="date-picker-chevron"[^>]*width="12" height="12"/);
});

test("status surfaces never mix semantic colors by hand", () => {
  // DESIGN.md §5 状态着色总则: a status background/border is the -1 ramp
  // tier (--success-bg / --warning-bg / --danger-bg) with a transparent
  // border, exactly Arco's Tag and Alert formula, and a status LABEL is the
  // solid -6/-8 text token. Mixing var(--success|--warning|--danger) into
  // a surface or label with color-mix() paints tints Arco never ships (the
  // "brown" family) and is forbidden on flat surfaces.
  // Colour inside charts, meters and gradients is data encoding, not
  // chrome, and stays exempt: the workflow chart file wholesale, the
  // rate-limit pressure rows (gradient meters) and the live-dot pulse.
  const ALLOWED_FILES = [
    join(SRC, "pages/workflows/WorkflowChart.svelte"),
  ];
  const ALLOWED_SELECTORS = [".rate-limit-pressure-row", ".live-dot"];
  const MIX = /color-mix\([^)]*var\(--(?:success|warning|danger)[\w-]*\)/;
  const PAINT = /(?:^|;)\s*(?:background(?:-color)?|border(?:-[a-z]+)?|color)\s*:[^;]*/g;
  for (const file of walk(SRC)) {
    if (ALLOWED_FILES.includes(file)) continue;
    const css = stripComments(cssOf(file));
    const blocks = /([^{}]*)\{([^{}]*)\}/g;
    let m;
    while ((m = blocks.exec(css))) {
      const prelude = m[1];
      if (ALLOWED_SELECTORS.some((s) => prelude.includes(s))) continue;
      for (const d of m[2].matchAll(PAINT)) {
        assert.ok(
          !MIX.test(d[0]),
          `${relative(ROOT, file)}: "${d[0].trim().slice(0, 90)}" mixes a semantic status color into a surface or label — use the -1 tier token (--*-bg) / solid text token instead`,
        );
      }
    }
  }
  // The exempted rules themselves must still exist where claimed.
  for (const [path, selector] of [
    [join(SRC, "styles/page-globals.css"), ".rate-limit-pressure-row"],
    [join(SRC, "styles/cards-charts.css"), ".live-dot"],
  ]) {
    assert.ok(rule(cssOf(path), selector), `${selector} must stay in ${relative(ROOT, path)}`);
  }
});

test("status pills use Arco's Tag formula, not tinted borders", () => {
  // The three provider-status surfaces (card pill, details health pill,
  // summary-card link) ride the -1 tier with a transparent border. The
  // transparent border lives in each surface's BASE rule; the state rules
  // only override color + background, so the pins check them separately.
  const pins = [
    [
      join(SRC, "pages/overview/ProviderStatusCard.svelte"),
      ".provider-status-pill",
      ".provider-status-pill.is-degraded",
    ],
    [
      join(SRC, "pages/overview/ProviderStatusCardDetails.svelte"),
      ".provider-status-health-state",
      ".provider-status-health-state.is-degraded",
    ],
    [
      join(SRC, "pages/overview/SummaryCards.svelte"),
      ".provider-status-card-link",
      ".provider-status-flag.is-degraded .provider-status-card-link",
    ],
  ];
  for (const [path, base, state] of pins) {
    const css = cssOf(path);
    const baseBody = rule(css, base);
    assert.ok(baseBody, `${base} must be styled in ${relative(ROOT, path)}`);
    assert.equal(
      decl(baseBody, "border"),
      "1px solid transparent",
      `${base} carries the Tag formula's transparent border`,
    );
    const stateBody = rule(css, state);
    assert.ok(stateBody, `${state} must be styled`);
    assert.equal(decl(stateBody, "background"), "var(--warning-bg)", state);
    assert.equal(decl(stateBody, "color"), "var(--warning)", state);
  }
  // The whole-card washes are gone: the flag itself carries no background.
  for (const css of [
    cssOf(join(SRC, "pages/overview/SummaryCards.svelte")),
  ]) {
    assert.equal(rule(css, ".provider-status-flag.is-degraded"), null);
    assert.equal(rule(css, ".provider-status-flag.is-healthy"), null);
    assert.equal(rule(css, ".provider-status-flag.is-unhealthy"), null);
  }
});
