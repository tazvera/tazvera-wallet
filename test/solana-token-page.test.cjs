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

test("Send is offered for every Solana token (the send form lists all listed tokens)", () => {
  assert.doesNotMatch(read("app/js/26-v8-trust.js"), /solSend/);
  assert.match(read("app/js/features/solana.js"), /function solSendOptions\(pick\)/);
});

test("Send and Receive on Solana route to the Solana sheet with the token picked", () => {
  const src = read("app/js/26-v8-trust.js");
  assert.match(src, /if\(d\.tksend&&N\(\)\.kind==="solana"\)\{closeSheet\(\);tzSolSheet\(solKeyOf\(d\.tksend\)\);return\}/);
  const sol = read("app/js/features/solana.js");
  assert.match(sol, /function solSheet\(pick\)\{/);
  assert.match(sol, /solSendOptions\(pick\)/);
  assert.match(sol, /window\.tzSolSheet=function\(pick\)\{solSheet\(typeof pick==="string"\?pick:""\)\}/);
});

test("Solana Receive shows only logo, name, QR and copy (solRecvSheet)", () => {
  const sol = read("app/js/features/solana.js");
  const m = sol.match(/function solRecvSheet\(sym\)\{[\s\S]*?\n\}/);
  assert.ok(m, "solRecvSheet exists");
  assert.ok(!/solListHTML|solUsdc|solTo|solAmt|solBal/.test(m[0]), "no list, balance or send form");
  assert.match(m[0], /solCardHTML\(a\)/);
});
test("Receive on Solana (token page and Receive tab) uses the receive-only sheet", () => {
  assert.match(read("app/js/26-v8-trust.js"), /if\(d\.tkrecv&&N\(\)\.kind==="solana"\)\{closeSheet\(\);tzSolRecv\(/);
  assert.match(read("app/js/30-render-boot.js"), /N\(\)\.kind==="solana"&&\(d\.go==="recv"\|\|d\.go==="req"\)\)\{tzSolRecv\("SOL"\)/);
});

test("USDC appears once on the Solana home list (the built-in row only)", () => {
  const src = read("app/js/features/solana.js");
  assert.match(src, /if\(k\.mint===um\)return;\/\* USDC is already the row above \*\//);
});
