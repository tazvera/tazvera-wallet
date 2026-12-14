// A Solana home token opens its own page (not the Solana address sheet).
// Send/Receive on a Solana token open the Solana sheet with that token picked.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("tokDetail no longer returns early to the Solana sheet", () => {
  const src = read("app/js/26-v8-trust.js");
  const line = src.split("\n").find((l) => l.startsWith("function tokDetail("));
  assert.ok(line, "tokDetail exists");
  assert.ok(!/solGo\(\)/.test(line), "tokDetail must not call solGo()");
});

test("Solana Send is only offered for SOL and USDC", () => {
  const src = read("app/js/26-v8-trust.js");
  assert.match(src, /var solSend=n\.kind!=="solana"\|\|k\.sym==="SOL"\|\|k\.sym==="USDC";/);
});

test("Send and Receive on Solana route to the Solana sheet with the token picked", () => {
  const src = read("app/js/26-v8-trust.js");
  assert.match(src, /if\(\(d\.tksend\|\|d\.tkrecv\)&&N\(\)\.kind==="solana"\)\{closeSheet\(\);tzSolSheet\(solSymOf\(d\.tksend\|\|d\.tkrecv\)\);return\}/);
  const sol = read("app/js/features/solana.js");
  assert.match(sol, /function solSheet\(pick\)\{/);
  assert.match(sol, /\(k\.sym===pick\?' selected':''\)/);
  assert.match(sol, /window\.tzSolSheet=function\(pick\)\{solSheet\(typeof pick==="string"\?pick:""\)\}/);
});
