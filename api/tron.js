/* Tazvera wallet · api/tron.js · MIT License
   Vercel serverless function: a read-only proxy to the Tron data service (TronGrid).
   Actions (POST JSON, the default is "balance"):
     balance     the TRX balance of one address, in sun (1 TRX = 1,000,000 sun)
     tokeninfo   the symbol, name and decimals of one TRC-20 contract, read from the chain
     tokenbalance the raw balance of one TRC-20 contract for one address
   Nothing is signed or broadcast here. Addresses are checked (base58 with checksum) before they are used.
   A token that cannot be read from the chain returns "unreadable": the app does not add it. */
const crypto = require("crypto");
const guard = require("../lib/guard");

const BASE = process.env.TRON_DATA_URL || "https://api.trongrid.io";
/* a public address used only as the "owner" of read-only calls (it holds nothing and signs nothing) */
const CALL_OWNER = "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb";
const TRON_ADDR = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
const ALPH = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/* base58 with the Tron checksum: returns the 20 address bytes as hex, or null */
function tronBody(addr) {
  if (typeof addr !== "string" || !TRON_ADDR.test(addr)) return null;
  let n = 0n;
  for (const c of addr) n = n * 58n + BigInt(ALPH.indexOf(c));
  let hex = n.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  const raw = Buffer.from(hex, "hex");
  if (raw.length !== 25 || raw[0] !== 0x41) return null;
  const payload = raw.subarray(0, 21);
  const sum = crypto.createHash("sha256").update(crypto.createHash("sha256").update(payload).digest()).digest().subarray(0, 4);
  if (!sum.equals(raw.subarray(21))) return null;
  return raw.subarray(1, 21).toString("hex");
}
function validAddr(a) { return tronBody(a) !== null; }
/* the most a transfer may burn for energy and bandwidth, in sun (50 TRX) */
const TRANSFER_FEE_LIMIT_SUN = 50000000;
/* the node sends its refusal reason as hex text */
function decodeReason(m) {
  if (typeof m !== "string") return "";
  if (!/^(?:[0-9a-fA-F]{2})+$/.test(m)) return m.slice(0, 200);
  return Buffer.from(m, "hex").toString("utf8").slice(0, 200);
}
function addrParam(a) { return "0".repeat(24) + tronBody(a); }

