// Checks every real-money entry in app/browser/networks/networks.js against two sources:
//  1. its RPC must be one that scripts/check-rpcs.mjs verified (listed in rpc-candidates.json)
//  2. chainId, native symbol, decimals and explorer host must match chainid.network (chainlist data)
// Run in CI: node scripts/check-networks.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../app/browser/networks/networks.js", import.meta.url), "utf8");
const NETS = vm.runInNewContext(src + ";NETS", { CG: {}, SHMLOGO: "" });
const cands = JSON.parse(readFileSync(new URL("./rpc-candidates.json", import.meta.url), "utf8"));
const verifiedRpc = new Set(cands.flatMap((c) => [c.rpc, ...(c.alternates || [])]));
const SKIP = new Set(["shardeum"]); // Shardeum is not on chainlist; its values are checked in the app itself

const res = await fetch("https://chainid.network/chains.json", { signal: AbortSignal.timeout(20000) });
if (!res.ok) { console.log("chainid.network returned " + res.status); process.exit(1); }
const chains = await res.json();
const byId = new Map(chains.map((c) => [c.chainId, c]));

let bad = 0, ok = 0;
for (const [key, n] of Object.entries(NETS)) {
  if (n.test || SKIP.has(key) || n.kind === "solana" || n.kind === "bitcoin" || n.kind === "tron") continue; // Solana, Bitcoin and Tron are not EVM chains: no chainid to check
  if (n.kind && n.kind !== "evm") continue; // XRP Ledger, Cardano, Sui and NEAR are not EVM chains either: no EVM chainid to check
  const problems = [];
  if (!verifiedRpc.has(n.rpc)) problems.push("RPC not in verified list");
  const c = byId.get(Number(n.dec));
  if (!c) problems.push("chainId " + n.dec + " not on chainlist");
  else {
    if (String(c.nativeCurrency?.symbol || "") !== n.sym) problems.push(`symbol ${n.sym} vs chainlist ${c.nativeCurrency?.symbol}`);
    if (c.nativeCurrency?.decimals !== 18) problems.push(`decimals ${c.nativeCurrency?.decimals} (expected 18)`);
    const host = (u) => { try { return new URL(u).host } catch { return "" } };
    const hosts = (c.explorers || []).map((e) => host(e.url));
    if (!hosts.includes(host(n.exp))) problems.push(`explorer ${host(n.exp)} not in chainlist (${hosts.join(", ") || "none"})`);
  }
  if (!String(n.src || "").startsWith("https://")) problems.push("missing source URL");
  if (problems.length) { bad++; console.log("NO  " + n.name + " (" + n.dec + "): " + problems.join("; ")); }
  else { ok++; console.log("OK  " + n.name + " (" + n.dec + ")"); }
}
console.log(`${ok} OK, ${bad} with problems`);
process.exit(bad ? 1 : 0);
