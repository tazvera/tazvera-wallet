/* Tazvera wallet · network registry: one source of truth for chain ID, RPCs and explorer. Run: node --test test/network-registry.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const wallet = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");

test("wallet.js has no second network table (the hex-keyed copy that drifted from networks.js)", () => {
  assert.doesNotMatch(wallet, /var NETS=\{"0x/, "a second NETS table is still in wallet.js");
});

test("the chosen network is resolved through NetworkRegistry, not through a local table", () => {
  assert.match(wallet, /NetworkRegistry/, "wallet.js does not use NetworkRegistry");
});
