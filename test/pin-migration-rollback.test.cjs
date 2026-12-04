"use strict";
/* H38: every PIN change keeps the active keystore from before CPW.imp() and passes it to pinRelockAll,
   so a failed migration rolls the active wallet back. The missing-active check is inside the rollback too. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const mig = read("app/js/features/pin-change-wallets.js");

test("the missing-active check is inside the try, so it rolls back", () => {
  const tryAt = mig.indexOf(" try{");
  const check = mig.indexOf('if(!act||!cur)throw');
  assert.ok(tryAt > 0 && check > tryAt, "active check must be inside try");
});

test("each caller saves the old keystore before CPW.imp and passes it on", () => {
  for (const [file, re] of [
    ["app/js/features/strong-lock.js", /var prevKs=raw\("cp3_inapp_keystore",""\);await CPW\.imp\(ph,np\);[^]*?pinRelockAll\((oldSecret|oldPass),(np|p),prevKs\)/g],
    ["app/js/20-faucet-security.js", /var prevKs=raw\("cp3_inapp_keystore",""\);await CPW\.imp\(ph,p1\);[^]*?pinRelockAll\(old,p1,prevKs\)/],
  ]) {
    const s = read(file);
    assert.ok(re.test(s), file + " must keep prevKs before CPW.imp and pass it");
  }
});
