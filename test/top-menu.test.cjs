#!/usr/bin/env node
"use strict";
/* The ☰ menu replaces the header gear; Settings, Networks, About, Help and Lock are reached from it. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const core = fs.readFileSync("app/js/02-core.js", "utf8");
const menu = fs.readFileSync("app/js/features/top-menu.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const i18n = fs.readFileSync("app/js/01-i18n.js", "utf8");

// header: the three-line menu button, and no gear that jumps straight to Settings
assert.match(core, /data-menu="1" aria-label="menu" style="position:relative">'\+ic\("menu",20\)/);
assert.doesNotMatch(core, /data-tab="set" aria-label="settings">'\+ic\("cog",20\)/);
assert.match(core, /var P=\{dots:[\s\S]*?menu:'<path d="M4 7h16M4 12h16M4 17h16"\/>'/);

// the menu reaches every existing screen through the same attributes the page already handles
for (const attr of ['data-tab="act"', 'data-scan="1"', 'data-tab="set"', 'data-net="1"', 'data-about="1"', 'data-tab="helpc"', 'data-apps="1"', 'data-bell="1"']) {
  assert.ok(menu.includes(attr), "menu has " + attr);
}
// Contacts and Connected sites are not built here: their screens do not exist yet
assert.doesNotMatch(menu, /contacts|Contacts/);

// labels exist in English and Hindi
for (const key of ["menuT", "menuDapps", "menuManage", "menuRes", "menuLock", "menuScan", "menuClose"]) {
  const n = (i18n.match(new RegExp(key + ':"', "g")) || []).length;
  assert.equal(n, 2, key + " in en and hi");
}

// the module stores and sends nothing
assert.doesNotMatch(menu, /localStorage|sessionStorage|fetch\(|XMLHttpRequest|console\./);

// loaded with the features, after the other scripts it uses at click time
assert.match(html, /app\/features\/menu\/top-menu\.css/);
const a = html.indexOf("app/js/features/top-menu.js"), b = html.indexOf("app/js/26-v8-trust.js");
assert.ok(a > b, "top-menu.js loads after 26-v8-trust.js");

console.log("☰ menu: header button and menu rows are wired");

// the menu no longer has a separate Lock row (PIN and auto-lock cover it)
