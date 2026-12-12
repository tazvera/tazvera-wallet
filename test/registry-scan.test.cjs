/* Tazvera wallet · the QR scan reads the network through NetworkRegistry (by decimal chain ID). Run: node --test test/registry-scan.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const scan = fs.readFileSync(path.join(root, "app", "js", "11-scan.js"), "utf8");
const reg = fs.readFileSync(path.join(root, "app", "browser", "networks", "networks.js"), "utf8");

test("qrNetSheet does not read the NETS table directly", () => {
  const line = scan.split("\n").find((l) => l.startsWith("function qrNetSheet(pr)"));
  assert.ok(line, "qrNetSheet found");
  assert.doesNotMatch(line, /NETS\[|Object\.keys\(NETS\)/);
  assert.match(line, /NetworkRegistry\.byDecimal\(/);
});

test("the registry finds a network by its decimal chain ID, with its key, name and test flag", () => {
  const ctx = { document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(reg, ctx);
  const m = ctx.NetworkRegistry.byDecimal(8118);
  assert.equal(m.key, "shardeum");
  assert.equal(m.test, false);
  assert.equal(m.name, "Shardeum Mainnet");
  assert.equal(ctx.NetworkRegistry.byDecimal(999999), null);
});
