/* The words "real money" and "REAL MONEY" do not appear in the app's own code or text. Run: node --test test/no-real-money-label.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const files = walk(path.join(ROOT, "app")).filter((f) => f.endsWith(".js")).concat([path.join(ROOT, "wallet.js")]);

test("no app file says real money (any case) or असली पैसा", () => {
  const hits = [];
  for (const f of files) {
    const s = fs.readFileSync(f, "utf8");
    if (/real money|असली पैसा/i.test(s)) hits.push(path.relative(ROOT, f));
  }
  assert.deepEqual(hits, []);
});

test("the confirm sheet shows the network name only, after the mark", () => {
  const send = fs.readFileSync(path.join(ROOT, "app/js/10-send.js"), "utf8");
  assert.ok(!/t\("real"\)/.test(send), "no REAL label key is used");
  assert.match(send, /esc\(n\.name\)\+'<\/div>'/);
});
