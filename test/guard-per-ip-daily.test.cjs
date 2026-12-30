// One IP cannot use the whole day's API budget. Run: node --test test/guard-per-ip-daily.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const guard = require("../lib/guard.js");

function fakeReq(ip) { return { headers: { "x-forwarded-for": ip } }; }
function fakeRes() { return { statusCode: 200, setHeader() {}, end(body) { this.body = body } }; }

test("one IP is stopped at its share of the day, while others still get through", async () => {
  const name = "t-perip-" + Math.random().toString(36).slice(2);
  const opts = { perIp: 100000, windowSec: 600, daily: 1000 }; // share = 100
  let allowed = 0, res;
  for (let i = 0; i < 100; i++) { res = fakeRes(); if (await guard.check(fakeReq("10.0.0.1"), res, name, opts)) allowed++; }
  assert.equal(allowed, 100);
  res = fakeRes();
  assert.equal(await guard.check(fakeReq("10.0.0.1"), res, name, opts), false);
  assert.equal(res.statusCode, 429);
  res = fakeRes();
  assert.equal(await guard.check(fakeReq("10.0.0.2"), res, name, opts), true, "another IP is not blocked");
});

test("the share is at least 50 for a small budget", async () => {
  const name = "t-min-" + Math.random().toString(36).slice(2);
  const opts = { perIp: 100000, windowSec: 600, daily: 100 };
  let allowed = 0;
  for (let i = 0; i < 60; i++) { if (await guard.check(fakeReq("10.1.0.1"), fakeRes(), name, opts)) allowed++; }
  assert.equal(allowed, 50);
});

test("an explicit perIpDaily is used as given", async () => {
  const name = "t-explicit-" + Math.random().toString(36).slice(2);
  const opts = { perIp: 100000, windowSec: 600, daily: 1000, perIpDaily: 3 };
  let allowed = 0;
  for (let i = 0; i < 5; i++) { if (await guard.check(fakeReq("10.2.0.1"), fakeRes(), name, opts)) allowed++; }
  assert.equal(allowed, 3);
});

test("with no daily budget, nothing changes", async () => {
  const name = "t-none-" + Math.random().toString(36).slice(2);
  const opts = { perIp: 100000, windowSec: 600, daily: 0 };
  let allowed = 0;
  for (let i = 0; i < 200; i++) { if (await guard.check(fakeReq("10.3.0.1"), fakeRes(), name, opts)) allowed++; }
  assert.equal(allowed, 200);
});
