/* Tazvera wallet · Android provider: events and isConnected.
   Run with: node --test test/android-provider-events.test.cjs
   Runs the real android/app/src/main/assets/provider.js in a sandbox with a fake shell channel. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const providerSrc = fs.readFileSync(path.join(ROOT, "android/app/src/main/assets/provider.js"), "utf8");
const mainSrc = fs.readFileSync(path.join(ROOT, "android/app/src/main/java/app/tazvera/shell/MainActivity.java"), "utf8");

function load(){
  const sent = [];
  const win = { tazAndroid: { postMessage: (s) => sent.push(JSON.parse(s)) }, addEventListener(){}, dispatchEvent(){} };
  win.window = win;
  const ctx = vm.createContext({ window: win, CustomEvent: function(){ }, console, setTimeout: () => 0, clearTimeout: () => {} }); // no real timers: these tests only check events (M94 timers are covered in provider-timeout.test.cjs)
  vm.runInContext(providerSrc, ctx);
  return { eth: win.ethereum, win, sent };
}
// the shell pushes a message to the page's onmessage handler
const push = (win, msg) => win.tazAndroid.onmessage({ data: JSON.stringify(msg) });

test("isConnected is false until the wallet gives an account", async () => {
  const { eth, win, sent } = load();
  assert.strictEqual(eth.isConnected(), false);
  const p = eth.request({ method: "eth_requestAccounts" });
  push(win, { id: sent[0].id, reply: { result: ["0x2222222222222222222222222222222222222222"] } });
  await p;
  assert.strictEqual(eth.isConnected(), true);
});

test("chainChanged reaches the listeners with the hex chain id", () => {
  const { eth, win, sent } = load();
  eth.request({ method: "eth_chainId" }); // attaches the channel
  const got = [];
  eth.on("chainChanged", (c) => got.push(c));
  push(win, { event: { name: "chainChanged", data: "0x38" } });
  assert.strictEqual(JSON.stringify(got), JSON.stringify(["0x38"]));
  void sent;
});

test("accountsChanged with no accounts marks the provider disconnected", () => {
  const { eth, win } = load();
  eth.request({ method: "eth_chainId" });
  push(win, { event: { name: "accountsChanged", data: ["0x2222222222222222222222222222222222222222"] } });
  assert.strictEqual(eth.isConnected(), true);
  const got = [];
  eth.on("accountsChanged", (a) => got.push(a));
  push(win, { event: { name: "accountsChanged", data: [] } });
  assert.strictEqual(eth.isConnected(), false);
  assert.strictEqual(JSON.stringify(got), JSON.stringify([[]]));
});

test("an unknown event name is ignored", () => {
  const { eth, win } = load();
  eth.request({ method: "eth_chainId" });
  let fired = false;
  eth.on("message", () => { fired = true });
  push(win, { event: { name: "message", data: "x" } });
  assert.strictEqual(fired, false);
});

test("a listener that throws does not stop the others", () => {
  const { eth, win } = load();
  eth.request({ method: "eth_chainId" });
  const got = [];
  eth.on("chainChanged", () => { throw new Error("boom") });
  eth.on("chainChanged", (c) => got.push(c));
  push(win, { event: { name: "chainChanged", data: "0x61" } });
  assert.strictEqual(JSON.stringify(got), JSON.stringify(["0x61"]));
});

test("static: the shell pushes connect, accountsChanged and chainChanged after the matching answers", () => {
  assert.match(mainSrc, /private void notifyDapp\(Pending p, String resultJson\)/);
  assert.match(mainSrc, /notifyDapp\(p, resultJson\);/);
  assert.match(mainSrc, /pushEvent\(p\.reply, "accountsChanged", accounts\)/);
  assert.match(mainSrc, /pushEvent\(p\.reply, "connect", data\)/);
  assert.match(mainSrc, /pushEvent\(p\.reply, "chainChanged", chainId\)/);
  assert.match(mainSrc, /"wallet_switchEthereumChain"\.equals\(p\.method\) && result == JSONObject\.NULL/);
});
