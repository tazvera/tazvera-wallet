// Checks each candidate RPC: it must answer eth_chainId with the expected chain ID.
 // A candidate passes if its main RPC or one of its alternates passes. Runs in CI (open outbound HTTPS).
import { readFileSync } from "node:fs";
import { parseRpcChainIdResponse } from "./rpc-response.mjs";

const list = JSON.parse(readFileSync(new URL("./rpc-candidates.json", import.meta.url), "utf8"));

async function chainIdOf(url) {
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      signal: AbortSignal.timeout(10000),
    });
    return await parseRpcChainIdResponse(r);
  } catch (e) {
    return `error: ${e.message}`;
  }
}

let failed = 0;
for (const c of list) {
  let passed = null;
  const tried = [];
  for (const url of [c.rpc, ...(c.alternates || [])]) {
    const got = await chainIdOf(url);
    tried.push(`${url} -> ${got}`);
    if (got === c.chainId) { passed = url; break; }
  }
  if (!passed) failed++;
  console.log(`${passed ? "OK  " : "NO  "} ${c.name} (${c.chainId}) ${passed || tried.join(" | ")}`);
}
console.log(`\n${list.length - failed} of ${list.length} RPCs passed`);
process.exit(failed ? 1 : 0);
