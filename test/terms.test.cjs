// The terms list every network in networks.js: real ones as real, test ones as test.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const NETS = vm.runInNewContext(read("app/browser/networks/networks.js") + ";NETS", { CG: {}, SHMLOGO: "", TAZVERA_SHARDEUM: undefined });
const terms = read("legal/terms.html");

test("every real-money network in networks.js is named in the terms", () => {
  for (const n of Object.values(NETS).filter((x) => !x.test)) {
    assert.ok(terms.includes(n.name), "missing real network: " + n.name);
  }
});

test("every test network is named in the terms, and called a test network", () => {
  for (const n of Object.values(NETS).filter((x) => x.test)) {
    assert.ok(terms.includes(n.name), "missing test network: " + n.name);
  }
  assert.match(terms, /Test networks: /);
});

test("the terms say the user chooses the network, and a wrong network can lose coins", () => {
  assert.match(terms, /You choose the network yourself/);
  assert.match(terms, /If you pick the wrong network, the coins may be lost/);
  assert.match(terms, /नेटवर्क आप खुद चुनते हैं/);
  assert.match(terms, /गलत नेटवर्क चुनने पर सिक्के खो सकते हैं/);
});

test("the old claim that Tazvera works only on test networks is gone", () => {
  assert.doesNotMatch(terms, /currently works on test networks/);
});
