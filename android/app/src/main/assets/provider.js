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
    icon: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20550%20550%22%20role%3D%22img%22%20aria-label%3D%22Geometric%20green%20shield%20logo%22%20%3E%3Ctitle%3EGeometric%20Green%20Shield%20Logo%3C%2Ftitle%3E%3Cpath%20fill%3D%22%23007F6F%22%20fill-rule%3D%22evenodd%22%20clip-rule%3D%22evenodd%22%20d%3D%22%20M166%20109%20C161%20109%20157%20111%20153%20115%20L104%20166%20C99%20171%20100%20176%20104%20181%20L102%20187%20V326%20C102%20332%20104%20336%20108%20340%20L201%20433%20C205%20437%20209%20439%20215%20439%20H229%20C234%20439%20238%20435%20238%20430%20V241%20H312%20V430%20C312%20435%20316%20439%20321%20439%20H335%20C341%20439%20345%20437%20349%20433%20L442%20340%20C446%20336%20449%20332%20449%20326%20V187%20L447%20181%20C451%20176%20452%20171%20447%20166%20L398%20115%20C394%20111%20390%20109%20385%20109%20Z%20M103%20187%20L159%20240%20H238%20C241%20218%20249%20196%20262%20192%20C268%20190%20272%20196%20275%20208%20L275%20238%20Z%20M275%20238%20L275%20208%20C278%20196%20282%20190%20288%20192%20C301%20196%20309%20218%20312%20240%20H391%20L447%20187%20Z%20M238%20240%20H312%20V430%20C312%20435%20316%20439%20321%20439%20H321%20C316%20439%20312%20435%20312%20430%20V240%20Z%20%22%20%2F%3E%3C%2Fsvg%3E",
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
