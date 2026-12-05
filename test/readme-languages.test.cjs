/* Tazvera wallet · the README matches the languages the app ships (M104). Run with: node --test test/readme-languages.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const readme = fs.readFileSync(path.join(__dirname, "..", "README.md"), "utf8");

test("the built-in helper line names only the languages with ready-made answers (English and Hindi)", () => {
  const line = readme.split("\n").find((l) => /ready-made answers/.test(l));
  assert.ok(line, "line found");
  assert.match(line, /English and Hindi/);
  assert.doesNotMatch(line, /Marathi|Gujarati/);
});
