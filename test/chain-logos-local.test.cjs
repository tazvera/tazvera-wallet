#!/usr/bin/env node
"use strict";
/* Chain logos come only from files in the app. The BNB file exists, and a logo that failed once is tried again. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");

const src = fs.readFileSync("app/browser/dapps/dapps.js", "utf8");
const css = fs.readFileSync("app/css/app.css", "utf8");
const chip = fs.readFileSync("app/js/26-v8-trust.js", "utf8");

// the sources for each chain: local files only
const start = src.indexOf("var CHAIN_LOGO"), end = src.indexOf("function chainIcon");
const ctx = { SHMLOGO: "app/img/shm.png", CG: { BNB: "https://assets.coingecko.com/x.png" }, setTimeout: () => {}, Image: function () {}, render() {} };
vm.createContext(ctx);
vm.runInContext(src.slice(start, end) + ";this.chainLogoSources=chainLogoSources;this.CHAIN_TRY=CHAIN_TRY;", ctx);

for (const v of ["bsc", "shardeum"]) {
  for (const u of ctx.chainLogoSources(v)) assert.ok(!/^https?:/.test(u), v + " must not load " + u + " from the internet");
}
const bnb = ctx.chainLogoSources("bsc");
assert.deepEqual([...bnb], ["app/browser/layout/logos/chains/bnb-chain.png"]);
assert.ok(fs.existsSync(bnb[0]), "the BNB logo file is in the repo");
assert.equal(fs.readFileSync(bnb[0]).slice(1, 4).toString(), "PNG");
assert.ok(fs.existsSync("app/browser/layout/logos/chains/shardeum.png"), "the Shardeum logo file is in the repo");

// a failed load is not final: the code schedules another try
assert.ok(src.includes("CHAIN_TRY[v]<=3") && src.includes("setTimeout"), "missing logo is retried, at most 3 times");

// the chip shows only the icon: no status dot element, and icons are scaled to fit
assert.ok(!/nh"[^>]*><i>|<i><\/i><\/span>/.test(chip) && !chip.includes("'<i></i></span>'}"), "no status dot in the chip");
assert.ok(/\.tz-chain-ico\{background-size:contain/.test(css), "chain icons scale to fit the circle");
console.log("chain logo tests: ok");
