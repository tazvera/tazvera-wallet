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
  assert.match(panel, /tzInfoRowHTML\("Fee",PancakeRouter\.info\(\)\.fee/);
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
