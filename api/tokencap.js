/* Tazvera wallet · api/tokencap.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
const guard = require("../lib/guard");

/* Market cap in USD of token contracts, from CoinGecko's free public API (no key), used to order the Manage tokens list.
   GET /api/tokencap?chain=0x38&addresses=0xabc...,0xdef...  ->  { "0xabc...": 123456, ... }
   A token with no answer is left out. Up to 100 addresses per call. Cached for 1 hour in the server's memory. */

const CG = "https://api.coingecko.com/api/v3/simple/token_price/";
const TTL_MS = 60 * 60 * 1000;
const PLATFORM = { "0x38": "binance-smart-chain", "0x1": "ethereum", "0xa4b1": "arbitrum-one" };
const cache = new Map();

/* pure: turns CoinGecko's answer into { address: marketCap }. Exported for tests. */
function parseCaps(data) {
  const out = {};
  if (!data || typeof data !== "object") return out;
  for (const addr of Object.keys(data)) {
    const cap = Number(data[addr] && data[addr].usd_market_cap);
    if (/^0x[0-9a-f]{40}$/.test(addr) && Number.isFinite(cap) && cap > 0) out[addr] = cap;
  }
  return out;
}

async function capsFor(platform, addrs, fetchImpl, now) {
  const t = now || Date.now();
  const out = {};
  const need = [];
  for (const a of addrs) {
    const hit = cache.get(platform + ":" + a);
    if (hit && t - hit.at < TTL_MS) { if (hit.cap) out[a] = hit.cap; }
    else need.push(a);
  }
  if (!need.length) return out;
  const f = fetchImpl || fetch;
  let data = null;
  try {
    const r = await f(CG + platform + "?contract_addresses=" + encodeURIComponent(need.join(",")) + "&vs_currencies=usd&include_market_cap=true", { signal: AbortSignal.timeout(6000), headers: { Accept: "application/json" } });
    if (!r.ok) return out;
    data = await r.json();
  } catch (e) { return out; }
  const caps = parseCaps(data);
  for (const a of need) {
    if (caps[a]) { out[a] = caps[a]; cache.set(platform + ":" + a, { at: t, cap: caps[a] }); }
    else cache.set(platform + ":" + a, { at: t, cap: null });
  }
  return out;
}

module.exports = async function handler(req, res) {
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "tokencap", { perIp: 120, windowSec: 600, daily: Number(process.env.TOKENCAP_DAILY_MAX) || 5000 }))) return;
  const platform = PLATFORM[String((req.query && req.query.chain) || "")];
  if (!platform) { res.status(400).json({ error: "bad_input" }); return; }
  const addrs = String((req.query && req.query.addresses) || "").split(",").map(x => x.trim().toLowerCase()).filter(x => /^0x[0-9a-f]{40}$/.test(x)).slice(0, 100);
  if (!addrs.length) { res.status(400).json({ error: "bad_input" }); return; }
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
  try {
    res.status(200).json(await capsFor(platform, addrs));
  } catch (e) {
    res.status(502).json({});
  }
};

module.exports._parseCaps = parseCaps;
module.exports._capsFor = capsFor;
module.exports._clear = function () { cache.clear(); };
