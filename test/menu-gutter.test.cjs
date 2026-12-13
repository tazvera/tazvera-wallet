/* Tazvera wallet · the ☰ menu uses the same 20px side gutter as the rest of the app (labels, tiles and cards line up).
   Run: node --test test/menu-gutter.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const css = fs.readFileSync(path.join(__dirname, "..", "app/features/menu/top-menu.css"), "utf8");

test("the menu header uses the 20px gutter", () => {
  assert.match(css, /\.mtb\{[^}]*padding:14px 20px/);
});

test("the quick tiles use the 20px gutter", () => {
  assert.match(css, /\.mtiles\{[^}]*padding:4px 20px 8px/);
});

test("the menu cards use the 20px gutter", () => {
  assert.match(css, /\.mcard\{margin:0 20px;/);
  assert.doesNotMatch(css, /\.mcard\{margin:0 16px;/);
});

test("rows inside the menu keep their own inner spacing", () => {
  assert.match(css, /\.mrow\{[^}]*padding:0 16px/);
});
