/* Tazvera wallet · dApp chain list and the tools fee list read networks through NetworkRegistry.all(). Run: node --test test/registry-lists.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const dapps = fs.readFileSync(path.join(root, "app", "browser", "dapps", "dapps.js"), "utf8");
const tools = fs.readFileSync(path.join(root, "app", "js", "21-tools.js"), "utf8");
const reg = fs.readFileSync(path.join(root, "app", "browser", "networks", "networks.js"), "utf8");

test("dapps.js does not read the NETS table directly", () => {
  assert.doesNotMatch(dapps, /NETS\[|Object\.keys\(NETS\)/);
  assert.match(dapps, /NetworkRegistry\.all\(\)/);
});

test("tools fee list does not read the NETS table directly", () => {
  const line = tools.split("\n").find((l) => l.includes("eth_gasPrice"));
  assert.ok(line, "fee list line found");
  assert.doesNotMatch(line, /NETS\[|Object\.keys\(NETS\)/);
  assert.match(line, /NetworkRegistry\.all\(\)/);
});

test("the registry lists every network with its flags, RPC and symbol", () => {
  const ctx = { document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(reg, ctx);
  const list = ctx.NetworkRegistry.all();
  const main = list.find((n) => n.key === "shardeum");
  assert.ok(main, "mainnet listed");
  assert.equal(main.id, 8118);
  assert.equal(main.test, false);
  assert.ok(main.rpc && main.sym);
  assert.equal(list.length, Object.keys(ctx.NETS).filter((k) => ctx.NETS[k].dec && ctx.NETS[k].rpc).length);
});
