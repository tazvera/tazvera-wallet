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

test("every icon renders as a 24 px SVG in one of the two shapes", () => {
  const names = Object.keys(ctx.TZ_ICONS);
  assert.ok(names.length >= 14, "enough icons");
  for (const n of names) {
    const svg = ctx.tzIcon(n, 22);
    assert.match(svg, /^<svg /, n);
    assert.match(svg, /width="22"/, n);
    assert.match(svg, /height="22"/, n);
    assert.match(svg, /aria-hidden="true"/, n);
    if (ctx.TZ_ICONS_FILL[n]) {
      /* Google Material Symbols: one filled path on the 960 grid, colour from currentColor */
      assert.match(svg, /viewBox="0 -960 960 960"/, n);
      assert.match(svg, /fill="currentColor"/, n);
      assert.equal(/stroke=/.test(svg), false, n + " has no stroke");
    } else {
      /* in-house icon (lp): 24 px grid, stroke 2, round ends */
      assert.match(svg, /viewBox="0 0 24 24"/, n);
      assert.match(svg, /stroke-width="2"/, n);
      assert.match(svg, /stroke-linecap="round"/, n);
      assert.match(svg, /stroke="currentColor"/, n);
    }
  }
});

test("the Material icons are the 13 that matched; lp, swap and tune stay in-house", () => {
  const fill = Object.keys(ctx.TZ_ICONS_FILL).sort();
  assert.equal(fill.length, 13);
  const own = Object.keys(ctx.TZ_ICONS).filter((n) => !ctx.TZ_ICONS_FILL[n]);
  assert.deepEqual(own.sort(), ["lp", "swap", "tune"]);
  for (const n of fill) assert.ok(ctx.TZ_ICONS[n], n + " exists in TZ_ICONS");
});

test("unknown names render nothing", () => {
  assert.equal(ctx.tzIcon("nope", 22), "");
});

test("no icon links to or loads anything outside the app", () => {
  const withoutNamespace = src.replace("http://www.w3.org/2000/svg", "");
  assert.equal(/https?:|<image|href=|xlink|url\(/.test(withoutNamespace), false);
});

test("Material icons carry only a path; the in-house icon carries no fill", () => {
  for (const n of Object.keys(ctx.TZ_ICONS_FILL)) {
    assert.match(ctx.TZ_ICONS[n], /^<path d="[^"]+"\/>$/, n);
  }
  assert.equal(/fill=/.test(ctx.TZ_ICONS.lp), false, "lp");
  assert.equal(/fill=/.test(ctx.TZ_ICONS.swap), false, "swap");
});
