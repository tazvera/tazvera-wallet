/* Tazvera shell · provider.js · MIT License
   Gives a verified dApp page window.ethereum (EIP-1193). The shell injects this file only into pages on its
   verified list (assets/allowlist.json). Each request goes to the Tazvera wallet, which shows a confirmation
   sheet and asks for the PIN before any signature or transaction. This file signs nothing itself. */
(function () {
  "use strict";
  if (window.ethereum && window.ethereum.isTazvera) return;

  var seq = 0;
  var waiting = {};
  /* read-only calls give up after 15 s; a signing or send request waits for the person (sheet and PIN), so it has no timer (M94) */
  var READ_ONLY = { eth_call: 1, eth_getBalance: 1, eth_blockNumber: 1, eth_chainId: 1, eth_gasPrice: 1, eth_estimateGas: 1, eth_getTransactionReceipt: 1, eth_getTransactionByHash: 1, net_version: 1, eth_getCode: 1, eth_getTransactionCount: 1, eth_getBlockByNumber: 1, eth_getBlockByHash: 1, eth_getLogs: 1, eth_feeHistory: 1, eth_maxPriorityFeePerGas: 1, eth_getStorageAt: 1 };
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
    if (p.timer) clearTimeout(p.timer);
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
        var entry = { resolve: function (r) { if (isAccountCall && Array.isArray(r) && r.length) connected = true; resolve(r) }, reject: reject };
        if (READ_ONLY[args.method]) entry.timer = setTimeout(function () { if (waiting[id] === entry) { delete waiting[id]; reject(rpcError(-32603, "Request timed out")) } }, 15000);
        waiting[id] = entry;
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
    icon: "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 576 576%22 width=%22576%22 height=%22576%22 role=%22img%22 aria-label=%22Tazvera%22%3E%3Cdefs%3E%3ClinearGradient id=%22logoGreen%22 x1=%220%22 y1=%220%22 x2=%220%22 y2=%221%22%3E%3Cstop offset=%220%25%22 stop-color=%22%2332E060%22/%3E%3Cstop offset=%22100%25%22 stop-color=%22%2320B64B%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath fill=%22url(%23logoGreen)%22 d=%22M 163 114 H 390 C 394 114 396 116 399 119 L 450 171 C 454 175 454 179 451 183 L 443 191 C 437 197 431 200 422 200 H 320 C 302 200 289 209 283 226 L 276 250 L 269 226 C 263 209 250 200 234 200 H 131 C 122 200 116 197 110 191 L 103 184 C 99 180 99 176 103 172 L 157 118 C 159 115 161 114 163 114 Z%22/%3E%3Cpath fill=%22url(%23logoGreen)%22 d=%22M 100 196 L 159 252 H 237 V 446 C 237 451 234 454 229 454 H 210 C 205 454 202 452 198 449 L 105 356 C 101 352 100 348 100 344 Z%22/%3E%3Cpath fill=%22url(%23logoGreen)%22 d=%22M 452 196 L 392 252 H 315 V 446 C 315 451 318 454 323 454 H 342 C 347 454 350 452 354 449 L 447 356 C 451 352 452 348 452 344 Z%22/%3E%3C/svg%3E",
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
