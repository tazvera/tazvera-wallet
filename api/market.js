/* Tazvera wallet · api/market.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
const guard = require("../lib/guard");
/* Market prices for the Explore screen: BTC, ETH, BNB, USDT in ₹ and $, with the 24h change.

   The price is a MEDIAN of several exchanges (KuCoin, MEXC, Gate), the same way api/price.js does it for
   SHM, so one exchange having a bad minute cannot move the number. The 24h change is the AVERAGE of the
   changes those exchanges report, again like api/price.js. CoinGecko is kept only as a fallback for a coin
   that none of the exchanges answered for (USDT is the usual one), so no row ever loses its price.

   Why this file exists at all: the app used to call CoinGecko straight from the phone. That sent every
   user's IP to CoinGecko and hit their per-IP free limit — in India hundreds of users can share one
   carrier IP, and the Explore screen then showed "—" for every coin. Now the calls happen here, once per
   five minutes, shared by everybody.

   The response shape must stay flat per coin, with a 24h change for BOTH currencies, because the app reads
   mk.bitcoin[currency] and mk.bitcoin[currency + "_24h_change"]. */

const COINS = [
  { id: "bitcoin", ku: "BTC-USDT", mx: "BTCUSDT", gate: "BTC_USDT" },
  { id: "ethereum", ku: "ETH-USDT", mx: "ETHUSDT", gate: "ETH_USDT" },
  { id: "binancecoin", ku: "BNB-USDT", mx: "BNBUSDT", gate: "BNB_USDT" },
  { id: "tether", ku: "USDT-USDC", mx: "USDTUSDC", gate: "USDT_USDC" },
  /* Coins with no exchange pair confirmed here are CoinGecko-only: the exchange calls skip them and
     shape() uses the CoinGecko price. Add ku/mx/gate only after the pair is checked on the exchange. */
  { id: "polygon-ecosystem-token" },
  { id: "avalanche-2" },
  { id: "crypto-com-chain" },
  { id: "xdai" },
  { id: "celo" },
  { id: "mantle" },
  { id: "usd-coin" },
  { id: "pancakeswap-token" },
  { id: "polkadot" },
  { id: "ripple" },
  { id: "solana" },
  { id: "tron" },
  { id: "hyperliquid" },
  { id: "zcash" },
  { id: "leo-token" },
  { id: "dogecoin" },
  { id: "chainlink" },
  { id: "monero" },
  { id: "ethena-usde" },
  { id: "cardano" },
  { id: "dai" },
  { id: "stellar" },
  { id: "near" },
  { id: "sui" },
  { id: "bitcoin-cash" },
  { id: "hedera-hashgraph" },
  { id: "ethereum-classic" },
  { id: "xdce-crowd-sale" },
  { id: "hedera-hashgraph" },
  { id: "ethereum-classic" },
  { id: "memecore" },
  { id: "memecore" },
];
/* CoinMarketCap symbol for each coin. A coin CMC does not list (or does not answer for) keeps the old path. */
const CMC_SYM = { bitcoin: "BTC", ethereum: "ETH", binancecoin: "BNB", tether: "USDT", "polygon-ecosystem-token": "POL",
  "avalanche-2": "AVAX", "crypto-com-chain": "CRO", celo: "CELO", mantle: "MNT", "usd-coin": "USDC", ripple: "XRP",
  solana: "SOL", tron: "TRX", hyperliquid: "HYPE", zcash: "ZEC", "leo-token": "LEO", dogecoin: "DOGE", chainlink: "LINK",
  monero: "XMR", "ethena-usde": "USDe", cardano: "ADA", dai: "DAI", stellar: "XLM", near: "NEAR", "bitcoin-cash": "BCH",
  "pancakeswap-token": "CAKE", polkadot: "DOT" };
const CG_URL = "https://api.coingecko.com/api/v3/simple/price?ids=" + COINS.map(c => c.id).join(",") + "&vs_currencies=inr,usd&include_24hr_change=true";

async function getJson(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(6000), headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error("http " + r.status);
  return r.json();
}
/* +null is 0 and +"" is 0, which would quietly turn a missing price into a zero price.
   Only a real finite number is accepted. */
function num(v) {
  if (v === null || v === undefined || v === "" || typeof v === "boolean") return null;
  const n = +v;
  return Number.isFinite(n) ? n : null;
}

