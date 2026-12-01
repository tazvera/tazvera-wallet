#!/usr/bin/env node
"use strict";
/* The account (wallet) list: search on screen, a three-dot button per row that opens rename/remove. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const src = fs.readFileSync("app/js/22-wallets-help-backup.js", "utf8");
const i18n = fs.readFileSync("app/js/01-i18n.js", "utf8");
const core = fs.readFileSync("app/js/02-core.js", "utf8");
assert.match(src, /id="wSrch"/, "search box");
assert.match(src, /id="wList"/, "rows inside the list the filter reads");
assert.match(src, /data-addr="'\+esc\(String\(w\.addr\)\.toLowerCase\(\)\)\+'"/, "each row has its address");
assert.match(src, /data-wren="'\+w\.id\+'" aria-label="'\+esc\(t\("renameW"\)\)\+'"[^>]*>'\+ic\("dots",18\)/, "three-dot button opens rename/remove");
assert.match(core, /var P=\{dots:/, "dots icon exists");
// the filter only shows or hides rows; it does not store or send anything
const f = src.slice(src.indexOf('sb.oninput'), src.indexOf('function wRename'));
assert.doesNotMatch(f, /localStorage|sessionStorage|fetch\(|XMLHttpRequest|wSave|lss\(|rawSet/);
assert.equal((i18n.match(/searchW:"/g) || []).length, 2, "search label in en and hi");
console.log("accounts list: search, address per row, three-dot button");
