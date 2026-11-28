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
//     alone carries the status hue.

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
  // Light: Arco's fill-4 is neutral-4 (#C9CDD4). Dark: a translucent white.
  assert.ok(values.includes("var(--neutral-4)"), values.join(" | "));
  assert.ok(
    values.includes("rgba(255, 255, 255, 0.16)"),
    values.join(" | "),
  );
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
