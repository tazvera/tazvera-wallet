"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(root, "app/browser/dapps/dapps.js"), "utf8");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "app/browser/dapps/catalog.json"), "utf8"));

test("network slots: live and planned lists are defined once and do not overlap", () => {
  assert.match(src, /var DAPP_NETWORKS_LIVE=\{/);
  assert.match(src, /var DAPP_NETWORKS_PLANNED=\[/);
  const live = Object.keys(JSON.parse(src.match(/var DAPP_NETWORKS_LIVE=(\{[^}]*\})/)[1].replace(/(\w+):/g, '"$1":')));
  const planned = JSON.parse(src.match(/var DAPP_NETWORKS_PLANNED=(\[[^\]]*\])/)[1].replace(/"/g, '"'));
  for (const n of planned) assert.ok(!live.includes(n), n + " is both live and planned");
});

test("network slots: the loader uses the live list, not a second hard-coded list", () => {
  assert.match(src, /var allowed=DAPP_NETWORKS_LIVE;/);
  assert.equal((src.match(/var allowed=\{/g) || []).length, 0);
});

test("network slots: every catalogue dApp uses only live networks", () => {
  const live = ["bsc", "ethereum", "shardeum", "polygon", "arbitrum", "base", "optimism", "avalanche", "robinhood"];
  for (const item of catalog.items) {
    for (const n of item.networks) assert.ok(live.includes(n), item.id + " uses " + n);
  }
});