/* median of the prices that arrived; null when nothing arrived */
function median(list) {
  const v = list.map(num).filter(x => x !== null && x > 0).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
/* average of the 24h changes that arrived, ignoring obvious garbage; null when nothing arrived */
function avg(list) {
  const v = list.map(num).filter(x => x !== null && Number.isFinite(x) && Math.abs(x) < 1000);
  if (!v.length) return null;
  return Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 100) / 100;
}

/* ---- one call per exchange, all in parallel; a failed exchange just contributes nothing ---- */
async function fromKucoin() {
  const out = {};
  try {
    const j = await getJson("https://api.kucoin.com/api/v1/market/allTickers");
    for (const t of (j && j.data && j.data.ticker) || []) {
      for (const c of COINS) if (c.ku && t.symbol === c.ku) out[c.id] = { usd: num(t.last), chg: num(t.changeRate) === null ? null : num(t.changeRate) * 100 };
    }
  } catch (e) { /* ignore */ }
  return out;
}
async function fromMexc() {
  const out = {};
  try {
    const q = encodeURIComponent(JSON.stringify(COINS.filter(c => c.mx).map(c => c.mx)));
    const j = await getJson("https://api.mexc.com/api/v3/ticker/24hr?symbols=" + q);
    for (const t of Array.isArray(j) ? j : []) {
      const c = COINS.find(x => x.mx === t.symbol);
      if (c) out[c.id] = { usd: num(t.lastPrice), chg: num(t.priceChangePercent) };
    }
  } catch (e) { /* ignore */ }
  return out;
}
async function fromGate() {
  const out = {};
  await Promise.all(COINS.filter(c => c.gate).map(async c => {
    try {
      const j = await getJson("https://api.gateio.ws/api/v4/spot/tickers?currency_pair=" + c.gate);
      const t = Array.isArray(j) ? j[0] : null;
      if (t) out[c.id] = { usd: num(t.last), chg: num(t.change_percentage) };
    } catch (e) { /* ignore */ }
  }));
  return out;
}
let cmcCache = { t: 0, v: null, ttl: 0 };
let cmcNoKeyLogged = false;
const cmcBad = {}; /* symbol -> time until which it is not asked again (CoinMarketCap said 400 for it) */
const CMC_BAD_MS = 24 * 3600 * 1000;
/* The request shapes to try. The first that CoinMarketCap answers with 200 is kept for every later request. */
const CMC_VARIANTS = [
  { enc: true, conv: "INR,USD" }, { enc: false, conv: "INR,USD" },
  { enc: true, conv: "USD" }, { enc: false, conv: "USD" },
];
let cmcVar = null;      /* the shape that works, once one has */
let cmcProbeAt = 0;     /* when the shapes were last tried; they are not tried again for 6 hours */
const CMC_PROBE_MS = 6 * 3600 * 1000;
/* Logs go to the Vercel function log, searchable as "[market-cmc]". The key itself is never printed. */
function cmcLog(msg) { console.log("[market-cmc] " + msg); }
function cmcUrl(syms, v) {
  return "https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=" + (v.enc ? encodeURIComponent(syms.join(",")) : syms.join(",")) + "&convert=" + v.conv;
}
/* one request; never throws for an HTTP error. body is CMC's own answer, cut short, so the log shows the real reason. */
async function cmcRaw(key, url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(6000), headers: { Accept: "application/json", "X-CMC_PRO_API_KEY": key } });
  let j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  const st = (j && j.status) || {};
  const msg = st.error_message ? String(st.error_message) : "";
  let body = "";
  try { body = JSON.stringify(j || {}).slice(0, 400); } catch (e) { body = ""; }
  return { ok: r.ok, status: r.status, msg: msg, body: body, data: (j && j.data) || {} };
}
async function cmcCall(key, syms) {
  const v = cmcVar || CMC_VARIANTS[0];
  const res = await cmcRaw(key, cmcUrl(syms, v));
  if (!res.ok) cmcLog("HTTP " + res.status + " for [" + syms.join(",") + "] (" + (v.enc ? "encoded" : "raw") + ", convert=" + v.conv + "): " + res.body);
  return res;
}
/* Tries the request shapes once (every 6 hours at most) and records the first one that works. */
async function cmcProbe(key, syms) {
  if (cmcVar || Date.now() - cmcProbeAt < CMC_PROBE_MS) return null;
  cmcProbeAt = Date.now();
  for (const v of CMC_VARIANTS) {
    const res = await cmcRaw(key, cmcUrl(syms, v));
    cmcLog("probe " + (v.enc ? "encoded" : "raw") + ", convert=" + v.conv + " for [" + syms.join(",") + "]: HTTP " + res.status + (res.ok ? " OK" : " " + res.body));
    if (res.ok) { cmcVar = v; cmcLog("shape kept: " + (v.enc ? "encoded" : "raw") + ", convert=" + v.conv); return res.data; }
    if (res.status === 401 || res.status === 403) return null;
  }
  const one = await cmcRaw(key, cmcUrl(["BTC"], CMC_VARIANTS[2]));
  cmcLog("probe single BTC, convert=USD: HTTP " + one.status + (one.ok ? " OK" : " " + one.body));
  return null;
}
/* CoinMarketCap quotes, in USD and INR, with the 24h change. Needs the CMC_API_KEY environment variable on the server.
   Symbols go in small groups; a group that fails is checked one symbol at a time, and a symbol CMC rejects (400) is
   skipped for 24 hours. No key, or any error: returns what it has, and the handler falls back to the exchanges and CoinGecko. */
