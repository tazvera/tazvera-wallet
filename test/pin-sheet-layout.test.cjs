#!/usr/bin/env node
"use strict";
/* PIN & fingerprint sub-sheet: no icons, names at the left edge, control/value 20px from the right, value in green. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const js = fs.readFileSync("app/js/22-wallets-help-backup.js", "utf8");
const css = fs.readFileSync("app/features/settings/settings-shared.css", "utf8");
const body = js.slice(js.indexOf("function pinSheet("), js.indexOf("function wordsSheet("));
assert.ok(!body.includes("class=\"si\""), "no icon in the sub-sheet rows");
assert.ok(body.includes('class="card pinrows"'), "the sub-sheet rows are marked");
assert.match(css, /\.pinrows \.srow\{[^}]*padding:14px 20px/, "20px from the right edge");
assert.match(css, /\.pinrows \.srow b\{[^}]*text-align:left/, "names start at the left edge");
assert.match(css, /\.pinrows \.srow em\{[^}]*color:var\(--green\)/, "value has its own colour");
console.log("PIN & fingerprint sub-sheet: no icons, left-aligned names, value in green");
