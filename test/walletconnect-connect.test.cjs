/* Tazvera wallet · WalletConnect step 1 (connection only) — static checks.
   Run with: node --test test/walletconnect-connect.test.cjs
   These checks make sure step 1 stays small: the big bundle is never in index.html,
   it is loaded only from the dApps screen, the feature stays behind a flag that is
   off by default, and no signing or request code has crept in. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

const connect = read("app/walletconnect/connect.js");
const index = read("index.html");
const sw = read("sw.js");
const dapps = read("app/browser/dapps/dapps.js");

test("a refused proposal says why: the unsupported method is named", () => {
  const { ctx } = loadConnect({});
  assert.equal(ctx.wcBuildNamespaces({ requiredNamespaces: { eip155: { chains: ["eip155:56"], methods: ["eth_signFoo"] } } }, ADDR), null);
  assert.equal(ctx.WC_REFUSE.kind, "method");
  assert.equal(ctx.WC_REFUSE.name, "eth_signFoo");
  assert.equal(ctx.wcRefuseMsg(), "wcUnsupMethod");
});
test("a refused proposal for an unknown chain is still the network message", () => {
  const { ctx } = loadConnect({});
  assert.equal(ctx.wcBuildNamespaces({ requiredNamespaces: { eip155: { chains: ["eip155:999"] } } }, ADDR), null);
  assert.equal(ctx.WC_REFUSE.kind, "net");
  assert.equal(ctx.wcRefuseMsg(), "wcUnsup");
});

test("the WalletKit bundle is not in index.html (loads only from the dApps screen)", () => {
  assert.ok(!index.includes("tazvera-walletkit.js"), "bundle must not be a script tag in index.html");
});

test("connect.js is loaded by index.html, after config.js", () => {
  const cfg = index.indexOf("app/walletconnect/config.js");
  const con = index.indexOf("app/walletconnect/connect.js");
  assert.ok(cfg > -1 && con > cfg, "connect.js must come after config.js");
});

test("the service worker precaches connect.js but not the bundle", () => {
  assert.ok(sw.includes('"/app/walletconnect/connect.js"'), "connect.js must be in the precache list");
  assert.ok(!sw.includes("tazvera-walletkit.js"), "bundle must not be precached until it is needed");
});

test("the feature flag is on by default; only an explicit off switch turns it off", () => {
  assert.match(connect, /function wcOn\(\)\s*\{[^}]*tz_wc_on[^}]*!==\s*"0"/, "wcOn must be false only when tz_wc_on === \"0\"");
});

test("the dApps screen starts the connection and shows the status line", () => {
  assert.match(dapps, /function dappsHTML\(\)\{\s*wcStart\(\);/, "dappsHTML must call wcStart()");
  assert.ok(dapps.includes("wcStatusHTML()"), "dappsHTML must render wcStatusHTML()");
});

test("signing requests always go through a confirmation sheet and the PIN before any signature", () => {
  assert.ok(connect.includes('kit.on("session_request", wcOnRequest)'), "session requests are handled");
  for (const fn of ["wcAskSign", "wcAskTx"]) {
    const body = connect.slice(connect.indexOf("function " + fn + "("), connect.indexOf("function ", connect.indexOf("function " + fn + "(") + 10));
    assert.ok(body.includes("wcConfirmSheet("), fn + " must show a confirmation first");
    assert.ok(body.includes("askPin("), fn + " must ask the PIN");
    assert.ok(body.includes("verifyPin"), fn + " must verify the PIN");
    assert.ok(body.indexOf("verifyPin") < body.indexOf("sign") || body.indexOf("verifyPin") < body.indexOf("send"), fn + " checks the PIN before signing");
  }
  assert.ok(!/privateKey|mnemonic|fromPhrase/.test(connect), "connect.js never touches key material");
});

test("the status labels are the agreed three Hindi lines", () => {
  assert.ok(connect.includes("जुड़ रहा है"), "connecting label");
  assert.ok(connect.includes("जुड़ गया"), "connected label");
  assert.ok(connect.includes("नहीं जुड़ा"), "failed label");
});

test("the status line has an accessible live region", () => {
  assert.ok(connect.includes('role="status"') && connect.includes('aria-live="polite"'));
});

test("the CSP does not allow WalletConnect telemetry (pulse)", () => {
  assert.ok(!index.includes("pulse.walletconnect"), "telemetry host must not be in the CSP (privacy: no user data leaves the phone)");
});

/* ---- step 2: session approval, tested with the real connect.js in a sandbox ---- */
const vm = require("vm");
const ADDR = "0x1111111111111111111111111111111111111111";
function loadConnect(extra) {
  const calls = { reject: [], approve: [], sheets: 0, toasts: [], closes: 0 };
  const els = {};
  const store = {};
  const ctx = Object.assign({
    console, Promise, Date, Math, JSON, String, Object, Array, Number, Error, URL,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) } },
    L: { en: {}, hi: {} }, t: k => k, esc: x => String(x),
    beta: () => false, toast: m => calls.toasts.push(m),
    sheet: () => { calls.sheets++ }, closeSheet: () => { calls.closes++ },
    $: id => (els[id] = els[id] || { onclick: null }),
    CPW: { unlocked: () => true, address: () => ADDR },
  }, extra || {});
  vm.createContext(ctx);
  vm.runInContext(connect, ctx);
  // connect.js declares WC_KIT itself, so the stub is attached after it loads
  ctx.WC_KIT = {
    rejectSession: a => { calls.reject.push(a) },
    approveSession: a => { calls.approve.push(a); return (ctx.__approveResult || Promise.resolve()) },
  };
  return { ctx, calls, els };
}
const tick = () => new Promise(r => setImmediate(r));
function proposal(over) {
  return Object.assign({ id: 1, params: undefined }, over || {});
}
function bsc(extra) {
  return Object.assign({
    id: 1,
    proposer: { metadata: { name: "Pancake", url: "https://pancake.xyz" } },
    verifyContext: { verified: { verifyUrl: "https://pancake.xyz", validation: "VALID", origin: "https://pancake.xyz" } },
    requiredNamespaces: { eip155: { chains: ["eip155:56"], methods: [], events: [] } },
  }, extra || {});
}

