/* Tazvera wallet · app/crypto/keystore.js · MIT License · https://github.com/tazvera/tazvera-wallet */
/* The one door for locking and unlocking a wallet key. The file format is the standard Ethereum
   keystore (version 3) that ethers writes, so old keystores still open and nothing about the
   algorithm changes here. Every caller uses this module; none calls ethers' keystore functions directly. */
(function () {
  "use strict";
  function eth() {
    if (!window.ethers) throw new Error("ethers is not loaded");
    return window.ethers;
  }
  window.TzKeystore = {
    /* lock a wallet object (keeps its mnemonic, as before) */
    seal: function (wallet, secret) { return wallet.encrypt(secret); },
    /* lock a bare key (no mnemonic), with optional scrypt settings */
    sealKey: function (address, privateKey, secret, opts) {
      return eth().encryptKeystoreJson({ address: address, privateKey: privateKey }, secret, opts);
    },
    /* unlock a keystore JSON; rejects on a wrong secret */
    open: function (json, secret) { return eth().Wallet.fromEncryptedJson(json, secret); },
    /* wrap a keystore JSON with this device's non-extractable key (app/js/features/device-key.js).
       Nothing calls these yet: they are the building block for the device-key step. */
    /* A stored wallet is either the plain keystore JSON (today) or an envelope {v:2, address, dk} whose
       keystore JSON is wrapped with the device key. The address stays visible so the sync check still works. */
    envelope: function (address, box) { return JSON.stringify({ v: 2, address: address, dk: box }); },
    isEnvelope: function (stored) {
      try { var j = JSON.parse(stored || "null"); return !!j && j.v === 2 && !!j.dk; } catch (e) { return false; }
    },
    /* Open a stored wallet with the PIN. An envelope also needs this device's key; rejects if it is missing. */
    openStored: function (stored, secret) {
      if (!this.isEnvelope(stored)) return this.open(stored, secret);
      var self = this;
      if (!window.DeviceKey) return Promise.reject(new Error("device key is not loaded"));
      return window.DeviceKey.existing().then(function (key) {
        if (!key) throw new Error("device key missing");
        return self.unwrapFor(key, JSON.parse(stored).dk);
      }).then(function (json) { return self.open(json, secret); });
    },
    wrapFor: function (deviceKey, json) {
      if (!window.DeviceKey) return Promise.reject(new Error("device key is not loaded"));
      return window.DeviceKey.seal(deviceKey, String(json));
    },
    unwrapFor: function (deviceKey, box) {
      if (!window.DeviceKey) return Promise.reject(new Error("device key is not loaded"));
      return window.DeviceKey.unseal(deviceKey, box);
    }
  };
})();
