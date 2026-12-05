/* Tazvera wallet · the "stay unlocked on refresh" stamp was written but never read, and the code and header
   said the feature existed (M59). It is removed; refresh still asks for the PIN, as it did before. Run with:
   node --test test/no-dead-activity-stamp.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const sc = fs.readFileSync(path.join(root, "app/js/features/session-and-copy.js"), "utf8");

test("nothing writes the v2_act stamp any more", () => {
  assert.doesNotMatch(sc, /v2_act/);
  assert.doesNotMatch(sc, /markAct/);
});

test("the header no longer claims a refresh-without-PIN feature", () => {
  assert.doesNotMatch(sc.split("\n").slice(0, 4).join("\n"), /Stay unlocked on refresh/);
});
