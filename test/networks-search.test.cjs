#!/usr/bin/env node
"use strict";
/* The network picker has a search box that filters the rows already on screen. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const src = fs.readFileSync("app/browser/networks/networks.js", "utf8");
const i18n = fs.readFileSync("app/js/01-i18n.js", "utf8");

assert.match(src, /id="nSearch"/, "search box is on the sheet");
assert.match(src, /data-q="'\+esc\(\(n\.name\+" "\+n\.sym\+" "\+n\.chainId\+" "\+k\)\.toLowerCase\(\)\)/, "each row carries its search text");
assert.match(src, /id="nList"/, "rows are inside the list the filter reads");
assert.match(src, /box\.oninput=function\(\)\{/, "typing runs the filter");
// the filter only shows or hides rows; it does not store or send anything
const filter = src.slice(src.indexOf("box.oninput"));
assert.doesNotMatch(filter, /localStorage|sessionStorage|fetch\(|XMLHttpRequest|rawSet|lss\(/);
assert.equal((i18n.match(/searchNet:"/g) || []).length, 2, "search label in en and hi");
console.log("networks search: box, row text, filter on screen");
