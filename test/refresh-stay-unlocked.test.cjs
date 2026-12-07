/* Tazvera wallet · a refresh inside the auto-lock time does not ask for the PIN again (M59).
   The key is kept for this tab only and dropped on lock. Run: node --test test/refresh-stay-unlocked.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const wallet = read("wallet.js");
const sess = read("app/js/features/session-and-copy.js");
const boot = read("app/js/30-render-boot.js");

test("the unlocked key is kept in this tab's sessionStorage after each unlock path", () => {
  assert.match(wallet, /function keepS\(\)\{try\{if\(W\)\{sessionStorage\.setItem\("tz_sess",W\.privateKey\)/);
  const n = (wallet.match(/keepS\(\)/g) || []).length;
  assert.ok(n >= 5, "definition plus create, imp, unlock, unlockKs");
});

test("lock and remove clear the kept key", () => {
  assert.match(wallet, /lock:function\(\)\{W=null;clearSendPermit\(\);clearS\(\)\}/);
  assert.match(wallet, /remove:function\(\)\{localStorage\.removeItem\(KS\);W=null;clearSendPermit\(\);clearS\(\)\}/);
});

test("restore() only brings back a key that was kept in this tab", () => {
  assert.match(wallet, /restore:function\(\)\{try\{if\(W\)return true;var pk=sessionStorage\.getItem\("tz_sess"\);if\(!pk\)return false;W=new E\.Wallet\(pk\);inSync\(\);return !!W\}/);
});

test("the activity stamp is written again and read at start within the auto-lock time", () => {
  assert.match(sess, /function markAct\(\)\{try\{if\(sessionStorage\.getItem\("v2_unl"\)==="1"\)sessionStorage\.setItem\("v2_act"/);
  assert.match(sess, /fresh=last>0&&Date\.now\(\)-last<amin\(\)\*60000&&sessionStorage\.getItem\("v2_unl"\)==="1"/);
  assert.match(sess, /if\(fresh&&CPW\.restore\(\)\)return true/);
});

test("start runs restoreSession before the unlocked check", () => {
  assert.match(boot, /restoreSession\(\);var unl=false;try\{unl=CPW\.unlocked\(\)===true\}/);
});
