/* Tazvera wallet · pairing wait.
   Run with: node --test test/wc-pair-timeout.test.cjs
   One wait for pairing: the same WC_TIMEOUT_MS as the connection start (20 seconds), and a clear message when it runs out. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const connect = fs.readFileSync(path.join(ROOT, "app/walletconnect/connect.js"), "utf8");
const start = connect.indexOf("function wcPair(");
const end = connect.indexOf("/* A wc: link is checked before");

function load(extra){
  const toasts = [];
  const ctx = vm.createContext(Object.assign({
    WC_TIMEOUT_MS: 200, t: (k) => k, toast: (m) => toasts.push(m), wcOn: () => true,
    CPW: { unlocked: () => true }, wcStart: () => {}, WC_KIT: undefined,
    setTimeout, Date, Promise, Math, console
  }, extra || {}));
  vm.runInContext(connect.slice(start, end), ctx);
  return { ctx, toasts };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test("the pairing wait is the connection-start constant, 20 seconds", () => {
  assert.match(connect, /var WC_TIMEOUT_MS = 20000;/);
  const body = connect.slice(start, end);
  assert.match(body, /WC_TIMEOUT_MS/);
  assert.ok(!/60/.test(body.replace(/\/\*[\s\S]*?\*\//g, "")), "no 60 x 250 ms loop left");
});

test("no kit after the whole wait: a clear timeout message, not silence", async () => {
  const { ctx, toasts } = load();
  ctx.wcPair("wc:abc@2?relay-protocol=irn&symKey=00");
  await wait(260);
  assert.ok(toasts.indexOf("wcPairTimeout") >= 0, "timeout is said out loud");
});

test("the kit appears late but inside the wait: the pairing goes through", async () => {
  const { ctx, toasts } = load({ WC_TIMEOUT_MS: 1000 });
  ctx.wcPair("wc:abc@2?relay-protocol=irn&symKey=00");
  await wait(60);
  let paired = null;
  ctx.WC_KIT = { pair: (a) => { paired = a; return Promise.resolve() } };
  await wait(700);
  assert.strictEqual(paired && paired.uri, "wc:abc@2?relay-protocol=irn&symKey=00");
  assert.ok(toasts.indexOf("wcPairTimeout") < 0, "no timeout when it paired");
});

test("a pairing call that never returns is cut off at the same wait, with the timeout message", async () => {
  const { ctx, toasts } = load({ WC_KIT: { pair: () => new Promise(() => {}) } });
  ctx.wcPair("wc:abc@2?relay-protocol=irn&symKey=00");
  await wait(260);
  assert.ok(toasts.indexOf("wcPairTimeout") >= 0);
});

test("a pairing call that fails shows the failure message, not the timeout", async () => {
  const { ctx, toasts } = load({ WC_KIT: { pair: () => Promise.reject(new Error("bad uri")) } });
  ctx.wcPair("wc:abc@2?relay-protocol=irn&symKey=00");
  await wait(30);
  assert.ok(toasts.indexOf("wcPairFail") >= 0);
  assert.ok(toasts.indexOf("wcPairTimeout") < 0);
});

test("the timeout message exists in English and Hindi", () => {
  assert.match(connect, /Object\.assign\(L\.en,\{wcPairTimeout:/);
  assert.match(connect, /Object\.assign\(L\.hi,\{wcPairTimeout:/);
});
