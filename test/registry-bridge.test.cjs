/* Tazvera wallet · the WalletConnect bridge reads networks through NetworkRegistry, not window.NETS. Run: node --test test/registry-bridge.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const bridge = fs.readFileSync(path.join(__dirname, "..", "app", "walletconnect", "bridge.js"), "utf8");

test("bridge.js does not read window.NETS directly", () => {
  assert.doesNotMatch(bridge, /window\.NETS/, "bridge.js still reads the network list itself");
});

test("bridge.js resolves networks through NetworkRegistry", () => {
  assert.match(bridge, /NetworkRegistry\.resolve\(/);
});
