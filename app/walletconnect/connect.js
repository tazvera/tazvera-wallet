/* Tazvera wallet · app/walletconnect/connect.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Developer switch by link only: ?wc=1 turns the WalletConnect flag on in this browser, ?wc=0 turns it off.
   Stored only in this browser's localStorage. Without ?wc= nothing changes. The address is then cleaned and the page reloads. */
(function(){
 if(typeof location==="undefined"||typeof localStorage==="undefined")return;
 var m=null;try{m=new URLSearchParams(location.search).get("wc")}catch(e){return}
 if(m!=="1"&&m!=="0")return;
 try{if(m==="1")localStorage.removeItem("tz_wc_on");else localStorage.setItem("tz_wc_on","0")}catch(e){}
 try{var u=new URL(location.href);u.searchParams.delete("wc");location.replace(u.pathname+u.search+u.hash)}catch(e){}
})();
/* WalletConnect, step 2 (sessions only): a site may ask to connect; the user approves or rejects on a Tazvera screen.
   Approving shares the address and the chain list. There are still no requests, no signing and no keys.
   On by default. ?wc=0 turns it off in this browser (tz_wc_on = "0"). The bundle loads only when
   the dApps screen opens. / WalletConnect, चरण 1: सिर्फ़ जुड़ाव। कोई सेशन, अनुरोध, साइनिंग या कुंजी नहीं। */

Object.assign(L.en,{
 wcConnecting:"Relay: connecting",
 wcIdle:"Relay: idle",
 wcSiteOn:"Connected",wcDiagH:"Diagnostics",
 wcConnected:"Relay: connected",
 wcFailed:"Relay: not connected",wcSessNone:"Session: none",wcSessOn:"Session: active",
 wcNoBundle:"WalletConnect: bundle did not load",
 wcNoRelay:"WalletConnect: relay unreachable",wcMore:"+%n more",
 wcInitFail:"WalletConnect: init failed",
 wcAskT:"Connection request",
 wcAskS:"This site wants to connect to your wallet. It will see your address and the networks below. It cannot move money or sign anything without asking you again.",
 wcOk:"Connect",
 wcNo:"Reject",
 wcLocked:"Unlock the wallet first, then ask the site to connect again.",
 wcUnsup:"None of the networks requested is available in Tazvera.",
 wcUnsupMethod:"This dApp needs %m, which Tazvera does not support. Nothing was shared.",
 wcUnsupNs:"This dApp asks for a kind of network that Tazvera does not support. Nothing was shared.",
 wcDone:"Connected.",
 wcWait:"Connecting… keep this open",
 wcFail:"Could not connect. Nothing was shared.",
 wcVerOk:"Checked with WalletConnect: this address is verified.",
 wcVerNo:"This site is not verified. Only connect if you trust it.",
 wcMismatch:"The site name and address do not match. Connection refused.",
 wcOriginT:"Address (checked by WalletConnect)",
 wcOriginNone:"Not verified",
 wcClaimT:"What the site says it is"
});
Object.assign(L.hi,{
 wcConnecting:"रिले: जुड़ रहा है",
 wcIdle:"रिले: खाली (पेयर होने पर जुड़ेगा)",
 wcSiteOn:"कनेक्टेड",wcDiagH:"जाँच (तकनीकी)",
 wcConnected:"रिले: जुड़ गया",
 wcFailed:"रिले: नहीं जुड़ा",wcSessNone:"सेशन: कोई नहीं",wcSessOn:"सेशन: सक्रिय",
 wcNoBundle:"WalletConnect: bundle did not load",
 wcNoRelay:"WalletConnect: relay unreachable",wcMore:"+%n और",
 wcInitFail:"WalletConnect: init failed",
 wcAskT:"कनेक्शन की माँग",
 wcAskS:"यह साइट आपके वॉलेट से जुड़ना चाहती है। उसे आपका पता और नीचे की नेटवर्क सूची दिखेगी। आपसे दोबारा पूछे बिना वह पैसा नहीं भेज सकती और कुछ साइन नहीं कर सकती।",
 wcOk:"जुड़ें",
 wcNo:"अस्वीकार",
 wcLocked:"पहले वॉलेट अनलॉक करें, फिर साइट से दोबारा जुड़ने को कहें।",
 wcUnsup:"माँगे गए नेटवर्कों में से कोई भी Tazvera में उपलब्ध नहीं है।",
 wcUnsupMethod:"यह dApp %m माँगता है, जिसे Tazvera सपोर्ट नहीं करता। कुछ भी साझा नहीं हुआ।",
 wcUnsupNs:"यह dApp ऐसे नेटवर्क का प्रकार माँगता है जिसे Tazvera सपोर्ट नहीं करता। कुछ भी साझा नहीं हुआ।",
 wcDone:"जुड़ गया।",
 wcWait:"जुड़ रहा है… इसे खुला रखें",
 wcFail:"जुड़ नहीं सका। कुछ भी साझा नहीं हुआ।",
 wcVerOk:"WalletConnect से जाँचा गया: यह पता सत्यापित है।",
 wcVerNo:"यह साइट सत्यापित नहीं है। जुड़ें तभी जब आप इस पर भरोसा करते हों।",
 wcMismatch:"साइट का नाम और पता मैच नहीं करते। कनेक्शन से मना किया गया।",
 wcOriginT:"पता (WalletConnect से जाँचा गया)",
 wcOriginNone:"सत्यापित नहीं",
 wcClaimT:"साइट ने खुद जो बताया"
});

var WC_TIMEOUT_MS = 20000;
var WC_STATE = "connecting";
var WC_STARTED = false;
var WC_KIT = null;
/* why it failed: "bundle" (#1), "relay" (#2, no connection in time), "init" (#3). A closed socket alone is "idle". */
var WC_REASON = "";
var WC_DETAIL = "";
var WC_PHASE = "";
var WC_T0 = 0;

/* default off: the flag must be set on purpose in this browser */
/* on by default; ?wc=0 writes the off switch (tz_wc_on = "0") and ?wc=1 removes it */
function wcOn(){ try { return localStorage.getItem("tz_wc_on")!=="0" } catch(e){ return true } }

var WC_REASON_KEY = {bundle:["wcNoBundle","#1"], relay:["wcNoRelay","#2"], init:["wcInitFail","#3"]};
function wcLabel(s){
  if(s==="connected") return t("wcConnected");
  if(s==="idle") return t("wcIdle");
  if(s!=="failed") return t("wcConnecting");
  var r = WC_REASON_KEY[WC_REASON];
  return r ? t(r[0])+" · "+r[1]+(WC_DETAIL?" · "+WC_DETAIL:"") : t("wcFailed");
}

