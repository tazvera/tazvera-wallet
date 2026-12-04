"use strict";
/* Settings: the PIN & fingerprint row uses the pin icon, so it no longer looks the same as the Strong lock row. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const settings = fs.readFileSync(path.join(__dirname, "..", "app/js/25-settings.js"), "utf8");
test("PIN & fingerprint rows use the pin icon", () => {
  assert.doesNotMatch(settings, /r\("lock",t\("pinFp"\)/);
  assert.match(settings, /r\("pin",t\("pinFp"\)/);
});
