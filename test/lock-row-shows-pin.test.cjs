/* The menu's Lock row must show the PIN screen, not just a toast. Regression for "Your wallet locked" with no way back. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/30-render-boot.js"), "utf8");

test("the Lock row locks, clears the session and shows the PIN screen", () => {
  const line = src.split("\n").find((l) => l.includes("if(d.lock)"));
  assert.ok(line, "Lock handler found");
  assert.match(line, /CPW\.lock\(\)/);
  assert.match(line, /lockScreen\(\)/);
  assert.doesNotMatch(line, /toast\(t\("locked"\)\)/);
});
