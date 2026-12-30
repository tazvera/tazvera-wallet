/* Phase 4 (Solana any mint): the server answers decimals for Classic SPL and Token-2022 mints. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "api/solana.js"), "utf8");

test("getMintInfo is an allowed method with one parameter", () => {
  assert.match(src, /getMintInfo: \{ params: 1 \}/);
});

test("getMintInfo checks the address and reads the parsed account", () => {
  assert.match(src, /body\.method === "getMintInfo"[\s\S]*?ADDR\.test\(params\[0\]\)/);
  assert.match(src, /encoding: "jsonParsed", commitment: "confirmed" \}\];\n\s*\}\s*$|encoding: "jsonParsed", commitment: "confirmed" \}\];/);
});

test("only a classic SPL mint owned by the token program gives decimals", () => {
  assert.match(src, /p\.type === "mint" && v\.owner === SPL_TOKEN_PROGRAM/);
  assert.match(src, /res\.status\(404\)\.json\(\{ error: "not_a_mint" \}\)/);
});

test("the answer carries only decimals, not the whole account", () => {
  assert.match(src, /res\.status\(200\)\.json\(\{ result: \{ decimals: dec \} \}\)/);
});
