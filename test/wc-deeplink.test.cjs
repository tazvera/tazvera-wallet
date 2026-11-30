/* Tazvera wallet · wc: deep link and pairing while locked.
   Run with: node --test test/wc-deeplink.test.cjs
   Runs the real link check and pairing functions from connect.js with stubs, and checks the Android wiring. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const connect = read("app/walletconnect/connect.js");
const manifest = read("android/app/src/main/AndroidManifest.xml");
const main = read("android/app/src/main/java/app/tazvera/shell/MainActivity.java");

const GOOD = "wc:4f1c2a9b7d3e@2?relay-protocol=irn&symKey=0123456789abcdef";
const start = connect.indexOf("function wcLinkOk(");
const end = connect.indexOf("/* https://app.tazvera.com/wc?uri=");

function load(cfg){
  const calls = { toast: [], askPin: 0, unlock: [], pair: [] };
  let pinCb = null;
  const ctx = vm.createContext({
    t: (k) => k, toast: (m) => calls.toast.push(m), wcOn: () => true,
    CPW: { unlocked: () => cfg.unlocked, has: () => true, unlock: async (pin) => { calls.unlock.push(pin); if(cfg.unlockFails) throw new Error("bad") } },
    askPin: (title, sub, cb) => { calls.askPin++; pinCb = cb },
    closeSheet: () => {}, wcPair: (u) => { calls.pair.push(u); return true }, pinBad: "pinBad",
    setTimeout, console
  });
  vm.runInContext(connect.slice(start, end), ctx);
  return { ctx, calls, enterPin: (pin) => pinCb(pin, (msg) => calls.toast.push(msg)) };
}

test("the link check takes a real pairing URI and refuses anything else", () => {
  const { ctx } = load({ unlocked: true });
  assert.strictEqual(ctx.wcLinkOk(GOOD), true);
  assert.strictEqual(ctx.wcLinkOk("https://evil.example/wc:abc"), false);
  assert.strictEqual(ctx.wcLinkOk("wc:abc@2?relay-protocol=irn"), false, "no symKey");
  assert.strictEqual(ctx.wcLinkOk("wc:abc@2?symKey=00"), false, "no relay");
  assert.strictEqual(ctx.wcLinkOk("wc:" + "a".repeat(2100) + "@2?relay-protocol=irn&symKey=00"), false, "too long");
  assert.strictEqual(ctx.wcLinkOk(""), false);
});

test("a bad link is refused before the PIN is asked", () => {
  const h = load({ unlocked: false });
  assert.strictEqual(h.ctx.wcOpenLink("javascript:alert(1)"), false);
  assert.strictEqual(h.calls.askPin, 0);
  assert.strictEqual(h.calls.pair.length, 0);
});

test("locked: the PIN is asked, the wallet unlocks, and only then the same link is paired", async () => {
  const h = load({ unlocked: false });
  assert.strictEqual(h.ctx.wcOpenLink(GOOD), true);
  assert.strictEqual(h.calls.askPin, 1, "the PIN is asked");
  assert.strictEqual(h.calls.pair.length, 0, "nothing is paired before the PIN");
  h.enterPin("123456");
  await new Promise((r) => setTimeout(r, 0));
  assert.strictEqual(JSON.stringify(h.calls.unlock), JSON.stringify(["123456"]));
  assert.strictEqual(JSON.stringify(h.calls.pair), JSON.stringify([GOOD]));
});

test("a wrong PIN does not pair", async () => {
  const h = load({ unlocked: false, unlockFails: true });
  h.ctx.wcOpenLink(GOOD);
  h.enterPin("000000");
  await new Promise((r) => setTimeout(r, 0));
  assert.strictEqual(h.calls.pair.length, 0);
});

test("unlocked: the link pairs at once, with no PIN", () => {
  const h = load({ unlocked: true });
  h.ctx.wcOpenLink(GOOD);
  assert.strictEqual(h.calls.askPin, 0);
  assert.strictEqual(JSON.stringify(h.calls.pair), JSON.stringify([GOOD]));
});

test("the old 20-second wait for unlock is gone", () => {
  assert.ok(!/tries > 240/.test(connect), "no polling for unlock");
});

test("the manifest takes wc: links with VIEW, and the activity is singleTask so a new link reaches it", () => {
  assert.match(manifest, /android:launchMode="singleTask"/);
  assert.match(manifest, /android\.intent\.action\.VIEW/);
  assert.match(manifest, /android\.intent\.category\.BROWSABLE/);
  assert.match(manifest, /<data android:scheme="wc" \/>/);
});

test("the shell checks the scheme and the length, hands the link over quoted, and keeps it until taken", () => {
  assert.match(main, /if \(!"wc"\.equalsIgnoreCase\(data\.getScheme\(\)\)\) return;/);
  assert.match(main, /uri\.length\(\) > MAX_WC_LINK/);
  assert.match(main, /JSONObject\.quote\(uri\)/);
  assert.match(main, /if \("true"\.equals\(result\) && uri\.equals\(pendingWcUri\)\) pendingWcUri = null;/);
  assert.match(main, /void onNewIntent\(/);
});

test("eth_sign is never added: no 'eth_sign' method name anywhere in the wallet or the shell", () => {
  const files = ["app/walletconnect/connect.js", "app/walletconnect/bridge.js", "app/walletconnect/typed.js", "android/app/src/main/assets/provider.js", "wallet.js", "app/js/10-send.js"];
  for (const f of files) assert.ok(!read(f).includes('"eth_sign"'), f + " must not offer eth_sign");
  assert.ok(!main.includes('"eth_sign"'), "MainActivity must not offer eth_sign");
});
