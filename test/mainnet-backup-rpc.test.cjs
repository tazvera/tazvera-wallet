/* Mainnet has a third RPC (rpc.shardeum.org, listed on the official dashboard).
   It must be in the backup list and allowed by the CSP in both places. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("mainnet backup list includes rpc.shardeum.org", () => {
  assert.ok(read("app/browser/networks/networks.js").includes('alt:["https://partner-api.shardeum.org","https://rpc.shardeum.org"]'));
});

test("CSP connect-src allows rpc.shardeum.org in index.html and vercel.json", () => {
  assert.ok(read("index.html").includes("https://rpc.shardeum.org"), "index.html CSP");
  assert.ok(read("vercel.json").includes("https://rpc.shardeum.org"), "vercel.json CSP");
});
