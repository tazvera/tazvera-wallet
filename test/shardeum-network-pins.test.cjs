/* Shardeum network constants, checked against the official docs (docs.shardeum.org/docs/endpoints,
   docs.shardeum.org/docs/developer/network-and-rpc; viem's shardeum definition, chainid.network 8118).
   If a chain id, RPC or explorer changes in networks.js, these tests fail on purpose: confirm the new value
   against the official source first, then change the test. Run: node --test test/shardeum-network-pins.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(ROOT, "app/browser/networks/networks.js"), "utf8");
const ctx = { window: {}, TAZVERA_SHARDEUM: undefined };
vm.createContext(ctx);
vm.runInContext(src + ";this.NETS=NETS;", ctx);
const NETS = ctx.NETS;

test("Shardeum mainnet: chain 8118 (0x1fb6), SHM, RPC api.shardeum.org, explorer explorer.shardeum.org", () => {
  const n = NETS.shardeum;
  assert.equal(n.chainId, "0x1fb6");
  assert.equal(n.dec, 8118);
  assert.equal(n.sym, "SHM");
  assert.equal(n.rpc, "https://api.shardeum.org");
  assert.equal(n.exp, "https://explorer.shardeum.org");
  assert.equal(n.test, false);
});

test("Shardeum testnet (Mezame): chain 8119 (0x1fb7), SHM, RPC api-mezame.shardeum.org, explorer explorer-mezame.shardeum.org", () => {
  const n = NETS["shardeum-testnet"];
  assert.equal(n.chainId, "0x1fb7");
  assert.equal(n.dec, 8119);
  assert.equal(n.sym, "SHM");
  assert.equal(n.rpc, "https://api-mezame.shardeum.org");
  assert.equal(n.exp, "https://explorer-mezame.shardeum.org");
  assert.equal(n.test, true);
  assert.match(n.name, /Testnet/);
});

test("the two Shardeum networks have different chain ids and names", () => {
  assert.notEqual(NETS.shardeum.chainId, NETS["shardeum-testnet"].chainId);
  assert.notEqual(NETS.shardeum.name, NETS["shardeum-testnet"].name);
});

test("only the Shardeum testnet row gets the Testnet mark; mainnet does not", () => {
  assert.equal(NETS["shardeum-testnet"].badge, "Testnet");
  assert.equal(NETS.shardeum.badge, undefined);
});

test("the picker draws the mark only where badge is set, with its own style", () => {
  assert.match(src, /\(n\.badge\?'<em class="nb">'/);
  const css = fs.readFileSync(path.join(ROOT, "app/css/app.css"), "utf8");
  assert.match(css, /\.opt \.nb\{[^}]*color:var\(--mu\)/);
});
