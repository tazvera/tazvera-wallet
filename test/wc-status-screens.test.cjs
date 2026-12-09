#!/usr/bin/env node
"use strict";
/* dApps screen shows only connected sites (and real errors); the relay and session lines live in Settings → Diagnostics. */
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const src = fs.readFileSync("app/walletconnect/connect.js", "utf8");
const settings = fs.readFileSync("app/js/25-settings.js", "utf8");
function fnText(name) {
  const i = src.indexOf("function " + name + "(");
  assert.ok(i >= 0, name + " exists");
  let depth = 0, started = false;
  for (let j = src.indexOf("{", i); j < src.length; j++) {
    if (src[j] === "{") { depth++; started = true }
    if (src[j] === "}") { depth--; if (started && depth === 0) return src.slice(i, j + 1) }
  }
  throw new Error("unterminated " + name);
}
function run(sessions) {
  const ctx = {
    WC_KIT: { getActiveSessions: () => sessions },
    t: k => ({ wcSiteOn: "Connected" })[k] || k,
    esc: s => String(s)
  };
  vm.createContext(ctx);
  vm.runInContext(fnText("wcSiteLines"), ctx);
  return ctx.wcSiteLines();
}

// no session: nothing on the dApps screen
assert.equal(run({}), "");

// a connected site: one green line with its host, no "Relay" or "Session" words
const one = run({ a: { peer: { metadata: { url: "https://pancake.xyz/swap" } } } });
assert.equal(one, '<div class="tz-wc-status" data-state="connected" role="status">pancake.xyz · Connected</div>');
assert.ok(!/Relay|Session/.test(one));

// no URL in the metadata: the name, or a plain "dApp"
assert.match(run({ b: { peer: { metadata: { name: "Venus" } } } }), />Venus · Connected</);
assert.match(run({ c: { peer: {} } }), />dApp · Connected</);

// the dApps block is built from the lines plus a red line only on a real failure
assert.match(src, /function wcBlockInner\(\)\{[\s\S]*?WC_STATE==="failed"[\s\S]*?data-state="failed"/);
// the technical lines are rendered only by the Diagnostics block, in Settings
assert.match(src, /function wcDiagHTML\(\)[\s\S]*?id="wcStatus"[\s\S]*?id="wcSess"/);
const boot = fs.readFileSync("app/js/30-render-boot.js", "utf8");
assert.match(boot, /function aboutTap[\s\S]*?wcDiagHTML\(\)[\s\S]*?diagLogHTML\(\)/, "Diagnostics opens from About (five taps)");
assert.doesNotMatch(settings, /wcDiagHTML\(\)/, "Diagnostics is not in Settings");
// Hindi and English labels exist
assert.match(src, /wcSiteOn:"Connected",wcDiagH:"Diagnostics"/);
assert.match(src, /wcSiteOn:"कनेक्टेड",wcDiagH:"जाँच \(तकनीकी\)"/);

console.log("dApps status screens: connected sites only; diagnostics in Settings");
