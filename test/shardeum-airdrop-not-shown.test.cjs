/* An airdropped token (sent to the user's address by someone else) is not shown: the wallet only reads
   the known lists and the tokens the user added. It never scans the chain for transfers. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const core = fs.readFileSync(path.join(root, "app/js/02-core.js"), "utf8");

test("customs() builds its list only from the lists and the user's customTokens", () => {
  const line = /^function customs\(\).*$/m.exec(core)[0];
  assert.match(line, /ls\("customTokens",\[\]\)/);
  assert.match(line, /EXTRA_TOKEN_LIST\[n\.chainId\]/);
  assert.match(line, /EXTRA_UNVERIFIED_LIST\[n\.chainId\]/);
  assert.doesNotMatch(line, /Transfer|getLogs|eth_getLogs|blockscout|api\//i);
});

test("the app never queries transfers or the explorer for the user's address", () => {
  const all = ["app/js/02-core.js", "app/js/features/currency.js", "app/js/26-v8-trust.js", "app/tokens/add-token.js"]
    .map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
  assert.doesNotMatch(all, /eth_getLogs/);
  assert.doesNotMatch(all, /0xddf252ad/); // Transfer(address,address,uint256) topic
});