/* dApps screen: only the sites that are connected, and a red line for a real error. Nothing when no site is connected. */
function wcStatusHTML(){
  if(!wcOn()) return "";
  return '<div id="wcBlock">'+wcBlockInner()+'</div>';
}
function wcBlockInner(){
  var out = wcSiteLines();
  if(WC_STATE==="failed") out += '<div class="tz-wc-status" data-state="failed" data-reason="'+esc(WC_REASON)+'" role="status">'+esc(wcLabel("failed"))+'</div>';
  return out;
}
function wcSiteLines(){
  var sess = {}; try { sess = WC_KIT ? (WC_KIT.getActiveSessions() || {}) : {} } catch(e){ sess = {} }
  return Object.keys(sess).map(function(k){
    var m = (sess[k] && sess[k].peer && sess[k].peer.metadata) || {};
    var host = String(m.url || m.name || "").replace(/^https?:\/\//,"").replace(/\/.*$/,"");
    return '<div class="tz-wc-status" data-state="connected" role="status">'+esc((host || "dApp")+" · "+t("wcSiteOn"))+'</div>';
  }).join("");
}
function wcRepaint(){ var el = typeof document !== "undefined" && document.getElementById("wcBlock"); if(el) el.innerHTML = wcBlockInner() }
/* Settings → Diagnostics: the technical lines (relay and session), moved here, not deleted */
function wcDiagHTML(){
  if(!wcOn()) return "";
  return '<div class="day">'+esc(t("wcDiagH"))+'</div><div class="card" style="padding:12px 16px">'+
    '<div class="tz-wc-status" id="wcStatus" role="status" aria-live="polite" data-state="'+WC_STATE+'" data-reason="'+(WC_STATE==="failed"?WC_REASON:"")+'">'+esc(wcLabel(WC_STATE))+'</div>'+
    '<div class="tz-wc-status" id="wcSess" role="status" aria-live="polite">'+esc(wcSessLabel())+'</div></div>';
}
/* the session line: a site is connected only when a session exists, not when the relay is up */
function wcSessLabel(){
  var n = 0; try { n = WC_KIT ? Object.keys(WC_KIT.getActiveSessions() || {}).length : 0 } catch(e){ n = 0 }
  return n ? t("wcSessOn")+" · "+n : t("wcSessNone");
}
function wcSessRefresh(){ var el = typeof document !== "undefined" && document.getElementById("wcSess"); if(el) el.textContent = wcSessLabel(); wcRepaint() }

function wcTrace(msg){ if(typeof tzLog === "function") tzLog(msg) }
function wcSet(s){
  WC_STATE = s;
  wcTrace("wc: " + s + (s === "failed" ? " (" + WC_REASON + ")" : "") + " at " + Math.round((Date.now() - WC_T0) / 100) / 10 + "s");
  if(s!=="failed"){ WC_REASON = ""; WC_DETAIL = "" }
  var el = document.getElementById("wcStatus");
  if(el){ el.textContent = wcLabel(s); el.setAttribute("data-state", s); el.setAttribute("data-reason", s==="failed"?WC_REASON:"") }
  wcRepaint();
}
/* the error text of a failed relay or init call, shortened for the status line */
function wcErrText(e){ var m = e && (e.message || e.reason || e.code); return String(m || e || "error").slice(0, 70) }
function wcFailWith(reason, detail){ WC_REASON = reason; WC_DETAIL = detail || ""; wcSet("failed") }

/* loads the bundle once, only when needed */
function wcLoadBundle(){
  if(window.TAZVERA_WC) return Promise.resolve();
  return new Promise(function(resolve, reject){
    var s = document.createElement("script");
    s.src = "app/walletconnect/tazvera-walletkit.js";
    s.onload = function(){ window.TAZVERA_WC ? resolve() : reject(new Error("bundle")) };
    s.onerror = function(){ reject(new Error("load")) };
    document.head.appendChild(s);
  });
}

/* Debug switch, off by default. To turn it on in this browser's console: localStorage.setItem("tz_wc_debug","1"), then reload. */
function wcDebugOn(){ try { return localStorage.getItem("tz_wc_debug")==="1" } catch(e){ return false } }
function wcLogLevel(){ return wcDebugOn() ? "debug" : "silent" }
function wcLog(){ if(wcDebugOn() && typeof console !== "undefined") console.log.apply(console, ["[tz-wc]"].concat([].slice.call(arguments))) }

/* starts once per page. Says "connected" once WalletKit is ready. A failure names its reason. */
function wcStart(){
  if(!wcOn() || WC_STARTED){ wcTrace("wc: start skipped (" + (wcOn() ? "already started" : "off") + ")"); return }
  WC_STARTED = true;
  WC_T0 = Date.now();
  wcTrace("wc: start");
  WC_PHASE = "bundle";
  wcSet("connecting");
  var timer = setTimeout(function(){
    if(WC_STATE==="connected") return;
    /* still loading the file: bundle; otherwise the relay did not answer in time */
    wcFailWith(WC_PHASE==="bundle" ? "bundle" : "relay", WC_PHASE==="bundle" ? "" : "timeout");
  }, WC_TIMEOUT_MS);
  wcLoadBundle().then(function(){
    WC_PHASE = "init";
    var W = window.TAZVERA_WC;
    if(!W || !W.Core || !W.WalletKit) throw new Error("bundle");
    var core = new W.Core({ projectId: WC_PROJECT_ID, relayUrl: WC_RELAY, logger: wcLogLevel() });
    core.relayer.on("relayer_connect", function(){ clearTimeout(timer); wcSet("connected") });
    /* Reown: the relay socket closes on its own until a pairing needs it. That is normal, so it is idle, not a failure. */
    core.relayer.on("relayer_disconnect", function(){ if(WC_STATE!=="failed") wcSet("idle") });
    return W.WalletKit.init({ core: core, metadata: WC_META }).then(function(kit){
      WC_KIT = kit; kit.on("session_proposal", wcOnProposal); kit.on("session_request", wcOnRequest); kit.on("session_update", wcSessRefresh); kit.on("session_delete", wcSessRefresh); kit.on("session_expire", wcSessRefresh);
      /* WalletKit opens the relay itself when a pairing needs it. We do not call core.relayer.connect(): it is internal,
         and a second socket closes the first one. Ready once init resolves; an unpaired wallet may show a disconnect, which is normal. */
      clearTimeout(timer); wcSet("connected");
    });
  }).catch(function(e){
    clearTimeout(timer);
    /* before init starts, the file did not load (#1); after that, init failed (#3); the error text is shown */
    wcFailWith(WC_PHASE==="bundle" ? "bundle" : "init", WC_PHASE==="bundle" ? "" : wcErrText(e));
  });
}

/* ---- sessions (step 2) ---- */
/* ---- chain list: every real network in networks.js (NETS), by its eip155 id. Mainnet beta gate unchanged. ---- */
var WC_CHAINS_FALLBACK = {"eip155:56":"BNB Smart Chain","eip155:1":"Ethereum","eip155:97":"BNB Testnet","eip155:11155111":"Sepolia","eip155:8118":"Shardeum Mainnet","eip155:8119":"Shardeum Testnet"};
function wcChainMap(){
  var out = {}, nets = (typeof NETS !== "undefined" && NETS) || {};
  Object.keys(nets).forEach(function(k){ var n = nets[k]; if(n && n.dec && n.kind !== "solana") out["eip155:" + n.dec] = n.name });
  return Object.keys(out).length ? out : WC_CHAINS_FALLBACK;
}
function wcChainName(c){ return wcChainMap()[c] || "" }
/* every chain in networks.js is offered; there is no beta gate for Shardeum Mainnet any more (removed in #109) */
function wcChainOk(c){ return !!wcChainMap()[c] }
/* a dApp asks to switch network: the user confirms on the same sheet as the Android bridge. No key, no signature. */
function wcSwitchChain(topic, args, ok, bad, method){
  var want = String((args[0] && args[0].chainId) || "").toLowerCase(), net = null, list = (typeof NETS !== "undefined" && NETS) || {};
  Object.keys(list).forEach(function(k){ if(String(list[k].chainId).toLowerCase() === want) net = list[k] });
  if(!net) return bad(4902, "This network is not in the Tazvera wallet");
  /* A supported wallet network is not automatically part of this dApp's approved session. */
  if(!wcSessionPermission(topic, "eip155:" + String(net.dec), method, "")) return bad(4100, "Target network is outside the approved WalletConnect session");
  if(typeof window === "undefined" || !window.tazveraProvider) return bad(4900, "Wallet is not ready");
  wcConfirmSheet(t("wcNetT"), wcSiteOf(topic), [[t("wcNetT"), net.name]], "", function(){
    window.tazveraProvider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: net.chainId }] }).then(function(){
      ok(null);
      wcEmitChain(topic, net.dec);
    }, function(){ bad(4902, "Could not switch network") });
  }, function(){ bad(4001, "User rejected") });
}
/* tells the dApp that the chain changed; the session stays the same */
function wcEmitChain(topic, dec){
  try { WC_KIT.emitSessionEvent({ topic: topic, event: { name: "chainChanged", data: dec }, chainId: "eip155:" + dec }) } catch(e){}
}
/* Changing the account of a connected site. Reown: the new account must be in the session first (updateSession),
   and only then is accountsChanged sent. Order matters: updateSession, then emitSessionEvent. Only the
   user's own "change wallet" action calls this; nothing changes on its own. Returns a promise. */
