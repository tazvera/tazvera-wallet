/* The dApps directory renders without error and groups every catalogue entry under its category, with a count. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("the directory lists each dApp once per category and shows the category count", () => {
  const catalog = JSON.parse(fs.readFileSync("app/browser/dapps/catalog.json", "utf8"));
  const ctx = {
    console, catalog,
    document: { addEventListener() {}, getElementById() { return null; } },
    localStorage: { getItem: () => null, setItem() {} },
    S: { dappQuery: "", dappCat: "All", addr: "0x1111111111111111111111111111111111111111", dappChainPickerOpen: false },
    wcStart() {}, wcStatusHTML() { return ""; }, wcPair() { return false; }, tzFetch() { return Promise.resolve({ ok: true, json: () => catalog }); },
    NetworkRegistry: { all: () => [{ key: "bsc", name: "BNB Smart Chain" }, { key: "ethereum", name: "Ethereum" }, { key: "shardeum", name: "Shardeum" }], resolve: (k) => ({ name: k }) },
    netLogo: () => "",
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]),
    ls: (k, d) => d, lss() {}, brwClean: (v) => v, toast() {}, render() {}, copyText() {}, brwLaunch() {},
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("app/layout/icons.js", "utf8") + "\n" + fs.readFileSync("app/browser/dapps/dapps.js", "utf8") + "\n;this.out={dappsHTML};", ctx);
  vm.runInContext("TAZVERA_DAPPS=catalog.items.filter(x=>x.domainVerified===true);", ctx);
  const html = ctx.out.dappsHTML();
  const expected = catalog.items.filter((x) => x.domainVerified === true && DEFINED_CATS.includes(CATS[x.id])).length;
  const counts = [...html.matchAll(/<h2>([^<]+)<\/h2><span class="tz-count">(\d+)<\/span>/g)].map((m) => Number(m[2]));
  assert.equal(counts.reduce((a, b) => a + b, 0), expected + catalog.items.filter((x) => x.domainVerified === true && !CATS[x.id]).length);
  assert.match(html, /tz-results-meta/);
});

const DEFINED_CATS = ["DEX", "Lending", "NFT", "Launchpad", "Staking", "Explorer", "Bridge"];
const CATS = { pancake: "DEX", oneinch: "DEX", uniswap: "DEX", venus: "Lending", aave: "Lending", nfts2me: "NFT", "shardeum-dashboard": "Staking", sikka: "Launchpad", bscscan: "Explorer" };
