// A plain SHM transfer uses the node's exact gas estimate (21,000), not the estimate plus 20%.
// 100 SHM must become exactly 100 x 10^18 wei.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const sendSrc = fs.readFileSync(path.join(root, "app/js/10-send.js"), "utf8");
const ethSrc = fs.readFileSync(path.join(root, "ethers.min.js"), "utf8");

function loadEthers() {
  const g = {};
  const mod = { exports: {} };
  return new Function("window", "self", "globalThis", "module", "exports",
    ethSrc + "\n;return (typeof ethers!=='undefined'?ethers:(typeof window!=='undefined'&&window.ethers)||module.exports);")(g, g, g, mod, mod.exports);
}

test("100 SHM is exactly 100000000000000000000 wei", () => {
  const E = loadEthers();
  const m = sendSrc.match(/function amtWei\(v,dec\)\{[^\n]*?\}\}/);
  assert.ok(m, "amtWei not found");
  const amtWei = new Function("ethers", m[0] + ";return amtWei;")(E);
  assert.equal(amtWei("100", 18), 100000000000000000000n);
  assert.equal(amtWei("0.01", 18), 10000000000000000n);
});

test("a native transfer uses the exact estimate; a token transfer keeps the 20% buffer", () => {
  assert.ok(
    sendSrc.includes('if(g>0n)return k.id==="native"?g:g*12n/10n;return null'),
    "estFee must use the exact estimate for native transfers"
  );
});
