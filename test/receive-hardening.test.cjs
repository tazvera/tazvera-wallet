// Receive screen: token image URLs are escaped, and a missing address does not throw. Run: node --test test/receive-hardening.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/02-core.js"), "utf8");

test("token image URLs on the Receive screen go through esc()", () => {
  assert.match(src, /'<img src="'\+esc\(x\.img\)\+'" alt="" style="width:24px;height:24px;border-radius:50%">'/);
  assert.match(src, /\(k\.img\?'<img src="'\+esc\(k\.img\)\+'" alt="">'/);
});

test("adGroups and the address block do not throw without an address", () => {
  assert.match(src, /function adGroups\(a\)\{a=String\(a\|\|""\);/);
  assert.match(src, /'<div class="ad">'\+\(a\?adGroups\(a\):''\)\+'<\/div><\/div>'\+/);
});
