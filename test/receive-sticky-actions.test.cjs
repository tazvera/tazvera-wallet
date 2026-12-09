/* Tazvera wallet · the Receive screen keeps Copy and Share at the bottom of the screen while the page scrolls.
   Run: node --test test/receive-sticky-actions.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");
const core = fs.readFileSync(path.join(ROOT, "app/js/02-core.js"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "app/css/app.css"), "utf8");

test("Copy and Share sit inside the sticky wrapper on the Receive screen", () => {
  assert.match(core, /'<div class="recvact"><div class="two"><button class="b2 g" data-copy="1">/);
  assert.match(core, /data-share="1">'\+ic\("share",19\)\+esc\(t\("share"\)\)\+'<\/button><\/div><\/div>'\}/);
  assert.match(core, /class="tip">.*?<\/div>'\+'<div class="recvact">/s, "the tip comes before the actions");
});

test("the wrapper is sticky at the bottom with the page background", () => {
  assert.match(css, /\.recvact\{position:sticky;bottom:0;z-index:2;background:var\(--bg\);padding:10px 0 14px\}/);
  assert.match(css, /\.recvact \.two\{margin:0 20px\}/);
});

test("the Copy and Share buttons keep their handlers", () => {
  assert.match(core, /data-copy="1"/);
  assert.match(core, /data-share="1"/);
});
