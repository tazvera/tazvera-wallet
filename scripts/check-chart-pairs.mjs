#!/usr/bin/env node
/* Tazvera wallet · scripts/check-chart-pairs.mjs · MIT License
   Asks KuCoin and Gate.io which "COIN / USDT" pairs they really list and can trade.
   It guesses nothing: a coin is marked OK only when the exchange's own list has the pair.
   Run by hand or by the chart-pairs workflow (it needs internet access to the exchanges). */
const COINS = ["BTC", "ETH", "BNB", "SHM", "USDC", "XRP", "SOL", "TRX", "HYPE", "ZEC", "LEO", "DOGE",
               "LINK", "XMR", "USDe", "ADA", "DAI", "XLM", "NEAR", "BCH"];

async function getJson(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error(url + " -> HTTP " + r.status);
  return r.json();
}

const ku = await getJson("https://api.kucoin.com/api/v2/symbols");
const kuList = new Map((ku.data || []).map(s => [s.symbol, s.enableTrading === true]));

const gate = await getJson("https://api.gateio.ws/api/v4/spot/currency_pairs");
const gateList = new Map((Array.isArray(gate) ? gate : []).map(p => [p.id, p.trade_status === "tradable"]));

console.log("coin   KuCoin COIN-USDT   Gate COIN_USDT");
const rows = [];
for (const c of COINS) {
  const k = kuList.get(c + "-USDT") === true ? "OK" : "missing";
  const g = gateList.get(c + "_USDT") === true ? "OK" : "missing";
  rows.push({ coin: c, kucoin: k, gate: g });
  console.log(c.padEnd(6) + k.padEnd(18) + g);
}
const none = rows.filter(r => r.kucoin !== "OK" && r.gate !== "OK").map(r => r.coin);
const kuOnly = rows.filter(r => r.kucoin === "OK").map(r => r.coin);
console.log("\nKuCoin has: " + kuOnly.join(", "));
console.log("Neither exchange has a USDT pair: " + (none.length ? none.join(", ") : "none"));
