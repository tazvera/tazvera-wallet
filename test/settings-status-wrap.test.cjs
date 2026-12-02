#!/usr/bin/env node
"use strict";
/* The long status of the Security key row must wrap inside its own space, not run over the label. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const settings = fs.readFileSync("app/js/25-settings.js", "utf8");
const css = fs.readFileSync("app/css/app.css", "utf8");
assert.ok(/'<em class="wrap" style="color:var\(--mu\)">'\+esc\(dkStatus\(\)\)/.test(settings), "the Security key status uses the wrap class");
assert.ok(/\.srow em\.wrap\{[^}]*white-space:normal/.test(css) && /\.srow em\.wrap\{[^}]*max-width:58%/.test(css), "the wrap class lets long text wrap and limits its width");
console.log("security key status wraps inside its own space");
