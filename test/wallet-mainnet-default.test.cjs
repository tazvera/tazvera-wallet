/* Tazvera wallet · Shardeum Mainnet is off in the wallet unless the mainnet beta is on, like the app (M14).
   Run with: node --test test/wallet-mainnet-default.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");
const nets = src.slice(src.indexOf("function nets()"), src.indexOf("\n", src.indexOf("function nets()")));
const cfg = fs.readFileSync(path.join(__dirname, "..", "app/js/00-config.js"), "utf8");
const betaLine = cfg.split("\n").find((l) => /^function beta\(\)/.test(l));

function run(store) {
  const ctx = {
    window: { NETS: { shardeum: { chainId: "0x1fb6", dec: 8118, rpc: "https://main.example" }, "shardeum-testnet": { chainId: "0x1fb7", dec: 8119, rpc: "https://test.example" } } },
    localStorage: { getItem: (k) => (k in store ? store[k] : null) },
    NETS: {}, console,
  };
  vm.createContext(ctx);
  vm.runInContext(nets + "\n;this.nets=nets;", ctx);
  return ctx.nets();
}

test("with no beta flag, Mainnet is not in the wallet's list", () => {
  const n = run({});
  assert.equal(n["0x1fb6"], undefined);
  assert.ok(n["0x1fb7"], "testnet stays");
});

test("with the beta flag set to 1, Mainnet is in the list", () => {
  const n = run({ cp3_mainnet_beta: "1" });
  assert.ok(n["0x1fb6"]);
});

test("the flag value 0 keeps Mainnet off, and the app's beta() gives the same answer for the same flag", () => {
  assert.equal(run({ cp3_mainnet_beta: "0" })["0x1fb6"], undefined);
  const betaFor = (v) => {
    const ctx = { raw: (k, d) => (k === "cp3_mainnet_beta" && v !== null ? v : d) };
    vm.createContext(ctx);
    vm.runInContext(betaLine + "\n;this.beta=beta;", ctx);
    return ctx.beta();
  };
  assert.equal(betaFor(null), false, "no flag: beta off, like the wallet");
  assert.equal(betaFor("0"), false);
  assert.equal(betaFor("1"), true);
  assert.equal(!!run({ cp3_mainnet_beta: "1" })["0x1fb6"], betaFor("1"));
  assert.equal(!!run({})["0x1fb6"], betaFor(null));
});
