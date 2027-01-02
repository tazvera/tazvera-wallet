/* Manage tokens: same list as before, with a tighter row layout and the token logos from the repo. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/tokens/add-token.js"), "utf8");

test("rows are compact and have no full-width divider line", () => {
  assert.match(src, /padding:12px 0">'\+mtLogo\(r\.img,r\.sym\)/);
  assert.ok(!/padding:12px 0;border-bottom:1px solid var\(--line\)/.test(src));
});

test("BNB and Ethereum rows use the token logo from the repo", () => {
  assert.match(src, /img:tokLogoSrc\(tokAddr\(x\)\)/);
  assert.match(fs.readFileSync(path.join(__dirname, "..", "app/js/00-config.js"), "utf8"), /function tokLogoSrc\(addr\)\{[^}]*TOKEN_SVG\[a\]\?"\.svg":"\.png"/);
});

test("the network chips and the switch still drive the list", () => {
  assert.match(src, /data-mtnet="'\+c\.key\+'"/);
  assert.match(src, /data-mttok="'\+i\+'"/);
});
