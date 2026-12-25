/* A dApp may be marked domainVerified only with a recorded review: a date, and a source URL on its own domain.
   The flag is still set by a person; this test stops it from being set without evidence. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const catalog = require("../app/browser/dapps/catalog.json");

function host(u) { try { return new URL(u).hostname.toLowerCase(); } catch (e) { return ""; } }

test("every domainVerified dApp has a review date and a source on its domain", () => {
  for (const x of catalog.items) {
    if (x.domainVerified !== true) continue;
    const v = x.verification || {};
    assert.ok(v.checkedAt && /^\d{4}-\d{2}-\d{2}$/.test(v.checkedAt), x.id + ": checkedAt missing");
    assert.ok(Array.isArray(v.sourceUrls) && v.sourceUrls.length > 0, x.id + ": sourceUrls missing");
    const d = String(x.domain).toLowerCase();
    const ok = v.sourceUrls.some((u) => { const h = host(u); return h === d || h.endsWith("." + d); });
    assert.ok(ok, x.id + ": no source URL is on the domain " + d);
  }
});

test("a dApp with no recorded review is not marked verified", () => {
  for (const x of catalog.items) {
    if (!x.verification || !x.verification.checkedAt) assert.notEqual(x.domainVerified, true, x.id);
  }
});
