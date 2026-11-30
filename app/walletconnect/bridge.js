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

    if (m === "wallet_switchEthereumChain") {
      var want = String(p[0] && p[0].chainId || "").toLowerCase(), net = null, list = window.NETS || {};
      Object.keys(list).forEach(function (k) {
        if (String(list[k].chainId).toLowerCase() === want) net = list[k];
      });
      if (!net) return bad(4902, "This network is not in the Tazvera wallet");
      return wcConfirmSheet(t("wcNetT"), site, [[t("wcNetT"), net.name]], "", function () {
        window.tazveraProvider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: net.chainId }] })
          .then(function () { ok(null); }, function () { bad(4902, "Could not switch network"); });
      }, function () { bad(4001, "User rejected"); });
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
