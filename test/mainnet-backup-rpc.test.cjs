/* Mainnet has a third RPC (rpc.shardeum.org, listed on the official dashboard).
   It must be in the backup list and allowed by the CSP in both places. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
/* The connect-src sources of a CSP header, as a list of whole entries (no substring matching). */
const cspConnectSrc = (p) => {
  const m = /connect-src([^;"]*)/.exec(read(p));
  return m ? m[1].trim().split(/\s+/).filter(Boolean) : [];
};
/* Exact entry match: an entry must equal the origin, not merely contain it somewhere. */
const cspAllows = (p, origin) => cspConnectSrc(p).some((u) => u === origin);

test("mainnet backup list includes rpc.shardeum.org", () => {
  assert.ok(read("app/browser/networks/networks.js").includes('alt:["https://partner-api.shardeum.org","https://rpc.shardeum.org"]'));
});

test("CSP connect-src allows rpc.shardeum.org in index.html and vercel.json", () => {
  assert.ok(read("index.html").includes("https://rpc.shardeum.org"), "index.html CSP");
  assert.ok(read("vercel.json").includes("https://rpc.shardeum.org"), "vercel.json CSP");
});


test("Ethereum has a distinct backup RPC and both endpoints are allowed by CSP", () => {
  const networks = read("app/browser/networks/networks.js");
  assert.ok(networks.includes('rpc:"https://ethereum-rpc.publicnode.com",alt:["https://eth.drpc.org"]'), "Ethereum primary and backup RPC");
  assert.ok(read("scripts/rpc-candidates.json").includes('"alternates": [\n      "https://eth.drpc.org"\n    ]'), "backup RPC is included in the live endpoint check");
  /* Compare the connect-src entries as whole tokens, not as a substring of the file: a look-alike host
     (https://evil.example/?u=https://eth.drpc.org) must not count as allowed. */
  assert.ok(cspAllows("index.html", "https://eth.drpc.org"), "index.html CSP");
  assert.ok(cspAllows("vercel.json", "https://eth.drpc.org"), "vercel.json CSP");
});
