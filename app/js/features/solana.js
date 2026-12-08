/* Tazvera wallet · app/js/features/solana.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Solana address (SOL) from the same 12 words, path m/44'/501'/0'/0' (Ed25519, SLIP-0010).
   The address is public and is stored per wallet. The words are never stored here: the address is derived when the
   wallet is created, imported or unlocked with the PIN. The bundle app/solana/tazvera-solana.js does the derivation. */
Object.assign(L.en,{solT:"Solana address (SOL)",solNote:"Only for SOL on the Solana network. This is not an Ethereum-style address: do not send other coins here.",solCopy:"Copy Solana address",solNone:"Unlock your wallet once with your PIN to show your Solana address.",solCopied:"Copied"});
Object.assign(L.hi,{solT:"Solana पता (SOL)",solNote:"यह सिर्फ़ Solana नेटवर्क के SOL के लिए है। यह Ethereum जैसा पता नहीं है: दूसरे सिक्के यहाँ न भेजें।",solCopy:"Solana पता कॉपी करें",solNone:"Solana पता देखने के लिए एक बार PIN से वॉलेट खोलें।",solCopied:"कॉपी हो गया"});
var SOL_RE=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
function solKey(evm){return "tz_sol_"+String(evm||"").toLowerCase()}
function solLoad(){if(window.TAZVERA_SOL)return Promise.resolve(window.TAZVERA_SOL);return new Promise(function(res,rej){var s=document.createElement("script");s.src="app/solana/tazvera-solana.js";s.onload=function(){window.TAZVERA_SOL?res(window.TAZVERA_SOL):rej(new Error("sol"))};s.onerror=function(){rej(new Error("sol"))};document.head.appendChild(s)})}
/* called by wallet.js after create, import and unlock: derives once and keeps only the public address */
window.tzSolRemember=function(w){
  try{
    if(!w||!w.mnemonic||!w.address)return;
    var seed=String(w.mnemonic.computeSeed()).replace(/^0x/,"");
    if(seed.length!==128)return;
    solLoad().then(function(sol){
      var a=sol.solanaAddress(seed);
      if(!SOL_RE.test(a))return;
      localStorage.setItem(solKey(w.address),a);
      if(S.tab==="recv"&&typeof render==="function")render();
    }).catch(function(){});
  }catch(e){}
};
/* The one place a Solana address is derived and shown. The address comes from the words of the unlocked wallet, never from a saved copy alone. */
function solNow(){
  return solLoad().then(function(sol){
    var seed=CPW.solSeed();
    if(!seed)return "";
    var a=sol.solanaAddress(seed);
    if(!SOL_RE.test(a))return "";
    var key=solKey(CPW.address());
    try{ if(localStorage.getItem(key)!==a){ localStorage.removeItem(key); localStorage.setItem(key,a) } }catch(e){}
    return a;
  }).catch(function(){return ""});
}
function solCardHTML(a){
  if(!a)return '<div class="sol"><div class="solh">'+esc(t("solT"))+'</div><small class="soln">'+esc(t("solNone"))+'</small></div>';
  return '<div class="sol"><div class="solh">'+esc(t("solT"))+'</div><div class="qr"><div id="solqr"></div><img class="l" src="'+LOGO+'" alt=""></div><div class="sola">'+esc(a)+'</div><small class="soln">'+esc(t("solNote"))+'</small><button class="b2 g" data-solcopy="'+esc(a)+'">'+ic("copy",19)+esc(t("solCopy"))+'</button></div>';
}
Object.assign(L.en,{solBal:"Balance"});
Object.assign(L.hi,{solBal:"बैलेंस"});
Object.assign(L.en,{solNetT:"Solana (SOL)",solRowNote:"Address only, sending comes later",solOnly:"For now this is only your Solana address. Sending SOL will come later.",solSendSoon:"Send (coming later)"});
Object.assign(L.hi,{solNetT:"Solana (SOL)",solRowNote:"सिर्फ़ पता, भेजना बाद में",solOnly:"अभी यह सिर्फ़ आपका Solana पता है। SOL भेजना बाद में आएगा।",solSendSoon:"भेजें (बाद में आएगा)"});
/* Opened from the network list only. Solana is not an EVM network: NETS, the balance and the send flow are not used. */
/* Balance: read-only, from our own /api/solana (mainnet). A failure shows a dash, nothing else. */
function solBalance(a){
  var el=document.getElementById("solBal");if(!a||!el)return;
  fetch("/api/solana",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({method:"getBalance",params:[a]}),signal:AbortSignal.timeout(9000)})
    .then(function(r){return r.ok?r.json():null})
    .then(function(j){var lp=j&&j.result&&j.result.value;el.textContent=(typeof lp==="number"&&isFinite(lp))?money(lp/1e9,"SOL"):"\u2014"})
    .catch(function(){el.textContent="\u2014"});
}
function solSheet(){
  sheet('<div class="grab"></div><div class="sht"><img src="app/browser/layout/logos/coins/solana.png" alt="" style="width:24px;height:24px;vertical-align:middle;margin-right:8px">'+esc(t("solNetT"))+'</div><div id="solBody"></div><div class="kv" style="margin-top:12px"><div><span>'+esc(t("solBal"))+'</span><b id="solBal">—</b></div></div>'+
    '<div class="sc warn" style="margin-top:12px">'+ic("info",18)+'<div><small style="font-size:13.5px;font-weight:600">'+esc(t("solOnly"))+'</small></div></div>'+
    '<button class="btnw" disabled style="margin-top:12px;opacity:.5;width:100%">'+esc(t("solSendSoon"))+'</button>');
  solNow().then(function(a){
    var b=document.getElementById("solBody");if(!b)return;
    b.innerHTML=solCardHTML(a);
    solBalance(a);
    if(a&&window.QRCode){try{new QRCode(document.getElementById("solqr"),{text:a,width:212,height:212,colorDark:"#000000",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.H})}catch(e){}}
  });
}
window.tzSolSheet=solSheet;
document.addEventListener("click",function(e){var p=e.target.closest?e.target.closest("[data-solpick]"):null;if(!p)return;closeSheet();setTimeout(solSheet,0)});
document.addEventListener("click",function(e){
  var el=e.target.closest?e.target.closest("[data-solcopy]"):null;if(!el)return;
  try{navigator.clipboard.writeText(el.getAttribute("data-solcopy"));toast(t("solCopied"))}catch(x){}
});
