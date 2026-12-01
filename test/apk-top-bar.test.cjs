#!/usr/bin/env node
"use strict";
/* Android shell: one native top bar (wallet name, scan, bell, ☰). The web header row is hidden there. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const js = fs.readFileSync("app/js/features/apk-top-bar.js", "utf8");
const java = fs.readFileSync("android/app/src/main/java/app/tazvera/shell/MainActivity.java", "utf8");
const css = fs.readFileSync("app/features/menu/top-menu.css", "utf8");
const html = fs.readFileSync("index.html", "utf8");

// does nothing in a browser: it returns unless the shell bridge is there
assert.match(js, /if\(!window\.TazveraApp\) return;/);
assert.doesNotMatch(js, /localStorage|sessionStorage|fetch\(|XMLHttpRequest/);
// the page reports the wallet name to the shell after each render
assert.match(js, /TazveraApp\.setTitle\(String\(wName\(\)\)\)/);
assert.match(css, /html\.tz-app \.hd\{display:none !important\}/);
assert.ok(html.indexOf("apk-top-bar.js") > html.indexOf("top-menu.js"), "loaded after top-menu.js");

// native side: the bar, the three buttons press the web buttons, the name comes from the page
for (const needle of ["buildTopBar()", "R.drawable.ic_scan", "R.drawable.ic_menu",
  '"[data-scan]"', '"[data-menu]"', "public void setTitle(String name)", "public void setBadge(boolean on)", "public void setAvatar(String b64)", "topBar.setVisibility"]) {
  assert.ok(java.includes(needle), "MainActivity has " + needle);
}
for (const icon of ["ic_scan", "ic_menu"]) {
  assert.ok(fs.existsSync("android/app/src/main/res/drawable/" + icon + ".xml"), icon + " drawable");
}
console.log("APK top bar: one bar, three buttons press the web buttons, name from the page");
