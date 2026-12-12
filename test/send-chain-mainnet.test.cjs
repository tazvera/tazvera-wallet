// The send provider must use the chain the user chose. A mainnet send must never be signed with the testnet chain ID (8119).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const wsrc = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");

test("prov() and provAt() do not fall back to testnet", () => {
  assert.match(wsrc, /function prov\(\)\{var n=netFor\(curChain\(\)\);/);
  assert.match(wsrc, /function provAt\(url\)\{var n=netFor\(curChain\(\)\);/);
  assert.ok(!/function prov\(\)\{[^\n]*0x1fb7/.test(wsrc), "prov still falls back to testnet");
});

test("netFor returns the chosen mainnet with its chain ID, and refuses an unknown chain", () => {
  const m = wsrc.match(/function netFor\(k\)\{[^\n]*\}/);
  assert.ok(m, "netFor not found");
  const NETS = { shardeum: { chainId: "0x1fb6", dec: 8118, rpc: "https://api.shardeum.org", alt: ["https://rpc.shardeum.org"] } };
  const NetworkRegistry = { keys: () => Object.keys(NETS), resolve: (k) => { const n = NETS[k] || Object.values(NETS).find((x) => x.chainId === String(k).toLowerCase()); return n && { id: n.dec, rpcs: [n.rpc].concat(n.alt || []) } || null } };
  const netFor = new Function("NetworkRegistry", m[0] + ";return netFor;")(NetworkRegistry);
  const n = netFor("0x1fb6");
  assert.equal(n.id, 8118);
  assert.deepEqual(n.r, ["https://api.shardeum.org", "https://rpc.shardeum.org"]);
  assert.throws(() => netFor("0xdeadbeef"), /Nothing was sent/);
});
