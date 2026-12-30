// Verify configured JSON-RPC endpoints against their expected EVM chain IDs.
import { readFileSync } from "node:fs";

const list = JSON.parse(readFileSync(new URL("./rpc-candidates.json", import.meta.url), "utf8"));
const networkArg = process.argv.indexOf("--network");
const selectedNetwork = networkArg === -1 ? null : process.argv[networkArg + 1];

if (networkArg !== -1 && !selectedNetwork) {
  throw new Error("--network requires a network name");
}

const candidates = selectedNetwork
  ? list.filter((candidate) => candidate.name.toLowerCase() === selectedNetwork.toLowerCase())
  : list;

if (selectedNetwork && candidates.length !== 1) {
  throw new Error(`Expected exactly one RPC candidate named "${selectedNetwork}", found ${candidates.length}`);
}

async function chainIdOf(url) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return { error: `HTTP ${response.status}` };

    const payload = await response.json();
    if (payload.error) return { error: `JSON-RPC error: ${JSON.stringify(payload.error)}` };
    if (typeof payload.result !== "string" || !/^0x[0-9a-f]+$/i.test(payload.result)) {
      return { error: "Invalid eth_chainId response" };
    }
    return { chainId: Number.parseInt(payload.result, 16) };
  } catch (error) {
    return { error: error.message };
  }
}

let failed = 0;
for (const candidate of candidates) {
  const endpoints = [candidate.rpc, ...(candidate.alternates || [])];
  const results = [];
  for (const url of endpoints) {
    const result = await chainIdOf(url);
    const passed = result.chainId === candidate.chainId;
    results.push(passed);
    console.log(`${passed ? "OK  " : "NO  "} ${candidate.name} (${candidate.chainId}) ${url} -> ${result.chainId ?? result.error}`);
  }

  // A targeted network check requires every configured endpoint to answer correctly.
  // The general inventory check retains its prior availability rule: at least one endpoint.
  const candidatePassed = selectedNetwork ? results.every(Boolean) : results.some(Boolean);
  if (!candidatePassed) failed++;
}

console.log(`\n${candidates.length - failed} of ${candidates.length} selected RPC candidates passed`);
process.exit(failed ? 1 : 0);
