/* Tazvera wallet · list rows: the label starts at the left edge in every language; detail rows (label and
   value) are a separate class, so the list rule cannot right-align a question; dividers stop short of the
   card edges; the floating assistant button does not cover the last row (Learn, dApps, Explore).
   Run: node --test test/list-row-layout.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const css = read("app/css/app.css");

test("detail rows (label then value) use their own class", () => {
  for (const f of ["app/browser/signing/signing.js", "app/js/features/wc-sites.js", "app/walletconnect/connect.js"]) {
    const src = read(f);
    assert.doesNotMatch(src, /class="srow"><span>/, f + " still has a plain detail row");
    assert.match(src, /class="srow kvrow"/, f + " uses kvrow");
  }
});

test("the right-align rule applies only to detail rows", () => {
  assert.match(css, /\.srow\.kvrow b\{color:var\(--tx\);text-align:right/);
  assert.doesNotMatch(css, /(^|\})\s*\.srow b\{color:var\(--tx\);text-align:right/m);
});

test("list rows are left-aligned and dividers are inset from the card edges", () => {
  assert.match(css, /\.srow b\{flex:1;min-width:0;text-align:left/);
  assert.match(css, /\.card > \.srow\{padding-left:16px;padding-right:16px\}/);
  assert.match(css, /\.card > \.srow:not\(:last-child\)\{[^}]*background-size:calc\(100% - 32px\) 1px;background-position:16px 100%/);
});

test("the Help, dApps and Explore screens leave room for the assistant button", () => {
  assert.match(css, /\.scr\.tab-helpc,\.scr\.tab-dapps,\.scr\.tab-exp,\.scr\.tab-set\{padding-bottom:calc\(120px/);
});
