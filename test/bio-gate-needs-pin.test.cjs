/* Tazvera wallet · fingerprint "gate" mode never counts as an unlock: the PIN is the way in (M37).
   Run: node --test test/bio-gate-needs-pin.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const bio = read("app/js/20-faucet-security.js");
const onboard = read("app/js/13-lock-onboarding.js");
const lockFp = read("app/js/features/lock-screen-fingerprint.js");

test("gate-mode unlock throws after the fingerprint check, so it never resolves without keys", () => {
  const i = bio.indexOf("unlock:async function(){");
  const body = bio.slice(i, bio.indexOf("off:function", i));
  const gate = body.indexOf("navigator.credentials.get");
  assert.ok(gate > 0);
  assert.match(body.slice(gate), /timeout:60000\}\}\);throw new Error\("pin"\)\}/);
  assert.ok(body.indexOf("CPW.unlockKs") < gate, "full mode still unlocks with keys first");
});

test("the PIN-needed message exists in English and Hindi", () => {
  assert.match(bio, /Object\.assign\(L\.en,\{bioNeedPin:/);
  assert.match(bio, /Object\.assign\(L\.hi,\{bioNeedPin:/);
});

test("both fingerprint callers show the PIN message and do not treat it as unlocked", () => {
  assert.match(onboard, /catch\(e\)\{if\(e&&e\.message==="pin"\)try\{toast\(t\("bioNeedPin"\)\)\}catch\(x\)\{\}\}/);
  assert.match(lockFp, /catch\(function\(e\)\{if\(e&&e\.message==="pin"\)try\{toast\(t\("bioNeedPin"\)\)\}catch\(x\)\{\}\}\)/);
});