test("a BSC proposal gets an approval with only BSC, the address, and no methods", () => {
  const { ctx } = loadConnect();
  const ns = ctx.wcBuildNamespaces({ requiredNamespaces: { eip155: { chains: ["eip155:56"] } } }, ADDR);
  assert.equal(JSON.stringify(ns), JSON.stringify({ eip155: { chains: ["eip155:56"], accounts: ["eip155:56:" + ADDR], methods: [], events: [] } }));
});

test("a required chain Tazvera does not have refuses the whole proposal", () => {
  const { ctx } = loadConnect();
  assert.equal(ctx.wcBuildNamespaces({ requiredNamespaces: { eip155: { chains: ["eip155:56", "eip155:999"] } } }, ADDR), null);
});

test("an optional chain Tazvera does not have is left out, the rest is kept", () => {
  const { ctx } = loadConnect();
  const ns = ctx.wcBuildNamespaces({ requiredNamespaces: { eip155: { chains: ["eip155:56"] } }, optionalNamespaces: { eip155: { chains: ["eip155:999"] } } }, ADDR);
  assert.equal(JSON.stringify(ns.eip155.chains), JSON.stringify(["eip155:56"]));
});

test("Shardeum Mainnet is offered with the beta switch off (no beta gate since #109)", () => {
  const off = loadConnect({ beta: () => false }).ctx;
  assert.ok(off.wcBuildNamespaces({ requiredNamespaces: { eip155: { chains: ["eip155:8118"] } } }, ADDR));
});

test("a required method or event that Tazvera cannot serve refuses the proposal", () => {
  const { ctx } = loadConnect();
  assert.equal(ctx.wcBuildNamespaces({ requiredNamespaces: { eip155: { chains: ["eip155:56"], methods: ["eth_sign"] } } }, ADDR), null);
  assert.equal(ctx.wcBuildNamespaces({ requiredNamespaces: { eip155: { chains: ["eip155:56"], events: ["someEvent"] } } }, ADDR), null);
  assert.equal(ctx.wcBuildNamespaces({ requiredNamespaces: { solana: { chains: ["solana:x"] } } }, ADDR), null);
});