function wcSetAccount(topic, addr){
  var a = String(addr || "");
  if(!/^0x[0-9a-fA-F]{40}$/.test(a) || !WC_KIT ||
     typeof WC_KIT.getActiveSessions !== "function" ||
     typeof WC_KIT.updateSession !== "function" ||
     typeof WC_KIT.emitSessionEvent !== "function") return Promise.reject(new Error("invalid account update"));
  var ss = WC_KIT.getActiveSessions() || {}, s = ss[topic];
  if(!s || !s.namespaces || !s.namespaces.eip155) return Promise.reject(new Error("no session"));
  var eip = s.namespaces.eip155;
  var chains = Array.isArray(eip.chains) ? eip.chains.slice() : [];
  if(!chains.length || chains.some(function(c){ return typeof c !== "string" || !/^eip155:[1-9][0-9]*$/.test(c) }) ||
     chains.some(function(c, i){ return chains.indexOf(c) !== i })) return Promise.reject(new Error("invalid session chains"));
  /* A wallet account change revokes every previously shared account. Only the newly selected
     account remains authorized on each chain in the session. */
  var accounts = chains.map(function(c){ return c + ":" + a });
  var ns = { eip155: { chains: chains, methods: Array.isArray(eip.methods) ? eip.methods.slice() : [],
    events: Array.isArray(eip.events) ? eip.events.slice() : [], accounts: accounts } };
  return Promise.resolve(WC_KIT.updateSession({ topic: topic, namespaces: ns })).then(function(){
    /* WalletConnect events are chain-scoped: notify every chain in the updated namespace. */
    return chains.reduce(function(p, chain){
      return p.then(function(){
        return WC_KIT.emitSessionEvent({ topic: topic, event: { name: "accountsChanged", data: [a] }, chainId: chain });
      });
    }, Promise.resolve());
  });
}

/* The session we offer. Rules:
   - every REQUIRED chain must be one Tazvera supports; otherwise the whole proposal is refused (no silent drop)
   - any REQUIRED method or event, or any required namespace other than eip155, is refused (we support none of them)
   - optional chains we do not support are simply left out
   - the session has no methods and no events, so nothing can be signed in this step
   Returns null when the proposal must be refused. Pure function. */
var WC_METHODS = ["eth_accounts","eth_requestAccounts","eth_chainId","personal_sign","eth_sendTransaction","eth_signTypedData_v4","wallet_switchEthereumChain","wallet_addEthereumChain","wallet_watchAsset","eth_getBalance","eth_call","eth_blockNumber","eth_gasPrice","eth_estimateGas"];
var WC_EVENTS = ["accountsChanged","chainChanged"];
/* why the last proposal was refused, so the message can name the cause: {kind: "ns" | "method" | "event" | "net", name} */
var WC_REFUSE = null;
function wcBuildNamespaces(params, addr){
  WC_REFUSE = null;
  var rq = (params && params.requiredNamespaces) || {};
  var req = rq.eip155 || {};
  var opt = (params && params.optionalNamespaces && params.optionalNamespaces.eip155) || {};
  if(Object.keys(rq).some(function(k){ return k !== "eip155" })){ WC_REFUSE = {kind:"ns"}; return null }
  /* a required method or event we do not serve refuses the whole proposal; optional ones we do not serve are left out */
  var badM = (req.methods || []).filter(function(x){ return WC_METHODS.indexOf(x) < 0 });
  if(badM.length){ WC_REFUSE = {kind:"method", name:badM[0]}; return null }
  var badE = (req.events || []).filter(function(x){ return WC_EVENTS.indexOf(x) < 0 });
  if(badE.length){ WC_REFUSE = {kind:"event", name:badE[0]}; return null }
  var reqChains = req.chains || [];
  if(reqChains.some(function(c){ return !wcChainOk(c) })){ WC_REFUSE = {kind:"net"}; return null }
  var all = reqChains.concat((opt.chains || []).filter(wcChainOk));
  var chains = all.filter(function(c, i){ return all.indexOf(c) === i });
  if(!chains.length){ WC_REFUSE = {kind:"net"}; return null }
  var methods = (req.methods || []).concat((opt.methods || []).filter(function(x){ return WC_METHODS.indexOf(x) >= 0 }));
  methods = methods.filter(function(x, i){ return methods.indexOf(x) === i });
  var events = (req.events || []).concat((opt.events || []).filter(function(x){ return WC_EVENTS.indexOf(x) >= 0 }));
  events = events.filter(function(x, i){ return events.indexOf(x) === i });
  return { eip155: { chains: chains, accounts: chains.map(function(c){ return c + ":" + addr }), methods: methods, events: events } };
}

/* the message for a refused proposal: names the method or event that caused it */
function wcRefuseMsg(){
  var r = WC_REFUSE || {};
  if(r.kind === "method" || r.kind === "event") return t("wcUnsupMethod").replace("%m", String(r.name));
  if(r.kind === "ns") return t("wcUnsupNs");
  return t("wcUnsup");
}

function wcHost(u){ try { return new URL(String(u)).hostname.toLowerCase() } catch(e){ return "" } }

/* What the screen may show as the site's address. It comes from WalletConnect's check (verifyContext), never from the site's own metadata.
   state: "verified" (green) · "unverified" (yellow) · "mismatch" (red, refused)
   host: the checked address (only when verified) · claim: what the site says it is */
function wcVerify(p){
  var v = (p && p.verifyContext && p.verifyContext.verified) || {};
  var meta = (p && p.proposer && p.proposer.metadata) || {};
  var claim = wcHost(meta.url), real = wcHost(v.verifyUrl), val = String(v.validation || "UNKNOWN");
  if(v.isScam || val === "INVALID") return { state: "mismatch", host: real, claim: claim };
  if(real && claim && real !== claim) return { state: "mismatch", host: real, claim: claim };
  if(val === "VALID" && real) return { state: "verified", host: real, claim: claim };
  return { state: "unverified", host: "", claim: claim };
}

function wcReject(id, msg){
  try { WC_KIT && WC_KIT.rejectSession({ id: id, reason: { code: 5000, message: msg || "User rejected" } }) } catch(e){}
}

/* Proposal IDs are one-shot. Keep a bounded replay guard and allow only one
   approval sheet at a time because the wallet has a single global sheet. */
