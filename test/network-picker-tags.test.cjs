#!/usr/bin/env node
"use strict";
/* Network picker: mainnet rows have no tag; testnet rows have a small "Testnet" tag; the heading is just "Networks". */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");

const net = fs.readFileSync("app/browser/networks/networks.js", "utf8");
const i18n = fs.readFileSync("app/js/01-i18n.js", "utf8");
const css = fs.readFileSync("app/css/app.css", "utf8");

const optSrc = net.split("\n").find((l) => l.trim().startsWith("function opt(k,n)")).trim();
const ctx = {
  esc: (x) => String(x), netLogo: () => "", ic: () => "", S: { net: "x" },
  t: (k) => ({ realTag: "Real money", testTag: "Testnet" })[k] || k,
};
vm.createContext(ctx);
vm.runInContext(optSrc + ";this.opt=opt;", ctx);

const main = ctx.opt("bsc", { name: "BNB Smart Chain", sym: "BNB", chainId: "0x38" });
const test = ctx.opt("bsc-testnet", { name: "BNB Testnet", sym: "tBNB", chainId: "0x61", test: true });
assert.ok(!main.includes("Real money"), "mainnet row has no Real money tag");
assert.ok(!main.includes('class="ttag"') && !main.includes("rtag"), "mainnet row has no tag at all");
assert.ok(test.includes('<span class="ttag">Testnet</span>'), "testnet row has the Testnet tag");
assert.ok(!test.includes("Real money"), "testnet row has no Real money tag");

assert.ok(/realN:"Networks"/.test(i18n), "heading is Networks (English)");
assert.ok(!/Real money networks/.test(i18n), "old heading is gone");
assert.ok(/testTag:"Testnet"/.test(i18n) && /testTag:"टेस्टनेट"/.test(i18n), "Testnet tag in both languages");
assert.ok(/\.ttag\{/.test(css) && !/\.rtag\{/.test(css), "tag style: testnet tag exists, old picker style removed");
// the QR scan warning keeps its own mainnet label (not the picker tag)
const scan = fs.readFileSync("app/js/11-scan.js", "utf8");
assert.ok(scan.includes('t("realTag")'), "scan warning label still exists");
console.log("network picker tag tests: ok");
