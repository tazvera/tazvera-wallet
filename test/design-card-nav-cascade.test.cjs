/* Cascade guards: the dark bar border must beat mobile.css, and no dead rule may say dark cards have no edge. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("the dark bar border is written with a selector that beats mobile.css", () => {
  const css = fs.readFileSync("app/css/app.css", "utf8");
  assert.match(css, /html\[data-theme=dark\] \.nav\{border:1\.5px solid #FFFFFF!important\}/);
  const mobile = fs.readFileSync("app/layout/mobile.css", "utf8");
  assert.match(mobile, /\.nav\{[^}]*border:1px solid var\(--line\)!important/);
});

test("no rule removes the dark card edge that the unified card block sets", () => {
  const css = fs.readFileSync("app/css/app.css", "utf8");
  assert.doesNotMatch(css, /html\[data-theme=dark\] \.card\{border:0!important\}/);
  assert.match(css, /html\[data-theme=dark\] \.hero,html\[data-theme=dark\] \.card[^{]*\{background:#1C1C20!important;border:1px solid rgba\(240,109,13,\.22\)!important/);
});
