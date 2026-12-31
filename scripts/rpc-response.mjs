// Strictly validate the HTTP and JSON-RPC envelope before trusting eth_chainId.
export async function parseRpcChainIdResponse(response) {
  if (!response || response.ok !== true) {
    const status = response && Number.isInteger(response.status) ? response.status : "unknown";
    throw new Error(`HTTP ${status}`);
  }

  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error("invalid JSON response");
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("invalid JSON-RPC response");
  }
  if (body.jsonrpc !== "2.0" || body.id !== 1 || Object.hasOwn(body, "error")) {
    throw new Error("invalid JSON-RPC envelope");
  }
  if (typeof body.result !== "string" || !/^0x(?:0|[1-9a-fA-F][0-9a-fA-F]*)$/.test(body.result)) {
    throw new Error("invalid eth_chainId quantity");
  }

  const chainId = BigInt(body.result);
  if (chainId > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("eth_chainId exceeds the safe integer range");
  }
  return Number(chainId);
}
