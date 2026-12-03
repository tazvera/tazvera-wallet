#!/usr/bin/env node
"use strict";
/* The wallet WebView has a dark background until the page paints; the lock and welcome screens write log lines. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const java = fs.readFileSync("android/app/src/main/java/app/tazvera/shell/MainActivity.java", "utf8");
assert.ok(java.includes("walletView.setBackgroundColor(0xFF0B100D)"), "the wallet WebView is dark green before the page paints");
assert.ok(!/walletView\.getSettings\(\)\.setCacheMode/.test(java), "the cache mode is not changed (a cache-first page could keep an old version on the phone)");
assert.ok(fs.readFileSync("app/js/13-lock-onboarding.js", "utf8").includes('tzLog("screen: lock")'), "the lock screen writes a log line");
assert.ok(fs.readFileSync("app/js/30-render-boot.js", "utf8").includes('tzLog("screen: welcome")'), "the welcome screen writes a log line");
console.log("wallet background is dark green; lock and welcome screens are logged");
