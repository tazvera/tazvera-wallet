/* Tazvera wallet · the "Tazvera devnet" sheet: wiring and behaviour. Run: node --test test/tazvera-devnet-screen.test.cjs
   The real-node test runs only when TAZ_NODE_URL is http://127.0.0.1:8001 (the one node the app may call) and TAZ_ASSET_OWNER is set. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("wiring: menu row, scripts in order, precache, and exactly one http origin in the CSP", () => {
  const html = read("index.html"), sw = read("sw.js"), vercel = read("vercel.json"), menu = read("app/js/features/top-menu.js");
  assert.match(menu, /data-tzdev/);
  const order = ["app/tazvera/tazvera-chain.js", "app/tazvera/tazvera-assets.js", "app/js/features/tazvera-devnet.js", "app/js/features/top-menu.js"].map((f) => html.indexOf('<script src="' + f + '">'));
  assert.ok(order.every((i) => i > 0) && order.every((v, i) => i === 0 || v > order[i - 1]), "scripts are loaded, in this order");
  for (const f of ["/app/tazvera/tazvera-chain.js", "/app/tazvera/tazvera-assets.js", "/app/js/features/tazvera-devnet.js", "/app/features/tazvera/tazvera-devnet.css"]) assert.ok(sw.includes('"' + f + '"'), f + " is precached");
  for (const text of [html, vercel]) {
    const c = (text.match(/connect-src[^;"]*/) || [""])[0].split(/\s+/);
    assert.deepEqual(c.filter((o) => o.startsWith("http:")), ["http://127.0.0.1:8001"]);
  }
});
test("the feature only reads: no key, no signing, no POST, no storage", () => {
  const src = read("app/js/features/tazvera-devnet.js") + read("app/tazvera/tazvera-assets.js");
  assert.doesNotMatch(src, /POST|localStorage|sessionStorage|\bls\(|privateKey|mnemonic|signMessage|\.sign\(/);
  assert.doesNotMatch(src, /\.innerHTML\s*[+=]|insertAdjacentHTML|document\.write/);
});
test("existing network code is not changed by this feature", () => {
  const nets = read("app/browser/networks/networks.js");
  assert.doesNotMatch(nets, /127\.0\.0\.1:8001|tazvera-devnet/);
});

// run the sheet against a fake page and a fake node
function page(fetchImpl) {
  const els = {};
  const mk = (id) => (els[id] = els[id] || { id, value: "", textContent: "", children: [], onclick: null, className: "", appendChild(c) { this.children.push(c); return c; }, removeChild(c) { this.children.splice(this.children.indexOf(c), 1); }, get firstChild() { return this.children[0] || null; } });
  let clickHandler = null, shown = "";
  const document = { getElementById: mk, createElement: () => mk("x" + Math.random()), addEventListener: (ev, fn) => { if (ev === "click") clickHandler = fn; } };
  const ctx = {
    document, fetch: fetchImpl, AbortSignal: { timeout: () => undefined }, BigInt, Number, String, Object, Array, JSON, Promise, Error,
    L: { en: {}, hi: {} }, t: (k) => ctx.L.en[k] || k, esc: (x) => String(x), fld: (id) => "", sheet: (h) => { shown = h; }, $: mk, TZ_ADDR_RE: undefined,
  };
  ctx.window = ctx; vm.createContext(ctx);
  for (const f of ["app/tazvera/tazvera-chain.js", "app/tazvera/tazvera-assets.js", "app/js/features/tazvera-devnet.js"]) vm.runInContext(read(f), ctx);
  const out = () => { const a = []; const walk = (e) => { if (e.children.length) e.children.forEach(walk); else a.push(e.textContent); }; walk(els.tzOut); return a.join("\n"); };
  return { els, ctx, out, open() { clickHandler({ target: { closest: (s) => (s === "[data-tzdev]" ? {} : null) }, preventDefault() {} }); return shown; }, go: async (addr) => { els.tzA = mk("tzA"); els.tzA.value = addr; els.tzGo.onclick(); await new Promise((r) => setTimeout(r, 20)); } };
}
const ADDR = "0123456789abcdef0123456789abcdef01234567";
const ID = "a".repeat(64), H = "1".repeat(64);
const node = (routes) => async (url) => {
  const r = routes[String(url).replace("http://127.0.0.1:8001", "")];
  if (r instanceof Error) throw r;
  if (!r) return { ok: false, status: 404, json: async () => ({}) };
  return { ok: true, status: 200, json: async () => r };
};
const CHAIN = { chain_id: "tazvera-local-prototype-v1", protocol_version: 3, transfer_fee: "1000", height: "4" };

test("the sheet opens from the menu: title, node, one field, one working button, no warning text", () => {
  const p = page(node({})); const h = p.open();
  assert.match(h, /127\.0\.0\.1:8001/); assert.equal((h.match(/<button/g) || []).length, 1);
  assert.doesNotMatch(h, /tz-warn|[Ww]arning|Experimental|no value/);
});
test("a good answer shows the balance and the assets, taken from the node", async () => {
  const p = page(node({ "/chain": CHAIN, ["/balance/" + ADDR]: { balance: "5000000", nonce: "2" }, ["/assets/" + ADDR]: [{ asset_id: ID, asset_kind: 3, doc_hash: H, created_at: "6" }] }));
  p.open(); await p.go(ADDR);
  assert.equal(p.els.tzBal.textContent, "Balance: 5 TZV · nonce 2");
  const o = p.out();
  assert.ok(o.includes("Invoice") && o.includes("ID\n" + ID) && o.includes("Hash\n" + H) && o.includes(ADDR));
});
test("node down: a clear message, nothing else, and the sheet stays usable", async () => {
  const p = page(node({ "/chain": new Error("refused") }));
  p.open(); await p.go(ADDR);
  assert.equal(p.els.tzE.textContent, p.ctx.tzMessage("node_offline")); assert.equal(p.out(), "");
  await p.go(ADDR); assert.equal(p.els.tzE.textContent, p.ctx.tzMessage("node_offline"));
});
test("another chain on that port is refused before anything is shown", async () => {
  const p = page(node({ "/chain": { ...CHAIN, chain_id: "other" }, ["/assets/" + ADDR]: [{ asset_id: ID, asset_kind: 1, doc_hash: H, created_at: "1" }] }));
  p.open(); await p.go(ADDR);
  assert.equal(p.els.tzE.textContent, p.ctx.tzMessage("wrong_chain")); assert.equal(p.out(), "");
});
test("a bad address asks nothing from the node", async () => {
  let n = 0; const p = page(async () => { n++; return { ok: false, status: 500, json: async () => ({}) }; });
  p.open(); await p.go("0x" + ADDR);
  assert.equal(p.els.tzE.textContent, p.ctx.tzMessage("bad_address")); assert.equal(n, 0);
});
test("an address with no assets says so; nothing is invented", async () => {
  const p = page(node({ "/chain": CHAIN, ["/balance/" + ADDR]: { balance: "0", nonce: "0" }, ["/assets/" + ADDR]: [] }));
  p.open(); await p.go(ADDR);
  assert.equal(p.out(), "इस पते के पास अभी कोई एसेट नहीं है।");
});
test("REAL NODE: the sheet shows what the node at 127.0.0.1:8001 reports", { skip: process.env.TAZ_NODE_URL !== "http://127.0.0.1:8001" || !process.env.TAZ_ASSET_OWNER }, async () => {
  const owner = process.env.TAZ_ASSET_OWNER;
  const raw = await (await fetch("http://127.0.0.1:8001/assets/" + owner)).json();
  assert.ok(raw.length > 0);
  const p = page(globalThis.fetch); p.ctx.AbortSignal = AbortSignal;
  p.open(); await p.go(owner); await new Promise((r) => setTimeout(r, 300));
  const o = p.out();
  for (const a of raw) assert.ok(o.includes("ID\n" + a.asset_id) && o.includes("Hash\n" + a.doc_hash));
  assert.ok(o.includes(owner));
});
