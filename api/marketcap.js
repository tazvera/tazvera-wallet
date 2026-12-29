/* Tazvera wallet · api/marketcap.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
const guard = require("../lib/guard");

/* Market cap in USD of the main coin of each network, from CoinMarketCap, used to order the network list.
   GET /api/marketcap?symbols=ETH,BNB,SOL  ->  { "ETH": 123, "BNB": 456, ... }  (a symbol with no answer is left out).
   Cached for 1 hour in the server's memory. The CMC key stays on the server. */

const CMC = "https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest";
const TTL_MS = 60 * 60 * 1000;
const cache = new Map();
const tokenCache = new Map();
const TOKEN_CG = "https://api.coingecko.com/api/v3/simple/token_price/";
const PLATFORM = { "0x38": "binance-smart-chain", "0x1": "ethereum", "0xa4b1": "arbitrum-one" };

/* pure: turns CMC's quotes answer into { SYMBOL: marketCap }. Exported for tests. */
function parseCaps(data) {
  const out = {};
  if (!data) return out;
  for (const rec of Object.values(data)) {
    const list = Array.isArray(rec) ? rec : [rec];
    for (const q of list) {
      const sym = String((q && q.symbol) || "").toUpperCase();
      const cap = Number(q && q.quote && q.quote.USD && q.quote.USD.market_cap);
      if (/^[A-Z0-9]{1,12}$/.test(sym) && Number.isFinite(cap) && cap > 0 && out[sym] === undefined) out[sym] = cap;
    }
  }
  return out;
}

async function capsFor(symbols, key, fetchImpl, now) {
  const t = now || Date.now();
  const out = {};
  const need = [];
  for (const s of symbols) {
    const hit = cache.get(s);
    if (hit && t - hit.at < TTL_MS) { if (hit.cap) out[s] = hit.cap; }
    else need.push(s);
  }
  if (!need.length || !key) return out;
  const f = fetchImpl || fetch;
  let data = null;
  try {
    const r = await f(CMC + "?symbol=" + encodeURIComponent(need.join(",")) + "&convert=USD", { signal: AbortSignal.timeout(6000), headers: { Accept: "application/json", "X-CMC_PRO_API_KEY": key } });
    if (!r.ok) return out;
    const j = await r.json();
    data = j && j.data ? j.data : null;
  } catch (e) { return out; }
  const caps = parseCaps(data);
  for (const s of need) {
    if (caps[s]) { out[s] = caps[s]; cache.set(s, { at: t, cap: caps[s] }); }
    else cache.set(s, { at: t, cap: null });
  }
  return out;
}

/* token market caps (CoinGecko, free) */


/* Market cap in USD of token contracts, from CoinGecko's free public API (no key), used to order the Manage tokens list.
   GET /api/tokencap?chain=0x38&addresses=0xabc...,0xdef...  ->  { "0xabc...": 123456, ... }
   A token with no answer is left out. Up to 100 addresses per call. Cached for 1 hour in the server's memory. */



/* pure: turns CoinGecko's answer into { address: marketCap }. Exported for tests. */
function parseTokenCaps(data) {
  const out = {};
  if (!data || typeof data !== "object") return out;
  for (const addr of Object.keys(data)) {
    const cap = Number(data[addr] && data[addr].usd_market_cap);
    if (/^0x[0-9a-f]{40}$/.test(addr) && Number.isFinite(cap) && cap > 0) out[addr] = cap;
  }
  return out;
}

async function tokenCapsFor(platform, addrs, fetchImpl, now) {
  const t = now || Date.now();
  const out = {};
  const need = [];
  for (const a of addrs) {
    const hit = tokenCache.get(platform + ":" + a);
    if (hit && t - hit.at < TTL_MS) { if (hit.cap) out[a] = hit.cap; }
    else need.push(a);
  }
  if (!need.length) return out;
  const f = fetchImpl || fetch;
  let data = null;
  try {
    const r = await f(TOKEN_CG + platform + "?contract_addresses=" + encodeURIComponent(need.join(",")) + "&vs_currencies=usd&include_market_cap=true", { signal: AbortSignal.timeout(6000), headers: { Accept: "application/json" } });
    if (!r.ok) return out;
    data = await r.json();
  } catch (e) { return out; }
  const caps = parseTokenCaps(data);
  for (const a of need) {
    if (caps[a]) { out[a] = caps[a]; tokenCache.set(platform + ":" + a, { at: t, cap: caps[a] }); }
    else tokenCache.set(platform + ":" + a, { at: t, cap: null });
  }
  return out;
}

module.exports = async function handler(req, res) {
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "marketcap", { perIp: 120, windowSec: 600, daily: Number(process.env.MARKETCAP_DAILY_MAX) || 5000 }))) return;
  /* ?chain=0x38&addresses=... : market caps of token contracts (free CoinGecko), used to order Manage tokens */
  if (req.query && req.query.chain !== undefined) {
    const platform = PLATFORM[String(req.query.chain)];
    const addrs = String(req.query.addresses || "").split(",").map(x => x.trim().toLowerCase()).filter(x => /^0x[0-9a-f]{40}$/.test(x)).slice(0, 100);
    if (!platform || !addrs.length) { res.status(400).json({ error: "bad_input" }); return; }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
    try { res.status(200).json(await tokenCapsFor(platform, addrs)); } catch (e) { res.status(502).json({}); }
    return;
  }
  const list = String((req.query && req.query.symbols) || "").split(",").map(x => x.trim().toUpperCase()).filter(x => /^[A-Z0-9]{1,12}$/.test(x)).slice(0, 30);
  if (!list.length) { res.status(400).json({ error: "bad_input" }); return; }
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
  try {
    res.status(200).json(await capsFor(list, String(process.env.CMC_API_KEY || "").trim()));
  } catch (e) {
    res.status(502).json({});
  }
};

module.exports._parseCaps = parseCaps;
module.exports._parseTokenCaps = parseTokenCaps;
module.exports._tokenCapsFor = tokenCapsFor;
module.exports._capsFor = capsFor;
module.exports._clear = function () { cache.clear(); tokenCache.clear(); };
