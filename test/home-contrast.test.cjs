/* Tazvera wallet · home contrast. app/css/app.css holds the final theme values (it loads after colours.css).
   Light: bottom bar and its icons black on white; balance card white with a clear edge.
   Dark: bottom bar and its icons white on black; balance card dark with an edge.
   The four action icons have a heavier stroke. Run: node --test test/home-contrast.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const css = fs.readFileSync(path.join(__dirname, "..", "app/css/app.css"), "utf8");
const light = css.split("html[data-theme=dark]{")[0];

test("light bottom-bar icons and labels are black", () => {
  assert.match(light, /--navI:#111114;/);
});

test("dark bottom-bar icons and labels are white", () => {
  const dark = css.slice(css.indexOf("html[data-theme=dark]{"));
  assert.match(dark, /--navI:#FFFFFF;/);
});

test("the bottom bar is solid white in light mode", () => {
  assert.match(css, /html\[data-theme=light\] \.nav\{[^}]*background:#FFFFFF/);
});

test("the balance card is white with an edge in light mode", () => {
  assert.match(css, /html\[data-theme=light\] \.hero\{[^}]*background:#FFFFFF[^}]*border:1px solid #/);
});

test("the four action icons have a heavier stroke", () => {
  assert.match(css, /\.acts \.a svg\{[^}]*stroke-width:2\.4/);
});

test("the bottom-bar labels use the icon colour, not the muted grey (nav-polish loads after app.css)", () => {
  const polish = fs.readFileSync(path.join(__dirname, "..", "app/features/nav/nav-polish.css"), "utf8");
  assert.match(polish, /\.nav \.nv\{font-size:12px;font-weight:600;color:var\(--navI\)\}/);
});

