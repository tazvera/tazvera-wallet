/* The "All networks" row in the Choose network sheet: a selectable row, first in the list, with a check mark while the view is on.
   Source checks, like the other sheet tests. Run: node --test test/all-networks-sheet.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const sheet = fs.readFileSync(path.join(__dirname, "..", "app", "browser", "networks", "networks.js"), "utf8");
const strings = fs.readFileSync(path.join(__dirname, "..", "app", "js", "features", "all-networks.js"), "utf8");

test("the All networks row is a selectable row (data-pick=all) built like the network rows", () => {
  assert.match(sheet, /var allRow='<button class="opt" data-pick="all" data-q="/);
  assert.match(sheet, /<div class="m"><b>'\+esc\(t\("allRowName"\)\)\+'<\/b><\/div>/);
  assert.doesNotMatch(sheet, /allRowSub"\)\)\+'<\/small>/, "the All row has no subtitle");
  assert.doesNotMatch(sheet, /allRow\+'<div class="grp">/, "All is not above the MAINNET heading");
});

test("it sits under the MAINNET heading, so search still filters it", () => {
  assert.match(sheet, /'<div class="grp">'\+esc\(t\("realN"\)\)\+'<\/div>'\+allRow\+reals/);
});

test("the check mark shows while the all view is on", () => {
  assert.match(sheet, /var allOnNow=ls\("v2view",""\)==="all";/);
  assert.match(sheet, /\(allOnNow\?'<span class="tick">'\+ic\("check",20,2\.4\)\+'<\/span>':""\)/);
});

test("the heading-style entry (total title with the tap hint) is gone from the sheet", () => {
  assert.doesNotMatch(sheet, /t\("allNet"\)\)\+'<\/b><small>'\+esc\(t\("allTap"\)\)/);
});

test("the row has its strings in English and Hindi", () => {
  assert.match(strings, /allRowName:"All"/);
  assert.match(strings, /allRowName:"सभी नेटवर्क"/);
  assert.match(strings, /allRowSub:"Total of every mainnet"/);
  assert.match(strings, /allRowSub:"सभी मेननेट का कुल"/);
});
