/* Tazvera wallet · api/bitcoin.js · MIT License
   Vercel serverless function: a read-only proxy to the Bitcoin data service (blockstream.info).
   Allowed: the confirmed and unconfirmed balance of one address, in satoshi. Nothing is signed or sent here.
   The bitcoin address is checked before it is used in the URL, so the server only calls blockstream with a real address. */
const guard = require("../lib/guard");

const BASE = process.env.BITCOIN_DATA_URL || "https://blockstream.info/api";
/* mainnet bech32 (native segwit, bc1q / bc1p) and base58 (legacy 1..., P2SH 3...) */
const BECH32 = /^bc1[02-9ac-hj-np-z]{11,87}$/;
const BASE58 = /^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/;

function sumStats(s) {
  const f = Number((s && s.funded_txo_sum) || 0), p = Number((s && s.spent_txo_sum) || 0);
  return f - p;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "method_not_allowed" }); return; }
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "bitcoin", { perIp: 120, windowSec: 600, daily: Number(process.env.BITCOIN_DAILY_MAX) || 20000 }))) return;

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== "object") { res.status(400).json({ error: "bad_request" }); return; }
  const addr = body.address;
  if (typeof addr !== "string" || !(BECH32.test(addr) || BASE58.test(addr))) {
    res.status(400).json({ error: "bad_address" }); return;
  }

  let data;
  try {
    const r = await fetch(BASE + "/address/" + addr, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    if (r.status === 404) { res.status(404).json({ error: "not_found" }); return; }
    if (!r.ok) { res.status(502).json({ error: "upstream" }); return; }
    data = await r.json();
  } catch (e) {
    res.status(502).json({ error: "upstream" }); return;
  }
  const sats = sumStats(data.chain_stats) + sumStats(data.mempool_stats);
  if (!Number.isFinite(sats) || sats < 0) { res.status(502).json({ error: "upstream" }); return; }
  res.status(200).json({ sats: String(sats) });
};
module.exports.BECH32 = BECH32;
module.exports.BASE58 = BASE58;