var WC_PROPOSAL_SEEN = Object.create(null);
var WC_PROPOSAL_SEEN_ORDER = [];
var WC_PROPOSAL_ACTIVE = null;
function wcProposalClaim(id){
  var key = String(id);
  if(WC_PROPOSAL_SEEN[key]) return false;
  WC_PROPOSAL_SEEN[key] = true;
  WC_PROPOSAL_SEEN_ORDER.push(key);
  if(WC_PROPOSAL_SEEN_ORDER.length > 128){
    var expired = WC_PROPOSAL_SEEN_ORDER.shift();
    delete WC_PROPOSAL_SEEN[expired];
  }
  return true;
}
function wcProposalFinish(id){
  if(WC_PROPOSAL_ACTIVE === String(id)) WC_PROPOSAL_ACTIVE = null;
}

/* A site asks to connect. Refused when the wallet is locked, the chains or methods cannot be served, or the site's identity does not match. */
/* the wallet label for the approval sheet: name and short address */
function wcWalletLabel(addr){
  var a = String(addr || "");
  var w = (typeof wList === "function" ? wList() : []).filter(function(x){ return String(x.addr).toLowerCase() === a.toLowerCase() })[0];
  return (w ? w.name + " · " : "") + (a ? a.slice(0, 6) + "…" + a.slice(-4) : "");
}
function wcOnProposal(ev){
  var p = (ev && ev.params) || ev || {};
  var id = p.id != null ? p.id : (ev && ev.id);
  if(id == null) return;
  if(!wcProposalClaim(id)){ wcTrace("proposal: duplicate ignored"); return }
  if(WC_PROPOSAL_ACTIVE !== null){
    wcReject(id, "Another connection request is already being reviewed");
    wcTrace("proposal: concurrent request rejected");
    return;
  }
  if(typeof CPW === "undefined" || !CPW.unlocked()){ wcReject(id, "Wallet is locked"); toast(t("wcLocked")); return }
  wcTrace("proposal: connect sheet");
  var ns = wcBuildNamespaces(p, CPW.address());
  if(!ns){ wcReject(id, "Unsupported request"); toast(wcRefuseMsg()); return }
  var vf = wcVerify(p);
  /* a long network list would push Connect off the screen: the first 3 show, the rest open with <details> */
  var chainRow = function(c){ return '<div class="srow kvrow"><span>'+esc(t("sgChain"))+'</span><b>'+esc(wcChainName(c))+'</b></div>' };
  var allCh = ns.eip155.chains, rows = allCh.slice(0, 3).map(chainRow).join("");
  if(allCh.length > 3) rows += '<details class="wcmore"><summary>'+esc(t("wcMore").replace("%n", String(allCh.length - 3)))+'</summary>'+allCh.slice(3).map(chainRow).join("")+'</details>';
  var origin = '<div class="srow kvrow"><span>'+esc(t("wcOriginT"))+'</span><b>'+esc(vf.host || t("wcOriginNone"))+'</b></div>'+
    '<div class="srow kvrow"><span>'+esc(t("wcsWallet"))+'</span><b>'+esc(wcWalletLabel(CPW.address()))+'</b></div>';
  var claim = '<div class="srow kvrow"><span>'+esc(t("wcClaimT"))+'</span><b>'+esc(vf.claim || "-")+'</b></div>';
  WC_PROPOSAL_ACTIVE = String(id);
  if(vf.state === "mismatch"){
    wcReject(id, "Site identity mismatch");
    sheet('<div class="grab"></div><div class="sht">'+esc(t("wcAskT"))+'</div>'+origin+claim+
      '<div class="sgwarn"><b>'+esc(t("wcMismatch"))+'</b></div>'+
      '<div class="sgb"><button class="btnw" id="wcNo">'+esc(t("wcNo"))+'</button></div>', true);
    $("wcNo").onclick = function(){ wcProposalFinish(id); closeSheet() };
    return;
  }
  var badge = vf.state === "verified"
    ? '<div style="color:#4CF07A;font-weight:700;margin:8px 0">'+esc(t("wcVerOk"))+'</div>'
    : '<div class="sgwarn"><b>'+esc(t("wcVerNo"))+'</b></div>';
  sheet('<div class="grab"></div><div class="sht">'+esc(t("wcAskT"))+'</div>'+badge+origin+claim+rows+
    '<div class="note2">'+esc(t("wcAskS"))+'</div>'+
    '<div class="sgb wcsgb"><button class="btnw" id="wcNo">'+esc(t("wcNo"))+'</button><button class="btn" id="wcOk">'+esc(t("wcOk"))+'</button></div>', true);
  $("wcNo").onclick = function(){ wcReject(id); wcProposalFinish(id); closeSheet() };
  $("wcOk").onclick = function(){
    var btn = $("wcOk");
    if(btn.disabled) return;
    var go = function(){
      /* the sheet stays open until the approval settles; a second tap does nothing meanwhile */
      btn.disabled = true; btn.textContent = t("wcWait");
      var p;
      try { p = WC_KIT.approveSession({ id: id, namespaces: ns }) } catch(e) { p = Promise.reject(e) }
      /* on failure only a message: no second reject for the same request */
      p.then(
        function(session){ wcLog("approved", "id", id, "topic", session && session.topic); wcProposalFinish(id); closeSheet(); toast(t("wcDone")); wcSessRefresh() },
        function(e){ console.error("[tz-wc] approve failed, id " + id + ": " + wcErrText(e)); wcProposalFinish(id); closeSheet(); toast(t("wcFail")) });
    };
    if(typeof CPW === "undefined"){ wcReject(id, "Wallet is locked"); wcProposalFinish(id); closeSheet(); toast(t("wcLocked")); return }
    if(CPW.unlocked()) return go();
    /* the wallet locked while the sheet stayed open (idle lock): ask the PIN here and continue, instead of rejecting */
    askPin(t("wcOk"), t("wcPinS"), async function(pin, fail){
      try { await CPW.unlock(pin) } catch(e) { return fail(t("pinBad")) }
      try { sessionStorage.setItem("v2_unl", "1") } catch(e) {}
      go();
    });
  };
}

/* ---- requests from a connected site: reads are answered; signing needs a confirmation and the PIN ---- */
function wcSiteOf(topic){ if(String(topic).indexOf("site:")===0) return String(topic).slice(5); try { var ss = WC_KIT.getActiveSessions(); var s = ss && ss[topic]; return wcHost(s && s.peer && s.peer.metadata && s.peer.metadata.url) } catch(e){ return "" } }
function wcReply(topic, id, result, err){ wcTrace("reply: " + (err ? "error " + (err.code || "") + " " + String(err.message || "").slice(0, 60) : "ok")); try { WC_KIT.respondSessionRequest({ topic: topic, response: err ? { id: id, jsonrpc: "2.0", error: err } : { id: id, jsonrpc: "2.0", result: result } }) } catch(e){} }
function wcHexToText(h){ try { var b = new Uint8Array(h.slice(2).match(/.{1,2}/g).map(function(x){ return parseInt(x, 16) })); return new TextDecoder().decode(b) } catch(e){ return h } }
function wcConfirmSheet(title, site, rows, warn, onOk, onNo){
  wcTrace("sheet: " + String(title || "").slice(0, 40) + " shown");
  sheet('<div class="grab"></div><div class="sht">'+esc(title)+'</div><div class="srow kvrow"><span>'+esc(t("wcSiteT"))+'</span><b>'+esc(site || "-")+'</b></div>'+
    rows.map(function(r){ return r[2] ? '<div class="srow kvrow" style="flex-direction:column;align-items:stretch"><span>'+esc(r[0])+'</span><div style="max-height:40vh;overflow:auto;white-space:pre-wrap;word-break:break-word;font-size:13px;padding:8px;border:1px solid var(--line,#2a332e);border-radius:10px;margin-top:6px">'+esc(r[1])+'</div></div>' : '<div class="srow kvrow"><span>'+esc(r[0])+'</span><b style="word-break:break-all">'+esc(r[1])+'</b></div>' }).join("")+
    (warn ? '<div class="sgwarn"><b>'+esc(warn)+'</b></div>' : '')+
    '<div class="sgb"><button class="btnw" id="wcSNo">'+esc(t("wcRejectBtn"))+'</button><button class="btn" id="wcSOk">'+esc(t("wcSignBtn"))+'</button></div>', true);
  $("wcSNo").onclick = function(){ closeSheet(); onNo() };
  $("wcSOk").onclick = function(){ closeSheet(); onOk() };
}
/* A dApp asks for a signature or a transaction on a network the screen is not showing. The request is not refused:
   the user is asked once; "yes" switches the wallet (the same switch the screen uses) and then the same request goes on.
   "no", an unknown network, or a failed switch refuses it. Returns nothing; calls retry or bad. */
