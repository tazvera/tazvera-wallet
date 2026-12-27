/* The in-house icon set: one grid, one stroke width, no outside links or images. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const file = path.join(__dirname, "..", "app", "layout", "icons.js");
const src = fs.readFileSync(file, "utf8");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src + ";this.tzIcon=tzIcon;this.TZ_ICONS=TZ_ICONS;", ctx);

test("every icon renders as a 24 px SVG with stroke 2 and round ends", () => {
  const names = Object.keys(ctx.TZ_ICONS);
  assert.ok(names.length >= 14, "enough icons");
  for (const n of names) {
    const svg = ctx.tzIcon(n, 22);
    assert.match(svg, /^<svg /, n);
    assert.match(svg, /viewBox="0 0 24 24"/, n);
    assert.match(svg, /stroke-width="2"/, n);
    assert.match(svg, /stroke-linecap="round"/, n);
    assert.match(svg, /stroke="currentColor"/, n);
  }
});

test("unknown names render nothing", () => {
  assert.equal(ctx.tzIcon("nope", 22), "");
});

test("no icon links to or loads anything outside the app", () => {
  const withoutNamespace = src.replace("http://www.w3.org/2000/svg", "");
  assert.equal(/https?:|<image|href=|xlink|url\(/.test(withoutNamespace), false);
});

test("no icon uses a fill (the set is outline only)", () => {
  for (const n of Object.keys(ctx.TZ_ICONS)) assert.equal(/fill=/.test(ctx.TZ_ICONS[n]), false, n);
});
