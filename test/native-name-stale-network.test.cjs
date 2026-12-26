/* Native row name per network, and responses that arrive after a network switch are dropped.
   Run: node --test test/native-name-stale-network.test.cjs */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const netsSrc = fs.readFileSync(path.join(root, "app/browser/networks/networks.js"), "utf8");
const core = fs.readFileSync(path.join(root, "app/js/02-core.js"), "utf8");

function loadNames() {
  const ctx = { console, String, Number, Math, Array, Object, JSON, BigInt, setTimeout };
  vm.createContext(ctx);
  vm.runInContext(netsSrc + "\n;globalThis.__cn=coinName;", ctx);
  return ctx.__cn;
}

test("the native row name comes from the network's own chain: Arbitrum is not 'Ethereum'", () => {
  const coinName = loadNames();
  assert.equal(coinName({ sym: "ETH", chainId: "0xa4b1" }), "ETH", "Arbitrum One native coin");
  assert.equal(coinName({ sym: "ETH", chainId: "0x2105" }), "ETH", "Base native coin");
  assert.equal(coinName({ sym: "ETH", chainId: "0x1" }), "Ethereum", "Ethereum mainnet");
  assert.equal(coinName({ sym: "SepoliaETH", chainId: "0xaa36a7" }), "Ethereum", "Sepolia");
  assert.equal(coinName({ sym: "BNB", chainId: "0x38" }), "BNB");
  assert.equal(coinName({ sym: "SHM", chainId: "0x1" }), "Shardeum");
});

test("a balance or custom-token answer that arrives after a network switch is dropped", async () => {
  // pull loadCustoms out of 02-core.js and run it against a fake world
  const line = core.split("\n").find(l => l.startsWith("async function loadCustoms("));
  assert.ok(line, "loadCustoms exists");
  const S = { net: "bsc", addr: "0x" + "1".repeat(40), cust: [] };
  const world = {
    S,
    N: () => ({ rpc: "rpc://" + S.net, chainId: S.net === "bsc" ? "0x38" : "0xa4b1" }),
    customs: () => [{ addr: "0x" + "2".repeat(40), symbol: "BSCTOK" }],
    ls: () => [],
    rpc: () => new Promise(r => setTimeout(() => r("0x" + "0".repeat(63) + "5"), 10)),
    BigInt, Number, Math, String, Promise, Array, Object, console,
  };
  vm.createContext(world);
  vm.runInContext(line + "\n;globalThis.__lc=loadCustoms;", world);
  const pending = world.__lc();       // starts on BSC
  S.net = "arbitrum";                 // user switches networks before the BSC answer arrives
  await pending;
  assert.deepEqual(S.cust, [], "BSC token must not appear on Arbitrum");
});

test("load() checks the network after each read, and loadCustoms checks before it stores", () => {
  assert.match(core, /async function load\(\)\{var n=N\(\),net0=S\.net;/);
  assert.match(core, /eth_getBalance",EvmAdapter\.nativeBalanceParams\(S\.addr\)\);if\(S\.net!==net0\)return;/);
  assert.match(core, /\[\{to:n\.tzt,data:d\},"latest"\]\);if\(S\.net!==net0\)return;/);
  assert.match(core, /\[\{to:n\.tzv,data:dv\},"latest"\]\);if\(S\.net!==net0\)return;/);
  assert.match(core, /if\(S\.net!==net0\)return;S\.cust=got\.filter\(Boolean\)/);
});

test("the native row logo is the coin's own logo: ETH is the Ethereum logo on every ETH network", () => {
  const ctx = { console, String, Number, Math, Array, Object, JSON, BigInt, SHMLOGO: "shm.png" };
  vm.createContext(ctx);
  const state = { net: "arbitrum" };
  const NETS = {
    arbitrum: { sym: "ETH", chainId: "0xa4b1" }, base: { sym: "ETH", chainId: "0x2105" },
    ethereum: { sym: "ETH", chainId: "0x1" }, bsc: { sym: "BNB", chainId: "0x38" },
  };
  ctx.S = state; ctx.N = () => NETS[state.net];
  vm.runInContext(netsSrc + "\n;globalThis.__nl=nativeLogo;", ctx);
  const ETH = "app/browser/layout/logos/chains/ethereum.svg";
  state.net = "arbitrum"; assert.equal(ctx.__nl(), ETH, "Arbitrum native row shows the ETH logo, not the Arbitrum mark");
  state.net = "base"; assert.equal(ctx.__nl(), ETH);
  state.net = "ethereum"; assert.equal(ctx.__nl(), ETH);
  state.net = "bsc"; assert.equal(ctx.__nl(), "app/browser/layout/logos/chains/bnb-chain.png", "BNB row keeps its own logo");
});
