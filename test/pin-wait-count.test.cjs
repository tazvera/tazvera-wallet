/* Wrong-PIN lockout counts only wrong PINs. Run: node --test test/pin-wait-count.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const src = fs.readFileSync(path.join(__dirname, "..", "app", "js", "features", "pin-wait.js"), "utf8");

function store() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

function makeEnv(errorFactory) {
  const sb = {
    localStorage: store(), sessionStorage: store(),
    L: { en: { pinBad: "Wrong PIN" }, hi: { pinBad: "ग़लत PIN" } },
    S: { lang: "en" }, console, Date, Number, Math, JSON, Object, Error, String,
    calls: 0,
  };
  sb.window = sb;
  sb.CPW = { verifyPin: async function () { sb.calls++; throw errorFactory(); } };
  vm.createContext(sb);
  vm.runInContext(src, sb);
  return sb;
}

test("five wrong PINs lock the next attempt", async () => {
  const sb = makeEnv(() => new Error("incorrect password (argument=\"password\", code=INVALID_ARGUMENT)"));
  for (let i = 0; i < 5; i++) await assert.rejects(sb.CPW.verifyPin("000000"), /incorrect password/);
  await assert.rejects(sb.CPW.verifyPin("000000"), /pin-wait/);
  assert.equal(sb.calls, 5, "the sixth attempt must not reach the keystore");
});

test("the app's own wrong-PIN message also counts", async () => {
  const sb = makeEnv(() => new Error("wrong pin"));
  for (let i = 0; i < 5; i++) await assert.rejects(sb.CPW.verifyPin("000000"), /wrong pin/);
  await assert.rejects(sb.CPW.verifyPin("000000"), /pin-wait/);
});

test("non-PIN errors never lock the user out", async () => {
  const sb = makeEnv(() => new Error("ethers is not loaded"));
  for (let i = 0; i < 10; i++) await assert.rejects(sb.CPW.verifyPin("123456"), /ethers is not loaded/);
  assert.equal(sb.calls, 10, "every attempt still runs, none is blocked");
  assert.equal(sb.localStorage.getItem("tz_pinfail"), null, "nothing is recorded");
});
