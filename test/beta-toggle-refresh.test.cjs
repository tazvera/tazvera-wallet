/* Tazvera wallet · turning the Mainnet beta on redraws the screen, as turning it off already did (M36).
   Run with: node --test test/beta-toggle-refresh.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/20-faucet-security.js"), "utf8");
const body = src.slice(src.indexOf("async function betaToggle()"), src.indexOf("\n", src.indexOf("async function betaToggle()")) + 200);

test("both ways of turning the beta on call render() after the flag is set", () => {
  assert.match(body, /rawSet\("cp3_mainnet_beta","1"\);closeSheet\(\);toast\(t\("betaOn"\)\);render\(\)/);
  assert.match(body, /rawSet\("cp3_mainnet_beta","1"\);toast\(t\("betaOn"\)\);render\(\)\}/);
});
