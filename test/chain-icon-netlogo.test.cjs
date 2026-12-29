#!/usr/bin/env node
"use strict";
/* The chain icon (home card and dApps filter) uses the same lookup as the network list: netLogo(). */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");

const net = fs.readFileSync("app/browser/networks/networks.js", "utf8");
const dapps = fs.readFileSync("app/browser/dapps/dapps.js", "utf8");
const ctx = { CG: {}, SHMLOGO: "app/img/shm.png", TAZVERA_SHARDEUM: undefined, esc: (x) => String(x) };
vm.createContext(ctx);
vm.runInContext(net + ";this.NETS=NETS;this.netLogo=netLogo;", ctx);
const grab = (name) => { const a = dapps.indexOf("function " + name + "("); let i = dapps.indexOf("{", a), d = 0; for (; i < dapps.length; i++) { if (dapps[i] === "{") d++; else if (dapps[i] === "}") { d--; if (d === 0) break; } } return dapps.slice(a, i + 1); };
vm.runInContext(grab("chainName") + ";" + grab("chainIcon") + ";this.chainIcon=chainIcon;", ctx);

for (const k of Object.keys(ctx.NETS)) {
  const html = ctx.chainIcon(k, 24);
  const u = ctx.netLogo(k);
  assert.ok(u, k + " has a logo");
  assert.ok(html.includes("background-image:url(" + u + ")"), k + " icon uses netLogo(): " + u);
  assert.ok(!/tz-chain-letter/.test(html), k + " shows its logo, not a letter");
  assert.ok(!/https?:/.test(html), k + " icon is not from the internet");
}
// a network with no logo falls back to its letter
assert.match(ctx.chainIcon("unknown-chain", 24), /tz-chain-letter/);
// the filter "all" keeps its pair icon
assert.match(ctx.chainIcon("all", 24), /tz-chain-all/);
assert.doesNotMatch(ctx.chainIcon("all", 24), /tz-chain-pair/);
// the old gate that returned a letter for every chain except three is gone
assert.ok(!/v!=="all"&&v!=="bsc"&&v!=="shardeum"/.test(dapps), "old three-chain gate removed");
console.log("chain icon uses netLogo: ok");
