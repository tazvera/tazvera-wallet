/* Tazvera wallet · sw.js · MIT License · https://github.com/tazvera/tazvera-wallet
   Lets the installed app open without internet. Always network-first: when online, the newest files are used
   (and saved for next time); only when offline does it fall back to the saved copy.
   Never stores /api/ answers or anything from other websites. Keys and wallet data are not touched here. */
"use strict";
var CACHE = "tazvera-v9-678";
var CORE = ["/app/config/shardeum.js", "/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png", "/favicon-32.png", "/logo.svg", "/ethers.min.js", "/wallet.js", "/app/crypto/keystore.js", "/qrcode.min.js", "/jsqr.js",
  "/app/fonts/fonts.css", "/app/css/app.css", "/app/layout/tokens.css", "/app/layout/icons.js", "/app/layout/buttons.css", "/app/layout/buttons.js", "/app/layout/components.css", "/app/layout/components.js", "/app/swap/swap.css", "/app/bitcoin/btc-send.css", "/app/features/settings/settings-shared.css", "/app/features/ecosystem/ecosystem.css", "/app/features/tazvera/tazvera-devnet.css",
  "/app/layout/mobile.css", "/app/features/shell/shell-desktop.css", "/app/features/nav/nav-desktop.css", "/app/features/nav/nav-polish.css", "/app/features/home/home-desktop.css", "/app/features/home/home-mobile.css", "/app/features/send/send-desktop.css", "/app/features/receive/receive-desktop.css", "/app/features/activity/activity-desktop.css", "/app/features/explore/explore-desktop.css", "/app/features/learn/learn-desktop.css", "/app/features/security/security-desktop.css", "/app/features/browser/browser-desktop.css", "/app/features/browser/browser-mobile.css", "/app/browser/layout/logos/chains/shardeum.png", "/app/browser/layout/logos/chains/bnb-chain.png", "/app/features/browser/dapps-mobile.css", "/app/features/browser/dapps-desktop.css", "/app/features/import/phrase-boxes.css",
  "/app/features/menu/top-menu.css", "/app/features/menu/wc-sites.css", "/app/features/settings/settings-desktop.css", "/app/features/assistant/assistant-desktop.css", "/app/features/assistant/assistant-mobile.css", "/app/features/shell/bg-light.svg", "/app/features/shell/bg-dark.svg", 
  "/app/theme/colors.css",
  "/app/fonts/GeneralSans-Regular.woff2", "/app/fonts/GeneralSans-Medium.woff2", "/app/fonts/GeneralSans-SemiBold.woff2", "/app/fonts/GeneralSans-Bold.woff2", "/app/fonts/ClashDisplay-SemiBold.woff2", "/app/fonts/ClashDisplay-Bold.woff2",
  "/app/fonts/Mukta-Regular-latin.woff2", "/app/fonts/Mukta-Regular-devanagari.woff2", "/app/fonts/Mukta-SemiBold-latin.woff2", "/app/fonts/Mukta-SemiBold-devanagari.woff2", "/app/fonts/Britney-Regular.woff2", "/app/fonts/Britney-Bold.woff2",
  "/app/fonts/IBMPlexMono-Regular.woff2",
  "/app/splash/splash.css", "/app/splash/splash.js", "/app/browser/networks/networks.js",
  "/app/js/00-config.js", "/app/js/00-features.js", "/app/js/01-i18n.js", "/app/js/02-core.js", "/app/js/03-identicon.js", "/app/js/10-send.js", "/app/chains/evm.js", "/app/swap/pancake-router.js", "/app/swap/lifi.js", "/app/swap/swap-panel.js", "/app/tokens/token-trust.js", "/app/solana/custom-mints.js", "/app/bitcoin/btc-wallet.js", "/app/js/11-scan.js", "/app/js/12-request.js",
  "/app/js/13-lock-onboarding.js", "/app/js/20-faucet-security.js", "/app/js/21-tools.js", "/app/js/22-wallets-help-backup.js",
  "/app/js/23-back-button.js", "/app/js/24-explore.js", "/app/js/25-settings.js", "/app/js/26-v8-trust.js", "/app/js/features/session-and-copy.js", "/app/js/features/pin-wait.js", "/app/js/features/offline-theme-mainnet.js", "/app/js/features/qr-network-privacy.js", "/app/js/features/bottom-bar-assistant-icon.js", "/app/js/features/backup-check.js", "/app/js/features/idle-lock.js", "/app/js/features/pin-change-wallets.js", "/app/js/features/send-safety.js", "/app/js/features/pending-history.js", "/app/bitcoin/btc-send.js", "/app/tron/tron-token-list.js", "/app/tron/tron-wallet.js", "/app/tron/tron-tokens.js", "/app/tron/tron-send.js", "/app/js/features/currency.js", "/app/js/features/chart.js", "/app/js/features/quiz.js", "/app/js/features/phrase-boxes.js",
  "/app/tazvera/tazvera-chain.js", "/app/tazvera/tazvera-assets.js", "/app/js/features/tazvera-devnet.js",
  "/app/js/features/top-menu.js", "/app/js/features/ecosystem.js",
  "/app/js/features/apk-top-bar.js", "/app/js/features/device-key.js", "/app/js/features/wc-sites.js", "/app/js/features/node-status.js", "/app/js/features/diag-log.js", "/app/js/features/strong-lock.js", "/app/js/features/device-key-consent.js", "/app/js/features/lock-screen-fingerprint.js", "/app/js/features/sounds.js", "/app/js/features/haptics.js", "/app/js/features/nav-tick.js", "/app/js/features/solana.js",
  "/app/tokens/add-token.js",
  "/app/browser/browser.js", "/app/browser/dapps/dapps.js", "/app/browser/dapps/catalog.js", "/app/browser/dapps/catalog.json",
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
  "/app/assets/tokens/0x016cf83732f1468150d87dcc5bdf67730b3934d3.png", "/app/assets/tokens/0x0231f91e02debd20345ae8ab7d71a41f8e140ce7.png", "/app/assets/tokens/0x0d8ce2a99bb6e3b7db580ed848240e4a0f9ae153.png", "/app/assets/tokens/0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82.png", "/app/assets/tokens/0x0eb3a705fc54725037cc9e008bdede697f62f335.png", "/app/assets/tokens/0x16939ef78684453bfdfb47825f8a5f714f12623a.png", "/app/assets/tokens/0x190b589cf9fb8ddeabbfeae36a813ffb2a702454.png", "/app/assets/tokens/0x1af3f329e8be154074d8769d1ffa4ee058b1dbc3.png", "/app/assets/tokens/0x1d2f0da169ceb9fc7b3144628db156f3f6c60dbe.png", "/app/assets/tokens/0x2090c8295769791ab7a3cf1cc6e0aa19f35e441a.png", "/app/assets/tokens/0x2170ed0880ac9a755fd29b2688956bd959f933f8.png", "/app/assets/tokens/0x23396cf899ca06c4472205fc903bdb4de249d6fc.png", "/app/assets/tokens/0x233d91a0713155003fc4dce0afa871b508b3b715.png", "/app/assets/tokens/0x37ac4d6140e54304d77437a5c11924f61a2d976f.png", "/app/assets/tokens/0x3aabcf53a1930a42e18d938c019e83ebee50a849.png", "/app/assets/tokens/0x3ee2200efb3400fabb9aacf31297cbdd1d435d47.png", "/app/assets/tokens/0x4197c6ef3879a08cd51e5560da5064b773aa1d29.png", "/app/assets/tokens/0x4338665cbb7b2485a8855a139b75d5e34ab0db94.png", "/app/assets/tokens/0x44754455564474a89358b2c2265883df993b12f0.png", "/app/assets/tokens/0x47bead2563dcbf3bf2c9407fea4dc236faba485a.png", "/app/assets/tokens/0x4b0f1812e5df2a09796481ff14017e6005508003.png", "/app/assets/tokens/0x4bd17003473389a42daf6a0a729f6fdb328bbbd7.png", "/app/assets/tokens/0x55d398326f99059ff775485246999027b3197955.png", "/app/assets/tokens/0x56b6fb708fc5732dec1afc8d8556423a2edccbd6.png", "/app/assets/tokens/0x5ac52ee5b2a633895292ff6d8a89bb9190451587.png", "/app/assets/tokens/0x63870a18b6e42b01ef1ad8a2302ef50b7132054f.png", "/app/assets/tokens/0x6679eb24f59dfe111864aec72b443d1da666b360.png", "/app/assets/tokens/0x67ee3cb086f8a16f34bee3ca72fad36f7db929e2.png", "/app/assets/tokens/0x6c5fe6e99d2484db7e4bf34f365aba42d0e4dc20.png", "/app/assets/tokens/0x7083609fce4d1d8dc0c979aab8c869ea2c873402.png", "/app/assets/tokens/0x7130d2a12b9bcbfae4f2634d864a1ee1ce3ead9c.png", "/app/assets/tokens/0x728c5bac3c3e370e372fc4671f9ef6916b814d8b.png", "/app/assets/tokens/0x72faa679e1008ad8382959ff48e392042a8b06f7.png", "/app/assets/tokens/0x734d66f635523d7ddb7d2373c128333da313041b.png", "/app/assets/tokens/0x78650b139471520656b9e7aa7a5e9276814a38e9.png", "/app/assets/tokens/0x790be81c3ca0e53974be2688cdb954732c9862e1.png", "/app/assets/tokens/0x7979f6c54eba05e18ded44c4f986f49a5de551c2.png", "/app/assets/tokens/0x7f70642d88cf1c4a3a7abb072b53b929b653eda5.png", "/app/assets/tokens/0x81859801b01764d4f0fa5e64729f5a6c3b91435b.png", "/app/assets/tokens/0x88f1a5ae2a3bf98aeaf342d26b30a79438c9142e.png", "/app/assets/tokens/0x8ff795a6f4d97e7887c79bea79aba5cc76444adf.png", "/app/assets/tokens/0x928e55dab735aa8260af3cedada18b5f70c72f1b.png", "/app/assets/tokens/0x948d2a81086a075b3130bac19e4c6dee1d2e3fe8.png", "/app/assets/tokens/0x95c91eef65f50570cfc3f269961a00108cf7bf59.png", "/app/assets/tokens/0x9798df2f5d213a872c787bd03b2b91f54d0d04a1.png", "/app/assets/tokens/0x97a30c692ece9c317235d48287d23d358170fc40.png", "/app/assets/tokens/0xa184088a740c695e156f91f5cc086a06bb78b827.png", "/app/assets/tokens/0xa1faa113cbe53436df28ff0aee54275c13b40975.png", "/app/assets/tokens/0xa2b726b1145a4773f68593cf171187d8ebe4d495.png", "/app/assets/tokens/0xa8c2b8eec3d368c0253ad3dae65a5f2bbb89c929.png", "/app/assets/tokens/0xad6caeb32cd2c308980a548bd0bc5aa4306c6c18.png", "/app/assets/tokens/0xb59490ab09a0f526cc7305822ac65f2ab12f9723.png", "/app/assets/tokens/0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c.png", "/app/assets/tokens/0xbf5140a22578168fd562dccf235e5d43a02ce9b1.png", "/app/assets/tokens/0xbf7c81fff98bbe61b40ed186e4afd6ddd01337fe.png", "/app/assets/tokens/0xc3137c696796d69f783cd0be4ab4bb96814234aa.png", "/app/assets/tokens/0xc748673057861a797275cd8a068abb95a902e8de.png", "/app/assets/tokens/0xc7d8d35eba58a0935ff2d5a33df105dd9f071731.png", "/app/assets/tokens/0xc7fb8c5efe8564205ee5cba4de8eea8a086a4bd2.png", "/app/assets/tokens/0xc9849e6fdb743d08faee3e34dd2d1bc69ea11a51.png", "/app/assets/tokens/0xcc2e12a9b5b75360c6fbf23b584c275d52cddb0e.png", "/app/assets/tokens/0xcf6bb5389c92bdda8a3747ddb454cb7a64626c63.png", "/app/assets/tokens/0xd41fdb03ba84762dd66a0af1a6c8540ff1ba5dfb.png", "/app/assets/tokens/0xe40255c5d7fa7ceec5120408c78c787cecb4cfdb.png", "/app/assets/tokens/0xe9e7cea3dedca5984780bafc599bd69add087d56.png", "/app/assets/tokens/0xf21768ccbc73ea5b6fd3c687208a7c2def2d966e.png", "/app/assets/tokens/0xf79037f6f6be66832de4e7516be52826bc3cbcc4.png", "/app/assets/tokens/0xf8a0bf9cf54bb92f17374d9e9a321e6a111a51bd.png", "/app/assets/tokens/0xf952fc3ca7325cc27d15885d37117676d25bfda6.png",
    "/app/browser/layout/logos/coins/ada.png", "/app/browser/layout/logos/coins/bch.png", "/app/browser/layout/logos/coins/bitcoin.png", "/app/browser/layout/logos/coins/dai.png", "/app/browser/layout/logos/coins/doge.png", "/app/browser/layout/logos/coins/leo.png", "/app/browser/layout/logos/coins/link.png", "/app/browser/layout/logos/coins/near.png", "/app/browser/layout/logos/coins/solana.png", "/app/browser/layout/logos/coins/tether.png", "/app/browser/layout/logos/coins/tron.png", "/app/browser/layout/logos/coins/usdc.png", "/app/browser/layout/logos/coins/usde.png", "/app/browser/layout/logos/coins/xlm.png", "/app/browser/layout/logos/coins/xrp.png", "/app/browser/layout/logos/coins/zcash.png",
  "/app/solana/tazvera-solana.js",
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