test("required signing methods are served; optional ones we support are kept, ones we lack are left out", () => {
  const { ctx } = loadConnect();
  const ns = ctx.wcBuildNamespaces({ requiredNamespaces: { eip155: { chains: ["eip155:56"], methods: ["eth_sendTransaction", "personal_sign"] } }, optionalNamespaces: { eip155: { methods: ["wallet_addEthereumChain", "eth_accounts"] } } }, ADDR);
  assert.equal(JSON.stringify(ns.eip155.methods), JSON.stringify(["eth_sendTransaction", "personal_sign", "wallet_addEthereumChain", "eth_accounts"]));
});

test("switching to a wallet-supported but session-unapproved chain is refused before showing confirmation", () => {
  const sheets = [];
  const { ctx } = loadConnect({
    NETS: { "bsc-testnet": { name: "BNB Testnet", chainId: "0x61", dec: 97 } },
    sheet: html => { sheets.push(html); },
  });
  ctx.WC_KIT = {
    getActiveSessions: () => ({ topic1: { namespaces: { eip155: {
      chains: ["eip155:56"], accounts: ["eip155:56:" + ADDR],
      methods: ["wallet_switchEthereumChain"]
    } } } })
  };
  let failure = null;
  ctx.wcSwitchChain("topic1", [{ chainId: "0x61" }], () => {}, (code, message) => { failure = { code, message }; }, "wallet_switchEthereumChain");
  assert.equal(failure.code, 4100);
  assert.equal(sheets.length, 0);
});

test("a proposal while the wallet is locked is rejected, not shown", () => {
  const { ctx, calls } = loadConnect({ CPW: { unlocked: () => false, address: () => ADDR } });
  ctx.wcOnProposal({ id: 7, params: { id: 7, requiredNamespaces: { eip155: { chains: ["eip155:56"] } } } });
  assert.equal(calls.reject.length, 1);
  assert.equal(calls.reject[0].id, 7);
  assert.equal(calls.sheets, 0);
});

test("a proposal with a required chain we lack is rejected at once, with no sheet", () => {
  const { ctx, calls } = loadConnect();
  ctx.wcOnProposal({ id: 3, params: bsc({ id: 3, requiredNamespaces: { eip155: { chains: ["eip155:56", "eip155:999"] } } }) });
  assert.equal(calls.reject.length, 1);
  assert.equal(calls.sheets, 0);
});

test("verified: the address shown is the one WalletConnect checked, and Connect is offered", () => {
  const { ctx, calls, els } = loadConnect();
  ctx.wcOnProposal({ id: 9, params: bsc({ id: 9 }) });
  assert.equal(calls.sheets, 1);
  assert.ok(els.wcOk, "Connect is offered");
  assert.equal(ctx.wcVerify(bsc()).state, "verified");
  assert.equal(ctx.wcVerify(bsc()).host, "pancake.xyz");
});

test("unverified: the screen says so and does not show the site's claim as checked", () => {
  const { ctx } = loadConnect();
  const v = ctx.wcVerify(bsc({ verifyContext: { verified: { validation: "UNKNOWN" } } }));
  assert.equal(v.state, "unverified");
  assert.equal(v.host, "");
  assert.equal(v.claim, "pancake.xyz");
});

test("verifyUrl and the site's own url differ: refused, nothing approved", () => {
  const { ctx, calls } = loadConnect();
  ctx.wcOnProposal({ id: 5, params: bsc({ id: 5, verifyContext: { verified: { verifyUrl: "https://evil.com", validation: "VALID" } } }) });
  assert.equal(calls.reject.length, 1, "the proposal is rejected");
  assert.equal(calls.approve.length, 0);
  assert.equal(ctx.wcVerify(bsc({ verifyContext: { verified: { verifyUrl: "https://evil.com", validation: "UNKNOWN" } } })).state, "mismatch");
});

