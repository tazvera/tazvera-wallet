#!/usr/bin/env node
"use strict";
/* Node status sheet: endpoint list, hex parsing, colour rule, and that the BNB endpoints are allowed by the CSP. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const src = fs.readFileSync("app/js/features/node-status.js", "utf8");
const net = fs.readFileSync("app/browser/networks/networks.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");

// the pure helpers, run on their own
const pure = src.slice(0, src.indexOf("function nodeSheet"));
const ctx = { URL, RPCB: { "https://bsc-rpc.publicnode.com": ["https://bsc-dataseed.binance.org", "https://binance.llamarpc.com"] } };
vm.createContext(ctx);
vm.runInContext(pure.replace(/Object\.assign[\s\S]*$/, "") + "\n;this.nodeList=nodeList;this.nodeHex=nodeHex;this.nodeClass=nodeClass;this.nodeHost=nodeHost;", ctx);

const bsc = { rpc: "https://bsc-rpc.publicnode.com", alt: ["https://bsc-rpc.publicnode.com", "https://bsc-dataseed.binance.org"] };
const list = ctx.nodeList(bsc);
assert.deepEqual([...list], ["https://bsc-rpc.publicnode.com", "https://bsc-dataseed.binance.org", "https://binance.llamarpc.com"], "main, alternates and fallbacks, no repeats");
assert.deepEqual([...ctx.nodeList(null)], []);

assert.equal(ctx.nodeHex("0x8a1f"), 35359);
assert.equal(ctx.nodeHex("nope"), null);
assert.equal(ctx.nodeHex(undefined), null);

assert.equal(ctx.nodeClass(300, true), "ok");
assert.equal(ctx.nodeClass(3000, true), "slow");
assert.equal(ctx.nodeClass(100, false), "down");

assert.equal(ctx.nodeHost("https://bsc-rpc.publicnode.com/x"), "bsc-rpc.publicnode.com");

// read only: the sheet must not store or choose anything
assert.ok(!/localStorage|lss\(|raw\(|S\.net\s*=|setChain/.test(src), "node status must not store or switch a network");

// the entry point is in the network picker, and the sheet is loaded and precached
assert.ok(net.includes('data-nodes="1"'), "network picker has the node status row");
assert.ok(html.includes("app/js/features/node-status.js"), "script is loaded");
assert.ok(sw.includes('"/app/js/features/node-status.js"'), "script is precached");

// the endpoints of BNB must be allowed by the page's connect-src, or every dot would show red
const csp = (html.match(/connect-src([^;]*);/) || [])[1] || "";
for (const u of list) assert.ok(csp.includes(new URL(u).origin), "CSP must allow " + u);
console.log("node-status tests: ok");
