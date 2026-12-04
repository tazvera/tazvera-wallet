/* Tazvera wallet · sw.js · MIT License · https://github.com/tazvera/tazvera-wallet
   Lets the installed app open without internet. Always network-first: when online, the newest files are used
   (and saved for next time); only when offline does it fall back to the saved copy.
   Never stores /api/ answers or anything from other websites. Keys and wallet data are not touched here. */
"use strict";
var CACHE = "tazvera-v9-200";
var CORE = ["/app/config/shardeum.js", "/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/logo.svg", "/ethers.min.js", "/wallet.js", "/qrcode.min.js", "/jsqr.js",
  "/app/fonts/fonts.css", "/app/css/app.css", "/app/features/settings/settings-shared.css",
  "/app/layout/mobile.css", "/app/features/shell/shell-desktop.css", "/app/features/nav/nav-desktop.css", "/app/features/nav/nav-polish.css", "/app/features/home/home-desktop.css", "/app/features/home/home-mobile.css", "/app/features/send/send-desktop.css", "/app/features/receive/receive-desktop.css", "/app/features/request/request-desktop.css", "/app/features/activity/activity-desktop.css", "/app/features/explore/explore-desktop.css", "/app/features/learn/learn-desktop.css", "/app/features/security/security-desktop.css", "/app/features/browser/browser-desktop.css", "/app/features/browser/browser-mobile.css", "/app/browser/layout/logos/chains/shardeum.png", "/app/browser/layout/logos/chains/bnb-chain.png", "/app/features/browser/dapps-mobile.css", "/app/features/browser/dapps-desktop.css", "/app/features/import/phrase-boxes.css",
  "/app/features/menu/top-menu.css", "/app/features/menu/wc-sites.css", "/app/features/settings/settings-desktop.css", "/app/features/assistant/assistant-desktop.css", "/app/features/assistant/assistant-mobile.css", "/app/features/shell/bg-light.svg", "/app/features/shell/bg-dark.svg", 
  "/app/theme/colors.css",
  "/app/fonts/poppins-400-latin.woff2", "/app/fonts/poppins-500-latin.woff2",
  "/app/fonts/poppins-600-latin.woff2", "/app/fonts/poppins-700-latin.woff2",
  "/app/fonts/poppins-400-deva.woff2", "/app/fonts/poppins-600-deva.woff2",
  "/app/fonts/Mukta-Regular.woff2", "/app/fonts/Mukta-Bold.woff2", "/app/fonts/IBMPlexMono-Regular.woff2",
  "/app/splash/splash.css", "/app/splash/splash.js", "/app/browser/networks/networks.js",
  "/app/js/00-config.js", "/app/js/01-i18n.js", "/app/js/02-core.js", "/app/js/03-identicon.js", "/app/js/10-send.js", "/app/js/11-scan.js", "/app/js/12-request.js",
  "/app/js/13-lock-onboarding.js", "/app/js/20-faucet-security.js", "/app/js/21-tools.js", "/app/js/22-wallets-help-backup.js",
  "/app/js/23-back-button.js", "/app/js/24-explore.js", "/app/js/25-settings.js", "/app/js/26-v8-trust.js", "/app/js/features/session-and-copy.js", "/app/js/features/pin-wait.js", "/app/js/features/offline-theme-mainnet.js", "/app/js/features/qr-network-privacy.js", "/app/js/features/bottom-bar-assistant-icon.js", "/app/js/features/backup-check.js", "/app/js/features/idle-lock.js", "/app/js/features/pin-change-wallets.js", "/app/js/features/send-safety.js", "/app/js/features/currency.js", "/app/js/features/chart.js", "/app/js/features/quiz.js", "/app/js/features/phrase-boxes.js",
  "/app/js/features/top-menu.js",
  "/app/js/features/apk-top-bar.js", "/app/js/features/wc-sites.js", "/app/js/features/node-status.js", "/app/js/features/diag-log.js", "/app/js/features/strong-lock.js", "/app/js/features/device-key-consent.js", "/app/js/features/lock-screen-fingerprint.js", "/app/js/features/sounds.js",
  "/app/tokens/add-token.js",
  "/app/browser/browser.js", "/app/browser/dapps/dapps.js", "/app/browser/dapps/catalog.json",
  "/app/walletconnect/config.js", "/app/walletconnect/typed.js", "/app/walletconnect/connect.js", "/app/walletconnect/bridge.js",
  "/app/browser/layout/logos/axieinfinity.com.png",
  "/app/browser/layout/logos/aave.com.png",
  "/app/browser/layout/logos/blur.io.png",
  "/app/browser/layout/logos/magiceden.io.png",
  "/app/browser/layout/logos/opensea.io.png",
  "/app/browser/layout/logos/etherscan.io.png",
  "/app/browser/layout/logos/bscscan.com.png",
  "/app/browser/layout/logos/curve.fi.png",
  "/app/browser/layout/logos/app.1inch.io.png",
  "/app/browser/layout/logos/app.uniswap.org.png",
  "/app/browser/layout/logos/pancakeswap.finance.png",
  "/app/browser/layout/logos/venus.io.png",
  "/app/browser/layout/logos/dashboard.shardeum.org.png",
  "/app/browser/signing/signing.js",
  "/app/browser/sites/connected-sites.js", "/app/js/27-ai.js", "/app/js/28-backup.js", "/app/js/29-ai2.js", "/app/js/30-render-boot.js"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(CORE.map(function (u) { return c.add(new Request(u, { cache: "reload" })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.indexOf("/api/") === 0 || url.pathname === "/sw.js") return;
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok && res.type === "basic") { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req).then(function (hit) {
      if (hit) return hit;
      if (req.mode === "navigate") return caches.match("/index.html").then(function (h) { return h || caches.match("/"); });
      return new Response("", { status: 504, statusText: "offline" });
    });
  }));
});
