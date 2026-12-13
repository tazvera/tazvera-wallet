/* Tazvera wallet · the welcome screen shows the Tazvera mark above the headline (the .wel img style was already there).
   Run: node --test test/welcome-logo.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const onb = fs.readFileSync(path.join(root, "app/js/13-lock-onboarding.js"), "utf8");
const cfg = fs.readFileSync(path.join(root, "app/js/00-config.js"), "utf8");

test("welHTML starts with the app mark image", () => {
  const line = onb.split("\n").find((l) => l.includes("function welHTML()"));
  assert.ok(line, "welHTML found");
  assert.match(line, /function welHTML\(\)\{return '<div class="wel"><img src="'\+LOGO\+'" alt="">/);
});

test("LOGO points to the real Tazvera icon file", () => {
  assert.match(cfg, /LOGO="\/icon-192\.png"/);
  assert.ok(fs.existsSync(path.join(root, "icon-192.png")));
});

test("the welcome image style is still defined", () => {
  assert.match(fs.readFileSync(path.join(root, "app/css/app.css"), "utf8"), /\.wel img\{width:134px;height:134px;border-radius:34px/);
});