test("a scam flag or INVALID validation is refused", () => {
  const { ctx } = loadConnect();
  assert.equal(ctx.wcVerify(bsc({ verifyContext: { verified: { verifyUrl: "https://pancake.xyz", validation: "INVALID" } } })).state, "mismatch");
  assert.equal(ctx.wcVerify(bsc({ verifyContext: { verified: { verifyUrl: "https://pancake.xyz", validation: "VALID", isScam: true } } })).state, "mismatch");
});

test("Connect sends the approval with the right id and namespaces, and shows success", async () => {
  const { ctx, calls, els } = loadConnect();
  ctx.wcOnProposal({ id: 11, params: bsc({ id: 11 }) });
  els.wcOk.onclick();
  assert.equal(calls.approve.length, 1);
  assert.equal(calls.approve[0].id, 11);
  assert.equal(JSON.stringify(calls.approve[0].namespaces.eip155.accounts), JSON.stringify(["eip155:56:" + ADDR]));
  await tick();
  assert.ok(calls.toasts.includes("wcDone"));
  assert.equal(calls.reject.length, 0);
});

test("Reject sends the right id and creates no session", () => {
  const { ctx, calls, els } = loadConnect();
  ctx.wcOnProposal({ id: 12, params: bsc({ id: 12 }) });
  els.wcNo.onclick();
  assert.equal(calls.reject.length, 1);
  assert.equal(calls.reject[0].id, 12);
  assert.equal(calls.approve.length, 0);
});

test("a repeated proposal ID cannot open a second approval sheet", () => {
  const { ctx, calls } = loadConnect();
  const ev = { id: 31, params: bsc({ id: 31 }) };
  ctx.wcOnProposal(ev);
  ctx.wcOnProposal(ev);
  assert.equal(calls.sheets, 1);
  assert.equal(calls.reject.length, 0);
  assert.equal(calls.approve.length, 0);
});

test("a second proposal is rejected while the first approval sheet is active", () => {
  const { ctx, calls } = loadConnect();
  ctx.wcOnProposal({ id: 32, params: bsc({ id: 32 }) });
  ctx.wcOnProposal({ id: 33, params: bsc({ id: 33 }) });
  assert.equal(calls.sheets, 1);
  assert.equal(calls.reject.length, 1);
  assert.equal(calls.reject[0].id, 33);
  assert.match(calls.reject[0].reason.message, /already being reviewed/);
});

test("rejecting a proposal releases the approval slot for the next request", () => {
  const { ctx, calls, els } = loadConnect();
  ctx.wcOnProposal({ id: 34, params: bsc({ id: 34 }) });
  els.wcNo.onclick();
  ctx.wcOnProposal({ id: 35, params: bsc({ id: 35 }) });
  assert.equal(calls.sheets, 2);
  assert.equal(calls.reject.length, 1);
  assert.equal(calls.reject[0].id, 34);
});

test("an approval failure releases the approval slot without sending a second reject", async () => {
  const { ctx, calls } = loadConnect({});
  ctx.__approveResult = Promise.reject(new Error("relay"));
  ctx.wcOnProposal({ id: 36, params: bsc({ id: 36 }) });
  ctx.$("wcOk").onclick();
  await tick();
  ctx.wcOnProposal({ id: 37, params: bsc({ id: 37 }) });
  assert.equal(calls.sheets, 2);
  assert.equal(calls.reject.length, 0);
});

test("a second tap while approval is pending sends no second request; the button shows it is waiting", async () => {
  const { ctx, calls, els } = loadConnect({});
  ctx.__approveResult = new Promise(() => {});
  ctx.wcOnProposal({ id: 14, params: bsc({ id: 14 }) });
  els.wcOk.onclick();
  els.wcOk.onclick();
  assert.equal(calls.approve.length, 1);
  assert.equal(els.wcOk.disabled, true);
});

test("approveSession fails: only a message, and no second reject", async () => {
  const { ctx, calls, els } = loadConnect({});
  ctx.__approveResult = Promise.reject(new Error("relay"));
  ctx.wcOnProposal({ id: 13, params: bsc({ id: 13 }) });
  els.wcOk.onclick();
  await tick();
  assert.ok(calls.toasts.includes("wcFail"));
  assert.equal(calls.reject.length, 0, "no reject is sent for the same request");
});

