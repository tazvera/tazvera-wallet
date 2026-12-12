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
