/* Tazvera wallet · api/tokenverify.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
const guard = require("../lib/guard");

/* Green tick rule, decided by the server from CoinMarketCap and never by a hand-written list.

   A token is verified only when ALL of these hold:
   1. CoinMarketCap knows a token with this exact contract address on this exact chain
      (the info record lists the address under the platform of the chain).
   2. CoinMarketCap has a live quote for it with a price above 0 and a 24h volume above 0.
   Anything else is "unverified" (no tick). Results are cached for 6 hours so the CMC credits last.
   The CMC key stays in the server environment (CMC_API_KEY) and is never sent to the phone or logged. */

const CMC = "https://pro-api.coinmarketcap.com";
const TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map();

/* CMC platform name for each of our chains. Checked against the real key on first deploy (see the PR notes). */
const PLATFORM = { ethereum: "Ethereum", bsc: "BNB", solana: "Solana", tron: "Tron", arbitrum: "Arbitrum" };

function sameAddress(chain, a, b) {
  const x = String(a || "").trim(), y = String(b || "").trim();
  if (!x || !y) return false;
  return chain === "solana" || chain === "tron" ? x === y : x.toLowerCase() === y.toLowerCase();
}

async function getJson(fetchImpl, url, key) {
  const r = await fetchImpl(url, { signal: AbortSignal.timeout(6000), headers: { Accept: "application/json", "X-CMC_PRO_API_KEY": key } });
  let j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  return { ok: r.ok, status: r.status, data: (j && j.data) || null };
}

/* pure: given the CMC info record and the quote record, decide. Exported for tests. */
function decide(chain, address, info, quote) {
  const want = PLATFORM[chain];
  if (!want) return { verified: false, reason: "chain_not_supported" };
  const list = info && Array.isArray(info.contract_address) ? info.contract_address : [];
  const hit = list.some(function (c) {
    const pn = c && c.platform && c.platform.name;
    return pn === want && sameAddress(chain, c.contract_address, address);
  });
  if (!hit) return { verified: false, reason: "address_not_listed" };
  const price = Number(quote && quote.quote && quote.quote.USD && quote.quote.USD.price);
  const vol = Number(quote && quote.quote && quote.quote.USD && quote.quote.USD.volume_24h);
  if (!(price > 0)) return { verified: false, reason: "no_price" };
  if (!(vol > 0)) return { verified: false, reason: "no_volume" };
  return { verified: true, reason: "ok" };
}

/* Asks CMC, then decides. fetchImpl is injected so the tests can run with no network and no key. */
async function verifyToken(chain, address, key, fetchImpl, now) {
  const f = fetchImpl || fetch;
  const t = now || Date.now();
  const ck = chain + ":" + String(address).toLowerCase();
  const hit = cache.get(ck);
  if (hit && t - hit.at < TTL_MS) return hit.res;
  if (!key) return { verified: false, reason: "no_key" };
  const info = await getJson(f, CMC + "/v2/cryptocurrency/info?address=" + encodeURIComponent(address), key);
  if (!info.ok || !info.data) return { verified: false, reason: "not_found" };
  const rec = Object.values(info.data)[0] || null;
  let quote = null;
  if (rec && rec.id) {
    const q = await getJson(f, CMC + "/v2/cryptocurrency/quotes/latest?id=" + encodeURIComponent(rec.id) + "&convert=USD", key);
    quote = q.ok && q.data ? Object.values(q.data)[0] : null;
  }
  const res = decide(chain, address, rec, quote);
  cache.set(ck, { at: t, res: res });
  return res;
}

module.exports = async function handler(req, res) {
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "tokenverify", { perIp: 120, windowSec: 600, daily: Number(process.env.TOKENVERIFY_DAILY_MAX) || 5000 }))) return;
  const chain = String((req.query && req.query.chain) || "").toLowerCase();
  const address = String((req.query && req.query.address) || "").trim();
  if (!PLATFORM[chain] || !/^[A-Za-z0-9]{20,64}$/.test(address)) { res.status(400).json({ error: "bad_input" }); return; }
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
