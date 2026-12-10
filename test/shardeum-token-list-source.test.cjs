/* The Shardeum community list is generated from app/shardeum/tokens.json (holders >= 100) and must match 00-config.js. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const src = JSON.parse(fs.readFileSync(path.join(root, "app/shardeum/tokens.json"), "utf8"));

test("the generated block matches tokens.json (script --check exits 0)", () => {
  execFileSync("python3", [path.join(root, "scripts/build-shardeum-token-list.py"), "--check"], { stdio: "pipe" });
});

test("every source token is an address with holders and decimals; nothing under 100 holders is listed", () => {
  for (const t of src.tokens) {
    assert.match(t.address, /^0x[0-9a-fA-F]{40}$/);
    assert.equal(typeof t.holders, "number");
    assert.equal(t.decimals, 18);
  }
  const cfg = fs.readFileSync(path.join(root, "app/js/00-config.js"), "utf8");
  const m = /^var EXTRA_UNVERIFIED_LIST=(.*);$/m.exec(cfg);
  const listed = JSON.parse(m[1])["0x1fb6"];
  for (const t of listed) {
    const s = src.tokens.find((x) => x.address.toLowerCase() === t.address.toLowerCase());
    assert.ok(s && s.holders >= 100, t.symbol);
  }
});

test("QNTM and STM stay in the hand-kept verified list, not in the unverified block", () => {
  const cfg = fs.readFileSync(path.join(root, "app/js/00-config.js"), "utf8");
  const unv = /^var EXTRA_UNVERIFIED_LIST=(.*);$/m.exec(cfg)[1];
  assert.ok(!/QNTM|STM/.test(unv));
  assert.match(cfg, /var EXTRA_TOKEN_LIST=.*QNTM/);
});

test("runtime does not fetch the explorer list (no network call in the app)", () => {
  for (const f of ["app/js/02-core.js", "app/js/features/currency.js", "app/tokens/add-token.js"]) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, f), "utf8"), /explorer\.shardeum\.org\/api/);
  }
});
