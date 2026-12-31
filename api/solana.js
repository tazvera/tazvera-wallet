/* Tazvera wallet · api/solana.js · MIT License
   Vercel serverless function: a small, read-only proxy to the Solana JSON-RPC.
   Allowed: balance, latest blockhash, sending an already-signed transaction (base64), and its signature status.
   The signing happens in the browser (solana-build); this server never sees a key.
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
  sendTransaction: { params: 1 },    // [base64 signed transaction]
  getSignatureStatuses: { params: 1 }, // [[signature]]
  getTokenAccountsByOwner: { params: 1 }, // [owner]: all classic SPL and Token-2022 accounts of that owner
  getSignaturesForAddress: { params: 1 }, // [address]: the latest signatures (history), at most 10
  getTransaction: { params: 1 },    // [signature]: one parsed transaction, for the history
  getMintInfo: { params: 1 },       // [mint]: decimals of one SPL or Token-2022 mint (answers only {decimals})
};
/* the classic SPL Token program: every token account of an owner is listed under it */
const SPL_TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const SPL_PROGRAMS = [SPL_TOKEN_PROGRAM, TOKEN_2022_PROGRAM];
/* a signed Solana transaction is at most 1232 bytes: 1644 base64 characters */
const TX_B64 = /^[A-Za-z0-9+\/]{20,1644}={0,2}$/;
/* base58 transaction signature: 64 bytes, 87 to 88 characters (allow a little more) */
const SIG = /^[1-9A-HJ-NP-Za-km-z]{80,90}$/;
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
  /* tells the caller (and anyone checking in the browser) which network this answer is from */
  res.setHeader("X-Solana-Net", net);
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
  } else if (body.method === "sendTransaction") {
    if (typeof params[0] !== "string" || !TX_B64.test(params[0])) { res.status(400).json({ error: "bad_transaction" }); return; }
    rpcParams = [params[0], { encoding: "base64", preflightCommitment: "confirmed", maxRetries: 3 }];
  } else if (body.method === "getTokenAccountsByOwner") {
    if (typeof params[0] !== "string" || !ADDR.test(params[0])) { res.status(400).json({ error: "bad_address" }); return; }
    /* every SPL token account of this owner, in one call; the page picks the token it needs by mint */
    rpcParams = [params[0], { programId: SPL_TOKEN_PROGRAM }, { encoding: "jsonParsed", commitment: "confirmed" }];
  } else if (body.method === "getSignaturesForAddress") {
    if (typeof params[0] !== "string" || !ADDR.test(params[0])) { res.status(400).json({ error: "bad_address" }); return; }
    rpcParams = [params[0], { limit: 10, commitment: "confirmed" }];
  } else if (body.method === "getTransaction") {
    if (typeof params[0] !== "string" || !SIG.test(params[0])) { res.status(400).json({ error: "bad_signature" }); return; }
    rpcParams = [params[0], { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" }];
  } else if (body.method === "getSignatureStatuses") {
    const list = params[0];
    if (!Array.isArray(list) || list.length !== 1 || typeof list[0] !== "string" || !SIG.test(list[0])) { res.status(400).json({ error: "bad_signature" }); return; }
    rpcParams = [list, { searchTransactionHistory: false }];
  } else if (body.method === "getMintInfo") {
    if (typeof params[0] !== "string" || !ADDR.test(params[0])) { res.status(400).json({ error: "bad_address" }); return; }
    rpcParams = [params[0], { encoding: "jsonParsed", commitment: "confirmed" }];
  }

  try {
    /* One upstream call. A non-2xx answer is reported as httpError, not parsed as a JSON-RPC result. */
    const rpcCall = async (method, callParams) => {
      const r = await fetch(RPC[net], {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: callParams }),
        signal: AbortSignal.timeout(8000),
      });
      if (r && r.ok === false) return { httpError: true };
      return r.json();
    };
    let j;
    if (body.method === "getTokenAccountsByOwner") {
      /* SPL_PROGRAMS[0] is the classic token program and is required. Token-2022 is best effort:
         if its call fails, the classic balances are still shown. */
      const [classic, t22] = await Promise.all(SPL_PROGRAMS.map((programId, idx) => {
        const call = rpcCall(body.method, [params[0], { programId }, { encoding: "jsonParsed", commitment: "confirmed" }]);
        return idx === 0 ? call : call.catch(() => null);
      }));
      if (!classic || classic.httpError || classic.error || !classic.result || !Array.isArray(classic.result.value)) {
        res.status(502).json({ error: "rpc_error" }); return;
      }
      const extra = t22 && !t22.httpError && !t22.error && t22.result && Array.isArray(t22.result.value) ? t22.result.value : [];
      j = { result: { context: classic.result.context, value: classic.result.value.concat(extra) } };
    } else {
      j = await rpcCall(body.method, rpcParams);
      if (!j || j.httpError) {
        /* a send may have reached the cluster before an upstream error, so its outcome is unknown */
        if (body.method === "sendTransaction") { res.status(502).json({ error: "unknown" }); return; }
        res.status(502).json({ error: "rpc_error" }); return;
      }
    }
    if (body.method === "sendTransaction" && j && j.error) { res.status(400).json({ error: "rejected", reason: String((j.error && j.error.message) || "").slice(0, 120) }); return; }
    if (!j || j.error || j.result === undefined) { res.status(502).json({ error: "rpc_error" }); return; }
    res.setHeader("Cache-Control", "no-store");
    if (body.method === "getMintInfo") {
      /* only the decimals of a mint owned by a supported token program leave the server. */
      const v = j.result && j.result.value;
      const p = v && v.data && v.data.parsed;
      const dec = p && p.type === "mint" && SPL_PROGRAMS.includes(v.owner) && p.info ? p.info.decimals : null;
      if (!Number.isInteger(dec) || dec < 0 || dec > 36) { res.status(404).json({ error: "not_a_mint" }); return; }
      res.status(200).json({ result: { decimals: dec } });
      return;
    }
    res.status(200).json({ result: j.result });
  } catch (e) {
    /* a timeout after sendTransaction may still have landed: say unknown, not refused */
    if (body.method === "sendTransaction") { res.status(504).json({ error: "unknown" }); return; }
    res.status(502).json({ error: "rpc_unreachable" });
  }
};
