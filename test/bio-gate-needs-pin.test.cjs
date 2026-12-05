/* Tazvera wallet · fingerprint only where the phone supports PRF (M37). Without PRF there is no
   fingerprint option at all, and the PIN is the only way in. Run: node --test test/bio-gate-needs-pin.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const bio = read("app/js/20-faucet-security.js");
const settings = read("app/js/22-wallets-help-backup.js");
const onboard = read("app/js/13-lock-onboarding.js");
const lockFp = read("app/js/features/lock-screen-fingerprint.js");

test("fingerprint counts as on only when keys are stored; no gate mode", () => {
  assert.match(bio, /on:function\(\)\{return!!raw\(BID,""\)&&!!raw\(BKS,""\)\}/);
  assert.doesNotMatch(bio, /on:function\(\)\{[^}]*gate/);
  assert.doesNotMatch(bio, /return"gate"/);
});

test("enable stores keys only when PRF is enabled; otherwise it throws and stores nothing", () => {
  const i = bio.indexOf("enable:async function(mn)");
  const body = bio.slice(i, bio.indexOf("unlock:async function", i));
  assert.match(body, /if\(!\(ext\.prf&&ext\.prf\.enabled\)\)throw new Error\("prf"\);/);
  assert.ok(body.indexOf('throw new Error("prf")') < body.indexOf("rawSet(BID,id)"));
});

test("unlock refuses anything but full mode, so the PIN is used", () => {
  assert.match(bio, /if\(!BIO\.full\(\)\)throw new Error\("pin"\);/);
});

test("the capability check is stored once and the toggle refuses when PRF is known to be missing", () => {
  assert.match(bio, /rawSet\("tz_prf_cap",ok\?"1":"0"\)/);
  assert.match(bio, /raw\("tz_prf_cap",""\)==="0"/);
});

test("the settings fingerprint row appears only when fingerprint is on or PRF is supported", () => {
  assert.match(settings, /\(BIO\.on\(\)\|\|raw\("tz_prf_cap",""\)==="1"\?r\("shield",t\("fp"\)/);
});

test("both fingerprint callers still show the PIN message when the PIN is needed", () => {
  assert.match(onboard, /e\.message==="pin"/);
  assert.match(lockFp, /e\.message==="pin"/);
});
