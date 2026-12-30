/* Tazvera wallet · api/bitcoin.js · MIT License
   Vercel serverless function: a proxy to the Bitcoin data service (blockstream.info).
   Actions (POST JSON, the default is "balance"):
     balance   the confirmed + unconfirmed balance of one address, in satoshi (read only)
     utxo      the coins of one address, for building a transaction (read only)
     fees      the current fee rates in sat/vByte (read only)
     broadcast sends one signed transaction (hex) to the network; the server does not sign anything
     status    whether one transaction (txid) is confirmed (read only)
   The bitcoin address is checked before it is used in a URL, so the server only calls blockstream with a real address. */
const guard = require("../lib/guard");

const BASE = process.env.BITCOIN_DATA_URL || "https://blockstream.info/api";
/* mainnet bech32 (native segwit, bc1q / bc1p) and base58 (legacy 1..., P2SH 3...) */
const BECH32 = /^bc1[02-9ac-hj-np-z]{11,87}$/i;
const BASE58 = /^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/;
const TXID = /^[0-9a-f]{64}$/;

function sha256(data) { return require("node:crypto").createHash("sha256").update(data).digest(); }
function validBase58Check(address) {
  if (!BASE58.test(address)) return false;
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let n = 0n;
  for (const ch of address) {
    const digit = alphabet.indexOf(ch);
    if (digit < 0) return false;
    n = n * 58n + BigInt(digit);
  }
  let hex = n.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  let bytes = n === 0n ? Buffer.alloc(0) : Buffer.from(hex, "hex");
  let zeros = 0;
  while (address[zeros] === "1") zeros++;
  bytes = Buffer.concat([Buffer.alloc(zeros), bytes]);
  if (bytes.length !== 25) return false;
  const payload = bytes.subarray(0, 21), checksum = bytes.subarray(21);
  return (payload[0] === 0x00 || payload[0] === 0x05) && sha256(sha256(payload)).subarray(0, 4).equals(checksum);
}
function bech32Polymod(values) {
  const gen = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const value of values) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ value;
    for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk ^= gen[i];
  }
  return chk >>> 0;
}
function validBech32(address) {
  if (!BECH32.test(address) || (address !== address.toLowerCase() && address !== address.toUpperCase())) return false;
  const a = address.toLowerCase(), pos = a.lastIndexOf("1");
  if (pos !== 2 || a.slice(0, pos) !== "bc") return false;
  const alphabet = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
  const data = [];
  for (const ch of a.slice(pos + 1)) {
    const v = alphabet.indexOf(ch);
    if (v < 0) return false;
    data.push(v);
  }
  if (data.length < 7) return false;
  const hrp = [3, 3, 0, 2, 3];
  for (let i = 0; i < 2; i++) hrp[i] = "bc".charCodeAt(i) >>> 5;
  const expanded = [hrp[0], hrp[1], 0, "b".charCodeAt(0) & 31, "c".charCodeAt(0) & 31];
  const polymod = bech32Polymod(expanded.concat(data));
  const payload = data.slice(0, -6), version = payload[0];
  if (version > 16) return false;
  let acc = 0, bits = 0, decoded = [];
  for (const v of payload.slice(1)) {
    acc = (acc << 5) | v; bits += 5;
    if (bits >= 8) { bits -= 8; decoded.push((acc >>> bits) & 255); }
  }
  if (bits >= 5 || ((acc << (8 - bits)) & 255) !== 0) return false;
  if (decoded.length < 2 || decoded.length > 40) return false;
  if (version === 0 && decoded.length !== 20 && decoded.length !== 32) return false;
  return version === 0 ? polymod === 1 : polymod === 0x2bc830a3;
}
const RAW_TX = /^(?:[0-9a-fA-F]{2}){50,400000}$/; // even length, between 50 bytes and 400 KB
const MAX_MONEY = 21000000 * 100000000; // Bitcoin consensus supply limit, in satoshi

/* One side of an address (chain_stats or mempool_stats): funded minus spent.
   The mempool side is legitimately negative while a send is pending, because
   the coins it spends are already confirmed. So only the two sums are range
   checked here; the sign is checked on the total by the caller. */
