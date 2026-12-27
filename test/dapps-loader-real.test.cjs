/* The real dApp loader (dappsLoad) keeps every verified catalogue entry that uses live networks, and it
   records a reason when the catalogue cannot be used so the page can show a retry instead of nothing. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function sandbox(fetchImpl) {
  const ctx = {
    console, Promise, Error, String, Array, Object, Number, Boolean,
    setTimeout, clearTimeout,
    document: { addEventListener() {}, getElementById() { return null; } },
    localStorage: { getItem: () => null, setItem() {} },
    S: { dappQuery: "", dappCat: "All", tab: "dapps", addr: "", dappChainPickerOpen: false },
    tzFetch: fetchImpl, NetworkRegistry: { all: () => [], resolve: (k) => ({ name: k }) },
    netLogo: () => "", esc: (s) => String(s), ls: (k, d) => d, lss() {}, brwClean: (v) => v,
    toast() {}, render() {}, copyText() {}, brwLaunch() {}, wcStart() {}, wcStatusHTML() { return ""; }, wcPair() { return false; },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("app/layout/icons.js", "utf8") + "\n" + fs.readFileSync("app/browser/dapps/dapps.js", "utf8") +
    "\n;this.dappsLoad=dappsLoad;this.state=()=>({items:TAZVERA_DAPPS,ready:TAZVERA_DAPPS_READY,error:TAZVERA_DAPPS_ERROR});", ctx);
  return ctx;
}
const wait = () => new Promise((r) => setTimeout(r, 30));

test("loader keeps every verified catalogue entry that uses live networks (Uniswap on Robinhood included)", async () => {
  const catalog = JSON.parse(fs.readFileSync("app/browser/dapps/catalog.json", "utf8"));
  const ctx = sandbox(() => Promise.resolve({ ok: true, json: () => Promise.resolve(catalog) }));
  ctx.dappsLoad();
  await wait();
  const st = ctx.state();
  const expected = catalog.items.filter((x) => x.domainVerified === true && x.networks.every((n) => ["bsc", "ethereum", "shardeum", "polygon", "arbitrum", "base", "optimism", "avalanche", "robinhood"].includes(n)));
  assert.equal(st.items.length, expected.length);
  assert.ok(st.items.some((x) => x.id === "uniswap" && x.networks.includes("robinhood")));
  assert.equal(st.error, "");
});

test("loader records a reason and shows a retry when the catalogue fails to load", async () => {
  const ctx = sandbox(() => Promise.resolve({ ok: false, json: () => Promise.resolve({}) }));
  ctx.dappsLoad();
  await wait();
  const st = ctx.state();
  assert.equal(st.items.length, 0);
  assert.ok(st.error.length > 0);
  assert.equal(st.ready, true);
});
