/* Tazvera wallet · api/tron.js · MIT License
   Vercel serverless function: a read-only proxy to the Tron data service (TronGrid).
   Actions (POST JSON, the default is "balance"):
     balance   the TRX balance of one address, in sun (1 TRX = 1,000,000 sun). Read only.
   The server signs and broadcasts nothing. The Tron address is checked before it is used in a URL. */
const guard = require("../lib/guard");

const BASE = process.env.TRON_DATA_URL || "https://api.trongrid.io";
/* mainnet base58: starts with T, 34 characters, no 0, O, I or l */
const TRON_ADDR = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;

function validAddr(a) { return typeof a === "string" && TRON_ADDR.test(a); }

module.exports = async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "method_not_allowed" }); return; }
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "tron", { perIp: 120, windowSec: 600, daily: Number(process.env.TRON_DAILY_MAX) || 20000 }))) return;

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== "object") { res.status(400).json({ error: "bad_request" }); return; }
  const action = body.action === undefined ? "balance" : body.action;

  if (action === "balance") {
    const addr = body.address;
    if (!validAddr(addr)) { res.status(400).json({ error: "bad_address" }); return; }
    const headers = { accept: "application/json" };
    if (process.env.TRONGRID_API_KEY) headers["TRON-PRO-API-KEY"] = process.env.TRONGRID_API_KEY;
    let data;
    try {
      const r = await fetch(BASE + "/v1/accounts/" + addr, { headers, signal: AbortSignal.timeout(8000) });
      if (!r.ok) { res.status(502).json({ error: "upstream" }); return; }
      data = await r.json();
    } catch (e) { res.status(502).json({ error: "upstream" }); return; }
    /* an address with no account on chain has no data: its balance is 0 */
    const list = data && Array.isArray(data.data) ? data.data : null;
    if (!list) { res.status(502).json({ error: "upstream" }); return; }
    const sun = list.length === 0 ? 0 : Number((list[0] && list[0].balance) || 0);
    if (!Number.isSafeInteger(sun) || sun < 0) { res.status(502).json({ error: "upstream" }); return; }
    res.status(200).json({ sun: String(sun) });
    return;
  }

  res.status(400).json({ error: "bad_action" });
};
