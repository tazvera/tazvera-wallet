/* Tazvera wallet · app/js/features/solana.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Solana address (SOL) from the same 12 words, path m/44'/501'/0'/0' (Ed25519, SLIP-0010).
   The address is public and is stored per wallet. The words are never stored here: the address is derived when the
   wallet is created, imported or unlocked with the PIN. The bundle app/solana/tazvera-solana.js does the derivation. */
Object.assign(L.en,{solT:"Solana address (SOL)",solNote:"Only for SOL on the Solana network. This is not an Ethereum-style address: do not send other coins here.",solCopy:"Copy Solana address",solNone:"Unlock your wallet once with your PIN to show your Solana address.",solCopied:"Copied"});
Object.assign(L.hi,{solT:"Solana पता (SOL)",solNote:"यह सिर्फ़ Solana नेटवर्क के SOL के लिए है। यह Ethereum जैसा पता नहीं है: दूसरे सिक्के यहाँ न भेजें।",solCopy:"Solana पता कॉपी करें",solNone:"Solana पता देखने के लिए एक बार PIN से वॉलेट खोलें।",solCopied:"कॉपी हो गया"});
var SOL_RE=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
function solKey(evm){return "tz_sol_"+String(evm||"").toLowerCase()}
function solStored(evm){try{var v=localStorage.getItem(solKey(evm));return SOL_RE.test(v||"")?v:""}catch(e){return ""}}
function solLoad(){if(window.TAZVERA_SOL)return Promise.resolve(window.TAZVERA_SOL);return new Promise(function(res,rej){var s=document.createElement("script");s.src="app/solana/tazvera-solana.js";s.onload=function(){window.TAZVERA_SOL?res(window.TAZVERA_SOL):rej(new Error("sol"))};s.onerror=function(){rej(new Error("sol"))};document.head.appendChild(s)})}
/* called by wallet.js after create, import and unlock: derives once and keeps only the public address */
window.tzSolRemember=function(w){
  try{
    if(!w||!w.mnemonic||!w.address||solStored(w.address))return;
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
function solCardHTML(){
  var a=solStored(S.addr);
  if(!a)return '<div class="sol"><div class="solh">'+esc(t("solT"))+'</div><small class="soln">'+esc(t("solNone"))+'</small></div>';
  return '<div class="sol"><div class="solh">'+esc(t("solT"))+'</div><div class="solq"><div id="solqr"></div></div><div class="sola">'+esc(a)+'</div><small class="soln">'+esc(t("solNote"))+'</small><button class="b2 g" data-solcopy="'+esc(a)+'">'+ic("copy",19)+esc(t("solCopy"))+'</button></div>';
}
document.addEventListener("click",function(e){
  var el=e.target.closest?e.target.closest("[data-solcopy]"):null;if(!el)return;
  try{navigator.clipboard.writeText(el.getAttribute("data-solcopy"));toast(t("solCopied"))}catch(x){}
});
