/* Tazvera wallet · home screen: one 20px side gutter for the balance, the actions, the section headings,
   the token list and the note under it. Run: node --test test/home-gutter.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(root, "app/css/app.css"), "utf8");
const home = fs.readFileSync(path.join(root, "app/js/02-core.js"), "utf8");

test("section headings use the 20px gutter on phones", () => {
  assert.match(css, /\.sec\{padding-top:22px;padding-left:20px;padding-right:20px\}/);
});

test("the token list card uses the 20px gutter, not 8px", () => {
  assert.match(css, /\.card\{background:none;border:0;box-shadow:none;margin:0 20px;padding:0;border-radius:0\}/);
  assert.doesNotMatch(css, /\.card\{background:none;border:0;box-shadow:none;margin:0 8px/);
});

test("rows in the token list start on the gutter (no extra inset)", () => {
  assert.match(css, /\.card>\.it\{padding-left:0;padding-right:0\}/);
});

test("the note under the list uses the 20px gutter", () => {
  assert.match(home, /class="note2" style="margin:8px 20px 0;/);
  assert.doesNotMatch(home, /class="note2" style="margin:8px 22px 0;/);
});

test("the header uses the same 20px gutter", () => {
  assert.match(css, /\.hd\{padding:14px 20px 0!important\}/);
  assert.doesNotMatch(css, /\.hd\{padding:14px 18px 0!important\}/);
});
