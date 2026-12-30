/* dApp typed data is untrusted: the sheet must never crash on it, and one request must not be able to hang it.
   Run: node --test test/typed-data-robust.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const typedSrc = fs.readFileSync(path.join(ROOT, "app", "walletconnect", "typed.js"), "utf8");
const connectSrc = fs.readFileSync(path.join(ROOT, "app", "walletconnect", "connect.js"), "utf8");

function env() {
  const sb = { L: { en: {}, hi: {} }, S: { lang: "en" }, console, BigInt, Math, JSON, Object, Array, String, Number, Error, t: (k) => k };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(typedSrc, sb);
  return sb;
}
const req = (types, primaryType, message, domain) => ({ types, primaryType, message, domain: domain || { chainId: 1 } });

test("a type that is not a list does not crash the sheet, and is flagged", () => {
  const sb = env();
  const r = sb.typedRows(req({ Permit: "not a list" }, "Permit", {}));
  assert.ok(Array.isArray(r.rows) && Array.isArray(r.warn));
  assert.ok(r.warn.includes("tdUnknownPrimary"));
});

test("a field that is null or has no name does not crash the sheet", () => {
  const sb = env();
  assert.doesNotThrow(() => sb.typedRows(req({ P: [null, { type: "uint256" }] }, "P", {})));
  assert.doesNotThrow(() => sb.typedRows(req({ P: [{ type: "string" }] }, "P", {})));
  assert.ok(sb.typedRows(req({ P: [null] }, "P", {})).warn.includes("tdUnknownType"));
});

test("a request whose types refer to themselves in lists cannot hang the sheet", () => {
  const sb = env();
  const types = { Node: [{ name: "a", type: "Node[]" }, { name: "b", type: "Node[]" }, { name: "c", type: "Node[]" }] };
  const leaf = { a: [], b: [], c: [] };
  // every level holds many children, which used to multiply the work at each depth
  let node = leaf;
  for (let i = 0; i < 9; i++) node = { a: [node, node, node], b: [node, node], c: [node, node, node] };
  const start = Date.now();
  const r = sb.typedRows(req(types, "Node", node));
  assert.ok(Date.now() - start < 1000, "must finish quickly");
  assert.ok(r.warn.includes("tdDeep"), "a request that is too big must be marked do-not-sign");
});

test("a normal Permit still shows the spender, the amount, and the unlimited warning", () => {
  const sb = env();
  const types = { EIP712Domain: [], Permit: [{ name: "spender", type: "address" }, { name: "value", type: "uint256" }] };
  const max = "115792089237316195423570985008687907853269984665640564039457584007913129639935";
  const r = sb.typedRows(req(types, "Permit", { spender: "0x2222", value: max }));
  assert.equal(JSON.stringify(r.rows[0]), JSON.stringify(["tdSpender", "0x2222"]));
  assert.equal(JSON.stringify(r.rows[1]), JSON.stringify(["tdAmount", max]));
  assert.ok(r.warn.includes("tdUnlimited"));
});

test("the caller turns a parser error into a clean rejection instead of an uncaught throw", () => {
  assert.match(connectSrc, /try \{ r = typedRows\(d\) \} catch\(e\) \{ return bad\(-32602, "Invalid typed data"\) \}/);
});


test("typedParse rejects arrays and invalid domain chain IDs before rendering", () => {
  const sb = env();
  assert.throws(() => sb.typedParse({ types: { P: [] }, primaryType: "P", message: [], domain: { chainId: 1 } }));
  assert.throws(() => sb.typedParse({ types: { P: [] }, primaryType: "P", message: {}, domain: { chainId: "1oops" } }));
});
