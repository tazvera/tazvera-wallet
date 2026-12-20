/* Tazvera wallet, assets view: GET /assets/<addr>. Run: node --test test/tazvera-assets.test.cjs
   The real-node test runs only when TAZ_NODE_URL (a node with --api) and TAZ_ASSET_OWNER (an address that owns assets) are set;
   it reads the node's answer and checks the view against it. */
"use strict";
const { test, beforeEach } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const ctx = { fetch: null, AbortSignal: { timeout: () => undefined }, BigInt, Number, String, Object, Array, JSON, Promise, Error };
vm.createContext(ctx);
for (const f of ["tazvera-chain.js", "tazvera-assets.js"]) vm.runInContext(fs.readFileSync(path.join(root, "app", "tazvera", f), "utf8"), ctx);
const T = ctx;

const NODE = "http://127.0.0.1:8001";
const ADDR = "0123456789abcdef0123456789abcdef01234567";
const ID1 = "a".repeat(64), ID2 = "b".repeat(64), H1 = "1".repeat(64), H2 = "2".repeat(64);
let calls, reply;
beforeEach(() => {
  calls = []; reply = {};
  ctx.fetch = async (url) => {
    calls.push(String(url));
    const r = reply[String(url).replace(NODE, "")];
    if (r instanceof Error) throw r;
    if (!r) return { ok: false, status: 404, json: async () => ({ error: "not_found" }) };
    return { ok: r.status === undefined || (r.status >= 200 && r.status < 300), status: r.status || 200, json: async () => r.body };
  };
});

// a tiny DOM, enough to see what was drawn
function fakeDoc() {
  const mk = () => { const e = { children: [], className: "", textContent: "", get firstChild() { return e.children[0] || null; }, appendChild(c) { e.children.push(c); return c; }, removeChild(c) { e.children.splice(e.children.indexOf(c), 1); } }; return e; };
  return { createElement: mk, box: mk };
}
const texts = (e) => e.children.flatMap((c) => (c.children.length ? texts(c) : [c.textContent]));

