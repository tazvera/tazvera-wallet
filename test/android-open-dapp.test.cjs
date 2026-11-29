/* Tazvera wallet · open a verified dApp inside the Android shell.
   Run with: node --test test/android-open-dapp.test.cjs
   Checks the two halves: the wallet page asks the shell, and the shell opens only verified hosts in its dApp view. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const browser = read("app/browser/browser.js");
const main = read("android/app/src/main/java/app/tazvera/shell/MainActivity.java");

test("the wallet page asks the shell first, and keeps the old path for a plain browser", () => {
  const i = browser.indexOf("function brwLaunch(url)");
  const body = browser.slice(i, browser.indexOf("function brwOpen", i));
  assert.match(body, /window\.tazWalletNative/, "must check the shell's message channel first");
  assert.match(body, /postMessage\(JSON\.stringify\(\{open:/, "must send an open request");
  assert.match(body, /window\.open\(url,"_blank","noopener"\)/, "the new-tab fallback must stay");
});

test("the shell reads the open request only from the wallet's origin (inside the existing origin check)", () => {
  const i = main.indexOf("private void onWalletMessage(");
  const body = main.slice(i, main.indexOf("private void openFromWallet(", i));
  assert.match(body, /WALLET_HOST\.equals\(lower\(sourceOrigin\.getHost\(\)\)\)/, "origin check must come first");
  assert.match(body, /o\.has\("open"\)/, "open requests must be handled");
});

test("the shell opens only verified hosts in its dApp view; others go to the phone's browser", () => {
  const i = main.indexOf("private void openFromWallet(");
  const body = main.slice(i, main.indexOf("private void finishPending(", i));
  assert.match(body, /"https"\.equals\(uri\.getScheme\(\)\)/, "only https");
  assert.match(body, /allowedHosts\.contains\(lower\(uri\.getHost\(\)\)\)/, "only allowlisted hosts get the provider view");
  assert.match(body, /showDapp\(url\)/, "allowlisted: open in the dApp view");
  assert.match(body, /Intent\.ACTION_VIEW/, "others: open outside the shell");
});