function wcChainFix(topic, want, retry, bad, method, address){
  var chain = "eip155:" + String(want);
  if(!method || !wcSessionPermission(topic, chain, method, address || "")) return bad(4100, "Target network or account is outside the approved WalletConnect session");
  var hex = "0x" + Number(want).toString(16), key = "", list = (typeof NETS !== "undefined" && NETS) || {};
  Object.keys(list).forEach(function(k){ if(list[k] && parseInt(list[k].chainId, 16) === Number(want)) key = k });
  if(!key) return bad(4902, "Switch the Tazvera wallet to this network first");
  var net = list[key];
  wcConfirmSheet(t("wcNeedNetT"), wcSiteOf(topic), [[t("wcNeedNetWhy"), net.name]], "", function(){
    if(!window.tazveraProvider) return bad(4900, "Wallet is not ready");
    window.tazveraProvider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: net.chainId }] }).then(function(){
      if(String(CPW.chainHex()).toLowerCase() !== hex.toLowerCase()) return bad(4902, "Switch the Tazvera wallet to this network first");
      wcEmitChain(topic, Number(want));
      retry();
    }, function(e){ bad((e && e.code) || 4902, String((e && e.message) || "Could not switch network")) });
  }, function(){ bad(4001, "User rejected") });
}
Object.assign(L.en, { wcNeedNetT: "Switch network?", wcNeedNetWhy: "This site wants to work on" });
Object.assign(L.hi, { wcNeedNetT: "नेटवर्क बदलें?", wcNeedNetWhy: "यह साइट इस नेटवर्क पर काम करना चाहती है" });
/* A WalletConnect event is not itself proof of permission. Re-check the negotiated
   session namespace for every request before touching the provider or wallet. */
