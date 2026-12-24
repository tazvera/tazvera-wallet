/* Bitcoin is a network entry with kind "bitcoin": no EVM fields, no EVM RPC, and it is kept out of the dApp and tools lists. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const NETS = vm.runInNewContext(read("app/browser/networks/networks.js") + ";NETS", { CG: {}, SHMLOGO: "", TAZVERA_SHARDEUM: undefined });

test("Bitcoin is a real-money network with its own kind and no EVM fields", () => {
  const n = NETS.bitcoin;
  assert.ok(n, "bitcoin entry exists");
  assert.equal(n.kind, "bitcoin");
  assert.equal(n.name, "Bitcoin");
  assert.equal(n.sym, "BTC");
  assert.equal(n.test, false);
  assert.equal(n.dec, undefined, "no EVM chain id number");
  assert.equal(n.rpc, "", "no EVM RPC; the balance comes from /api/bitcoin");
  assert.equal(n.exp, "https://blockstream.info", "explorer");
});

test("Bitcoin logo comes from our coin logos", () => {
  const src = read("app/browser/networks/networks.js");
  assert.match(src, /if\(k==="bitcoin"\)return "app\/browser\/layout\/logos\/coins\/bitcoin\.png"/);
  assert.ok(fs.existsSync(path.join(root, "app/browser/layout/logos/coins/bitcoin.png")));
});

test("the home screen and the Bitcoin screen are wired to the Bitcoin entry", () => {
  const core = read("app/js/02-core.js");
  assert.match(core, /function tokens\(\)\{loadNatCaps\(\);return sortByCap\(tokensRaw\(\),capOfTok\)\}\nfunction tokensRaw\(\)\{var n=N\(\);if\(n\.kind==="solana"\)return solTokens\(\);if\(n\.kind==="bitcoin"\)return btcTokens\(\);/);
  assert.match(core, /async function load\(\)\{var n=N\(\),net0=S\.net;if\(n\.kind==="bitcoin"\)\{btcHomeLoad\(\);return\}/);
  assert.match(read("app/js/30-render-boot.js"), /if\(d\.go\)\{if\(N\(\)\.kind==="bitcoin"\)\{if\(d\.go==="recv"\|\|d\.go==="req"\)\{btcRecvSheet\(\);return\}if\(d\.go==="send"\)\{btcSendSheet\(\);return\}\}/);
});

test("Bitcoin has its price id and is named in the terms", () => {
  const price = vm.runInNewContext(read("app/js/02-core.js").match(/var NATIVE_PRICE_ID=\{[^}]*\}/)[0].replace("var ", "") + ";NATIVE_PRICE_ID", {});
  assert.equal(price.BTC, "bitcoin");
  assert.match(read("legal/terms.html"), /Solana, Bitcoin, Tron\. Coins on these/);
});
