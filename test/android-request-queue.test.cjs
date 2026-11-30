/* Tazvera wallet · Android shell: request queue.
   Run with: node --test test/android-request-queue.test.cjs
   Static checks on MainActivity.java: the single pending slot is gone, instant calls skip the wallet screen,
   approval calls run one at a time, and every request has its own timeout. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const main = fs.readFileSync(path.join(ROOT, "android/app/src/main/java/app/tazvera/shell/MainActivity.java"), "utf8");

test("the single pending slot is gone; the approval queue and instant map replace it", () => {
  assert.ok(!/private Pending pending;/.test(main), "the old single slot must be removed");
  assert.ok(!main.includes("Another request is waiting"), "the old refusal text must be removed");
  assert.match(main, /private final ArrayDeque<Pending> waiting/);
  assert.match(main, /private final Map<String, Pending> instantInFlight/);
  assert.match(main, /static final int MAX_QUEUED = 20/);
});

test("instant calls are the read-only and chain-id ones; signing and switching are never instant", () => {
  const i = main.indexOf("static final Set<String> INSTANT");
  const body = main.slice(i, main.indexOf("));", i));
  for (const m of ["eth_chainId", "eth_accounts", "eth_getBalance", "eth_call", "eth_blockNumber", "eth_gasPrice", "eth_estimateGas"]) {
    assert.ok(body.includes('"' + m + '"'), m + " should be instant");
  }
  for (const m of ["eth_sendTransaction", "personal_sign", "eth_requestAccounts", "wallet_switchEthereumChain", "eth_signTypedData_v4"]) {
    assert.ok(!body.includes('"' + m + '"'), m + " must not be instant");
  }
});

test("approval requests run one at a time: the next one starts only when the active one finishes", () => {
  const i = main.indexOf("private void pumpQueue()");
  const body = main.slice(i, main.indexOf("private void sendToWallet(", i));
  assert.match(body, /if \(active != null\) return;/);
  const f = main.indexOf("private void finishPending(");
  const fin = main.slice(f, main.indexOf("private void answerDapp(", f));
  assert.match(fin, /if \(active == p\) active = null;/);
  assert.match(fin, /pumpQueue\(\);/);
});

test("every request has its own timeout, started when it runs", () => {
  assert.match(main, /private void startTimeout\(Pending p\)/);
  const i = main.indexOf("private void pumpQueue()");
  assert.match(main.slice(i, main.indexOf("private void sendToWallet(", i)), /startTimeout\(next\);/);
  assert.match(main, /startTimeout\(p\);/);
});

test("the wallet answers are matched to instant calls or to the active approval only", () => {
  const i = main.indexOf("private void onWalletMessage(");
  const body = main.slice(i, main.indexOf("private void openFromWallet(", i));
  assert.match(body, /instantInFlight\.get\(id\)/);
  assert.match(body, /active != null && active\.id\.equals\(id\)/);
});

test("back cancels only the active approval; the queue continues", () => {
  const i = main.indexOf("public void onBackPressed()");
  const body = main.slice(i, main.indexOf("private static String errorJson", i));
  assert.match(body, /if \(active != null\) \{\s*finishPending\(active, errorJson\(4001, "Cancelled"\)\)/);
});

test("a dApp request is still refused for a site that is not on the verified list", () => {
  const i = main.indexOf("private void onDappMessage(");
  const body = main.slice(i, main.indexOf("private void startTimeout(", i));
  assert.match(body, /allowedHosts\.contains\(host\)/);
  assert.ok(body.indexOf("allowedHosts.contains(host)") < body.indexOf("new Pending("), "origin check comes before queueing");
});
