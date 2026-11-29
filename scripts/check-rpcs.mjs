// Checks each candidate RPC: it must answer eth_chainId with the expected chain ID.
// Run in CI (GitHub runners have open outbound HTTPS). Exit code is 0 only if every candidate passes.
import { readFileSync } from "node:fs";

const list = JSON.parse(readFileSync(new URL("./rpc-candidates.json", import.meta.url), "utf8"));
let failed = 0;
for (const c of list) {
  let got = "no answer";
  try {
    const r = await fetch(c.rpc, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      signal: AbortSignal.timeout(10000),
    });
    const j = await r.json();
    got = Number.parseInt(j.result, 16);
  } catch (e) {
    got = `error: ${e.message}`;
  }
  const ok = got === c.chainId;
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "NO  "} ${c.name} (${c.chainId}) ${c.rpc} -> ${got}`);
}
console.log(`\n${list.length - failed} of ${list.length} RPCs passed`);
process.exit(failed ? 1 : 0);
