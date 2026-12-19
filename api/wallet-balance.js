/* Tazvera wallet · api/wallet-balance.js · MIT License
   A read-only GET for other parts of the project (the AI companion) to read a
   balance. No key, no signing, no write path of any kind.

   GET /api/wallet-balance?net=bnb&address=0x…
     → { balance, symbol, source, net, address, read_only: true }

   The RPC for each network comes from the environment (RPC_SHARDEUM, RPC_BNB,
   …). When a network has no RPC configured the answer is 503 naming the
   variable, never a guess and never a default endpoint. */

const guard = require("../lib/guard");

const NETS = {
  shardeum: { symbol: "SHM", env: "RPC_SHARDEUM", decimals: 18, address: /^0x[0-9a-fA-F]{40}$/ },
  "shardeum-testnet": { symbol: "SHM", env: "RPC_SHARDEUM_TESTNET", decimals: 18, address: /^0x[0-9a-fA-F]{40}$/ },
  bnb: { symbol: "BNB", env: "RPC_BNB", decimals: 18, address: /^0x[0-9a-fA-F]{40}$/ },
  "bnb-testnet": { symbol: "tBNB", env: "RPC_BNB_TESTNET", decimals: 18, address: /^0x[0-9a-fA-F]{40}$/ },
  sepolia: { symbol: "ETH", env: "RPC_SEPOLIA", decimals: 18, address: /^0x[0-9a-fA-F]{40}$/ },
};

/* wei → a decimal string, without floating point anywhere near money */
function toDecimal(hexWei, decimals) {
  const value = BigInt(hexWei);
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const frac = (value % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") { res.status(405).json({ error: "method_not_allowed" }); return; }
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "wallet-balance", { perIp: 120, windowSec: 600, daily: 20000 }))) return;

  const net = String(req.query.net || "shardeum");
  const address = String(req.query.address || "");
  const spec = NETS[net];

  if (!spec) { res.status(400).json({ error: "unknown_network", net }); return; }
  if (!spec.address.test(address)) { res.status(400).json({ error: "bad_address" }); return; }

  const rpc = process.env[spec.env] || "";
  if (!rpc) {
    res.status(503).json({ error: "rpc_not_configured", setting: spec.env, net });
    return;
  }

  try {
    const upstream = await fetch(rpc, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getBalance", params: [address, "latest"] }),
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      res.status(502).json({ error: "rpc_failed", status: upstream.status, net });
      return;
    }

    const body = await upstream.json();
    if (!body || typeof body.result !== "string") {
      res.status(502).json({ error: "rpc_failed", reason: "no balance in the reply", net });
      return;
    }

    res.status(200).json({
      balance: toDecimal(body.result, spec.decimals),
      symbol: spec.symbol,
      source: new URL(rpc).host,
      net,
      address,
      read_only: true,
    });
  } catch (error) {
    res.status(502).json({ error: "rpc_failed", reason: String(error && error.message || error), net });
  }
};
