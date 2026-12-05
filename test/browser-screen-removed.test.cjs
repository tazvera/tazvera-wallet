/* Tazvera wallet · the in-app browser screen (browserHTML) was never reachable: opening a site launches it
   natively, so no tab ever showed it (M51). It is removed; the Explore search block next to it stays.
   Run with: node --test test/browser-screen-removed.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const browser = fs.readFileSync(path.join(root, "app/browser/browser.js"), "utf8");
const render = fs.readFileSync(path.join(root, "app/js/30-render-boot.js"), "utf8");

test("browserHTML and its burl input are gone", () => {
  assert.doesNotMatch(browser, /function browserHTML\(/);
  assert.doesNotMatch(browser, /id="burl"/);
});

test("the render step has no brw block, and the Explore block is still there", () => {
  assert.doesNotMatch(render, /S\.tab==="brw"/);
  assert.match(render, /if\(S\.tab==="exp"\)\{loadMk\(\);var xq=\$\("xq"\)/);
});

test("opening a site still launches it (brwOpen and brwLaunch remain)", () => {
  assert.match(browser, /function brwOpen\(u\)/);
  assert.match(browser, /function brwLaunch\(url\)/);
});
