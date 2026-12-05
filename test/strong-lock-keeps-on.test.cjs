/* Tazvera wallet · strong lock does not switch itself off when a new wallet is made (M60).
   A new wallet in strong-lock mode takes the strong password, not a 6-digit PIN. Run: node --test test/strong-lock-keeps-on.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/features/strong-lock.js"), "utf8");

test("no code turns strong lock off when a new PIN flow runs", () => {
  assert.doesNotMatch(src, /rawSet\("tz_lockmode",null\);try\{toast\(t\("slReset"\)\)/);
  const i = src.indexOf("newPinFlow=function(done)");
  const line = src.slice(i, src.indexOf("\n", i));
  assert.doesNotMatch(line, /tz_lockmode/);
});

test("in strong-lock mode a new wallet asks for the strong password, not the PIN", () => {
  assert.match(src, /newPinFlow=function\(done\)\{if\(!passOn\(\)\)return _np\(done\);return passNewFlow\(done\)\}/);
  assert.match(src, /function passNewFlow\(done\)\{/);
  assert.match(src, /go\.onclick=function\(\)\{if\(go\.disabled\)return;var v=p1\.value;p1\.value=p2\.value="";closeSheet\(\);done\(v\)\}/);
});

test("the new-password check uses the same strength rules as the strong-lock setup", () => {
  assert.match(src, /var lv=wbkLevel\(p1\.value,""\);var why=wbkWhy\(p1\.value,p2\.value,""\)/);
  assert.match(src, /go\.disabled=!!why\|\|!\$\("npTk"\)\.checked/);
});

test("the old reset message is gone from both languages", () => {
  assert.doesNotMatch(src, /slReset/);
});
