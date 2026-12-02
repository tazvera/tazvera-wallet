#!/usr/bin/env node
"use strict";
/* The PIN keypad's delete key is drawn at 34px (was 26px) with a larger ×, in every PIN screen. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const core = fs.readFileSync("app/js/02-core.js", "utf8");
assert.ok(core.includes(',del:\'<path d="M21 6H9l-6 6 6 6h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1z"/><path d="M17 9l-6 6M11 9l6 6"/>\''), "the × inside the delete key is larger");
for (const f of ["app/js/10-send.js", "app/js/13-lock-onboarding.js", "app/js/20-faucet-security.js"]) {
  const s = fs.readFileSync(f, "utf8");
  assert.ok(s.includes('ic("del",34)'), f + " draws the delete key at 34px");
  assert.ok(!s.includes('ic("del",26)'), f + " has no 26px delete key left");
}
console.log("PIN delete key is larger on every PIN screen");
