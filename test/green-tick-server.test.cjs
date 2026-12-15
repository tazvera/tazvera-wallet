"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/26-v8-trust.js"), "utf8");

test("the green tick no longer reads the hand-written listed flag", () => {
  const line = src.split("\n").find(l => l.startsWith("function isVer(k)"));
  assert.ok(line, "isVer exists");
  assert.ok(!/listed|\.ver\b|cmcId/.test(line), "isVer must not use listed/ver flags");
  assert.match(line, /TV\[key\]/, "isVer reads the server verdict");
});

test("the verdict comes from /api/tokenverify and only verified:true gives the tick", () => {
  const tt = fs.readFileSync(path.join(__dirname, "..", "app/tokens/token-trust.js"), "utf8");
  assert.match(tt, /\/api\/tokenverify\?chain=/);
  assert.match(tt, /j\?!!j\.verified:null/);
  assert.match(src, /TokenVerdict\.ask\(c,k\.addr\)/);
});

test("native coins and TZT/TZV keep their tick", () => {
  const line = src.split("\n").find(l => l.startsWith("function isVer(k)"));
  assert.match(line, /'native'/);
  assert.match(line, /'tzt'/);
  assert.match(line, /'tzv'/);
});
