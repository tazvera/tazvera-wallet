/* Tazvera wallet · app/js/features/wc-sites.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Connected sites (WalletConnect sessions, from ☰ → Connected sites). For each session: the site, the wallet
   that is connected, the chains, and two actions: Change wallet and Disconnect. Both change something only after
   the user confirms on a second sheet. Sessions are read from WalletConnect; nothing is stored here. */

/* the empty state says how a site gets here, and gives a way to start */
Object.assign(L.en,{wcsHow:"To connect a site, scan its QR code or open it from the dApps page. It shows up here after you approve.",wcsOpenD:"Open dApps"});
Object.assign(L.hi,{wcsHow:"किसी साइट को जोड़ने के लिए उसका QR कोड स्कैन करें, या dApps पेज से साइट खोलें। मंज़ूरी देने के बाद वह यहाँ दिखेगी।",wcsOpenD:"dApps खोलें"});

/* pure: one row per session, with the wallet found from the session's first account */
function wcSiteRows(sessions, wallets){
  return Object.keys(sessions || {}).map(function(topic){
    var s = sessions[topic] || {}, m = (s.peer && s.peer.metadata) || {};
    var host = String(m.url || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "") || String(m.name || "") || "dApp";
    var eip = (s.namespaces && s.namespaces.eip155) || {};
    var addr = String((eip.accounts || [])[0] || "").split(":")[2] || "";
    var w = (wallets || []).filter(function(x){ return String(x.addr).toLowerCase() === addr.toLowerCase() })[0];
    return { topic: topic, host: host, addr: addr, wallet: w ? w.name : "", chains: (eip.chains || []).slice() };
  });
}
function wcSessions(){ try { return (typeof WC_KIT !== "undefined" && WC_KIT) ? (WC_KIT.getActiveSessions() || {}) : {} } catch(e){ return {} } }
function wcChainList(chains){
  var names = chains.map(function(c){ return wcChainName(c) || c });
  return names.slice(0, 3).join(", ") + (names.length > 3 ? " +" + (names.length - 3) : "");
}

function wcSitesSheet(){
  var rows = wcSiteRows(wcSessions(), typeof wList === "function" ? wList() : []);
  var body = rows.length ? rows.map(function(r){
    return '<div class="wcs-card">'+
      '<div class="wcs-top"><span class="wcs-dot"></span><div class="wcs-host"><b>'+esc(r.host)+'</b><small>'+esc(t("wcsOn"))+'</small></div></div>'+
      '<div class="wcs-line"><span>'+esc(t("wcsWallet"))+'</span><b>'+esc((r.wallet ? r.wallet + " · " : "") + sh(r.addr))+'</b></div>'+
      '<div class="wcs-line"><span>'+esc(t("sgChain"))+'</span><b>'+esc(wcChainList(r.chains) || "-")+'</b></div>'+
      '<div class="wcs-acts"><button class="btnw" data-wcchg="'+esc(r.topic)+'">'+esc(t("wcsChange"))+'</button>'+
      '<button class="btnw wcs-del" data-wcdis="'+esc(r.topic)+'">'+esc(t("wcsDisc"))+'</button></div></div>';
  }).join("") : '<div class="snone">'+esc(t("wcsNone"))+'</div>'+
    '<div class="snote">'+esc(t("wcsHow"))+'</div>'+
    '<div class="sgb"><button class="btn" data-tab="dapps">'+esc(t("wcsOpenD"))+'</button></div>';
  sheet('<div class="grab"></div><div class="sht">'+esc(t("wcsT"))+'</div>'+
    '<div class="snote">'+esc(t("wcsNote"))+'</div>'+body, false);
}

/* Change wallet: choose a wallet, then confirm. Only the confirm button changes the session. */
function wcChangeSheet(topic){
  var s = wcSessions()[topic];
  if(!s){ toast(t("wcsFail")); return }
  var host = wcSiteRows({ [topic]: s }, [])[0].host;
  var list = typeof wList === "function" ? wList() : [];
  sheet('<div class="grab"></div><div class="sht">'+esc(t("wcsChoose"))+'</div><div class="snote">'+esc(host)+'</div>'+
    list.map(function(w, i){
      return '<button class="wcs-pick" data-wcpk="'+i+'"><b>'+esc(w.name)+'</b><small>'+esc(sh(w.addr))+'</small></button>';
    }).join(""), false);
  Array.prototype.forEach.call(document.querySelectorAll("[data-wcpk]"), function(b){
    b.onclick = function(){
      var w = list[Number(b.getAttribute("data-wcpk"))];
      if(!w) return;
      sheet('<div class="grab"></div><div class="sht">'+esc(t("wcsConfirmT"))+'</div>'+
        '<div class="srow kvrow"><span>'+esc(t("wcsSite"))+'</span><b>'+esc(host)+'</b></div>'+
        '<div class="srow kvrow"><span>'+esc(t("wcsWallet"))+'</span><b>'+esc(w.name+" · "+sh(w.addr))+'</b></div>'+
        '<div class="note2">'+esc(t("wcsConfirmS"))+'</div>'+
        '<div class="sgb"><button class="btnw" id="wcsNo">'+esc(t("wcsCancel"))+'</button><button class="btn" id="wcsYes">'+esc(t("wcsGo"))+'</button></div>', true);
      $("wcsNo").onclick = function(){ closeSheet() };
      $("wcsYes").onclick = function(){
        closeSheet();
        wcSetAccount(topic, w.addr).then(function(){ toast(t("wcsDone")); setTimeout(wcSitesSheet, 250) },
          function(){ toast(t("wcsFail")) });
      };
    };
  });
}

/* Disconnect: a site loses its connection to this wallet. Confirmed first. */
function wcDisconnectSheet(topic){
  var s = wcSessions()[topic];
  if(!s){ toast(t("wcsFail")); return }
  var host = wcSiteRows({ [topic]: s }, [])[0].host;
  sheet('<div class="grab"></div><div class="sht">'+esc(t("wcsDiscQ"))+'</div><div class="srow kvrow"><span>'+esc(t("wcsSite"))+'</span><b>'+esc(host)+'</b></div>'+
    '<div class="sgb"><button class="btnw" id="wcsNo">'+esc(t("wcsCancel"))+'</button><button class="btn" id="wcsYes">'+esc(t("wcsDiscGo"))+'</button></div>', true);
  $("wcsNo").onclick = function(){ closeSheet() };
  $("wcsYes").onclick = function(){
    closeSheet();
    try {
      WC_KIT.disconnectSession({ topic: topic, reason: { code: 6000, message: "USER_DISCONNECTED" } }).then(function(){
        toast(t("wcsDiscDone")); setTimeout(wcSitesSheet, 250);
      }, function(){ toast(t("wcsFail")) });
    } catch(e){ toast(t("wcsFail")) }
  };
}

document.addEventListener("click", function(e){
  var el = e.target.closest("[data-wcsites],[data-wcchg],[data-wcdis]");
  if(!el) return;
  if(el.hasAttribute("data-wcsites")) return wcSitesSheet();
  if(el.hasAttribute("data-wcchg")) return wcChangeSheet(el.getAttribute("data-wcchg"));
  if(el.hasAttribute("data-wcdis")) return wcDisconnectSheet(el.getAttribute("data-wcdis"));
});
