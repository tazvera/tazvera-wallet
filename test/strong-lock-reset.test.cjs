/* Tazvera wallet · a new wallet's PIN flow resets strong lock only when the wallet is saved, and says so (M60).
   Run with: node --test test/strong-lock-reset.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/features/strong-lock.js"), "utf8");
const i = src.indexOf("newPinFlow=function(done)");
const body = src.slice(i, src.indexOf("\n", i));

test("the reset is inside the done callback, so a cancelled flow keeps strong lock", () => {
  const before = body.slice(0, body.indexOf("_np(function"));
  assert.doesNotMatch(before, /rawSet\("tz_lockmode",null\)/, "no reset before the flow starts");
  assert.match(body, /_np\(function\(\)\{if\(passOn\(\)\)\{rawSet\("tz_lockmode",null\)/);
  assert.match(body, /return done\.apply\(null,arguments\)/);
});

test("the person is told when the reset happens (English and Hindi)", () => {
  assert.match(src, /L\.en,\{slReset:"The new wallet uses a 6-digit PIN, so strong lock is off\./);
  assert.match(src, /L\.hi,\{slReset:"नए वॉलेट में 6 अंकों का PIN है/);
});