function wcSessionPermission(topic, chainId, method, address){
  try {
    if(!WC_KIT || typeof WC_KIT.getActiveSessions !== "function") return false;
    var sessions = WC_KIT.getActiveSessions() || {}, session = sessions[topic];
    if(!session) return false;
    var ns = session.namespaces && session.namespaces.eip155;
    if(!ns) return false;
    var chain = String(chainId || "");
    if(!/^eip155:[1-9][0-9]*$/.test(chain)) return false;
    if((ns.chains || []).indexOf(chain) < 0) return false;
    if((ns.methods || []).indexOf(method) < 0) return false;
    var accounts = ns.accounts || [];
    var prefix = chain + ":";
    if(!accounts.some(function(a){ return typeof a === "string" && a.indexOf(prefix) === 0 &&
      (!address || a.toLowerCase() === (prefix + address).toLowerCase()); })) return false;
    return true;
  } catch(e){ return false }
}
function wcOnRequest(ev){
  var topic = ev.topic, id = ev.id, p = (ev.params && ev.params.request) || {}, m = p.method, args = p.params || [];
  wcTrace("request: " + m + " on " + String(topic || "").slice(0, 6) + " chain " + String((ev.params && ev.params.chainId) || ""));
  var chainId = String((ev.params && ev.params.chainId) || "");
  var chainNum = chainId.split(":")[1] || "";
  function ok(r){ wcReply(topic, id, r) }
  function bad(code, msg){ wcReply(topic, id, null, { code: code, message: msg }) }
  if(!wcSessionPermission(topic, chainId, m, "")) return bad(4100, "Request is outside the approved WalletConnect session");
  /* while locked, two calls need no key: "no accounts" (a locked wallet never gives its address) and the chain number */
  if(typeof CPW !== "undefined" && !CPW.unlocked() && m === "eth_accounts") return ok([]);
  if(typeof CPW !== "undefined" && !CPW.unlocked() && m === "eth_chainId") return ok(CPW.chainHex());
  if(typeof CPW === "undefined" || !CPW.unlocked()) return bad(4100, "Wallet is locked");
  var addr = CPW.address();
  if(!wcSessionPermission(topic, chainId, m, addr)) return bad(4100, "Account is not approved for this WalletConnect session");
  if(m === "eth_accounts" || m === "eth_requestAccounts") return ok([addr]);
  if(m === "eth_chainId") return ok(CPW.chainHex());
  if(m === "wallet_switchEthereumChain") return wcSwitchChain(topic, args, ok, bad, m);
  /* adding a chain: only the chains Tazvera already has (anything else is refused with 4902) */
  if(m === "wallet_addEthereumChain") return wcSwitchChain(topic, args, ok, bad, m);
  /* showing a token: confirmed by the user; the symbol comes from the chain, never from the dApp */
  if(m === "wallet_watchAsset") return watchAssetFlow(args, ok, bad);
  var READ = ["eth_getBalance","eth_call","eth_blockNumber","eth_gasPrice","eth_estimateGas"];
  if(m !== "personal_sign" && m !== "eth_sendTransaction" && m !== "eth_signTypedData_v4" && READ.indexOf(m) < 0) return bad(4200, "Unsupported method");
  if(String(parseInt(CPW.chainHex(), 16)) !== chainNum) return wcChainFix(topic, chainNum, function(){ wcOnRequest(ev) }, bad, m, addr);
  if(READ.indexOf(m) >= 0){
    if(!window.tazveraProvider) return bad(4900, "Wallet is not ready");
    return window.tazveraProvider.request({ method: m, params: args }).then(ok, function(e){ bad((e && e.code) || -32603, String((e && e.message) || "Request failed")) });
  }
  if(m === "personal_sign") return wcAskSign(topic, args, addr, ok, bad, chainId);
  if(m === "eth_signTypedData_v4") return wcAskTyped(topic, args, addr, ok, bad, chainId);
  return wcAskTx(topic, args, addr, ok, bad, chainId);
}
/* eth_signTypedData_v4: the request is read into rows first; the sheet shows every field and any warning; then the PIN; then the signature. */
/* Revalidate the exact WalletConnect chain, account and method permission at each signing boundary. */
function wcSigningAuthorized(topic, requestChainId, method, addr){
  try {
    var chain = String(requestChainId || "");
    if(!/^eip155:[1-9][0-9]*$/.test(chain)) return false;
    return typeof CPW !== "undefined" && CPW.unlocked() &&
      String(CPW.address()).toLowerCase() === String(addr || "").toLowerCase() &&
      BigInt(CPW.chainHex()).toString(10) === chain.slice(7) &&
      wcSessionPermission(topic, chain, method, addr);
  } catch(e) { return false }
}
function wcAskTyped(topic, args, addr, ok, bad, requestChainId){
  if(!Array.isArray(args) || typeof args[0] !== "string") return bad(-32602, "Invalid typed data parameters");
  var from = args[0];
  if(from.toLowerCase() !== addr.toLowerCase()) return bad(-32602, "Address does not match the wallet");
  if(!wcSigningAuthorized(topic, requestChainId, "eth_signTypedData_v4", addr)) return bad(4100, "Wallet account, network, or session changed; request a new signature");
  var d; try { d = typedParse(args[1]) } catch(e) { return bad(-32602, "Invalid typed data") }
  var cid = d.domain && d.domain.chainId;
  if(cid !== undefined && cid !== null && cid !== ""){
    var rawChain = String(cid), want = "";
    try {
      if(/^0x[0-9a-f]+$/i.test(rawChain)) want = BigInt(rawChain).toString(10);
      else if(/^[0-9]+$/.test(rawChain)) want = BigInt(rawChain).toString(10);
    } catch(e){}
    if(!want || want === "0") return bad(-32602, "Invalid typed data chain");
    var domainChain = "eip155:" + want;
    if(domainChain !== String(requestChainId || "")) return bad(4100, "Typed data chain does not match the approved request chain");
    if(!wcSessionPermission(topic, domainChain, "eth_signTypedData_v4", addr)) return bad(4100, "Typed data chain or account is outside the approved WalletConnect session");
    if(String(parseInt(CPW.chainHex(), 16)) !== want) return bad(4902, "Wallet network does not match the approved request chain");
  }
  var r; try { r = typedRows(d) } catch(e) { return bad(-32602, "Invalid typed data") }
  wcConfirmSheet(t("wcTypedT"), wcSiteOf(topic), r.rows, r.warn.map(function(w){ return t(w) }).join(" "), function(){
    if(!wcSigningAuthorized(topic, requestChainId, "eth_signTypedData_v4", addr)) return bad(4100, "Wallet account, network, or session changed; request a new signature");
    askPin(t("wcTypedT"), t("wcPinS"), async function(pin, fail){
      try { await CPW.verifyPin(pin) } catch(e) { return fail(t("pinBad")) }
      closeSheet();
      try {
        if(!wcSigningAuthorized(topic, requestChainId, "eth_signTypedData_v4", addr)) return bad(4100, "Wallet account, network, or session changed; request a new signature");
        var ty = typedClean(d.types);
        await CPW.approveMessage({ kind: "typed", domain: d.domain, types: ty, value: d.message, primaryType: d.primaryType });
        if(!wcSigningAuthorized(topic, requestChainId, "eth_signTypedData_v4", addr)) return bad(4100, "Wallet account, network, or session changed; request a new signature");
        ok(await CPW.signTypedData(d.domain, ty, d.message, d.primaryType));
      } catch(e) { bad((e && e.code) || -32603, "Signing failed") }
    })
  }, function(){ bad(4001, "User rejected") });
}
function wcAskSign(topic, args, addr, ok, bad, requestChainId){
  if(!Array.isArray(args) || typeof args[0] !== "string" || typeof args[1] !== "string") return bad(-32602, "Invalid message parameters");
  var msg = args[0], from = args[1];
  if(from.toLowerCase() !== addr.toLowerCase()) return bad(-32602, "Address does not match the wallet");
  if(msg.length > 131072) return bad(-32602, "Message is too large to sign safely");
  /* all-hex but an odd number of digits: it is not valid bytes, so refuse it before the sheet shows a wrong text */
  if(/^0x[0-9a-fA-F]*$/.test(msg) && msg.length % 2 === 1) return bad(-32602, "Invalid message");
  if(!wcSigningAuthorized(topic, requestChainId, "personal_sign", addr)) return bad(4100, "Wallet account, network, or session changed; request a new signature");
  var text = /^0x[0-9a-fA-F]*$/.test(msg) ? wcHexToText(msg) : msg;
  wcConfirmSheet(t("wcSignT"), wcSiteOf(topic), [[t("wcLenT"), String(text.length) + " " + t("wcCharsT")], [t("wcMsgT"), text, true]], t("wcSignWarn"), function(){
    if(!wcSigningAuthorized(topic, requestChainId, "personal_sign", addr)) return bad(4100, "Wallet account, network, or session changed; request a new signature");
    askPin(t("wcSignT"), t("wcPinS"), async function(pin, fail){
      try { await CPW.verifyPin(pin) } catch(e) { return fail(t("pinBad")) }
      closeSheet();
      try {
        if(!wcSigningAuthorized(topic, requestChainId, "personal_sign", addr)) return bad(4100, "Wallet account, network, or session changed; request a new signature");
        await CPW.approveMessage({ kind: "personal", msg: msg });
        if(!wcSigningAuthorized(topic, requestChainId, "personal_sign", addr)) return bad(4100, "Wallet account, network, or session changed; request a new signature");
        ok(await CPW.signMessage(msg));
      } catch(e) { bad((e && e.code) || -32603, "Signing failed") }
    })
  }, function(){ bad(4001, "User rejected") });
}
/* ---- what a contract call does: its first 4 bytes, and the known ones decoded.
   Selectors were checked with ethers.id() on the bundled ethers.min.js. Anything not in this list
   is shown as unknown, with the strong warning. ---- */
