/* Tazvera shell · provider.js · MIT License
   Gives a verified dApp page window.ethereum (EIP-1193). The shell injects this file only into pages on its
   verified list (assets/allowlist.json). Each request goes to the Tazvera wallet, which shows a confirmation
   sheet and asks for the PIN before any signature or transaction. This file signs nothing itself. */
(function () {
  "use strict";
  if (window.ethereum && window.ethereum.isTazvera) return;

  var seq = 0;
  var waiting = {};
  var listeners = {};
  var connected = false;
  /* events the shell may push; anything else is ignored */
  var EVENTS = ["accountsChanged", "chainChanged", "connect", "disconnect"];

  function emit(name, data) {
    (listeners[name] || []).slice().forEach(function (fn) {
      try { fn(data); } catch (e) { /* a listener must not break the others */ }
    });
  }

  /* the shell pushes an event (its own message shape, no id) when the wallet changes account or chain */
  function onEvent(e) {
    if (!e || EVENTS.indexOf(e.name) < 0) return;
    if (e.name === "accountsChanged") {
      var accounts = Array.isArray(e.data) ? e.data : [];
      connected = accounts.length > 0;
      emit("accountsChanged", accounts);
    } else if (e.name === "chainChanged") {
      emit("chainChanged", String(e.data));
    } else if (e.name === "connect") {
      connected = true;
      emit("connect", { chainId: e.data && e.data.chainId });
    } else if (e.name === "disconnect") {
      connected = false;
      emit("disconnect", { code: 4900, message: "Disconnected" });
    }
  }

  function rpcError(code, message) {
    var e = new Error(message);
    e.code = code;
    return e;
  }

  // Replies come back from the shell. The shell only sends replies to the frame that asked.
  var channelReady = false;
  function onReply(ev) {
    var msg;
    try { msg = JSON.parse(ev.data); } catch (e) { return; }
    if (msg.event) { onEvent(msg.event); return; }
    var p = waiting[msg.id];
    if (!p) return;
    delete waiting[msg.id];
    var r = msg.reply || {};
    if (r.error) p.reject(rpcError(r.error.code || -32603, r.error.message || "Request failed"));
    else p.resolve(r.result);
  }
  // the message channel may appear a moment after this file runs, so it is attached on first use
  function channel() {
    if (!window.tazAndroid) return null;
    if (!channelReady) { window.tazAndroid.onmessage = onReply; channelReady = true; }
    return window.tazAndroid;
  }

  var eth = {
    isTazvera: true,
    isConnected: function () { return connected; },
    request: function (args) {
      if (!args || typeof args.method !== "string") {
        return Promise.reject(rpcError(-32600, "Invalid request"));
      }
      var ch = channel();
      if (!ch) return Promise.reject(rpcError(4900, "Wallet is not available"));
      var id = "r" + (++seq) + "-" + Date.now();
      var isAccountCall = args.method === "eth_accounts" || args.method === "eth_requestAccounts";
      return new Promise(function (resolve, reject) {
        waiting[id] = { resolve: function (r) { if (isAccountCall && Array.isArray(r) && r.length) connected = true; resolve(r) }, reject: reject };
        ch.postMessage(JSON.stringify({ id: id, method: args.method, params: args.params || [] }));
      });
    },
    enable: function () { return eth.request({ method: "eth_requestAccounts" }); },
    on: function (name, fn) {
      (listeners[name] = listeners[name] || []).push(fn);
      return eth;
    },
    removeListener: function (name, fn) {
      listeners[name] = (listeners[name] || []).filter(function (f) { return f !== fn; });
      return eth;
    }
  };

  Object.defineProperty(window, "ethereum", { value: eth, writable: false, configurable: false });

  // EIP-6963: multi-provider discovery. Modern dApps (Pancake among them) list wallets from these
  // announcements, so the dApp shows "Tazvera" by name and does not need to fall back to WalletConnect.
  var info = {
    uuid: "3f1b6a52-6e0a-4d8e-9c4f-7a1d2b9e0c11",
    name: "Tazvera",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%234CF07A'/%3E%3C/svg%3E",
    rdns: "app.tazvera.shell"
  };
  function announce() {
    window.dispatchEvent(new CustomEvent("eip6963:announceProvider", {
      detail: Object.freeze({ info: Object.freeze(info), provider: eth })
    }));
  }
  window.addEventListener("eip6963:requestProvider", announce);
  announce();
})();
