const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");

test("netFor error names the chain it was asked for and the known chains (error path only)", () => {
  const line = src.split("\n").find((l) => l.startsWith("function netFor(k)"));
  assert.ok(line, "netFor found");
  assert.match(line, /Network is not available\. Nothing was sent\./);
  assert.match(line, /\[diag: asked for chain "\+String\(k\)/);
  assert.match(line, /known "\+ks\.join\(","\)/);
});

test("the signed-transaction diagnostic reports the chainId from the signed bytes, not the config", () => {
  assert.match(src, /var dx=E\.Transaction\.from\(raw\);/);
  assert.match(src, /\[diag: chainId "\+dx\.chainId\+", sender "\+dx\.from/);
  assert.match(src, /nonce "\+dx\.nonce\+", type/);
});

test("mainnet chain 0x1fb6 resolves to 8118 even if the network table lookup misses", () => {
  const line = src.split("\n").find((l) => l.startsWith("function netFor(k)"));
  assert.match(line, /\(!c\|\|!c\.dec\)&&String\(k\)\.toLowerCase\(\)==="0x1fb6"\)return \{id:8118,/);
});

test("broadcast never falls back to the testnet list", () => {
  const b = src.split("\n").find((l) => l.startsWith("async function broadcastRaw(raw)"));
  assert.ok(b, "broadcastRaw found");
  assert.doesNotMatch(b, /0x1fb7/);
  assert.match(b, /netFor\(curChain\(\)\)\.r/);
});

test("broadcast refuses a signed transaction whose chain ID is not the chosen network", () => {
  const b = src.split("\n").find((l) => l.startsWith("async function broadcastRaw(raw)"));
  assert.match(b, /Number\(gotId\)!==Number\(expId\)/);
  assert.match(b, /Nothing was sent\./);
  assert.ok(b.indexOf("Number(gotId)") < b.indexOf("var urls="), "the check runs before any RPC call");
});