async function fromCmc() {
  /* trim(): a space or a newline pasted with the key makes CMC reject it, so it is removed here */
  const key = String(process.env.CMC_API_KEY || "").trim();
  if (!key) {
    if (!cmcNoKeyLogged) { cmcNoKeyLogged = true; cmcLog("key missing: CMC_API_KEY is empty or not set on this server"); }
    return {};
  }
  if (cmcCache.v && Date.now() - cmcCache.t < cmcCache.ttl) return cmcCache.v;
  cmcLog("key present (length " + key.length + "), calling CoinMarketCap");
  const out = {};
  const data = {};
  let stop = false;
  try {
    const want = Object.values(CMC_SYM).filter(sym => !(cmcBad[sym] > Date.now()));
    const groups = [];
    for (let i = 0; i < want.length; i += 5) groups.push(want.slice(i, i + 5));
    const probed = await cmcProbe(key, groups[0] || ["BTC"]);
    if (probed) Object.assign(data, probed);
    for (const g of groups) {
      if (stop) break;
      if (probed && g === groups[0]) continue;
      const res = await cmcCall(key, g);
      if (res.ok) { Object.assign(data, res.data); cmcLog("ok group [" + g.join(",") + "]"); continue; }
      if (res.status === 401 || res.status === 403) {
        cmcLog("KEY REJECTED by CoinMarketCap: HTTP " + res.status + (res.msg ? " - " + res.msg : "") + ". Check the value of CMC_API_KEY and the plan.");
        throw new Error("http " + res.status);
      }
      if (res.status === 429) { cmcLog("rate limit: HTTP 429" + (res.msg ? " - " + res.msg : "") + ". Stopping for now."); stop = true; break; }
      cmcLog("group [" + g.join(",") + "] HTTP " + res.status + (res.msg ? " - " + res.msg : "") + ". Checking one symbol at a time.");
      for (const sym of g) {
        if (stop) break;
        const one = await cmcCall(key, [sym]);
        if (one.ok) { Object.assign(data, one.data); cmcLog("ok symbol " + sym); }
        else if (one.status === 400) { cmcBad[sym] = Date.now() + CMC_BAD_MS; cmcLog("symbol " + sym + " not accepted: HTTP 400" + (one.msg ? " - " + one.msg : "") + ". Skipped for 24 hours."); }
        else if (one.status === 429) { cmcLog("rate limit: HTTP 429 on symbol " + sym + ". Stopping for now."); stop = true; }
        else { cmcLog("symbol " + sym + " HTTP " + one.status + (one.msg ? " - " + one.msg : "")); }
      }
    }
    const missing = [];
    for (const id of Object.keys(CMC_SYM)) {
      let e = data[CMC_SYM[id]];
      /* one symbol can name several coins; the best-ranked active one is the coin we mean */
      if (Array.isArray(e)) e = e.filter(x => x && x.is_active !== 0).sort((a, b) => (a.cmc_rank || 1e9) - (b.cmc_rank || 1e9))[0];
      if (!e || !e.quote) { missing.push(CMC_SYM[id]); continue; }
      const u = e.quote.USD || {}, i = e.quote.INR || {};
      out[id] = { usd: num(u.price), usdChg: num(u.percent_change_24h), inr: num(i.price) };
    }
    cmcLog("result: " + Object.keys(out).length + " coins from CoinMarketCap; not from CoinMarketCap: " + (missing.join(", ") || "none"));
    cmcCache = { t: Date.now(), v: out, ttl: stop ? 60000 : 300000 };
  } catch (e) {
    cmcLog("failed: " + (e && e.message ? e.message : String(e)) + ". Trying again in 1 minute.");
    cmcCache = { t: Date.now(), v: {}, ttl: 60000 };
  }
  return out;
}
let fx = { v: null, t: 0 };
async function usdInr() {
  if (fx.v && Date.now() - fx.t < 3600000) return fx.v;
  try { const j = await getJson("https://open.er-api.com/v6/latest/USD"); const v = num(j && j.rates && j.rates.INR); if (v > 0) fx = { v: v, t: Date.now() }; } catch (e) { /* keep the old rate */ }
  return fx.v;
}
async function fromCoinGecko() {
  try { return (await getJson(CG_URL)) || {}; } catch (e) { return {}; }
}

