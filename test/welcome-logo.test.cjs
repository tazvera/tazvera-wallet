/* Tazvera wallet · the welcome screen has no logo (decided in ae859c6: the app logo is on the splash and About only).
   The headline block sits in the middle of the space above the buttons, so no empty gap shows.
   Run: node --test test/welcome-logo.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const onb = fs.readFileSync(path.join(root, "app/js/13-lock-onboarding.js"), "utf8");
const css = fs.readFileSync(path.join(root, "app/css/app.css"), "utf8");
const welLine = onb.split("\n").find((l) => l.includes("function welHTML()"));

test("welHTML has no logo image", () => {
  assert.ok(welLine, "welHTML found");
  assert.doesNotMatch(welLine, /<img/);
});

test("the headline and text are wrapped in a centred block", () => {
  assert.match(welLine, /<div class="wel-hero"><h1>/);
  assert.match(welLine, /<\/h1><p>.*<\/p><\/div><div style="margin-top:auto/);
  assert.match(css, /\.wel-hero\{flex:1;display:flex;flex-direction:column;justify-content:center\}/);
});
