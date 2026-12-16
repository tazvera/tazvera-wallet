"use strict";
// ALL view: one flat list of every network's assets (native coins and tokens), each row like the home token card,
// with a small network badge. Sorted by value, unknown values last. Networks are not listed as groups here.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/features/all-networks.js"), "utf8");

function loadAssets(rows, prices) {
  const ctx = {
    NETS: { bsc: { name: "BNB Smart Chain", sym: "BNB" }, ethereum: { name: "Ethereum", sym: "ETH" } },
    netLogo: k => "logos/" + k + ".png",
    allPx: k => (prices.native[k] == null ? null : prices.native[k]),
    allPxTok: tok => (tok.trusted ? prices.tok[tok.symbol] ?? null : null),
  };
  vm.createContext(ctx);
  const start = src.indexOf("function allAssets(");
  const end = src.indexOf("function allHomeHTML(");
  assert.ok(start > 0 && end > start, "allAssets helper exists before allHomeHTML");
  vm.runInContext(src.slice(start, end) + ";this.out=allAssets(this.rows);", Object.assign(ctx, { rows }));
  return Array.from(ctx.out);
}

const rows = [
  { k: "bsc", bal: 1, err: false, tokens: [{ addr: "0xa", symbol: "USDT", trusted: true, bal: 100, err: false }] },
  { k: "ethereum", bal: 2, err: false, tokens: [{ addr: "0xb", symbol: "USDT", trusted: true, bal: 50, err: false }, { addr: "0xc", symbol: "JUNK", trusted: false, bal: 9, err: false }] },
];
const prices = { native: { bsc: 600, ethereum: 3000 }, tok: { USDT: 1 } };

test("every native coin and token of every network is in one list, each tagged with its network", () => {
  const list = loadAssets(rows, prices);
  assert.strictEqual(list.length, 5);
  list.forEach(x => assert.ok(x.k && x.net && x.net.name, "row knows its network"));
});

test("sorted by value, highest first; rows without a value go last", () => {
  const list = loadAssets(rows, prices);
  const vals = list.map(x => (x.bal != null && x.px != null ? x.bal * x.px : null));
  assert.deepStrictEqual(vals.slice(0, 4), [6000, 600, 100, 50]);
  assert.strictEqual(vals[4], null, "untrusted token with no price is last");
});

test("the rendered list has no indented network sub-rows and shows a network badge", () => {
  const html = src.slice(src.indexOf("function allAssets("), src.indexOf("/* a tap on a network row"));
  assert.doesNotMatch(html, /padding-left:56px/, "no indented token lines under a network");
  assert.match(html, /class="ci"/, "token rows use the home logo box");
  assert.match(html, /position:absolute/, "network badge is overlaid on the logo");
});
