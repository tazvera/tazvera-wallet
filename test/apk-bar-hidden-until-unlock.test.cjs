// The native top bar (wallet name, scan, ☰) must not show before the PIN is entered.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const js = read("app/js/features/apk-top-bar.js");
const java = read("android/app/src/main/java/app/tazvera/shell/MainActivity.java");

test("the page tells the shell whether the wallet is open, on every render", () => {
  assert.match(js, /setBarShown\(!lockShowing\(\)/); // superseded by android-bar-follows-screen.test.cjs
});

test("the native bar starts hidden and shows only through setBarShown", () => {
  assert.match(java, /private boolean barOn = false;/);
  assert.match(java, /topBar\.setVisibility\(android\.view\.View\.GONE\);\n\s*LinearLayout root/);
  assert.match(java, /topBar\.setVisibility\(barOn \? android\.view\.View\.VISIBLE : android\.view\.View\.GONE\);/);
  assert.match(java, /public void setBarShown\(boolean on\)/);
});
