/* "Add a token" on Solana opens the mint sheet, not the Receive sheet (bug: the Solana route used solGo()). */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/30-render-boot.js"), "utf8");

test("the add-token click on Solana opens solAddSheet", () => {
  const line = src.split("\n").find(l => l.includes("d.addtok"));
  assert.ok(line, "addtok branch missing");
  assert.match(line, /N\(\)\.kind==="solana"\)\{solAddSheet\(\);return\}/);
  assert.ok(!/solGo\(\)/.test(line), "must not go to the Receive sheet");
});
