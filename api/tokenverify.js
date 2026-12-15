/* Tazvera wallet · api/tokenverify.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
const guard = require("../lib/guard");

/* Green tick rule, decided by the server and never by a hand-written list.

   A token is verified only when ALL of these hold:
   1. CoinGecko has a coin with this exact contract address on this exact chain. CoinGecko lists every
      chain a token lives on (USDT on Ethereum AND Solana, for example), which CoinMarketCap does not.
   2. CoinMarketCap has a live quote for the SAME coin (looked up by its CoinGecko id as the slug), with
      the same symbol, a price above 0 and a 24h volume above 0.
   Anything else is "unverified" (no tick). Results are cached for 6 hours so the API credits last.
   The keys stay in the server environment (CMC_API_KEY) and are never sent to the phone or logged. */

const CMC = "https://pro-api.coinmarketcap.com";
const CG = "https://api.coingecko.com/api/v3";
const TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map();

/* our chain name -> CoinGecko asset platform id (used in the contract lookup and in the coin's platforms map) */
const CG_PLATFORM = { ethereum: "ethereum", bsc: "binance-smart-chain", solana: "solana", tron: "tron", arbitrum: "arbitrum-one" };

function sameAddress(chain, a, b) {
  const x = String(a || "").trim(), y = String(b || "").trim();
  if (!x || !y) return false;
  return chain === "solana" || chain === "tron" ? x === y : x.toLowerCase() === y.toLowerCase();
}

/* returns { status, data }: status is the HTTP code, or 0 when the request itself failed (network, timeout, bad JSON) */
async function getJson(fetchImpl, url, headers) {
  let r;
  try { r = await fetchImpl(url, { signal: AbortSignal.timeout(6000), headers: Object.assign({ Accept: "application/json" }, headers || {}) }); }
  catch (e) { return { status: 0, data: null }; }
  let j = null;
  try { j = await r.json(); } catch (e) { return { status: 0, data: null }; }
  return { status: r.status, data: r.ok ? j : null };
}

/* pure: decide from the CoinGecko coin (cg) and the CoinMarketCap quote record (q). Exported for tests. */
function decide(chain, address, cg, q) {
  const r = decideCore(chain, address, cg, q);
  const cap = Number(q && q.quote && q.quote.USD && q.quote.USD.market_cap);
  r.marketCap = cap > 0 ? cap : null;
  return r;
}
function decideCore(chain, address, cg, q) {
  const key = CG_PLATFORM[chain];
  if (!key) return { verified: false, reason: "chain_not_supported" };
  const addrOk = !!(cg && cg.platforms && sameAddress(chain, cg.platforms[key], address));
  if (!addrOk) return { verified: false, reason: "address_not_listed" };
  const sym = (s) => String(s || "").toUpperCase();
  if (!q || sym(q.symbol) !== sym(cg.symbol)) return { verified: false, reason: "no_quote" };
  const usd = q.quote && q.quote.USD ? q.quote.USD : {};
  if (!(Number(usd.price) > 0)) return { verified: false, reason: "no_price" };
  if (!(Number(usd.volume_24h) > 0)) return { verified: false, reason: "no_volume" };
  return { verified: true, reason: "ok" };
}

/* Asks CoinGecko (who has the address) and CoinMarketCap (price and volume), then decides.
   fetchImpl is injected so the tests can run with no network and no keys. */
async function verifyToken(chain, address, cmcKey, fetchImpl, now) {
  const f = fetchImpl || fetch;
  const t = now || Date.now();
  const ck = chain + ":" + String(address).toLowerCase();
  const hit = cache.get(ck);
  if (hit && t - hit.at < TTL_MS) return hit.res;
  if (!cmcKey) return { verified: false, reason: "no_key" };
  const platform = CG_PLATFORM[chain];
  if (!platform) return { verified: false, reason: "chain_not_supported" };

  const cgKey = String(process.env.COINGECKO_API_KEY || "").trim();
  const cgRes = await getJson(f, CG + "/coins/" + platform + "/contract/" + encodeURIComponent(address), cgKey ? { "x-cg-demo-api-key": cgKey } : null);
  /* a failed request is not an answer: return "upstream" and do NOT cache it, so the next try asks again */
  if (cgRes.status !== 404 && cgRes.status !== 200) return { verified: false, reason: "upstream" };
  const cg = cgRes.status === 200 && cgRes.data && cgRes.data.id ? cgRes.data : null;
  let q = null;
  if (cg) {
    const qr = await getJson(f, CMC + "/v1/cryptocurrency/quotes/latest?slug=" + encodeURIComponent(cg.id) + "&convert=USD", { "X-CMC_PRO_API_KEY": cmcKey });
    if (qr.status !== 200) return { verified: false, reason: "upstream" };
    const data = qr.data && qr.data.data ? qr.data.data : null;
    q = data ? Object.values(data)[0] || null : null;
  }
  const res = decide(chain, address, cg, q);
  cache.set(ck, { at: t, res: res });
  return res;
}

module.exports = async function handler(req, res) {
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "tokenverify", { perIp: 120, windowSec: 600, daily: Number(process.env.TOKENVERIFY_DAILY_MAX) || 5000 }))) return;
  const chain = String((req.query && req.query.chain) || "").toLowerCase();
  const address = String((req.query && req.query.address) || "").trim();
  if (!CG_PLATFORM[chain] || !/^[A-Za-z0-9]{20,64}$/.test(address)) { res.status(400).json({ error: "bad_input" }); return; }
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, max-age=600");
  try {
    const out = await verifyToken(chain, address, String(process.env.CMC_API_KEY || "").trim());
    res.status(200).json(out);
  } catch (e) {
    res.status(502).json({ verified: false, reason: "upstream" });
  }
};

module.exports._decide = decide;
module.exports._verifyToken = verifyToken;
module.exports._clear = function () { cache.clear(); };
