// Single source for the connect-src list (every host the app may call).
// Hosts come from: app/browser/networks/networks.js (rpc, alt, exp of each network),
// RPCB in app/js/22-wallets-help-backup.js (second nodes), and SERVICES below (price, FX, WalletConnect).
// index.html and vercel.json are written from that list. Nobody edits the connect-src by hand.
//   node scripts/build-csp.mjs --write   regenerate both files
//   node scripts/build-csp.mjs --check   exit 1 if either file is out of date (CI and tests run this)
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

const SERVICES = [
  "https://api.coingecko.com",
  "https://open.er-api.com",
  "https://li.quest", // LI.FI swap quotes (read-only in this step; no key, public rate limit)
  "https://relay.walletconnect.com",
  "https://relay.walletconnect.org",
  "wss://relay.walletconnect.com",
  "wss://relay.walletconnect.org",
  "https://verify.walletconnect.com",
  "https://verify.walletconnect.org",
];

// The Tazvera devnet node on THIS computer. The generator skips every http origin on purpose; this single exact
// loopback origin is the one exception (the owner approved it). It matches TZ_NODE_DEFAULT in app/tazvera/tazvera-chain.js.
const LOCAL_DEVNET = ["http://127.0.0.1:8001"];

const NETS = vm.runInNewContext(read("app/browser/networks/networks.js") + ";NETS", { CG: {}, SHMLOGO: "" });
const rpcbSrc = read("app/js/22-wallets-help-backup.js").match(/var RPCB=(\{.*\});/);
if (!rpcbSrc) throw new Error("RPCB not found in app/js/22-wallets-help-backup.js");
const RPCB = vm.runInNewContext("(" + rpcbSrc[1] + ")");

const urls = [];
for (const n of Object.values(NETS)) {
  if (n.rpc) urls.push(n.rpc);
  urls.push(...(n.alt || []), ...(n.exp ? [n.exp] : []));
}
for (const [k, list] of Object.entries(RPCB)) urls.push(k, ...list);
urls.push(...SERVICES);

const origins = [];
for (const u of urls) {
  let o;
  try { o = new URL(u); } catch { continue; }
  if (o.protocol !== "https:" && o.protocol !== "wss:") continue;
  const org = o.protocol + "//" + o.host;
  if (!origins.includes(org)) origins.push(org);
}
origins.push(...LOCAL_DEVNET.filter((o) => !origins.includes(o)));
const connect = "connect-src 'self' " + origins.join(" ");
// Image host for Tron token logos (CoinMarketCap). The owner approved this host.
const IMG = "img-src 'self' data: blob: https://s2.coinmarketcap.com";

const FILES = ["index.html", "vercel.json"];
let stale = [];
for (const f of FILES) {
  const before = read(f);
  if (!/connect-src[^;"]*/.test(before)) throw new Error(f + " has no connect-src");
  const after = before.replace(/connect-src[^;"]*/, () => connect).replace(/img-src[^;"]*/, () => IMG);
  if (after !== before) {
    stale.push(f);
    if (process.argv.includes("--write")) writeFileSync(new URL(f, root), after);
  }
}

if (process.argv.includes("--check")) {
  if (stale.length) { console.log("connect-src is out of date in: " + stale.join(", ") + " (run node scripts/build-csp.mjs --write)"); process.exit(1); }
  console.log("connect-src is up to date: " + origins.length + " origins");
} else if (process.argv.includes("--write")) {
  console.log(stale.length ? "updated: " + stale.join(", ") : "already up to date");
} else {
  console.log(origins.join("\n"));
}
