/* The design tokens are the single source of colour, spacing and sizes. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(root, "app", "layout", "tokens.css"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("tokens define the same names in light and dark", () => {
  const light = [...css.matchAll(/--tz-([a-z0-9-]+):/g)].map((m) => m[1]);
  const dark = css.slice(css.indexOf("html[data-theme=dark]"), css.indexOf("}", css.indexOf("html[data-theme=dark]")));
  for (const name of ["bg", "surface", "border", "text", "text-2", "accent", "success", "danger", "disabled"]) {
    assert.ok(light.includes(name), "light has " + name);
    assert.match(dark, new RegExp("--tz-" + name + ":"), "dark has " + name);
  }
});

test("spacing follows the 8-point grid", () => {
  const spacing = [...css.matchAll(/--tz-s\d:(\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(spacing.length >= 5);
  for (const v of spacing) assert.equal(v % 8, 0, v + "px is not on the 8-point grid");
});

test("the token file loads before app.css, so existing rules still win", () => {
  assert.ok(index.indexOf("app/layout/tokens.css") > -1);
  assert.ok(index.indexOf("app/layout/tokens.css") < index.indexOf("app/css/app.css"));
});
