/* Swap layout: built from the shared components, one primary action, stable ids, token-only colours. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const panel = fs.readFileSync(path.join(root, "app", "swap", "swap-panel.js"), "utf8");
const css = fs.readFileSync(path.join(root, "app", "swap", "swap.css"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("the action is the shared primary button, with the state label", () => {
  assert.match(panel, /tzButtonHTML\(btnLabel\(\),\{variant:"primary",id:"tzSwapReview"/);
  assert.match(panel, /function btnLabel\(\)/);
});

test("the card uses the shared field and info rows", () => {
  assert.match(panel, /class=\\"tz-field[ \\"]/);
  assert.match(panel, /tzInfoRowHTML\("Route"/);
  assert.match(panel, /tzInfoRowHTML\("Fee",chainInfo\(\)\.fee/);
});

test("the flip button swaps the two tokens and re-quotes", () => {
  assert.match(panel, /id=\\"tzSwapFlip\\"/);
  assert.match(panel, /var a=st\.from;st\.from=st\.to;st\.to=a;/);
});

test("the ids that the send code uses are still present", () => {
  for (const id of ["tzSwapPanel", "tzPickfrom", "tzPickto", "tzSwapAmt", "tzSwapOut", "tzSwapReview"]) {
    assert.ok(panel.includes(id), id);
  }
});

test("the swap styles use only tokens", () => {
  assert.equal(/#[0-9a-fA-F]{3,6}\b/.test(css), false);
});

test("the swap styles load and are precached", () => {
  assert.ok(index.indexOf("app/swap/swap.css") > -1);
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.ok(sw.includes("/app/swap/swap.css"));
});

test("the review sheet uses the shared sheet, rows and buttons, with the estimate wording", () => {
  assert.match(panel, /sheet\(tzSheetHTML\(\{/);
  assert.match(panel, /title:"Review swap"/);
  assert.match(panel, /Input is estimated\. You will receive at least/);
  assert.match(panel, /tzButtonHTML\("Approve "/);
  assert.match(panel, /tzButtonHTML\("Confirm swap"/);
  assert.match(panel, /"Network fee","Shown when you confirm"|Network fee","Shown when you confirm/);
});

test("balances, MAX and the deadline setting are wired", () => {
  for (const id of ["tzBalfrom", "tzBalto", "tzSwapMax", "tzDlInput", "tzSlipApply"]) {
    assert.ok(panel.includes(id), id);
  }
  assert.match(panel, /balanceOfData\(S\.addr\)/);
  assert.match(panel, /eth_getBalance/);
  assert.match(panel, /GAS_RESERVE/);
  assert.match(panel, /cp3_swap_deadline/);
});

test("the swap deadline comes from the saved setting, not a fixed number", () => {
  assert.equal(/DEADLINE_S/.test(panel), false);
  assert.match(panel, /Math\.floor\(Date\.now\(\)\/1000\)\+DL_MIN\*60/);
  assert.match(panel, /DL_MIN_MIN=1,DL_MAX_MIN=60/);
});

test("fixed places: the settings gear is inside the card header, not the page header", () => {
  const head = panel.slice(panel.indexOf('class=\\"tz-sw-head\\"'), panel.indexOf('class=\\"tz-sw-card\\"'));
  const card = panel.slice(panel.indexOf('class=\\"tz-sw-card\\"'), panel.indexOf('class=\\"tz-sw-rows\\"'));
  assert.equal(head.includes("tzSwapSettings"), false, "gear must not be in the page header");
  assert.ok(card.indexOf("tzSwapSettings") > -1 && card.indexOf("tzSwapSettings") < card.indexOf("tzSwapFlip"), "gear sits in the card header, above the From field");
});

test("fixed places: MAX sits on the From balance line, not between the amount and the token", () => {
  const from = panel.slice(panel.indexOf('<span>From</span>'), panel.indexOf('id=\\"tzSwapFlip\\"'));
  assert.ok(from.indexOf("tzSwapMax") > -1 && from.indexOf("tzSwapMax") < from.indexOf('tzSwapAmt'), "MAX is on the top line, before the amount row");
});

test("the To line messages are small, only the quoted amount is big", () => {
  assert.match(css, /\.tz-sw-out \.tz-swap-muted,\.tz-sw-out \.tz-swap-err\{[^}]*font-size:var\(--tz-fs-md\)/);
});

test("the balance line has 25 %, 50 % and MAX; MAX keeps its id", () => {
  assert.ok(panel.includes('data-pct=\\"25\\"'));
  assert.ok(panel.includes('data-pct=\\"50\\"'));
  assert.ok(panel.includes('id=\\"tzSwapMax\\" data-pct=\\"100\\"'));
});

test("part 2: the swap follows the wallet network and asks LI.FI which networks it can use", () => {
  assert.match(panel, /if\(S\.net!==netSeen\)\{netSeen=S\.net;st\.amt="";st\.out=null;/);
  assert.match(panel, /if\(!list\.some\(function\(t\)\{return t\.id===st\.from\}\)\)st\.from=NATIVE;/);
  assert.match(panel, /LiFi\.chains\(/);
  assert.match(panel, /LiFi\.supports\(lifiChains,n\.dec\)/);
  assert.match(panel, /Swap is not available on "\+name\+" yet\./);
  assert.equal(/Swap works on BNB Smart Chain and Ethereum/.test(panel), false, "the old fixed message is gone");
});

test("part 2.5: LI.FI quotes a network without a router, and nothing is sent there", () => {
  assert.match(panel, /if\(viaLifi\)return quoteLifi\(my,a,b,base\);/);
  assert.match(panel, /function canReview\(\)\{return \(!lifiMode\(\)\|\|lifiSendOn\(\)\)&&/);
  assert.match(panel, /"Swap here: coming next"/);
  assert.match(panel, /fromToken:a\.id===NATIVE\?ZERO_ADDR:a\.addr/);
  assert.match(panel, /function chainInfo\(\)/);
  assert.match(require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "app", "swap", "pancake-router.js"), "utf8"), /has:function\(id\)/);
});

test("part 3: approve and swap on LI.FI networks sit behind the swapLifiSend flag, off by default", () => {
  const flags = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "app", "js", "00-features.js"), "utf8");
  assert.match(flags, /swapLifiSend:false,/);
  assert.match(panel, /function lifiSendOn\(\)\{return tzFeatureOn\("swapLifiSend"\)\}/);
  assert.match(panel, /function canReview\(\)\{return \(!lifiMode\(\)\|\|lifiSendOn\(\)\)&&/);
  assert.match(panel, /LiFi\.checkTx\(fresh\.transactionRequest,N\(\)\.dec,S\.addr\)/);
  assert.match(panel, /if\(BigInt\(fresh\.toAmountMin\|\|"0"\)<BigInt\(old\.toAmountMin\|\|"0"\)\)/);
  assert.match(panel, /var want=chainInfo\(\)\.chainId;/);
});
