/* Tazvera wallet · About page.
   Run with: node --test test/about-page.test.cjs
   Checks the real i18n strings (both languages) and the About sheet source: version and build number,
   the MIT license link, the key-storage sentence, contact, privacy and terms. The key sentence must not
   claim a hardware or device-key protection that the app does not have yet. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const i18nSrc = read("app/js/01-i18n.js");
const configSrc = read("app/js/00-config.js");
const aboutSrc = read("app/js/20-faucet-security.js");

const ctx = vm.createContext({});
vm.runInContext(i18nSrc, ctx);
const L = ctx.L;
const KEYS = ["bldN", "abLic", "abKeys", "aboutP", "verN"];

test("About: every new string exists in English and Hindi, and is not empty", () => {
  for (const lang of ["en", "hi"]) for (const k of KEYS) {
    assert.ok(typeof L[lang][k] === "string" && L[lang][k].trim().length > 0, lang + "." + k + " is missing");
  }
});

test("About: the build number is a positive whole number, separate from the version", () => {
  const m = configSrc.match(/var APP_BUILD="(\d+)"/);
  assert.ok(m, "APP_BUILD not found in 00-config.js");
  assert.ok(Number(m[1]) >= 1);
  assert.ok(/var APP_VERSION="\d+\.\d+\.\d+"/.test(configSrc), "APP_VERSION must still be a three-part version");
});

test("About: the sheet shows the version and the build number, and the license link", () => {
  assert.ok(/esc\(APP_VERSION\)/.test(aboutSrc), "version not shown");
  assert.ok(/esc\(APP_BUILD\)/.test(aboutSrc), "build number not shown");
  assert.ok(aboutSrc.includes("https://github.com/tazvera/tazvera-wallet/blob/main/LICENSE"), "license link missing");
  assert.ok(aboutSrc.includes('esc(t("abLic"))'), "license sentence not shown");
});

test("About: contact, privacy and terms links are still on the sheet", () => {
  assert.ok(aboutSrc.includes("contact@tazvera.com"));
  assert.ok(aboutSrc.includes("https://tazvera.com/privacy.html"));
  assert.ok(aboutSrc.includes("https://tazvera.com/terms.html"));
  assert.ok(aboutSrc.includes('esc(t("abKeys"))'), "key-storage sentence not shown");
});

test("About: the key sentence makes only true claims (PIN-locked, on this phone, not sent to servers)", () => {
  for (const lang of ["en", "hi"]) {
    const s = L[lang].abKeys.toLowerCase();
    assert.ok(!/hardware|secure enclave|strongbox|device key|device-key|tee|keystore/.test(s), lang + ": claims more protection than the app has: " + L[lang].abKeys);
  }
  assert.ok(/pin/i.test(L.en.abKeys), "English key sentence should mention the PIN");
  assert.ok(/phone|device/i.test(L.en.abKeys));
});