/* one read-only contract call; null when the chain says no or the answer is missing */
async function callConst(upstream, contract, selector, parameter) {
  const r = await upstream(BASE + "/wallet/triggerconstantcontract", {
    method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ owner_address: CALL_OWNER, contract_address: contract, function_selector: selector, parameter: parameter || "", visible: true }),
  });
  if (!r.ok) throw new Error("upstream");
  const j = await r.json();
  if (!j || !j.result || j.result.result !== true || !Array.isArray(j.constant_result) || typeof j.constant_result[0] !== "string") return null;
  return j.constant_result[0];
}
function decodeUint(hex) {
  if (typeof hex !== "string" || !/^[0-9a-fA-F]{1,64}$/.test(hex)) return null;
  return BigInt("0x" + hex);
}
/* an ABI string: offset, length, bytes */
function decodeString(hex) {
  if (typeof hex !== "string" || hex.length < 128 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const off = Number(BigInt("0x" + hex.slice(0, 64)));
  if (!Number.isSafeInteger(off) || off < 0 || off * 2 + 64 > hex.length) return null;
  const len = Number(BigInt("0x" + hex.slice(off * 2, off * 2 + 64)));
  if (!Number.isSafeInteger(len) || len < 0 || len > 200) return null;
  const data = hex.slice(off * 2 + 64, off * 2 + 64 + len * 2);
  if (data.length !== len * 2) return null;
  return Buffer.from(data, "hex").toString("utf8");
}
const SYMBOL = /^[A-Za-z0-9][A-Za-z0-9 .+\-$]{0,19}$/;
const NAME = /^[\x20-\x7e]{1,60}$/;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "method_not_allowed" }); return; }
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "tron", { perIp: 120, windowSec: 600, daily: Number(process.env.TRON_DAILY_MAX) || 20000 }))) return;

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== "object") { res.status(400).json({ error: "bad_request" }); return; }
  const action = body.action === undefined ? "balance" : body.action;

  const upstream = async (url, init) => {
    const headers = Object.assign({ accept: "application/json" }, (init && init.headers) || {});
    if (process.env.TRONGRID_API_KEY) headers["TRON-PRO-API-KEY"] = process.env.TRONGRID_API_KEY;
    return fetch(url, Object.assign({}, init || {}, { headers, signal: AbortSignal.timeout(8000) }));
  };

  if (action === "balance") {
    const addr = body.address;
    if (!validAddr(addr)) { res.status(400).json({ error: "bad_address" }); return; }
    let data;
    try {
      const r = await upstream(BASE + "/v1/accounts/" + addr);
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

  if (action === "tokeninfo") {
    const c = body.contract;
    if (!validAddr(c)) { res.status(400).json({ error: "bad_address" }); return; }
    try {
      const sym = decodeString(await callConst(upstream, c, "symbol()", ""));
      const name = decodeString(await callConst(upstream, c, "name()", ""));
      const dec = decodeUint(await callConst(upstream, c, "decimals()", ""));
      if (!sym || !SYMBOL.test(sym) || !name || !NAME.test(name) || dec === null || dec > 36n) { res.status(422).json({ error: "unreadable" }); return; }
      res.status(200).json({ symbol: sym, name, decimals: Number(dec) });
    } catch (e) { res.status(502).json({ error: "upstream" }); }
    return;
  }

  if (action === "tokenbalance") {
    const addr = body.address, c = body.contract;
    if (!validAddr(addr) || !validAddr(c)) { res.status(400).json({ error: "bad_address" }); return; }
    try {
      const raw = decodeUint(await callConst(upstream, c, "balanceOf(address)", addrParam(addr)));
      if (raw === null) { res.status(422).json({ error: "unreadable" }); return; }
      res.status(200).json({ raw: raw.toString() });
    } catch (e) { res.status(502).json({ error: "upstream" }); }
    return;
  }

  /* builds an unsigned TRC-20 transfer; the wallet checks it and signs it on the phone. Nothing is broadcast here. */
  if (action === "tokenbuild") {
    const from = body.from, c = body.contract, to = body.to, amount = body.amount;
    if (!validAddr(from) || !validAddr(c) || !validAddr(to)) { res.status(400).json({ error: "bad_address" }); return; }
    if (typeof amount !== "string" || !/^[1-9][0-9]{0,38}$/.test(amount)) { res.status(400).json({ error: "bad_amount" }); return; }
    const amtHex = BigInt(amount).toString(16).padStart(64, "0");
    try {
      const r = await upstream(BASE + "/wallet/triggersmartcontract", {
        method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ owner_address: from, contract_address: c, function_selector: "transfer(address,uint256)", parameter: addrParam(to) + amtHex, fee_limit: TRANSFER_FEE_LIMIT_SUN, call_value: 0, visible: true }),
      });
      if (!r.ok) { res.status(502).json({ error: "upstream" }); return; }
      const j = await r.json();
      if (!j || !j.result || j.result.result !== true || !j.transaction || typeof j.transaction.txID !== "string") {
        res.status(422).json({ error: "rejected", reason: decodeReason(j && j.result && j.result.message) }); return;
      }
      res.status(200).json({ transaction: j.transaction, energyUsed: Number(j.energy_used || 0) });
    } catch (e) { res.status(502).json({ error: "upstream" }); }
    return;
  }

  /* builds an unsigned native TRX transfer (amount in sun). The wallet checks it and signs it on the phone. Nothing is broadcast here. */
  if (action === "nativebuild") {
    const from = body.from, to = body.to, amount = body.amount;
    if (!validAddr(from) || !validAddr(to)) { res.status(400).json({ error: "bad_address" }); return; }
    if (typeof amount !== "string" || !/^[1-9][0-9]{0,17}$/.test(amount) || BigInt(amount) > BigInt(Number.MAX_SAFE_INTEGER)) { res.status(400).json({ error: "bad_amount" }); return; }
    try {
      const r = await upstream(BASE + "/wallet/createtransaction", {
        method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ owner_address: from, to_address: to, amount: Number(amount), visible: true }),
      });
      const j = await r.json().catch(() => null);
      if (!j) { res.status(502).json({ error: "upstream" }); return; }
      if (!j.txID || typeof j.raw_data_hex !== "string") { res.status(422).json({ error: "rejected", reason: String(j.Error || "").slice(0, 200) }); return; }
      res.status(200).json({ transaction: { txID: j.txID, raw_data_hex: j.raw_data_hex, raw_data: j.raw_data } });
    } catch (e) { res.status(502).json({ error: "upstream" }); }
    return;
  }

  /* broadcasts one signed transaction. The id must be the hash of its raw data, or it is refused before it is sent. */
  if (action === "broadcast") {
    const tx = body.transaction, sig = body.signature;
    if (!tx || typeof tx !== "object" || !/^[0-9a-f]{64}$/.test(tx.txID || "") || typeof tx.raw_data_hex !== "string" || !/^(?:[0-9a-f]{2}){1,10000}$/.test(tx.raw_data_hex) || !tx.raw_data || typeof tx.raw_data !== "object") { res.status(400).json({ error: "bad_transaction" }); return; }
    if (crypto.createHash("sha256").update(Buffer.from(tx.raw_data_hex, "hex")).digest("hex") !== tx.txID) { res.status(400).json({ error: "bad_transaction" }); return; }
    if (!Array.isArray(sig) || sig.length !== 1 || !/^[0-9a-f]{130}$/.test(sig[0])) { res.status(400).json({ error: "bad_signature" }); return; }
    try {
      const r = await upstream(BASE + "/wallet/broadcasttransaction", {
        method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ txID: tx.txID, raw_data: tx.raw_data, raw_data_hex: tx.raw_data_hex, signature: sig, visible: true }),
      });
      const j = await r.json().catch(() => null);
      if (!j) { res.status(502).json({ error: "upstream" }); return; }
      if (j.result === true) { res.status(200).json({ txid: tx.txID }); return; }
      res.status(400).json({ error: "rejected", reason: decodeReason(j.message) });
    } catch (e) { res.status(502).json({ error: "upstream" }); }
    return;
  }

  /* one transaction: known to the network, confirmed, and whether it failed on chain */
  if (action === "txinfo") {
    const id = body.txid;
    if (!/^[0-9a-f]{64}$/.test(id || "")) { res.status(400).json({ error: "bad_txid" }); return; }
    try {
      const r = await upstream(BASE + "/wallet/gettransactioninfobyid", {
        method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ value: id, visible: true }),
      });
      if (!r.ok) { res.status(502).json({ error: "upstream" }); return; }
      const j = await r.json();
      if (!j || typeof j !== "object") { res.status(502).json({ error: "upstream" }); return; }
      if (!j.id) { res.status(200).json({ known: false, confirmed: false, failed: false }); return; }
      const failed = !!(j.receipt && j.receipt.result && j.receipt.result !== "SUCCESS");
      res.status(200).json({ known: true, confirmed: typeof j.blockNumber === "number", failed });
    } catch (e) { res.status(502).json({ error: "upstream" }); }
    return;
  }

  if (action === "history") {
    const addr = body.address;
    if (!validAddr(addr)) { res.status(400).json({ error: "bad_address" }); return; }
    let native, tokens;
    try {
      const [a, b] = await Promise.all([
        upstream(BASE + "/v1/accounts/" + addr + "/transactions?only_confirmed=true&limit=20&visible=true"),
        upstream(BASE + "/v1/accounts/" + addr + "/transactions/trc20?limit=20&visible=true"),
      ]);
      if (!a.ok || !b.ok) { res.status(502).json({ error: "upstream" }); return; }
      native = await a.json();
      tokens = await b.json();
    } catch (e) { res.status(502).json({ error: "upstream" }); return; }
    /* only our direction and amount leave the server: no other addresses */
    const txs = [];
    (Array.isArray(native && native.data) ? native.data : []).forEach(function (t) {
      const c = t.raw_data && t.raw_data.contract && t.raw_data.contract[0];
      if (!c || c.type !== "TransferContract") return;
      const v = (c.parameter && c.parameter.value) || {};
      if (v.to_address !== addr && v.owner_address !== addr) return;
      txs.push({ txid: t.txID, kind: "trx", direction: v.to_address === addr ? "in" : "out", amount: String(v.amount || 0), symbol: "TRX", decimals: 6, time: Number(t.block_timestamp || 0) });
    });
    (Array.isArray(tokens && tokens.data) ? tokens.data : []).forEach(function (t) {
      const ti = t.token_info || {};
      txs.push({ txid: t.transaction_id, kind: "trc20", direction: t.to === addr ? "in" : "out", amount: String(t.value || 0), symbol: String(ti.symbol || ""), decimals: Number(ti.decimals) || 0, time: Number(t.block_timestamp || 0) });
    });
    txs.sort(function (x, y) { return y.time - x.time; });
    res.status(200).json({ txs: txs.filter(function (x) { return typeof x.txid === "string" && x.txid.length === 64; }).slice(0, 40) });
    return;
  }

  res.status(400).json({ error: "bad_action" });
};
module.exports.tronBody = tronBody;
module.exports.decodeString = decodeString;
module.exports.decodeUint = decodeUint;