var WC_KNOWN_CALLS = {
  "0x095ea7b3":{n:"approve",a:["address","uint"]},
  "0xa9059cbb":{n:"transfer",a:["address","uint"]},
  "0x23b872dd":{n:"transferFrom",a:["address","address","uint"]},
  "0x39509351":{n:"increaseAllowance",a:["address","uint"]},
  "0xa22cb465":{n:"setApprovalForAll",a:["address","bool"]},
  "0x38ed1739":{n:"swapExactTokensForTokens",swap:true},
  "0x8803dbee":{n:"swapTokensForExactTokens",swap:true},
  "0x18cbafe5":{n:"swapExactTokensForETH",swap:true},
  "0x7ff36ab5":{n:"swapExactETHForTokens",swap:true},
  "0xfb3bdb41":{n:"swapETHForExactTokens",swap:true},
  "0xac9650d8":{n:"multicall",swap:true}
};
var WC_UINT_MAX_HALF = 0x8000000000000000000000000000000000000000000000000000000000000000n;
function wcDecodeCall(data){
  var h = String(data || "").toLowerCase(), sel = h.slice(0, 10), body = h.slice(10);
  var k = WC_KNOWN_CALLS[sel], rows = [[t("wcSelT"), sel]];
  if(!k) return { rows: rows.concat([[t("wcFnT"), t("wcUnknownFn")]]), warn: t("wcUnknownWarn") };
  rows.push([t("wcFnT"), k.n]);
  if(k.swap) return { rows: rows, warn: t("wcSwapWarn") };
  var words = body.length / 64;
  if(body.length % 64 !== 0 || words !== k.a.length) return { rows: rows, warn: t("wcMalformedWarn") };
  var vals = [], i, w;
  for(i = 0; i < k.a.length; i++){
    w = body.slice(i * 64, i * 64 + 64);
    if(k.a[i] === "address"){
      if(w.slice(0, 24) !== "000000000000000000000000") return { rows: rows, warn: t("wcMalformedWarn") };
      vals.push("0x" + w.slice(24));
    } else if(k.a[i] === "bool"){
      vals.push(BigInt("0x" + w) !== 0n);
    } else {
      vals.push(BigInt("0x" + w));
    }
  }
  function amt(v){ return v >= WC_UINT_MAX_HALF ? t("wcUnlimT") : v.toString() + " " + t("wcRawT") }
  if(k.n === "approve" || k.n === "increaseAllowance"){
    var unl = vals[1] >= WC_UINT_MAX_HALF;
    rows.push([t("wcSpenderT"), vals[0]], [t("wcAllowT"), amt(vals[1])]);
    return { rows: rows, warn: unl ? t("wcUnlimWarn") : t("wcApproveWarn") };
  }
  if(k.n === "transfer"){
    rows.push([t("wcRecvT"), vals[0]], [t("wcAmtT"), amt(vals[1])]);
    return { rows: rows, warn: t("wcDataWarn") };
  }
  if(k.n === "transferFrom"){
    rows.push([t("wcFromT"), vals[0]], [t("wcRecvT"), vals[1]], [t("wcAmtT"), amt(vals[2])]);
    return { rows: rows, warn: t("wcDataWarn") };
  }
  if(k.n === "setApprovalForAll"){
    rows.push([t("wcOpT"), vals[0]], [t("wcApprovedT"), vals[1] ? t("wcYesT") : t("wcNoT")]);
    return { rows: rows, warn: vals[1] ? t("wcApprAllWarn") : t("wcDataWarn") };
  }
  return { rows: rows, warn: t("wcDataWarn") };
}
function wcAskTx(topic, args, addr, ok, bad, requestChainId){
  var raw = args[0] || {}, from = String(raw.from || ""), to = String(raw.to || "");
  if(from.toLowerCase() !== addr.toLowerCase()) return bad(-32602, "Address does not match the wallet");
  if(!/^0x[0-9a-fA-F]{40}$/.test(to)) return bad(-32602, "Invalid recipient");
  var allowed = ["from","to","value","data","nonce","chainId","gas","gasLimit","gasPrice","maxFeePerGas","maxPriorityFeePerGas","type","accessList"];
  if(Object.keys(raw).some(function(k){ return allowed.indexOf(k) < 0 })) return bad(-32602, "Transaction contains unsupported fields");
  function quantity(v, name){
    if(v === undefined || v === null || v === "") return null;
    var s = String(v);
    if(!/^(0x[0-9a-fA-F]+|[0-9]+)$/.test(s)) throw new Error("Invalid " + name);
    var n = BigInt(s);
    if(n < 0n) throw new Error("Invalid " + name);
    return n;
  }
  var value, data, nonce;
  try {
    value = raw.value == null || raw.value === "" || raw.value === "0x" ? 0n : quantity(raw.value, "value");
    data = raw.data == null || raw.data === "" ? "0x" : String(raw.data);
    nonce = quantity(raw.nonce, "nonce");
    ["gas","gasLimit","gasPrice","maxFeePerGas","maxPriorityFeePerGas","type"].forEach(function(k){ if(raw[k] != null) quantity(raw[k], k) });
    if(raw.chainId != null){
      var suppliedChain = quantity(raw.chainId, "chainId");
      if(!suppliedChain || "eip155:" + suppliedChain.toString(10) !== String(requestChainId || "")) return bad(4100, "Transaction chain does not match the approved WalletConnect request chain");
    }
  } catch(e) { return bad(-32602, String(e.message || "Invalid transaction quantity")) }
  if(!/^0x(?:[0-9a-fA-F]{2})*$/.test(data)) return bad(-32602, "Invalid transaction data");
  var tx = { from: addr, to: to, value: "0x" + value.toString(16), data: data };
  if(nonce !== null) tx.nonce = "0x" + nonce.toString(16);
  function stillAuthorized(){
    try {
      return typeof CPW !== "undefined" && CPW.unlocked() &&
        String(CPW.address()).toLowerCase() === String(addr).toLowerCase() &&
        BigInt(CPW.chainHex()).toString(10) === String(requestChainId).split(":")[1] &&
        wcSessionPermission(topic, requestChainId, "eth_sendTransaction", addr);
    } catch(e) { return false }
  }
  if(!stillAuthorized()) return bad(4100, "Wallet account, network, or session changed; request a new transaction");
  var amt; try { amt = ethers.formatEther(value) } catch(e) { return bad(-32602, "Invalid amount") }
  var rows = [[t("wcToT"), to], [t("wcAmtT"), amt + " " + N().sym], [t("wcNetT"), N().name]];
  var warn = "";
  if(data !== "0x"){ var call = wcDecodeCall(data); rows = rows.concat(call.rows); warn = call.warn }
  if(raw.gas != null || raw.gasLimit != null || raw.gasPrice != null || raw.maxFeePerGas != null || raw.maxPriorityFeePerGas != null || raw.type != null || raw.accessList != null)
    warn = (warn ? warn + " " : "") + "WalletConnect gas, fee, type and access-list overrides are not applied; Tazvera calculates and displays its own network fee.";
  /* Quote and approve against the same request chain. Re-check after every user-controlled wait and immediately before broadcast. */
  wcFeeRow(tx).then(function(feeRow){
    if(!stillAuthorized()) return bad(4100, "Wallet account, network, or session changed; request a new transaction");
    rows.push(feeRow);
    wcConfirmSheet(t("wcTxT"), wcSiteOf(topic), rows, warn, function(){
      if(!stillAuthorized()) return bad(4100, "Wallet account, network, or session changed; request a new transaction");
      askPin(t("wcTxT"), t("wcPinS"), async function(pin, fail){
        try { await CPW.verifyPin(pin) } catch(e) { return fail(t("pinBad")) }
        closeSheet();
        try {
          if(!stillAuthorized()) return bad(4100, "Wallet account, network, or session changed; request a new transaction");
          var fee = await CPW.quoteFee(tx);
          if(!stillAuthorized()) return bad(4100, "Wallet account, network, or session changed; request a new transaction");
          CPW.approveTransaction(tx, fee);
          if(!stillAuthorized()) return bad(4100, "Wallet account, network, or session changed; request a new transaction");
          ok(await CPW.sendApproved(tx));
        } catch(e) { bad((e && e.code) || -32603, String((e && (e.message || e.shortMessage)) || "Transaction failed")) }
      })
    }, function(){ bad(4001, "User rejected") });
  }, function(e){ bad((e && e.code) || -32603, String((e && e.message) || "Could not quote transaction fee")) });
}
/* the row for the network fee on the confirmation sheet: gas price x gas limit, in the network's coin */
function wcFeeRow(tx){
  return Promise.resolve().then(function(){ return CPW.quoteFee(tx) }).then(function(f){
    var wei = BigInt(f.gasPrice) * BigInt(f.gasLimit);
    return [t("nfee"), ethers.formatEther(wei) + " " + N().sym];
  }, function(){
    return [t("nfee"), t("wcFeeNA")];
  });
}
Object.assign(L.en,{wcFeeNA:"Could not work out the fee right now. The network may reject this transaction."});
Object.assign(L.hi,{wcFeeNA:"फ़ीस अभी नहीं निकल पाई। नेटवर्क यह लेन-देन ठुकरा सकता है।"});
Object.assign(L.en,{wcSelT:"Function code",wcFnT:"Action",wcUnknownFn:"UNKNOWN function",wcSpenderT:"Spender (can use your tokens)",wcAllowT:"Amount allowed",wcUnlimT:"UNLIMITED",wcRawT:"(smallest units)",wcRecvT:"Recipient",wcFromT:"From",wcOpT:"Operator",wcApprovedT:"Approved",wcYesT:"Yes",wcNoT:"No",wcUnknownWarn:"WARNING: We cannot tell what this contract call does. It may take your tokens or give away access. Do NOT approve unless you know this exact contract and fully trust this site.",wcApproveWarn:"This lets the spender above use this token from your wallet, up to the amount shown, without asking you again.",wcUnlimWarn:"UNLIMITED: the spender above can take ALL of this token from your wallet at any time. Approve only if you fully trust it.",wcApprAllWarn:"This lets the operator above move ALL your tokens of this collection. Approve only if you trust it.",wcSwapWarn:"This is a swap or router call. Check the site, the amounts it shows, and that the recipient is you.",wcMalformedWarn:"This call data looks malformed. Do not approve it.",wcLenT:"Length",wcCharsT:"characters",wcSiteT:"Site",wcMsgT:"Message",wcToT:"To",wcAmtT:"Amount",wcNetT:"Network",wcSignT:"Sign message",wcTxT:"Approve transaction",wcSignWarn:"Only sign if you trust this site. A signature can give access to your assets.",wcDataWarn:"This is a contract call. Approve only if you trust this site.",wcRejectBtn:"Reject",wcSignBtn:"Confirm",wcPinS:"Enter your PIN to confirm"});
Object.assign(L.hi,{wcSelT:"फ़ंक्शन कोड",wcFnT:"कार्रवाई",wcUnknownFn:"अज्ञात फ़ंक्शन",wcSpenderT:"खर्च करने वाला पता (आपके टोकन इस्तेमाल कर सकता है)",wcAllowT:"अनुमत रकम",wcUnlimT:"असीमित",wcRawT:"(सबसे छोटी इकाई में)",wcRecvT:"पाने वाला",wcFromT:"किससे",wcOpT:"ऑपरेटर",wcApprovedT:"अनुमति",wcYesT:"हाँ",wcNoT:"नहीं",wcUnknownWarn:"चेतावनी: हम नहीं बता सकते कि यह कॉन्ट्रैक्ट कॉल क्या करती है। यह आपके टोकन ले सकती है या पहुँच दे सकती है। मंज़ूरी तभी दें जब यह कॉन्ट्रैक्ट और साइट आप पूरी तरह जानते हों।",wcApproveWarn:"इससे ऊपर दिया खर्च करने वाला पता आपके वॉलेट से यह टोकन, दिखाई गई रकम तक, आपसे दोबारा पूछे बिना इस्तेमाल कर सकता है।",wcUnlimWarn:"असीमित: ऊपर दिया खर्च करने वाला पता कभी भी आपके वॉलेट से यह पूरा टोकन ले सकता है। तभी मंज़ूर करें जब पूरा भरोसा हो।",wcApprAllWarn:"इससे ऊपर दिया ऑपरेटर इस संग्रह के आपके सभी टोकन ले जा सकता है। तभी दें जब भरोसा हो।",wcSwapWarn:"यह स्वैप या राउटर कॉल है। साइट, दिखाई गई रकम और पाने वाला पता अपना है या नहीं, जाँच लें।",wcMalformedWarn:"यह कॉल डेटा ठीक नहीं लगता। इसे मंज़ूर न करें।",wcLenT:"लंबाई",wcCharsT:"अक्षर",wcSiteT:"साइट",wcMsgT:"संदेश",wcToT:"किसको",wcAmtT:"रकम",wcNetT:"नेटवर्क",wcSignT:"संदेश पर दस्तख़त",wcTxT:"लेन-देन मंज़ूर करें",wcSignWarn:"दस्तख़त तभी करें जब इस साइट पर भरोसा हो। दस्तख़त से आपकी संपत्ति पर पहुँच मिल सकती है।",wcDataWarn:"यह कॉन्ट्रैक्ट कॉल है। मंज़ूरी तभी दें जब इस साइट पर भरोसा हो।",wcRejectBtn:"रोकें",wcSignBtn:"पुष्टि करें",wcPinS:"पुष्टि के लिए PIN डालिए"});