/* build the answer: CoinMarketCap first, then the exchange median, then CoinGecko only where neither answered */
function shape(sources, cg, rate, cmc) {
  const out = {};
  for (const c of COINS) {
    const got = sources.map(s => s[c.id]).filter(Boolean);
    const cgRow = cg && cg[c.id];
    const cm = cmc && cmc[c.id];
    const cmUsd = cm ? num(cm.usd) : null;
    const exUsd = median(got.map(x => x.usd));
    const usd = cmUsd !== null && cmUsd > 0 ? cmUsd
      : exUsd !== null ? exUsd
      : (cgRow ? num(cgRow.usd) : null);
    if (usd === null) continue;
    const ex = avg(got.map(x => x.chg));
    const cgUsd = cgRow ? num(cgRow.usd_24h_change) : null;
    const cgInr = cgRow ? num(cgRow.inr_24h_change) : null;
    const cmChg = cm ? num(cm.usdChg) : null;
    const chg = cmChg !== null ? cmChg : ex;
    const cmInr = cm ? num(cm.inr) : null;
    const inr = cmInr !== null && cmInr > 0 ? cmInr : rate ? Math.round(usd * rate * 100) / 100 : (cgRow ? num(cgRow.inr) : null);
    /* where the price came from: "cmc", "exchange" or "coingecko" (a check, the screen does not use it) */
    const source = cmUsd !== null && cmUsd > 0 ? "cmc" : exUsd !== null ? "exchange" : "coingecko";
    out[c.id] = {
      inr: inr,
      usd: usd,
      source: source,
      /* CMC and the exchanges report their change against the dollar, so it is the honest figure for both
         currencies; CoinGecko's own per-currency figure is used only where neither answered */
      inr_24h_change: chg !== null ? chg : (cgInr !== null ? cgInr : cgUsd),
      usd_24h_change: chg !== null ? chg : (cgUsd !== null ? cgUsd : cgInr),
    };
  }
  return out;
}

module.exports = async function handler(req, res) {
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "market", { perIp: 60, windowSec: 600, daily: Number(process.env.MARKET_DAILY_MAX) || 20000 }))) return;
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=900");
  /* ?src=alt: the second price source, the same exchanges and CoinGecko without CoinMarketCap (used when the first one fails) */
  const alt = String((req.query && req.query.src) || "") === "alt";
  const [ku, mx, ga, cg, rate, cmc] = await Promise.all([fromKucoin(), fromMexc(), fromGate(), fromCoinGecko(), usdInr(), alt ? Promise.resolve({}) : fromCmc()]);
  const out = shape([ku, mx, ga], cg, rate, cmc);
  if (!Object.keys(out).length) { res.status(502).json({ error: "no_data" }); return; }
  res.status(200).json(out);
};

module.exports._shape = shape;   /* for tests */
module.exports._median = median;
module.exports._avg = avg;
module.exports._fromCmc = fromCmc;   /* for tests */
