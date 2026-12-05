/* Tazvera wallet · the assistant's request is cancelled if the server hangs (M50), so "busy" is always released.
   Run with: node --test test/ai-request-timeout.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/29-ai2.js"), "utf8");
const i = src.indexOf('fetch("/api/ai",{method:"POST",signal');
const body = src.slice(src.lastIndexOf("var ac=new AbortController()", i), src.indexOf("function aiHist(", i));

test("the /api/ai request has an abort signal and a timer", () => {
  assert.ok(i > -1, "request found");
  assert.match(body, /var ac=new AbortController\(\),tmo=setTimeout\(function\(\)\{ac\.abort\(\)\},30000\)/);
  assert.match(body, /signal:ac\.signal/);
});

test("the timer is cleared on success and on failure, and busy is released on failure", () => {
  assert.match(body, /\.then\(function\(x\)\{clearTimeout\(tmo\);AI\.busy=false;/);
  assert.match(body, /\.catch\(function\(\)\{clearTimeout\(tmo\);AI\.busy=false;/);
});
