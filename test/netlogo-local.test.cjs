#!/usr/bin/env node
"use strict";
/* Network logos come from our own files only. A network with no file of ours shows its letters. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const src = fs.readFileSync("app/browser/networks/networks.js", "utf8");
const line = src.split("\n").find((l) => l.trim().startsWith("function netLogo(k)")).trim();
const ctx = { CG: { BNB: "https://assets.coingecko.com/bnb.png", ETH: "https://assets.coingecko.com/eth.png" }, SHMLOGO: "app/img/shm.png" };
vm.createContext(ctx);
vm.runInContext(line + ";this.netLogo=netLogo;", ctx);
for (const k of ["bsc", "bsc-testnet", "ethereum", "sepolia", "shardeum", "shardeum-testnet", "polygon", "opbnb"]) {
  const u = ctx.netLogo(k);
  assert.ok(!/^https?:/.test(u), k + " must not load a logo from the internet");
  if (u) assert.ok(fs.existsSync(u), k + " logo file exists: " + u);
}
assert.equal(ctx.netLogo("bsc"), "app/browser/layout/logos/chains/bnb-chain.png");
console.log("network logo tests: ok");
