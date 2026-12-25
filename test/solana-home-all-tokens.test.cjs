/* Home balances must read every known Solana token, including the user's own mints. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("solHomeLoad reads solAllTokens(), not only the built-in list", () => {
  const s = fs.readFileSync("app/js/features/solana.js", "utf8");
  const i = s.indexOf("function solHomeLoad");
  const body = s.slice(i, s.indexOf("\n}", i));
  assert.match(body, /solAllTokens\(\)\.forEach/);
  assert.doesNotMatch(body, /SOL_TOKEN_LIST\.forEach/);
});
