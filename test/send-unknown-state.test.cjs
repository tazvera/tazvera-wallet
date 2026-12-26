/* A gateway timeout or 5xx after a broadcast must read as "unknown", never as "refused / nothing sent". */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("bitcoin broadcast: gateway errors and fetch failures map to unknown (504), not rejected", () => {
  const api = fs.readFileSync("api/bitcoin.js", "utf8");
  assert.match(api, /res\.status\(504\)\.json\(\{ error: "unknown" \}\)/);
  assert.match(api, /r\.status >= 500 \|\| r\.status === 429/);
});

test("solana sendTransaction: timeouts are unknown, RPC refusals are rejected", () => {
  const api = fs.readFileSync("api/solana.js", "utf8");
  assert.match(api, /body\.method === "sendTransaction"\) \{ res\.status\(504\)\.json\(\{ error: "unknown" \}\)/);
  assert.match(api, /body\.method === "sendTransaction" && j && j\.error\) \{ res\.status\(400\)\.json\(\{ error: "rejected"/);
});

test("the client shows its own message for unknown, in English and Hindi", () => {
  for (const f of ["app/bitcoin/btc-send.js", "app/js/features/solana.js"]) {
    const s = fs.readFileSync(f, "utf8");
    const key = f.includes("bitcoin") ? "btcUnknown" : "solUnknown";
    assert.match(s, new RegExp("L\\.en,\\{" + key + ":"));
    assert.match(s, new RegExp("L\\.hi,\\{" + key + ":"));
  }
});
