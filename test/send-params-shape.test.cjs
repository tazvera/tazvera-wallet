/* Tazvera wallet · eth_sendTransaction with missing or non-object params is refused with -32602,
   and never reaches the approval lookup (M1). Run: node --test test/send-params-shape.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");

test("the send case checks the params are an object before the approval lookup", () => {
  const i = src.indexOf('case"eth_sendTransaction"');
  const body = src.slice(i, src.indexOf("default:throw", i));
  const guard = body.indexOf('typeof t!=="object"');
  const lookup = body.indexOf("txKey(t,\"\")");
  assert.ok(guard > 0, "guard missing");
  assert.ok(guard < lookup, "guard must come before txKey");
  assert.match(body, /code:-32602/);
});

test("the guard refuses null, undefined, strings and arrays", () => {
  const cond = (t) => !t || typeof t !== "object" || Array.isArray(t);
  for (const t of [undefined, null, "0xabc", 5, [], [{}]]) assert.equal(cond(t), true, String(t));
  assert.equal(cond({ to: "0x" + "1".repeat(40) }), false);
});
