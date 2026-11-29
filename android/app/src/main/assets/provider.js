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
    isConnected: function () { return true; },
    request: function (args) {
      if (!args || typeof args.method !== "string") {
        return Promise.reject(rpcError(-32600, "Invalid request"));
      }
      var ch = channel();
      if (!ch) return Promise.reject(rpcError(4900, "Wallet is not available"));
      var id = "r" + (++seq) + "-" + Date.now();
      return new Promise(function (resolve, reject) {
        waiting[id] = { resolve: resolve, reject: reject };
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
})();