test("reads the assets of an address exactly as the node reports them", async () => {
  reply["/assets/" + ADDR] = { body: [{ asset_id: ID1, asset_kind: 1, doc_hash: H1, created_at: "7" }, { asset_id: ID2, asset_kind: 3, doc_hash: H2, created_at: "9" }] };
  const r = await T.tzAssets(NODE, ADDR);
  assert.equal(r.ok, true);
  assert.deepEqual(r.assets.map((a) => [a.id, a.kind, a.kindName, a.docHash, a.createdAt, a.owner]),
    [[ID1, 1, "Land", H1, "7", ADDR], [ID2, 3, "Invoice", H2, "9", ADDR]]);
  assert.deepEqual(calls, [NODE + "/assets/" + ADDR]);
});
test("an upper-case address is asked for in lower case, and the owner shown is that address", async () => {
  reply["/assets/" + ADDR] = { body: [] };
  const r = await T.tzAssets(NODE, ADDR.toUpperCase());
  assert.equal(r.ok, true); assert.equal(r.owner, ADDR); assert.deepEqual(r.assets, []);
});
test("a bad address is refused before any request", async () => {
  for (const bad of ["", "0x" + ADDR, ADDR.slice(1), ADDR + "0", "g".repeat(40), null, undefined, 5]) {
    const r = await T.tzAssets(NODE, bad);
    assert.deepEqual(r, { ok: false, reason: "bad_address" });
  }
  assert.equal(calls.length, 0);
});
test("node off, wrong status and not-json become a reason, never a throw", async () => {
  reply["/assets/" + ADDR] = new Error("refused");
  assert.deepEqual(await T.tzAssets(NODE, ADDR), { ok: false, reason: "node_offline" });
  reply["/assets/" + ADDR] = { status: 500, body: {} };
  assert.deepEqual(await T.tzAssets(NODE, ADDR), { ok: false, reason: "http_500" });
});
test("one malformed item refuses the whole answer (nothing half-true is shown)", async () => {
  const good = { asset_id: ID1, asset_kind: 1, doc_hash: H1, created_at: "7" };
  const bads = [
    { ...good, asset_id: "A".repeat(64) }, { ...good, asset_id: ID1.slice(1) }, { ...good, doc_hash: "zz" }, { ...good, doc_hash: undefined },
    { ...good, asset_kind: "1" }, { ...good, asset_kind: 1.5 }, { ...good, created_at: 7 }, { ...good, created_at: "-1" }, null, "x", 5,
  ];
  for (const bad of bads) {
    reply["/assets/" + ADDR] = { body: [good, bad] };
    assert.deepEqual(await T.tzAssets(NODE, ADDR), { ok: false, reason: "bad_response" });
  }
  reply["/assets/" + ADDR] = { body: { assets: [] } };
  assert.deepEqual(await T.tzAssets(NODE, ADDR), { ok: false, reason: "bad_response" });
});
test("a kind the wallet does not know is shown as Unknown, with its number", async () => {
  reply["/assets/" + ADDR] = { body: [{ asset_id: ID1, asset_kind: 9, doc_hash: H1, created_at: "1" }] };
  const r = await T.tzAssets(NODE, ADDR);
  assert.equal(r.assets[0].kindName, "Unknown"); assert.equal(r.assets[0].kind, 9);
  for (const [k, n] of [[1, "Land"], [2, "Vehicle"], [3, "Invoice"], [4, "Other"], [0, "Unknown"]]) assert.equal(T.tzAssetKindName(k), n);
});
test("the drawn view shows which asset, whose it is and its document hash, as plain text", async () => {
  reply["/assets/" + ADDR] = { body: [{ asset_id: ID1, asset_kind: 2, doc_hash: H1, created_at: "7" }] };
  const doc = fakeDoc(), box = doc.box();
  T.tzRenderAssets(doc, box, await T.tzAssets(NODE, ADDR));
  const t = texts(box).join("\n");
  assert.ok(t.includes("ID\n" + ID1) && t.includes("Owner\n" + ADDR) && t.includes("Hash\n" + H1) && t.includes("Vehicle"));
  assert.ok(!/Vehicle \(|ब्लॉक|कानूनी/.test(t), "only the four things: kind, id, owner, hash");
});
test("drawing twice replaces the old rows; an empty list and a failure say so instead of showing anything made up", async () => {
  const doc = fakeDoc(), box = doc.box();
  reply["/assets/" + ADDR] = { body: [{ asset_id: ID1, asset_kind: 1, doc_hash: H1, created_at: "7" }] };
  T.tzRenderAssets(doc, box, await T.tzAssets(NODE, ADDR));
  reply["/assets/" + ADDR] = { body: [] };
  T.tzRenderAssets(doc, box, await T.tzAssets(NODE, ADDR));
  assert.deepEqual(texts(box), ["इस पते के पास अभी कोई एसेट नहीं है।"]);
  reply["/assets/" + ADDR] = new Error("x");
  T.tzRenderAssets(doc, box, await T.tzAssets(NODE, ADDR));
  assert.deepEqual(texts(box), [T.tzMessage("node_offline")]);
});
test("values from the node are written as text, never as markup", async () => {
  // a node cannot smuggle markup: ids and hashes must be 64 hex characters, so anything else is refused before drawing
  reply["/assets/" + ADDR] = { body: [{ asset_id: "<img src=x onerror=1>".padEnd(64, "a"), asset_kind: 1, doc_hash: H1, created_at: "1" }] };
  assert.deepEqual(await T.tzAssets(NODE, ADDR), { ok: false, reason: "bad_response" });
});
test("REAL NODE: the view matches what a running node reports", { skip: !process.env.TAZ_NODE_URL || !process.env.TAZ_ASSET_OWNER }, async () => {
  const node = process.env.TAZ_NODE_URL, owner = process.env.TAZ_ASSET_OWNER;
  delete ctx.fetch; ctx.fetch = globalThis.fetch; ctx.AbortSignal = AbortSignal;
  const raw = await (await fetch(node + "/assets/" + owner)).json();
  const r = await T.tzAssets(node, owner);
  assert.equal(r.ok, true);
  assert.ok(raw.length > 0, "the test needs an owner that really has assets");
  assert.deepEqual(r.assets.map((a) => [a.id, a.kind, a.docHash, a.createdAt]), raw.map((a) => [a.asset_id, a.asset_kind, a.doc_hash, a.created_at]));
  const none = await T.tzAssets(node, "0".repeat(39) + "1");
  assert.deepEqual(none, { ok: true, owner: "0".repeat(39) + "1", assets: [] });
});
