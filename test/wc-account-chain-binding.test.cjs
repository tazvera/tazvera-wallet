"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(ROOT, "app/walletconnect/connect.js"), "utf8");
const ADDR = "0x2222222222222222222222222222222222222222";
const OTHER = "0x3333333333333333333333333333333333333333";

function slice(name) {
  const start = source.indexOf("function " + name + "(");
  assert.ok(start >= 0, name + " exists");
  const end = source.indexOf("\nfunction ", start + 10);
  return source.slice(start, end < 0 ? source.length : end);
}

function make({ chains = ["eip155:1", "eip155:56"], accounts, domainChain = "56", walletChain = "0x38" } = {}) {
  const sheets = [], errors = [], approvals = [];
  const namespace = {
    chains,
    methods: ["eth_signTypedData_v4", "personal_sign"],
    accounts: accounts || chains.map((c) => c + ":" + ADDR)
  };
  const ctx = vm.createContext({
    WC_KIT: { getActiveSessions: () => ({ topic: { namespaces: { eip155: namespace } } }) },
    CPW: { unlocked: () => true, address: () => ADDR, chainHex: () => walletChain },
    NETS: {},
    window: { tazveraProvider: { request: async () => null } },
    t: (x) => x,
    L: { en: {}, hi: {} },
    L: { en: {}, hi: {} },
    wcSiteOf: () => "site",
    wcConfirmSheet: (...args) => sheets.push(args),
    typedParse: () => ({ domain: domainChain === null ? {} : { chainId: domainChain }, types: {}, message: {}, primaryType: "Mail" }),
    typedRows: () => ({ rows: [["typed", "data"]], warn: [] }),
    typedClean: () => ({}),
    askPin: () => {},
    closeSheet: () => {},
    wcSessionPermission: null
  });
  vm.runInContext([slice("wcSessionPermission"), slice("wcSigningAuthorized"), slice("wcChainFix"), slice("wcAskTyped")].join("\n"), ctx);
  ctx.wcSessionPermission = ctx.wcSessionPermission;
  const bad = (code, message) => errors.push({ code, message });
  const ok = (value) => approvals.push(value);
  return { ctx, sheets, errors, approvals, bad, ok };
}

test("typed-data chain must equal the WalletConnect request chain", () => {
  const h = make({ domainChain: "1" });
  h.ctx.wcAskTyped("topic", [ADDR, "{}"], ADDR, h.ok, h.bad, "eip155:56");
  assert.equal(h.sheets.length, 0);
  assert.equal(h.errors[0].code, 4100);
  assert.match(h.errors[0].message, /does not match/);
});

test("typed-data chain must be approved for the exact account", () => {
  const h = make({ domainChain: "56", accounts: ["eip155:56:" + OTHER] });
  h.ctx.wcAskTyped("topic", [ADDR, "{}"], ADDR, h.ok, h.bad, "eip155:56");
  assert.equal(h.sheets.length, 0);
  assert.equal(h.errors[0].code, 4100);
  assert.match(h.errors[0].message, /outside the approved|account, network, or session changed/);
});

test("approved typed-data chain and account may proceed to the confirmation sheet", () => {
  const h = make({ domainChain: "0x38" });
  h.ctx.wcAskTyped("topic", [ADDR, "{}"], ADDR, h.ok, h.bad, "eip155:56");
  assert.equal(h.errors.length, 0);
  assert.equal(h.sheets.length, 1);
});

test("chain auto-switch refuses a chain outside the session before showing a sheet", () => {
  const h = make({ chains: ["eip155:1", "eip155:56"] });
  h.ctx.wcChainFix("topic", "97", () => {}, h.bad, "personal_sign", ADDR);
  assert.equal(h.sheets.length, 0);
  assert.equal(h.errors[0].code, 4100);
});

test("malformed typed-data chain identifiers are rejected", () => {
  const h = make({ domainChain: "56garbage" });
  h.ctx.wcAskTyped("topic", [ADDR, "{}"], ADDR, h.ok, h.bad, "eip155:56");
  assert.equal(h.sheets.length, 0);
  assert.equal(h.errors[0].code, -32602);
});
