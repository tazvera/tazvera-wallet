/* Tazvera wallet · app/walletconnect/bridge.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Android shell bridge. A verified dApp page (in the Tazvera Android app) asks for a wallet action; the shell
   forwards it here, inside the wallet WebView. It uses the same confirmation sheet and PIN as WalletConnect
   (wcConfirmSheet, wcAskSign, wcAskTx). Nothing is signed or sent without them. Outside the shell this file
   does nothing, because the shell is the only caller. / Android शेल से आए अनुरोध, वही पुष्टि और PIN। */
Object.assign(L.en, { brAcc: "Account" });
Object.assign(L.hi, { brAcc: "खाता" });
(function () {
  var KEY = "tz_dapp_sites";
  /* read-only chain queries: answered by the in-app provider, never signed */
  var READ_RPC = ["eth_getBalance", "eth_call", "eth_blockNumber", "eth_gasPrice", "eth_estimateGas"];
  /* read-only queries the in-app provider does not answer: sent as plain JSON-RPC to the current network's RPC */
  var RAW_RPC = ["eth_getTransactionReceipt", "eth_getTransactionByHash", "eth_getCode", "eth_getTransactionCount", "eth_getBlockByNumber", "eth_getBlockByHash", "eth_getLogs", "eth_feeHistory", "eth_maxPriorityFeePerGas", "eth_getStorageAt"];
  /* every method the Android provider (android/app/.../provider.js READ_ONLY) may send must be answered here.
     bridge-covers-provider.test.cjs checks that the two lists match. */

  function approvedSites() {
    try { return JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }
  function approveSite(site) {
    try {
      var list = approvedSites();
      if (list.indexOf(site) < 0) list.push(site);
      sessionStorage.setItem(KEY, JSON.stringify(list));
    } catch (e) {}
  }
  function isApproved(site) { return approvedSites().indexOf(site) >= 0; }

  /* the RPC address of the network the wallet is on now (the same list the wallet uses) */
  function currentRpcs() {
    var r = NetworkRegistry.resolve(String(CPW.chainHex()).toLowerCase());
    return r ? r.rpcs.filter(Boolean) : [];
  }
  /* a plain JSON-RPC read, 15 s per address; a node that fails or times out hands over to the next one */
  function rawRead(m, p, done) {
    var urls = currentRpcs();
    if (!urls.length) return done({ code: 4900, message: "Wallet is not ready" });
    var body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: m, params: p });
    (function tryAt(i) {
      if (i >= urls.length) return done({ code: -32603, message: "Request failed" });
      var c = new AbortController(), timer = setTimeout(function () { c.abort(); }, 15000);
      fetch(urls[i], { method: "POST", headers: { "content-type": "application/json" }, body: body, signal: c.signal })
        .then(function (r) {
          clearTimeout(timer);
          if (r && r.ok === false) {
            var status = Number(r.status);
            /* Rate limits and server errors are endpoint failures: try the next configured RPC. */
            if (status === 429 || status >= 500) return tryAt(i + 1);
            /* Other 4xx: keep the node's JSON-RPC error if it sent one (the request itself is wrong, another node
               will not fix it); a 4xx without a JSON error body is an endpoint problem, so try the next one. */
            return r.json().then(function (j) {
              if (j && j.error) return done({ code: j.error.code || -32603, message: String(j.error.message || "Request failed") });
              return tryAt(i + 1);
            }, function () { return tryAt(i + 1); });
          }
          return r.json().then(function (j) {
            if (j && j.error) return done({ code: j.error.code || -32603, message: String(j.error.message || "Request failed") });
            if (!j || j.result === undefined) return tryAt(i + 1);
            done(null, j.result);
          });
        })
        .catch(function () { clearTimeout(timer); tryAt(i + 1); });
    })(0);
  }

  /* the answer goes back to the shell, which passes it to the dApp page that asked */
  function answer(id, err, res) {
    var out = err ? { error: { code: err.code || -32603, message: String(err.message || "Request failed") } } : { result: res };
    try {
      if (window.tazWalletNative) window.tazWalletNative.postMessage(JSON.stringify({ id: id, out: out }));
    } catch (e) {}
  }

  /* a locked wallet asks for the PIN first, as Connect does in WalletConnect */
  function unlockThen(fn) {
    if (CPW.unlocked()) return fn();
    askPin(t("wcOk"), t("wcPinS"), async function (pin, fail) {
      try { await CPW.unlock(pin); } catch (e) { return fail(t("pinBad")); }
      try { sessionStorage.setItem("v2_unl", "1"); } catch (e) {}
      fn();
    });
  }

  function handle(site, req, done) {
    var m = req.method, p = Array.isArray(req.params) ? req.params : [];
    function ok(r) { done(null, r); }
    function bad(code, msg) { done({ code: code, message: msg }); }
    var topic = "site:" + site;

    if (typeof CPW === "undefined" || !CPW.has()) return bad(4100, "No wallet on this device yet");
    if (m === "eth_chainId") return ok(CPW.chainHex());
    if (m === "eth_accounts") return ok(CPW.unlocked() && isApproved(site) ? [CPW.address()] : []);
    if (m === "net_version") return ok(String(parseInt(CPW.chainHex(), 16)));

    if (m === "eth_requestAccounts") {
      return unlockThen(function () {
        var addr = CPW.address();
        if (isApproved(site)) return ok([addr]);
        wcConfirmSheet(t("wcOk"), site, [[t("brAcc"), addr]], "", function () {
          approveSite(site);
          ok([addr]);
        }, function () { bad(4001, "User rejected"); });
      });
    }

    if (!isApproved(site)) return bad(4100, "Connect the site first");

    /* adding a chain is handled as a switch: only chains Tazvera already has are accepted */
    if (m === "wallet_switchEthereumChain" || m === "wallet_addEthereumChain") {
      var want = String(p[0] && p[0].chainId || "").toLowerCase(), net = NetworkRegistry.resolve(want);
      if (!net) return bad(4902, "This network is not in the Tazvera wallet");
      return wcConfirmSheet(t("wcNetT"), site, [[t("wcNetT"), net.name]], "", function () {
        window.tazveraProvider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: net.chainId }] })
          .then(function () { ok(null); }, function () { bad(4902, "Could not switch network"); });
      }, function () { bad(4001, "User rejected"); });
    }

    if (m === "wallet_watchAsset") {
      return typeof watchAssetFlow === "function" ? watchAssetFlow(p, ok, bad) : bad(4200, "Unsupported method");
    }

    if (m === "personal_sign") return unlockThen(function () { wcAskSign(topic, p, CPW.address(), ok, bad); });
    if (m === "eth_signTypedData_v4") return unlockThen(function () { wcAskTyped(topic, p, CPW.address(), ok, bad); });
    if (m === "eth_sendTransaction") return unlockThen(function () { wcAskTx(topic, p, CPW.address(), ok, bad); });
    if (READ_RPC.indexOf(m) >= 0) {
      if (!window.tazveraProvider) return bad(4900, "Wallet is not ready");
      return window.tazveraProvider.request({ method: m, params: p }).then(ok, function (e) {
        bad((e && e.code) || -32603, String((e && e.message) || "Request failed"));
      });
    }
    if (RAW_RPC.indexOf(m) >= 0) return rawRead(m, p, function (err, res) { err ? bad(err.code, err.message) : ok(res); });
    return bad(4200, "Unsupported method");
  }

  /* called by the Android shell with the site (from the shell, not from the page), the request id and its JSON */
  window.tazBridgeFromNative = function (site, id, raw) {
    var req;
    try { req = JSON.parse(raw); } catch (e) { return answer(id, { code: -32600, message: "Bad request" }); }
    try {
      handle(String(site || ""), req, function (err, res) { answer(id, err, res); });
    } catch (e) {
      answer(id, { code: -32603, message: "Request failed" });
    }
  };
})();
