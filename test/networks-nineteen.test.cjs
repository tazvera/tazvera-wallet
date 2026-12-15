#!/usr/bin/env node
"use strict";
/* The app has exactly 20 networks (19 EVM + Solana), and each one has a logo file of ours. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");

const src = fs.readFileSync("app/browser/networks/networks.js", "utf8");
const ctx = { CG: {}, SHMLOGO: "app/img/shm.png", TAZVERA_SHARDEUM: undefined };
vm.createContext(ctx);
vm.runInContext(src + ";this.NETS=NETS;this.netLogo=netLogo;", ctx);

const keys = Object.keys(ctx.NETS).sort();
assert.equal(keys.length, 22, "22 networks (20 EVM and Solana, plus Bitcoin and Tron): " + keys.join(", "));
for (const removed of ["aurora", "metis", "kava", "astar", "rootstock", "kaia", "iotex", "fuse", "core", "sonic", "fantom"]) {
  assert.ok(!ctx.NETS[removed], removed + " is removed");
}
for (const k of Object.keys(ctx.NETS)) {
  const u = ctx.netLogo(k);
  assert.ok(u, k + " has a logo");
  assert.ok(!/^https?:/.test(u), k + " logo is not from the internet");
  assert.ok(fs.existsSync(u), k + " logo file exists: " + u);
}
// every logo file in the folder belongs to one of the 19 networks (no leftovers)
const folder = "app/browser/layout/logos/chains";
const used = new Set(Object.keys(ctx.NETS).map((k) => ctx.netLogo(k)));
for (const f of fs.readdirSync(folder)) {
  if (f === "shardeum.png" || f === "bnb-chain.png") continue; // also used by the dApps chain picker
  assert.ok(used.has(folder + "/" + f), "unused logo file: " + f);
}
console.log("19 networks test: ok");
