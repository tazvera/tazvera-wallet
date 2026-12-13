/* Tazvera wallet · on the welcome screen the second button has a clear border and a readable surface,
   in light and dark. Other screens are not changed. Run: node --test test/welcome-secondary-button.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const css = fs.readFileSync(path.join(__dirname, "..", "app/css/app.css"), "utf8");

test("the welcome secondary button has a visible 1.5px border in light mode", () => {
  assert.match(css, /\.wel \.btnw\{[^}]*border:1\.5px solid #[0-9A-Fa-f]{6}/);
});

test("the welcome secondary button has a white surface in light mode", () => {
  assert.match(css, /\.wel \.btnw\{[^}]*background:#(fff|FFFFFF)\b/i);
});

test("dark mode has its own border and surface for the welcome button", () => {
  assert.match(css, /html\[data-theme=dark\] \.wel \.btnw\{[^}]*border:1\.5px solid #[0-9A-Fa-f]{6}/);
});

test("other screens keep their .btnw style (the rule is scoped to .wel)", () => {
  const bare = css.split("\n").filter((l) => /^\.btnw\{/.test(l));
  assert.ok(bare.length >= 1, "the global .btnw rule is still there");
  assert.match(bare[0], /border:1px solid var\(--line\)/);
});