/* ---- pairing: a wc: URI from a site (pasted, scanned, or opened as /wc?uri=) ---- */
function wcPair(uri){
  var u = String(uri || "").trim();
  if(!/^wc:/i.test(u)) return false;
  if(!wcOn()){ toast(t("wcOff")); return true }
  if(typeof CPW === "undefined" || !CPW.unlocked()){ toast(t("wcLocked")); return true }
  wcStart();
  /* one pairing wait, the same WC_TIMEOUT_MS the connection start uses: WalletKit gets this long, and so does waiting for it to load */
  var deadline = Date.now() + WC_TIMEOUT_MS;
  (function go(){
    if(Date.now() >= deadline){ toast(t("wcPairTimeout")); return }
    if(WC_KIT){
      var limit = new Promise(function(_, reject){ setTimeout(function(){ reject(new Error("timeout")) }, Math.max(0, deadline - Date.now())) });
      Promise.race([WC_KIT.pair({ uri: u }), limit]).then(function(){}, function(e){
        toast(e && e.message === "timeout" ? t("wcPairTimeout") : t("wcPairFail"));
      });
      return;
    }
    setTimeout(go, 250);
  })();
  toast(t("wcPairing"));
  return true;
}
/* A wc: link is checked before anything else: only a WalletConnect pairing URI, not too long, with its relay and key.
   It cannot be matched to the allowlist (it names no website); the pairing proposal sheet shows the dApp and needs Connect. */
function wcLinkOk(u){
  return typeof u === "string" && u.length <= 2048 && /^wc:[^\s]+@2\?/.test(u) && /(^|[?&])relay-protocol=/.test(u) && /(^|[&])symKey=/.test(u);
}
/* opens a pairing from a link (the browser path /wc?uri=, or the Android shell). Locked: asks the PIN, then pairs. */
function wcOpenLink(uri){
  var u = String(uri || "").trim();
  if(!wcLinkOk(u)){ toast(t("wcPairFail")); return false }
  if(!wcOn()){ toast(t("wcOff")); return false }
  if(typeof CPW !== "undefined" && CPW.unlocked()) return wcPair(u);
  if(typeof CPW === "undefined" || !CPW.has()){ toast(t("wcLocked")); return false }
  askPin(t("wcLinkT"), t("wcPinS"), async function(pin, fail){
    try { await CPW.unlock(pin) } catch(e){ return fail(t("pinBad")) }
    closeSheet();
    wcPair(u);
  });
  return true;
}
/* https://app.tazvera.com/wc?uri=wc:... : the address is cleaned and the URI is kept in memory only */
(function wcDeepLink(){
  try {
    if(location.pathname !== "/wc") return;
    var uri = new URL(location.href).searchParams.get("uri");
    history.replaceState(null, "", "/");
    if(uri) setTimeout(function(){ wcOpenLink(uri) }, 0);
  } catch(e){}
})();
/* the Android shell calls this with the wc: link it received; returns true once it has taken the link */
if(typeof window !== "undefined") window.tazWcLink = function(uri){ wcOpenLink(uri); return true };
Object.assign(L.en,{wcPairTimeout:"Pairing took longer than 20 seconds. Check the internet, then open the link again.",wcLinkT:"Connect to a site",wcOff:"Turn on WalletConnect first: open the app link with ?wc=1 (developer switch).",wcPairing:"Connecting…",wcPairFail:"Could not read this connection link. Ask the site for a new one."});
Object.assign(L.hi,{wcPairTimeout:"जोड़ी 20 सेकंड से ज़्यादा लगी। इंटरनेट जाँचकर लिंक फिर से खोलें।",wcLinkT:"साइट से जुड़ें",wcOff:"पहले WalletConnect चालू करें: ऐप का लिंक ?wc=1 के साथ खोलें (डेवलपर स्विच)।",wcPairing:"जुड़ रहा है…",wcPairFail:"यह जुड़ाव-लिंक नहीं पढ़ा जा सका। साइट से नया लिंक माँगिए।"});
