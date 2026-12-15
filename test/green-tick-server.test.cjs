"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/26-v8-trust.js"), "utf8");
const tt = fs.readFileSync(path.join(__dirname, "..", "app/tokens/token-trust.js"), "utf8");

test("there is no green tick any more: no vb badge is drawn", () => {
  assert.doesNotMatch(src, /class="vb"/);
});

test("the warning shows only for a token the server says is not listed", () => {
  assert.match(src, /function notListed\(k\)\{return tvState\(k\)===\x27no\x27\}/);
  assert.match(src, /function tokBadge\(k\)\{if\(notListed\(k\)\)/);
});

test("tvState: native, TZT and TZV are never flagged; no answer yet means no flag", () => {
  assert.match(src, /if\(k\.id===\x27native\x27\|\|k\.id===\x27tzt\x27\|\|k\.id===\x27tzv\x27\)return \x27ok\x27/);
  assert.match(src, /if\(!\(key in TV\)\)\{tvAsk\(k\);return null\}/);
});

test("the server answer comes through TokenVerdict in token-trust.js", () => {
  assert.match(tt, /\/api\/tokenverify\?chain=/);
  assert.match(src, /TokenVerdict\.ask\(c,k\.addr\)/);
  assert.match(tt, /if\(j\.verified\|\|j\.reason===\"no_quote\"/);
});

test("a failed check never shows the warning: only address_not_listed does", () => {
  assert.match(tt, /if\(j\.reason===\"address_not_listed\"\)return \{listed:false,cap:null\}/);
});
