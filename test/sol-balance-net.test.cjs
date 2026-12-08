/* The page must send the network name with every /api/solana request, including the balance.
   Regression: solBalance() used its own fetch without "net", so devnet addresses got mainnet balances. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/features/solana.js"), "utf8");

test("the only fetch to /api/solana is inside solApi, which always sends net", () => {
  const fetches = src.match(/fetch\("\/api\/solana"/g) || [];
  assert.equal(fetches.length, 1, "exactly one direct fetch to /api/solana");
  const at = src.indexOf('fetch("/api/solana"');
  const solApiAt = src.indexOf("function solApi(");
  assert.ok(solApiAt >= 0 && at > solApiAt && at < src.indexOf("\n}", solApiAt), "the fetch lives in solApi");
  assert.match(src.slice(solApiAt, solApiAt + 400), /net:SOL_NET/);
});

test("the balance uses solApi", () => {
  const b = src.slice(src.indexOf("function solBalance("), src.indexOf("function solBalance(") + 500);
  assert.match(b, /solApi\("getBalance"/);
});
