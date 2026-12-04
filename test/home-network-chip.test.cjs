#!/usr/bin/env node
"use strict";
/* The home card's network chip shows only the chain icon and the status dot; the full name goes in aria-label/title. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const src = fs.readFileSync("app/js/26-v8-trust.js", "utf8");
const fn = src.match(/function nhChip\(\)\{[^\n]*\}/)[0];
const ctx = {
  S: { nh: "ok", net: "bsc" },
  N: () => ({ name: "BNB Smart Chain" }),
  t: (k) => ({ nhOk: "Network OK", nhSlow: "Slow", nhTry: "Connecting...", nhDown: "Offline" })[k],
  esc: (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
  chainIcon: (v, size) => '<span class="tz-chain-ico" data-v="' + v + '" style="width:' + size + 'px">ICON</span>',
};
vm.createContext(ctx);
vm.runInContext(fn + ";this.nhChip=nhChip;", ctx);

const html = ctx.nhChip();
const visible = html.replace(/<[^>]*>/g, "");
assert.equal(visible, "ICON", "only the icon is visible text");
assert.ok(!visible.includes("BNB Smart Chain"), "no long name on the card");
assert.ok(html.includes('aria-label="BNB Smart Chain · Network OK"'), "name is kept for screen readers");
assert.ok(html.includes('class="nh ok"'), "status class kept");
assert.ok(html.includes('data-v="bsc"') && html.includes("width:22px"), "icon for the selected chain, 22px");

ctx.S.nh = "";
assert.equal(ctx.nhChip(), "", "no chip when there is no status yet");
console.log("home network chip tests: ok");
