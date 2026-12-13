/* Tazvera wallet · bottom bar: every item's icon takes the same 34px box, so the labels share one line.
   The active item used to be 34px and the others 22px, which pushed the active label down.
   Run: node --test test/nav-label-alignment.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const polish = fs.readFileSync(path.join(root, "app/features/nav/nav-polish.css"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("every bottom-bar icon has the same 34px box", () => {
  assert.match(polish, /\.nav \.nv svg\{[^}]*width:34px/);
  assert.match(polish, /\.nav \.nv svg\{[^}]*height:34px/);
  assert.match(polish, /\.nav \.nv svg\{[^}]*box-sizing:border-box/);
});

test("the glyph stays 22px inside the box (padding 6px)", () => {
  assert.match(polish, /\.nav \.nv svg\{[^}]*padding:6px/);
});

test("nav-polish.css loads after app.css, so its rule wins", () => {
  assert.ok(index.indexOf('href="app/features/nav/nav-polish.css"') > index.indexOf('href="app/css/app.css"'));
});
