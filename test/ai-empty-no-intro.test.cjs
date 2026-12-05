/* Tazvera wallet · AI assistant empty screen: no big robot, no intro line (both languages).
   The header robot and the six suggestion buttons stay. Run with: node --test test/ai-empty-no-intro.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "..", "app/js/29-ai2.js"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "..", "app/css/app.css"), "utf8");
const empty = src.slice(src.indexOf("function aiEmpty("), src.indexOf("\nfunction ", src.indexOf("function aiEmpty(") + 10));

test("empty screen has no large robot and no intro paragraph", () => {
  assert.doesNotMatch(empty, /aibig/);
  assert.doesNotMatch(empty, /AI_SVG/);
  assert.doesNotMatch(empty, /<p>/);
  assert.doesNotMatch(empty, /hello2/);
});

test("empty screen still starts with the six suggestion buttons", () => {
  assert.match(empty, /<div class="aiempty"><div class="aisug">/);
  assert.match(empty, /AI_T\.q2\.map/);
  assert.match(empty, /data-aiq2/);
});

test("the intro text is gone from both languages and the big-robot CSS is removed", () => {
  assert.doesNotMatch(src, /hello2/);
  assert.doesNotMatch(src, /Namaste 👋/);
  assert.doesNotMatch(css, /\.aibig/);
});

test("the header robot is still drawn from AI_SVG", () => {
  assert.match(src, /function aiRobot\(k\)\{return AI_SVG/);
});
