/* Tazvera wallet · api/solana.js · MIT License
   Vercel serverless function: a small, read-only proxy to the Solana JSON-RPC.
   Step 2 allows only the balance and the latest blockhash. sendTransaction is NOT here yet (step 3).
   Mainnet is the default. Devnet is for our own tests only: it is answered only when the server setting
   SOLANA_DEVNET=1 is set, so no user build can reach it. */
const guard = require("../lib/guard");

const RPC = {
  mainnet: process.env.SOLANA_MAINNET_RPC || "https://api.mainnet-beta.solana.com",
  devnet: "https://api.devnet.solana.com",
};
const ALLOWED = {
  getBalance: { params: 1 },        // [address]
  getLatestBlockhash: { params: 0 }, // []
};
/* base58 Solana public key: 32 to 44 characters, no 0, O, I or l */
const ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "method_not_allowed" }); return; }
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "solana", { perIp: 120, windowSec: 600, daily: Number(process.env.SOLANA_DAILY_MAX) || 20000 }))) return;

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== "object") { res.status(400).json({ error: "bad_request" }); return; }

  const net = body.net === "devnet" ? "devnet" : "mainnet";
  if (net === "devnet" && process.env.SOLANA_DEVNET !== "1") { res.status(404).json({ error: "not_available" }); return; }

  const rule = ALLOWED[body.method];
  if (!rule) { res.status(400).json({ error: "method_not_allowed" }); return; }
  const params = Array.isArray(body.params) ? body.params : [];
  if (params.length !== rule.params) { res.status(400).json({ error: "bad_params" }); return; }

  let rpcParams = [];
  if (body.method === "getBalance") {
    if (typeof params[0] !== "string" || !ADDR.test(params[0])) { res.status(400).json({ error: "bad_address" }); return; }
    rpcParams = [params[0], { commitment: "confirmed" }];
  } else if (body.method === "getLatestBlockhash") {
    rpcParams = [{ commitment: "confirmed" }];
  }

  try {
    const r = await fetch(RPC[net], {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: body.method, params: rpcParams }),
      signal: AbortSignal.timeout(8000),
    });
    const j = await r.json();
    if (!j || j.error || j.result === undefined) { res.status(502).json({ error: "rpc_error" }); return; }
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ result: j.result });
  } catch (e) {
    res.status(502).json({ error: "rpc_unreachable" });
  }
};