function netStats(s) {
  if (!s || !Number.isSafeInteger(s.funded_txo_sum) || !Number.isSafeInteger(s.spent_txo_sum)) return null;
  if (s.funded_txo_sum < 0 || s.spent_txo_sum < 0 || s.funded_txo_sum > MAX_MONEY || s.spent_txo_sum > MAX_MONEY) return null;
  const net = s.funded_txo_sum - s.spent_txo_sum;
  return Number.isSafeInteger(net) ? net : null;
}
/* bech32 is case-insensitive, but the data service only answers to the lowercase form */
function canonAddr(a) { return typeof a === "string" && validBech32(a) ? a.toLowerCase() : a; }
function validAddr(a) { return typeof a === "string" && (validBech32(a) || validBase58Check(a)); }

module.exports = async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "method_not_allowed" }); return; }
  if (!guard.originOk(req)) { res.status(403).json({ error: "not_allowed" }); return; }
  if (!(await guard.check(req, res, "bitcoin", { perIp: 120, windowSec: 600, daily: Number(process.env.BITCOIN_DAILY_MAX) || 20000 }))) return;

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== "object") { res.status(400).json({ error: "bad_request" }); return; }
  const action = body.action === undefined ? "balance" : body.action;

  const upstream = async (url, init) => {
    const r = await fetch(url, Object.assign({ headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) }, init || {}));
    return r;
  };

  if (action === "balance") {
    const addr = canonAddr(body.address);
    if (!validAddr(addr)) { res.status(400).json({ error: "bad_address" }); return; }
    let data;
    try {
      const r = await upstream(BASE + "/address/" + addr);
      if (r.status === 404) { res.status(404).json({ error: "not_found" }); return; }
      if (!r.ok) { res.status(502).json({ error: "upstream" }); return; }
      data = await r.json();
    } catch (e) { res.status(502).json({ error: "upstream" }); return; }
    const chain = netStats(data.chain_stats), mempool = netStats(data.mempool_stats);
    const sats = chain === null || mempool === null ? null : chain + mempool;
    /* confirmed coins can never be negative; the total must be a valid amount */
    if (chain === null || chain < 0 || !Number.isSafeInteger(sats) || sats < 0 || sats > MAX_MONEY) { res.status(502).json({ error: "upstream" }); return; }
    res.status(200).json({ sats: String(sats) });
    return;
  }

  if (action === "utxo") {
    const addr = canonAddr(body.address);
    if (!validAddr(addr)) { res.status(400).json({ error: "bad_address" }); return; }
    let list;
    try {
      const r = await upstream(BASE + "/address/" + addr + "/utxo");
      if (r.status === 404) { res.status(404).json({ error: "not_found" }); return; }
      if (!r.ok) { res.status(502).json({ error: "upstream" }); return; }
      list = await r.json();
    } catch (e) { res.status(502).json({ error: "upstream" }); return; }
    if (!Array.isArray(list)) { res.status(502).json({ error: "upstream" }); return; }
    const seen = new Set();
    const utxos = list.slice(0, 200).filter(u => {
      if (!u || !TXID.test(u.txid) || !Number.isSafeInteger(u.vout) || u.vout < 0 || !Number.isSafeInteger(u.value) || u.value <= 0 || u.value > MAX_MONEY) return false;
      /* an unknown confirmation state is refused, not treated as confirmed */
      if (!u.status || typeof u.status.confirmed !== "boolean") return false;
      const outpoint = u.txid + ":" + u.vout;
      if (seen.has(outpoint)) return false;
      seen.add(outpoint);
      return true;
    }).map(u => ({ txid: u.txid, vout: u.vout, value: u.value, confirmed: u.status.confirmed }));
    res.status(200).json({ utxos });
    return;
  }

  if (action === "fees") {
    let f;
    try {
      const r = await upstream(BASE + "/fee-estimates");
      if (!r.ok) { res.status(502).json({ error: "upstream" }); return; }
      f = await r.json();
    } catch (e) { res.status(502).json({ error: "upstream" }); return; }
    const rate = (blocks) => {
      const v = Number(f && f[String(blocks)]);
      return Number.isFinite(v) && v > 0 ? Math.max(1, Math.ceil(v)) : null;
    };
    const fast = rate(1), normal = rate(3) || rate(6), slow = rate(6) || rate(12);
    if (!fast && !normal && !slow) { res.status(502).json({ error: "upstream" }); return; }
    res.status(200).json({ fast: fast || normal, normal: normal || fast, slow: slow || normal || fast });
    return;
  }

  if (action === "broadcast") {
    const hex = body.hex;
    if (typeof hex !== "string" || !RAW_TX.test(hex)) { res.status(400).json({ error: "bad_tx" }); return; }
    let r, text = "";
    try {
      r = await upstream(BASE + "/tx", { method: "POST", headers: { "content-type": "text/plain" }, body: hex.toLowerCase() });
      text = (await r.text()).trim();
    } catch (e) { res.status(504).json({ error: "unknown" }); return; }
    if (r.ok && TXID.test(text)) { res.status(200).json({ txid: text }); return; }
    if (r.ok) { res.status(502).json({ error: "upstream" }); return; }
    /* Only the data service's explicit 400 rejection is definitive. Other HTTP errors can be produced after forwarding. */
    if (r.status !== 400) { res.status(504).json({ error: "unknown" }); return; }
    /* the network refused the transaction: say why, briefly */
    res.status(400).json({ error: "rejected", reason: text.slice(0, 120) });
    return;
  }

  if (action === "status") {
    const txid = body.txid;
    if (typeof txid !== "string" || !TXID.test(txid)) { res.status(400).json({ error: "bad_txid" }); return; }
    let data;
    try {
      const r = await upstream(BASE + "/tx/" + txid + "/status");
      if (r.status === 404) { res.status(200).json({ confirmed: false, known: false }); return; }
      if (!r.ok) { res.status(502).json({ error: "upstream" }); return; }
      data = await r.json();
    } catch (e) { res.status(502).json({ error: "upstream" }); return; }
    if (!data || typeof data.confirmed !== "boolean") { res.status(502).json({ error: "upstream" }); return; }
    res.status(200).json({ confirmed: data.confirmed, known: true });
    return;
  }

  if (action === "history") {
    const addr = canonAddr(body.address);
    if (!validAddr(addr)) { res.status(400).json({ error: "bad_address" }); return; }
    let list;
    try {
      const r = await upstream(BASE + "/address/" + addr + "/txs");
      if (r.status === 404) { res.status(404).json({ error: "not_found" }); return; }
      if (!r.ok) { res.status(502).json({ error: "upstream" }); return; }
      list = await r.json();
    } catch (e) { res.status(502).json({ error: "upstream" }); return; }
    /* Validate upstream monetary values before arithmetic; never coerce malformed values to zero. */
    if (!Array.isArray(list)) { res.status(502).json({ error: "upstream" }); return; }
    const txs = [];
    for (const t of list.slice(0, 25)) {
      if (!t || typeof t.txid !== "string" || !TXID.test(t.txid) || !Array.isArray(t.vout) || !Array.isArray(t.vin)) {
        res.status(502).json({ error: "upstream" }); return;
      }
      let received = 0, sent = 0, invalid = false;
      for (const o of t.vout) {
        if (!o || !Number.isSafeInteger(o.value) || o.value < 0 || o.value > MAX_MONEY) { invalid = true; break; }
        if (o.scriptpubkey_address === addr) received += o.value;
        if (!Number.isSafeInteger(received) || received > MAX_MONEY) { invalid = true; break; }
      }
      if (!invalid) for (const i of t.vin) {
        const p = i && i.prevout;
        if (!p) continue; // coinbase inputs have no prevout
        if (!Number.isSafeInteger(p.value) || p.value < 0 || p.value > MAX_MONEY) { invalid = true; break; }
        if (p.scriptpubkey_address === addr) sent += p.value;
        if (!Number.isSafeInteger(sent) || sent > MAX_MONEY) { invalid = true; break; }
      }
      if (invalid) { res.status(502).json({ error: "upstream" }); return; }
      const confirmed = !!(t.status && t.status.confirmed);
      const blockTime = confirmed && t.status ? t.status.block_time : 0;
      if (confirmed && (!Number.isSafeInteger(blockTime) || blockTime < 0)) { res.status(502).json({ error: "upstream" }); return; }
      txs.push({ txid: t.txid, confirmed: confirmed, time: confirmed ? blockTime : 0, received: received, sent: sent });
    }
    res.status(200).json({ txs: txs });
    return;
  }

  res.status(400).json({ error: "bad_action" });
};
module.exports.BECH32 = BECH32;
module.exports.BASE58 = BASE58;