/* ---- developer switch by link: ?wc=1 / ?wc=0 ---- */
function loadWithUrl(search, initial) {
  const store = Object.assign({}, initial || {});
  const replaced = [];
  const href = "https://app.tazvera.com/" + search;
  const ctx = {
    console, URLSearchParams, URL,
    location: { search, href, pathname: "/", replace: u => replaced.push(u) },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: k => { delete store[k] } },
    L: { en: {}, hi: {} }, t: k => k, esc: x => String(x), beta: () => false, toast() {}, sheet() {}, closeSheet() {}, $: () => ({}),
  };
  vm.createContext(ctx);
  vm.runInContext(connect, ctx);
  return { store, replaced };
}
test("?wc=1 clears the off switch (on by default) and reloads without the parameter", () => {
  const { store, replaced } = loadWithUrl("?wc=1", { tz_wc_on: "0" });
  assert.equal("tz_wc_on" in store, false);
  assert.deepEqual(replaced, ["/"]);
});
test("?wc=0 writes the off switch, and reloads", () => {
  const { store, replaced } = loadWithUrl("?wc=0", { tz_wc_on: "1" });
  assert.equal(store.tz_wc_on, "0");
  assert.deepEqual(replaced, ["/"]);
});
test("without ?wc= nothing is stored and nothing reloads (flag is on by default)", () => {
  const { store, replaced } = loadWithUrl("");
  assert.equal("tz_wc_on" in store, false);
  assert.equal(replaced.length, 0);
  const other = loadWithUrl("?ref=abc");
  assert.equal("tz_wc_on" in other.store, false);
  assert.equal(other.replaced.length, 0);
});
test("other parameters are kept when the switch is removed", () => {
  const { replaced } = loadWithUrl("?wc=1&ref=abc");
  assert.equal(replaced[0], "/?ref=abc");
});

