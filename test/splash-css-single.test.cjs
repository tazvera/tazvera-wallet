/* Tazvera wallet · the splash styles live in one file (M101). app/css/app.css no longer repeats them.
   Run with: node --test test/splash-css-single.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "app/css/app.css"), "utf8");
const splash = fs.readFileSync(path.join(root, "app/splash/splash.css"), "utf8");

test("app.css has no splash rules left", () => {
  assert.doesNotMatch(app, /(^|\n)\.sp-[a-z]/);
  assert.doesNotMatch(app, /(^|\n)\.p[123]\{/);
  assert.doesNotMatch(app, /@keyframes sp[A-Z]/);
});

test("splash.css keeps each keyframes block once", () => {
  for (const k of ["spGlow", "spP1", "spP2", "spP3", "spShine", "spRing", "spL", "spT", "spTile"]) {
    const n = (splash.match(new RegExp("@keyframes " + k + "\\{", "g")) || []).length;
    assert.equal(n, 1, k + " defined once");
  }
});

test("the effective timings are the ones the app showed before (shine .82 s, tag 1.15 s, tile .45 s)", () => {
  assert.match(splash, /\.sp-shine\{animation:spShine \.6s ease-in-out \.82s forwards\}/);
  assert.match(splash, /\.sp-tag\{[^}]*animation:spT \.5s ease-out 1\.15s forwards\}/);
  assert.match(splash, /\.sp-tile\{[^}]*animation:spTile \.45s cubic-bezier\(\.2,1\.2,\.4,1\) \.02s forwards\}/);
});
