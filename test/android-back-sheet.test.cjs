/* Tazvera wallet · the phone Back button closes an open sheet first, then the app (Android shell).
   Run: node --test test/android-back-sheet.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const java = read("android/app/src/main/java/app/tazvera/shell/MainActivity.java");
const back = read("app/js/23-back-button.js");
const boot = read("app/js/30-render-boot.js");
const body = java.slice(java.indexOf("public void onBackPressed()"), java.indexOf("private static String errorJson"));

test("Java reads a flag at once; it does not wait for the page", () => {
  assert.match(java, /private volatile boolean sheetOpen = false;/);
  assert.match(java, /@android\.webkit\.JavascriptInterface\s+public void sheetState\(boolean open\)\s*\{\s*sheetOpen = open;/);
});

test("Back asks for the sheet before canGoBack and super.onBackPressed", () => {
  const sheetAt = body.indexOf("closeSheetFirst()");
  const canBack = body.indexOf("walletView.canGoBack()");
  const sup = body.indexOf("super.onBackPressed()");
  assert.ok(sheetAt > 0 && canBack > sheetAt && sup > canBack, "order: sheet, then canGoBack, then super");
});

test("in dApp mode: dApp Back first, then the sheet, then the wallet", () => {
  const d = body.slice(body.indexOf("if (dappMode)"), body.indexOf("if (closeSheetFirst()) return;\n        if (walletView"));
  const dapp = d.indexOf("dappView.canGoBack()"), sheet = d.indexOf("closeSheetFirst()"), wallet = d.indexOf("showWallet()");
  assert.ok(dapp >= 0 && sheet > dapp && wallet > sheet, "order inside dApp mode");
});

test("the page closes the sheet through tzBack and reports the result", () => {
  assert.match(back, /window\.tzBack=function\(\)\{(?:var m=[^\n]*?)?var el=document\.getElementById\("sheet"\);if\(!el\|\|!el\.classList\.contains\("on"\)\)\{return !!\(window\.solPgClose&&solPgClose\(false\)\)\}/);
  assert.match(back, /function tzSheetFlag\(open\)\{try\{if\(window\.TazveraApp&&TazveraApp\.sheetState\)TazveraApp\.sheetState\(!!open\)\}catch\(e\)\{\}\}/);
});

test("opening and closing a sheet keeps the flag up to date", () => {
  assert.match(boot, /classList\.add\("on"\);\$\("sbg"\)\.classList\.add\("on"\);tzSheetFlag\(true\)\}/);
  assert.match(boot, /\$\("sheet"\)\.innerHTML="";tzSheetFlag\(false\)\}/);
});

test("a signing sheet is refused through its Reject button, as the idle lock does", () => {
  assert.match(back, /document\.getElementById\("sgNo"\)/);
});

test("the top menu (a full-screen overlay, not a sheet) is part of Back too", () => {
  const menu = read("app/js/features/top-menu.js");
  assert.match(back, /var m=document\.getElementById\("menuScr"\);if\(m&&m\.classList\.contains\("on"\)&&typeof TM==="object"\)\{TM\.close\(\);return true\}/);
  assert.match(menu, /function open\(\)\{[^}]*tzSheetFlag\(true\)/);
  assert.match(menu, /function close\(\)\{[^}]*tzSheetFlag\(false\)/);
});

test("the menu header shows a back arrow on the left, not a close cross", () => {
  const menu = read("app/js/features/top-menu.js");
  assert.ok(menu.includes("ic(\"back\",20)"), "back arrow in the header");
  assert.ok(!menu.includes("ic(\"x\",18)+'</button></div>'"), "no close cross left in the header");
  assert.match(menu, /menuBack:"Back"/);
});