/* ---- failure reasons on the status line (#1 bundle, #2 relay, #3 init) ---- */
const sleepMs = ms => new Promise(r => setTimeout(r, ms));
function loadStart(opts) {
  const o = opts || {};
  const store = { tz_wc_on: "1" };
  const els = {};
  const ctx = {
    console, Promise, Date, Math, JSON, String, Object, Array, Number, Error, URL, URLSearchParams, setTimeout, clearTimeout,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: k => { delete store[k] } },
    location: { search: "", href: "https://app.tazvera.com/", pathname: "/", replace() {} },
    document: { getElementById: id => els[id] || null, createElement: () => ({}), head: { appendChild() {} } },
    L: { en: {}, hi: {} }, t: k => k, esc: x => String(x), beta: () => false, toast() {}, sheet() {}, closeSheet() {},
    $: id => (els[id] = els[id] || { onclick: null }),
    CPW: { unlocked: () => true, address: () => ADDR },
    WC_PROJECT_ID: "p", WC_RELAY: "wss://relay.walletconnect.com", WC_META: {},
  };
  vm.createContext(ctx);
  vm.runInContext(connect, ctx);
  ctx.window = ctx;
  ctx.WC_TIMEOUT_MS = o.timeout || 30;
  if (o.bundle) ctx.wcLoadBundle = o.bundle;
  if (o.kit) ctx.TAZVERA_WC = o.kit;
  els.wcStatus = { attrs: {}, textContent: "", setAttribute(k, v) { this.attrs[k] = v } };
  return { ctx, status: els.wcStatus, handlers: o.handlers || {} };
}
function fakeKit(initImpl, handlers, relayConnect) {
  return {
    Core: class { constructor(){ this.relayer = { on: (ev, fn) => { handlers[ev] = fn }, connect: relayConnect || (() => new Promise(() => {})) } } },
    WalletKit: { init: initImpl },
  };
}
test("#1 the bundle did not load: says so, with code #1", async () => {
  const { ctx, status } = loadStart({ bundle: () => Promise.reject(new Error("load")) });
  ctx.wcStart();
  await sleepMs(5);
  assert.equal(status.attrs["data-reason"], "bundle");
  assert.ok(status.textContent.includes("wcNoBundle") && status.textContent.includes("#1"), status.textContent);
});
test("#1 a bundle that never finishes loading is also reported as bundle, not relay", async () => {
  const { ctx, status } = loadStart({ bundle: () => new Promise(() => {}), timeout: 20 });
  ctx.wcStart();
  await sleepMs(60);
  assert.equal(status.attrs["data-reason"], "bundle");
});
test("ready once WalletKit init resolves; the app never calls relayer.connect() itself", async () => {
  const handlers = {};
  let called = 0;
  const { ctx, status } = loadStart({ bundle: () => Promise.resolve(), kit: fakeKit(() => Promise.resolve({ on() {} }), handlers, () => { called++; return new Promise(() => {}) }), timeout: 20 });
  ctx.wcStart();
  await sleepMs(60);
  assert.equal(status.attrs["data-state"], "connected");
  assert.equal(called, 0, "relayer.connect must not be called by the app");
  assert.match(require("fs").readFileSync(require("path").join(__dirname, "..", "app/walletconnect/connect.js"), "utf8"), /new W\.Core\(\{[^}]*logger: wcLogLevel\(\)/);
});
test("#3 init fails before the relay connects: init failed, code #3", async () => {
  const { ctx, status } = loadStart({ bundle: () => Promise.resolve(), kit: fakeKit(() => Promise.reject(new Error("x")), {}) });
  ctx.wcStart();
  await sleepMs(5);
  assert.equal(status.attrs["data-reason"], "init");
  assert.ok(status.textContent.includes("wcInitFail") && status.textContent.includes("#3"), status.textContent);
});
test("#3 the relay connected, then init failed: init failed, code #3", async () => {
  const handlers = {};
  let rejectInit;
  const init = new Promise((_, rej) => { rejectInit = rej });
  const { ctx, status } = loadStart({ bundle: () => Promise.resolve(), kit: fakeKit(() => init, handlers), timeout: 200 });
  ctx.wcStart();
  await sleepMs(5);
  handlers.relayer_connect();
  assert.equal(status.attrs["data-state"], "connected");
  rejectInit(new Error("boom"));
  await sleepMs(5);
  assert.equal(status.attrs["data-reason"], "init");
  assert.ok(status.textContent.includes("#3"), status.textContent);
});
test("connected: the status shows connected, and no reason", async () => {
  const handlers = {};
  const { ctx, status } = loadStart({ bundle: () => Promise.resolve(), kit: fakeKit(() => new Promise(() => {}), handlers), timeout: 20 });
  ctx.wcStart();
  await sleepMs(5);
  handlers.relayer_connect();
  await sleepMs(50);
  assert.equal(status.attrs["data-state"], "connected");
  assert.equal(status.attrs["data-reason"], "", "no reason when connected");
  assert.equal(status.textContent, "wcConnected");
});

test("a site request: reads are answered at once; a transaction waits for confirmation and the PIN", async () => {
  const replies = [], sheets = [], pins = [], sent = [], els = {};
  const { ctx } = loadConnect({
    $: id => (els[id] = els[id] || { onclick: null }),
    sheet: html => { sheets.push(html) },
    askPin: (title, sub, cb) => { pins.push(cb) },
    N: () => ({ sym: "BNB", name: "BNB Chain" }),
    NETS: { bsc: { name: "BNB Chain", chainId: "0x38", dec: 56 }, "bsc-testnet": { name: "BNB Testnet", chainId: "0x61", dec: 97 } },
    ethers: { formatEther: x => String(x) },
    CPW: {
      unlocked: () => true, address: () => ADDR, chainHex: () => "0x38",
      verifyPin: async p => { if (p !== "246810") throw new Error("bad pin") },
      quoteFee: async () => ({ gasPrice: "1", gasLimit: "21000" }),
      approveTransaction: () => true,
      sendApproved: async tx => { sent.push(tx); return "0xhash" },
      signMessage: async () => "0xsig",
    },
  });
  ctx.WC_KIT = {
    respondSessionRequest: r => { replies.push(r.response) },
    getActiveSessions: () => ({ topic1: { peer: { metadata: { url: "https://pancakeswap.finance" } }, namespaces: { eip155: { chains: ["eip155:56"], accounts: ["eip155:56:" + ADDR], methods: ["eth_accounts", "eth_requestAccounts", "eth_chainId", "personal_sign", "eth_sendTransaction", "eth_signTypedData_v4", "eth_getBalance", "eth_call", "eth_blockNumber", "eth_gasPrice", "eth_estimateGas", "wallet_switchEthereumChain", "wallet_addEthereumChain", "wallet_watchAsset"] } } } }),
  };
  const req = (id, method, params, chainId) => ({ topic: "topic1", id, params: { chainId: chainId || "eip155:56", request: { method, params: params || [] } } });

  ctx.wcOnRequest(req(1, "eth_accounts"));
  assert.deepEqual(replies.at(-1).result, [ADDR]);
  ctx.wcOnRequest(req(2, "eth_chainId"));
  assert.equal(replies.at(-1).result, "0x38");
  ctx.wcOnRequest(req(3, "personal_sign", ["0x68656c6c6f", "0x2222222222222222222222222222222222222222"]));
  assert.equal(replies.at(-1).error.code, -32602, "a different address is refused");
  const sheetsBeforeNet = sheets.length;
  ctx.wcOnRequest(req(4, "eth_sendTransaction", [{ from: ADDR, to: "0x3333333333333333333333333333333333333333", value: "0x1" }], "eip155:97"));
  assert.equal(sheets.length, sheetsBeforeNet, "a chain outside the approved session is blocked without a confirmation sheet");
  assert.equal(replies.at(-1).error.code, 4100, "an unapproved chain is rejected");

  const before = sheets.length;
  ctx.wcOnRequest(req(5, "eth_sendTransaction", [{ from: ADDR, to: "0x3333333333333333333333333333333333333333", value: "0x1" }]));
  await sleepMs(5);
  assert.equal(sheets.length, before + 1, "a transaction shows a confirmation sheet");
  assert.equal(sent.length, 0, "nothing is sent before confirmation");
  els.wcSOk.onclick();
  await new Promise(r => setTimeout(r, 5));
  assert.equal(pins.length, 1, "the PIN is asked after confirmation");
  let failed = null;
  await pins[0]("000000", m => { failed = m });
  assert.equal(sent.length, 0, "a wrong PIN sends nothing");
  await pins[0]("246810", () => {});
  await new Promise(r => setTimeout(r, 5));
  assert.equal(sent.length, 1, "the right PIN sends once");
  assert.equal(replies.at(-1).result, "0xhash");
});

test("a wc: link is paired through the wallet kit, and other text is left alone", async () => {
  const pairs = [], toasts = [];
  const { ctx } = loadConnect({
    localStorage: { getItem: k => (k === "tz_wc_on" ? "1" : null), setItem() {}, removeItem() {} },
    toast: m => toasts.push(m),
  });
  ctx.wcStart = () => {};
  ctx.WC_KIT = { pair: a => { pairs.push(a.uri); return Promise.resolve() } };
  const uri = "wc:abc123@2?relay-protocol=irn&symKey=deadbeef";
  assert.equal(ctx.wcPair("https://pancake.xyz"), false, "a website is not paired");
  assert.equal(ctx.wcPair(uri), true, "a wc: link is taken");
  await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(pairs, [uri]);
});

test("Connect while the wallet is locked asks the PIN and continues, instead of rejecting", async () => {
  let unlocked = true, pins = [];
  const { ctx, calls, els } = loadConnect({
    CPW: { unlocked: () => unlocked, address: () => ADDR, unlock: async () => { unlocked = true } },
    askPin: (title, sub, cb) => { pins.push(cb) },
  });
  ctx.wcOnProposal({ id: 9, params: bsc({ id: 9, requiredNamespaces: { eip155: { chains: ["eip155:56"] } } }) });
  assert.equal(calls.sheets, 1, "the approval sheet is shown while unlocked");
  unlocked = false; // the idle lock fired while the sheet was open
  els.wcOk.onclick();
  assert.equal(calls.reject.length, 0, "not rejected");
  assert.equal(pins.length, 1, "the PIN is asked");
  await pins[0]("246810", () => {});
  await tick();
  assert.equal(calls.approve.length, 1, "approved after the PIN");
  assert.equal(calls.reject.length, 0);
});
test("the relay closing on its own (no pairing yet) is idle, not a failure; it connects again on pairing", async () => {
  const handlers = {};
  const { ctx, status } = loadStart({ bundle: () => Promise.resolve(), kit: fakeKit(() => Promise.resolve({ on() {} }), handlers), timeout: 20 });
  ctx.wcStart();
  await sleepMs(5);
  handlers.relayer_disconnect();
  await sleepMs(60);
  assert.equal(status.attrs["data-state"], "idle", "a closed socket is idle");
  assert.equal(status.attrs["data-reason"], "", "no failure reason for a normal close");
  assert.equal(status.textContent, "wcIdle");
  handlers.relayer_connect();
  assert.equal(status.attrs["data-state"], "connected");
});
test("the relay closing does not hide a real init failure", async () => {
  const handlers = {};
  let rejectInit;
  const init = new Promise((_, rej) => { rejectInit = rej });
  const { ctx, status } = loadStart({ bundle: () => Promise.resolve(), kit: fakeKit(() => init, handlers), timeout: 200 });
  ctx.wcStart();
  await sleepMs(5);
  handlers.relayer_disconnect();
  rejectInit(new Error("boom"));
  await sleepMs(5);
  assert.equal(status.attrs["data-reason"], "init");
});


test("ERC-20 approve review marks zero approval as a revoke and exact uint256 max as unlimited", () => {
  const { ctx } = loadConnect();
  const word = n => BigInt(n).toString(16).padStart(64, "0");
  const spender = "2222222222222222222222222222222222222222";
  const zero = ctx.wcDecodeCall("0x095ea7b3" + spender.padStart(64, "0") + word(0));
  assert.equal(zero.warn, "wcRevokeWarn");
  const max = ctx.wcDecodeCall("0x095ea7b3" + spender.padStart(64, "0") + word((1n << 256n) - 1n));
  assert.equal(max.rows.at(-1)[1], "wcUnlimT");
  assert.equal(max.warn, "wcUnlimWarn");
  const belowHalf = ctx.wcDecodeCall("0x095ea7b3" + spender.padStart(64, "0") + word((1n << 255n) - 1n));
  assert.match(belowHalf.rows.at(-1)[1], /wcRawT/i, "an amount just below 2^255 is shown in smallest units");
  const aboveHalf = ctx.wcDecodeCall("0x095ea7b3" + spender.padStart(64, "0") + word((1n << 255n) + 10n));
  assert.equal(aboveHalf.rows.at(-1)[1], "wcUnlimT", "an amount at or above 2^255 is shown as UNLIMITED");
  assert.equal(aboveHalf.warn, "wcUnlimWarn");
});

test("ERC-20 approval review rejects zero spender and malformed ABI bool values", () => {
  const { ctx } = loadConnect();
  const word = n => BigInt(n).toString(16).padStart(64, "0");
  const zeroSpender = ctx.wcDecodeCall("0x095ea7b3" + word(0) + word(1));
  assert.equal(zeroSpender.warn, "wcZeroSpenderWarn");
  const badBool = ctx.wcDecodeCall("0xa22cb465" + "2".padStart(64, "0") + word(2));
  assert.equal(badBool.warn, "wcMalformedWarn");
  assert.equal(ctx.wcDecodeCall("0x095ea7b3" + "g".repeat(128)).warn, "wcMalformedWarn");
});

test("locking the wallet while a proposal sheet is open releases the approval slot", () => {
  const { ctx, calls } = loadConnect();
  ctx.wcOnProposal({ id: 40, params: bsc({ id: 40 }) });
  assert.equal(calls.sheets, 1);
  ctx.wcProposalCancelOnLock();
  assert.equal(calls.reject.length, 1);
  assert.equal(calls.reject[0].id, 40);
  ctx.wcOnProposal({ id: 41, params: bsc({ id: 41 }) });
  assert.equal(calls.sheets, 2, "the next connection gets a sheet instead of a permanent refusal");
});

test("the lock hook does nothing when no proposal is open", () => {
  const { ctx, calls } = loadConnect();
  ctx.wcProposalCancelOnLock();
  assert.equal(calls.reject.length, 0);
});
