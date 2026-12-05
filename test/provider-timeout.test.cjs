/* Tazvera shell · the injected provider: read-only calls time out, signing requests wait (M94).
   Run with: node --test test/provider-timeout.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "android/app/src/main/assets/provider.js"), "utf8");

function load() {
  const timers = [];
  const sent = [];
  const win = { tazAndroid: { postMessage: (m) => sent.push(JSON.parse(m)) }, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true } };
  const ctx = { window: win, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail } }, JSON, Promise, Date, Error, setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length }, clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].cleared = true }, console };
  win.window = win;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { eth: win.ethereum, sent, timers, win };
}

test("a read-only call gets a 15 s timer that rejects it", async () => {
  const { eth, timers } = load();
  const p = eth.request({ method: "eth_call", params: [] });
  const t = timers.find((x) => x.ms === 15000);
  assert.ok(t, "15 s timer set");
  t.fn();
  await assert.rejects(p, (e) => e.code === -32603 && /timed out/.test(e.message));
});

test("a signing request has no timer, so it waits for the person", () => {
  const { eth, timers } = load();
  eth.request({ method: "eth_sendTransaction", params: [{}] }).catch(() => {});
  assert.equal(timers.filter((x) => x.ms === 15000).length, 0);
});

test("a reply clears the timer of a read-only call", async () => {
  const { eth, sent, timers, win } = load();
  const p = eth.request({ method: "eth_chainId" });
  const id = sent[0].id;
  win.tazAndroid.onmessage({ data: JSON.stringify({ id, reply: { result: "0x38" } }) });
  assert.equal(await p, "0x38");
  assert.equal(timers.find((x) => x.ms === 15000).cleared, true);
});
