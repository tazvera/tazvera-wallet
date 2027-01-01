/* Tazvera wallet · app/js/features/solana.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Solana address (SOL) from the same 12 words, path m/44'/501'/0'/0' (Ed25519, SLIP-0010).
   The address is public and is stored per wallet. The words are never stored here: the address is derived when the
   wallet is created, imported or unlocked with the PIN. The bundle app/solana/tazvera-solana.js does the derivation. */
Object.assign(L.en,{solT:"Solana address (SOL)",solNote:"Only for SOL on the Solana network. This is not an Ethereum-style address: do not send other coins here.",solCopy:"Copy address",solNone:"Unlock your wallet once with your PIN to show your Solana address.",solCopied:"Copied"});
Object.assign(L.hi,{solT:"Solana पता (SOL)",solNote:"यह सिर्फ़ Solana नेटवर्क के SOL के लिए है। यह Ethereum जैसा पता नहीं है: दूसरे सिक्के यहाँ न भेजें।",solCopy:"पता कॉपी करें",solNone:"Solana पता देखने के लिए एक बार PIN से वॉलेट खोलें।",solCopied:"कॉपी हो गया"});
var SOL_RE=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
function solKey(evm){return "tz_sol_"+String(evm||"").toLowerCase()}
function solLoad(){if(window.TAZVERA_SOL)return Promise.resolve(window.TAZVERA_SOL);return new Promise(function(res,rej){var s=document.createElement("script");s.src="app/solana/tazvera-solana.js";s.onload=function(){window.TAZVERA_SOL?res(window.TAZVERA_SOL):rej(new Error("sol"))};s.onerror=function(){rej(new Error("sol"))};document.head.appendChild(s)})}
/* called by wallet.js after create, import and unlock: derives once and keeps only the public address */
window.tzSolRemember=function(w){
  try{
    if(!w||!w.address)return;
    solLoad().then(function(){
      if(CPW.address().toLowerCase()!==String(w.address).toLowerCase())return;
      var a=CPW.solAddress();
      if(!SOL_RE.test(a))return;
      localStorage.setItem(solKey(w.address),a);
      if(S.tab==="recv"&&typeof render==="function")render();
    }).catch(function(){});
  }catch(e){}
};
/* The one place a Solana address is derived and shown. The address comes from the words of the unlocked wallet, never from a saved copy alone. */
function solNow(){
  return solLoad().then(function(){
    var a=CPW.solAddress();
    if(!SOL_RE.test(a))return "";
    var key=solKey(CPW.address());
    try{ if(localStorage.getItem(key)!==a){ localStorage.removeItem(key); localStorage.setItem(key,a) } }catch(e){}
    return a;
  }).catch(function(){return ""});
}
function solCardHTML(a){
  /* The QR and the address only. The note and the Copy button sit in the sheet (solRecvSheet). */
  if(!a)return '<p class="tz-recv-state">'+esc(t("solNone"))+'</p>';
  return '<div class="tz-recv-qr"><div id="solqr"></div><img class="tz-recv-logo" src="'+LOGO+'" alt=""></div><div class="tz-recv-addr"><span class="sola">'+esc(a)+'</span></div><button type="button" class="tz-btn tz-btn--primary" data-solcopy="'+esc(a)+'">'+esc(t("solCopy"))+'</button>';
}
Object.assign(L.en,{solBal:"Balance",solUsdcNote:"A USDC account needs about 0.002 SOL the first time. Keep a little SOL in this wallet to receive and send USDC.",solUsdcSolWarn:"There is no SOL in this wallet. USDC needs SOL for its account and for sending. Add some SOL first."});
Object.assign(L.hi,{solBal:"बैलेंस",solUsdcNote:"USDC अकाउंट पहली बार खुलने में लगभग 0.002 SOL लगता है। USDC पाने और भेजने के लिए इस वॉलेट में थोड़ा SOL रखें।",solUsdcSolWarn:"इस वॉलेट में SOL नहीं है। USDC के अकाउंट और भेजने के लिए SOL चाहिए। पहले थोड़ा SOL डालें।"});
Object.assign(L.en,{solNetT:"Solana (SOL)",solRowNote:"Address and send",solOnly:"Check the address before you send. A sent transaction cannot be undone.",solSendSoon:"Send",solTo:"To (Solana address)",solToPh:"Paste the address",solAmt:"Amount (SOL)",solSend:"Send SOL",solBadAddr:"This is not a Solana address.",solSelf:"This is your own address.",solBadAmt:"Enter an amount in SOL, like 0.01.",solNoBal:"Balance is not loaded yet. Try again in a moment.",solNoFunds:"Not enough balance. Keep a little for the fee.",solPinSub:"Enter your PIN to send",solFail:"Could not send. Nothing was sent.",solSent:"Sent. Waiting for confirmation…",solConfirmed:"Confirmed",solFailedTx:"The network rejected this transaction.",solPending:"Still pending. Check the link below.",solView:"View on Solscan"});
Object.assign(L.hi,{solNetT:"Solana (SOL)",solRowNote:"पता और भेजना",solOnly:"भेजने से पहले पता जाँच लें। भेजा गया लेन-देन वापस नहीं होता।",solSendSoon:"भेजें",solTo:"किसे (Solana पता)",solToPh:"पता यहाँ चिपकाएँ",solAmt:"रकम (SOL)",solSend:"SOL भेजें",solBadAddr:"यह Solana पता नहीं है।",solSelf:"यह आपका ही पता है।",solBadAmt:"SOL में रकम लिखें, जैसे 0.01।",solNoBal:"बैलेंस अभी लोड नहीं हुआ। थोड़ी देर बाद फिर कोशिश करें।",solNoFunds:"बैलेंस काफ़ी नहीं है। फ़ीस के लिए थोड़ा बचाकर रखें।",solPinSub:"भेजने के लिए PIN डालें",solFail:"भेजा नहीं जा सका। कुछ भी नहीं भेजा गया।",solSent:"भेज दिया गया। पुष्टि का इंतज़ार है…",solConfirmed:"पक्का हो गया",solFailedTx:"नेटवर्क ने यह लेन-देन ठुकरा दिया।",solPending:"अभी लंबित है। नीचे का लिंक देखें।",solView:"Solscan पर देखें"});
/* Opened from the network list only. Solana is not an EVM network: NETS, the balance and the send flow are not used. */
/* Balance: read-only, from our own /api/solana (mainnet). A failure shows a dash, nothing else. */
/* Mainnet only in the user build. Devnet is answered by the server only when SOLANA_DEVNET=1 (our tests). */
var SOL_NET="mainnet", SOL_TAG="", solLamports=null, solAddr="";
function solApi(method,params){return fetch("/api/solana",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({net:SOL_NET,method:method,params:params}),signal:AbortSignal.timeout(15000)}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok){var e=new Error("api");e.code=(j&&j.error)||"api";throw e}if(!j||j.result===undefined)throw new Error("api");return j.result})})}
/* USDC: sum of the token accounts of this owner (USDC mint only, see api/solana.js). */
Object.assign(L.en,{solBadAmtTok:"Enter a valid amount (up to 6 decimals for USDC).",solAmtG:"Amount",solTokT:"Token",solNoTokFunds:"Not enough USDC",solNoRent:"Keep at least 0.0021 SOL: a USDC account needs about 0.002 SOL plus the fee.",solConfT:"Confirm",solFeeT:"Fee and account",solConfirm:"Confirm and enter PIN",solRentNote:"If the recipient has no USDC account yet, about 0.002 SOL from your SOL pays for it."});
Object.assign(L.hi,{solBadAmtTok:"सही रकम लिखें (USDC के लिए अधिकतम 6 decimal)।",solAmtG:"रकम",solTokT:"टोकन",solNoTokFunds:"USDC पर्याप्त नहीं है",solNoRent:"कम से कम 0.0021 SOL रखें: USDC खाते के लिए लगभग 0.002 SOL और fee चाहिए।",solConfT:"पुष्टि करें",solFeeT:"Fee और खाता",solConfirm:"पुष्टि करें और PIN डालें",solRentNote:"अगर प्राप्तकर्ता के पास USDC खाता नहीं है, तो उसके लिए लगभग 0.002 SOL आपके SOL से लिया जाएगा।"});
/* Tokens: data-driven. SOL is native; each SPL token has its mint per network (the server uses the same mints). */
var SOL_TOKENS=[{sym:"SOL",dec:9},{sym:"USDC",dec:6,mint:{mainnet:"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",devnet:"4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"}}];
var SOL_ATA_RESERVE=2100000, solTokBase={};
function solToken(sym){for(var i=0;i<SOL_TOKENS.length;i++)if(SOL_TOKENS[i].sym===sym)return SOL_TOKENS[i];return null}
/* The send form keys a token by: "SOL", "USDC", or the mint address of any listed Solana token. */
function solKeyTok(key){
  if(key==="SOL")return {sym:"SOL",dec:9,mint:null};
  if(key==="USDC"){var u=solToken("USDC");return {sym:"USDC",dec:u.dec,mint:u.mint[SOL_NET]}}
  var k=solAllTokens().find(function(x){return x.mint===key});
  return k?{sym:k.symbol,dec:k.decimals,mint:k.mint}:null;
}
/* home row id <-> send key */
function solIdOf(key){return key==="SOL"?"native":"sol:"+(key==="USDC"?solToken("USDC").mint[SOL_NET]:key)}
function solKeyOf(id){if(id==="native")return "SOL";var m=String(id).replace(/^sol:/,"");return m===solToken("USDC").mint[SOL_NET]?"USDC":m}
/* the Send token list: SOL, USDC, then every listed token (value = key, label = symbol) */
/* "12.5" with 6 decimals -> "12500000" (base units, no float); null if not a valid amount */
function solDecToBase(s,dec){var m=/^(\d+)(?:\.(\d+))?$/.exec(String(s||"").trim());if(!m)return null;var f=m[2]||"";if(f.length>dec)return null;var b=(m[1]+f+"0".repeat(dec-f.length)).replace(/^0+/,"");return (b&&b!=="0")?b:null}
/* The token accounts of an owner, summed per mint: { mint: {sum, base, decimals} }.
   sum is the RPC's uiAmount total (a JS number, as before); base is the exact integer in base units. */
function solSumByMint(r){
  var out={};
  ((r&&r.value)||[]).forEach(function(x){
    var info=x&&x.account&&x.account.data&&x.account.data.parsed&&x.account.data.parsed.info;
    if(!info||!info.mint)return;
    var o=out[info.mint]||(out[info.mint]={sum:0,base:BigInt(0),decimals:null}),ta=info.tokenAmount;
    if(ta&&typeof ta.uiAmount==="number")o.sum+=ta.uiAmount;
    if(ta&&/^\d+$/.test(String(ta.amount||"")))o.base+=BigInt(ta.amount);
    if(ta&&Number.isInteger(ta.decimals)&&ta.decimals>=0&&ta.decimals<=36)o.decimals=ta.decimals;
  });
  return out;
}
/* Keep large SPL balances exact when the RPC omits uiAmount or the base-unit integer exceeds JS safe precision. */
/* Home amount: from the exact base units when the decimals are known, so a missing uiAmount does not show 0. */
function solHomeAmount(x){
  if(!x)return 0;
  if(Number.isInteger(x.decimals))return Number(solUnitStr(x.base,x.decimals));
  return x.sum;
}
function solTokenBalanceText(x,sym,dec){
  if(!x)return money(0,sym);
  var d=Number.isInteger(x.decimals)?x.decimals:dec,n=Number(x.base);
  return Number.isSafeInteger(n)?money(Number(solUnitStr(x.base,d)),sym):solUnitStr(x.base,d)+" "+sym;
}
function solListRowId(sym){return "solL_"+sym}
/* a failed Solana balance: a retry line that reloads just these balances */
function solRetryHTML(){return '<button class="bretry" data-solretry="1">'+esc(S.lang==="hi"?"⟳ फिर कोशिश":"⟳ Retry")+'</button>'}
document.addEventListener("click",function(e){if(e.target.closest("[data-solretry]")&&solAddr)solBalance(solAddr)});
function solUsdcBalance(a){
  var el=document.getElementById("solUsdc");if(!a)return;
  solApi("getTokenAccountsByOwner",[a]).then(function(r){
    var by=solSumByMint(r),u=by[solToken("USDC").mint[SOL_NET]]||{base:BigInt(0),decimals:6};
    solTokBase.USDC=u.base;Object.keys(by).forEach(function(m){solTokBase[m]=by[m].base});if(el)el.innerHTML=esc(solTokenBalanceText(u,"USDC",6));solCheckForm();
    /* the listed tokens: matched by mint; no balance means 0.00 */
    shownSolana().forEach(function(k){var x=by[k.mint];solTokBase[k.mint]=x?x.base:BigInt(0);var d=document.getElementById(solListRowId(k.mint));if(d)d.innerHTML=esc(solTokenBalanceText(x,k.symbol,k.decimals))});
    solCheckForm();
  })
    .catch(function(){el.innerHTML=solRetryHTML();shownSolana().forEach(function(k){var d=document.getElementById(solListRowId(k.mint));if(d)d.innerHTML=solRetryHTML()})});
}
/* one row per listed token: symbol, balance, and a price slot that stays "—" until a price source is set (cmcId is null) */
/* The note under USDC: a warning when this wallet has no SOL (it cannot open or send a USDC account). */
function solUsdcNoteNow(){
  var n=document.getElementById("solUsdcNote");if(!n||solLamports===null)return;
  var low=solLamports<2000000;
  n.textContent=t(low?"solUsdcSolWarn":"solUsdcNote");
  /* no SOL: a red warning, not a grey note (money is at stake) */
  n.style.color=low?"#C62828":"var(--mu)";n.style.fontWeight=low?"600":"400";
}
function solBalance(a){
  solAddr=a||solAddr;var el=document.getElementById("solBal");if(!a)return;
  solUsdcBalance(a);
  /* same request as sending: solApi always puts net:SOL_NET in the body */
  solApi("getBalance",[a]).then(function(r){var lp=r&&r.value;if(typeof lp==="number"&&isFinite(lp))solLamports=lp;solUsdcNoteNow();solCheckForm();if(el)el.innerHTML=(typeof lp==="number"&&isFinite(lp))?esc(money(lp/1e9,"SOL")+(SOL_TAG?"  "+SOL_TAG:"")):solRetryHTML()})
    .catch(function(){if(el)el.innerHTML=solRetryHTML()});
}
/* Solana send page: the same layout as the BNB/ETH send screen (token, To, amount, fee, Continue).
   One token per page. The token row opens a short list to pick another; the QR and the token list are not shown here. */
function solPgKeys(){
  var usdc=solToken("USDC").mint[SOL_NET],o=["SOL","USDC"];
  shownSolana().forEach(function(k){if(k.mint!==usdc)o.push(k.mint)});
  return o;
}
function solPgBalText(key){
  if(key==="SOL")return solLamports===null?"…":solUnitStr(BigInt(solLamports),9)+" SOL";
  if(solTokBase[key]===undefined)return "…";
  var tk=solKeyTok(key);return tk?solUnitStr(solTokBase[key],tk.dec)+" "+tk.sym:"…";
}
function solPgLogo(key){
  if(key==="SOL")return '<img src="app/browser/layout/logos/coins/solana.png" alt="" style="width:40px;height:40px;border-radius:50%">';
  var tk=solKeyTok(key);return '<span class="ci"><b>'+esc(tk?tk.sym.slice(0,1):"?")+'</b></span>';
}
function solPgHTML(key){
  var tk=solKeyTok(key)||{sym:"SOL"};
  return '<style>#solGo:not(:disabled){background:var(--tz-accent);color:var(--tz-on-accent);border-color:var(--tz-accent)}</style>'+
  '<div class="tb"><button class="ib" id="solPgBack" aria-label="back">'+ic("back",20)+'</button><b>'+esc(t("send"))+'</b><span style="margin-left:auto;background:var(--soft);border-radius:999px;padding:6px 12px;font-size:12px;font-weight:600;white-space:nowrap">'+esc(t("solNetT"))+'</span></div>'+
  '<div class="one"><div class="lb3">'+esc(t("coin"))+'</div><button class="tok" id="solPgTok">'+solPgLogo(key)+'<div style="flex:1;text-align:left"><b>'+esc(tk.sym)+'</b><small>'+esc(t("solBal"))+' <span id="solPgBal">'+esc(solPgBalText(key))+'</span></small></div>'+ic("chev",20)+'</button>'+
  '<div class="lb3">'+esc(t("solTo"))+'</div><div class="inp"><input id="solTo" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+esc(t("solToPh"))+'"></div></div>'+
  '<div class="big3"><input id="solAmt" inputmode="decimal" placeholder="0"><span id="solPgSym">'+esc(tk.sym)+'</span></div>'+
  '<div class="sub3"><button class="max" id="solMax" type="button">'+esc(t("solMax"))+'</button></div>'+
  '<div class="fee"><span>'+esc(t("solFeeRow"))+'</span><b>'+esc(solUnitStr(BigInt(SOL_FEE_LAM),9))+' SOL</b></div>'+
  '<div class="err" id="solErr" aria-live="polite"></div>'+
  '<input type="hidden" id="solTok" value="'+esc(key)+'">'+
  '<div class="bar"><button class="btn" id="solGo" disabled>'+esc(t("cont"))+'</button></div>';
}
/* keeps the page's own state: the token key lives in the hidden solTok field, as the form reads it */
function solPgRefresh(){
  var b=document.getElementById("solPgBal"),k=document.getElementById("solTok");
  if(b&&k)b.textContent=solPgBalText(k.value);
}
function solPgWire(){
  var back=document.getElementById("solPgBack");if(back)back.onclick=function(){solPgClose(false)};
  var tok=document.getElementById("solPgTok");if(tok)tok.onclick=solPgPick;
  var to=document.getElementById("solTo"),am=document.getElementById("solAmt");
  /* The amount box grows with its text, so a long amount is never cut off on the left. */
  var fitAmt=function(){if(am)am.style.width=Math.min(10,Math.max(2,am.value.length+1))+"ch"};
  if(to)to.oninput=solCheckForm;if(am)am.oninput=function(){fitAmt();solCheckForm()};fitAmt();
  var mx=document.getElementById("solMax");if(mx)mx.onclick=function(){var k=document.getElementById("solTok");if(am){am.value=solMaxStr(k?k.value:"SOL");fitAmt();solCheckForm()}};
  var go=document.getElementById("solGo");if(go)go.onclick=solSendClick;
  solPgRefresh();solCheckForm();
}
/* Opens the page for one token ("SOL" by default). Opening again with another token keeps what was typed in To. */
function solPgOpen(pick){
  var key=pick&&solKeyTok(pick)?pick:"SOL";
  var host=document.getElementById("solSendPg");
  var keepTo=document.getElementById("solTo")?document.getElementById("solTo").value:"";
  if(!host){
    host=document.createElement("div");host.id="solSendPg";
    host.style.cssText="position:fixed;inset:0;z-index:35;background:var(--bg,var(--card));overflow-y:auto;max-width:440px;margin:0 auto";
    document.body.appendChild(host);
    if(!H.solpg){H.solpg=true;hPush()}
  }
  host.innerHTML=solPgHTML(key);
  var to=document.getElementById("solTo");if(to&&keepTo)to.value=keepTo;
  solPgWire();
  solNow().then(function(a){if(a)solBalance(a)}).catch(function(){});
}
/* closes the page; fromBack = the phone's Back already moved the history, so nothing more to pop */
function solPgClose(fromBack){
  var host=document.getElementById("solSendPg");
  if(!H.solpg&&!host)return false;
  H.solpg=false;if(host)host.remove();
  if(!fromBack)hBack();
  return true;
}
/* the token list for the page: SOL, USDC, then the listed tokens. Picking one switches the page to it. */
function solPgPick(){
  var keys=solPgKeys();
  var body=keys.map(function(k,i){return tzButtonHTML(solKeyTok(k)?solKeyTok(k).sym:k,{variant:"secondary",id:"solPk"+i})});
  sheet(tzSheetHTML({title:t("coin"),body:body}));
  keys.forEach(function(k,i){var b=document.getElementById("solPk"+i);if(!b)return;b.onclick=function(){closeSheet();solPgSwitch(k)}});
}
function solPgSwitch(key){
  var to=document.getElementById("solTo");var keepTo=to?to.value:"";
  var host=document.getElementById("solSendPg");if(!host)return;
  host.innerHTML=solPgHTML(key);
  var to2=document.getElementById("solTo");if(to2)to2.value=keepTo;
  solPgWire();
}
window.tzSolSheet=function(pick){solPgOpen(typeof pick==="string"?pick:"")};
/* Send (SOL and USDC): the form checks as you type and keeps Send off until it is valid.
   Send opens the confirm sheet (address, amount, network, fee), then the PIN, then it signs and sends. */
var SOL_FEE_LAM=5000;
function solUnitStr(b,dec){var p=BigInt(10)**BigInt(dec);var w=(b/p).toString(),f=(b%p).toString().padStart(dec,"0").replace(/0+$/,"");return f?w+"."+f:w}
function solAmtBase(sym,amtS){var tk=solKeyTok(sym);return tk?solDecToBase(amtS,tk.dec):null}
/* the most that can be sent: SOL keeps a little for the fee; USDC sends the whole balance */
function solMaxStr(sym){
  if(sym==="SOL"){if(solLamports===null)return "";var l=solLamports-SOL_FEE_LAM;return l>0?solUnitStr(BigInt(l),9):""}
  if(solTokBase[sym]===undefined)return "";var tk=solKeyTok(sym);return tk?solUnitStr(solTokBase[sym],tk.dec):"";
}
function solCheckForm(){
  solPgRefresh();
  var go=document.getElementById("solGo");if(!go)return;
  var to=((document.getElementById("solTo")||{}).value||"").trim(),amtS=((document.getElementById("solAmt")||{}).value||"").trim(),sym=(document.getElementById("solTok")||{}).value||"SOL";
  var msg="",ok=false,addrOk=SOL_RE.test(to)&&to!==solAddr;
  if(to.length>=32&&!SOL_RE.test(to))msg=t("solBadAddr");
  else if(to&&to===solAddr)msg=t("solSelf");
  else if(to&&amtS){
    var base=solAmtBase(sym,amtS);
    if(!base)msg=t(sym==="SOL"?"solBadAmt":"solBadAmtTok");
    else if(solLamports===null||(sym!=="SOL"&&solTokBase[sym]===undefined))msg=t("solNoBal");
    else if(sym==="SOL"){var lam=BigInt(base);if(lam>BigInt(solLamports))msg=t("solOverBal");else if(lam+BigInt(SOL_FEE_LAM)>BigInt(solLamports))msg=t("solNoFunds");else ok=true}
    else{if(BigInt(base)>solTokBase[sym])msg=t("solOverBal");else if(solLamports<SOL_ATA_RESERVE)msg=t("solNoRent");else ok=true}
  }
  go.disabled=!(ok&&addrOk);go.style.opacity=go.disabled?".45":"";
  var e=document.getElementById("solErr");if(e)e.textContent=msg;
}
function solSendClick(){
  solCheckForm();
  var go=document.getElementById("solGo");if(!go||go.disabled)return;
  var to=document.getElementById("solTo").value.trim(),amtS=document.getElementById("solAmt").value.trim(),sym=document.getElementById("solTok").value||"SOL";
  solLoad().then(function(sol){
    if(!sol.isValidSolanaAddress(to)){var e=document.getElementById("solErr");if(e)e.textContent=t("solBadAddr");return}
    solConfirmSheet(sym,to,amtS);
  });
}
function solConfirmSheet(sym,to,amtS){
  var tk=solKeyTok(sym),base=solAmtBase(sym,amtS);
  var rows=[
    tzInfoRowHTML(t("solTo"),to),
    tzInfoRowHTML(t("solAmtG"),amtS+" "+(tk?tk.sym:sym)),
    tzInfoRowHTML(t("solNetRow"),t("solNetVal")),
    tzInfoRowHTML(t("solFeeRow"),solUnitStr(BigInt(SOL_FEE_LAM),9)+" SOL")
  ];
  if(sym!=="SOL")rows.push(tzInfoRowHTML(t("solRentRow"),"~0.002 SOL"));
  sheet(tzSheetHTML({
    title:t("solConfT"),
    note:sym==="SOL"?"":t("solRentNote"),
    body:rows,
    actions:[tzButtonHTML(t("solConfirm"),{variant:"primary",id:"solConfOk"})]
  }));
  var ok=document.getElementById("solConfOk");if(!ok)return;
  ok.onclick=function(){
    askPin(t("pinT"),t("solPinSub"),async function(pin,fail){
      try{await CPW.unlock(pin)}catch(e){return fail(t("pinBad"))}
      var sig;
      try{
        var bh=await solApi("getLatestBlockhash",[]);
        var tx=sym==="SOL"
          ?CPW.solSign("sol",{toAddress:to,amountSol:Number(amtS),recentBlockhash:bh.value.blockhash})
          :CPW.solSign("spl",{toAddress:to,mintAddress:tk.mint,amountBase:base,decimals:tk.dec,recentBlockhash:bh.value.blockhash});
        sig=await solApi("sendTransaction",[tx]);
      }catch(e){closeSheet();setTimeout(function(){sheet('<div class="grab"></div><div class="sht">'+esc(t(e&&e.code==="unknown"?"solUnknown":"solFail"))+'</div>')},0);return}
      closeSheet();setTimeout(function(){solShowSent(sig)},0);
    });
  };
}
/* Shows the signature and polls its status (a few times, then stops and points to Solscan). */
function solShowSent(sig){
  var link='https://solscan.io/tx/'+encodeURIComponent(sig)+(SOL_NET==="devnet"?"?cluster=devnet":"");
  sheet('<div class="grab"></div><div class="sht">'+esc(t("solSent"))+'</div><small id="solSt" style="display:block;margin-top:10px;font-size:14px">'+esc(t("solSent"))+'</small><div class="mono" style="margin-top:10px;word-break:break-all;font-size:12px;color:var(--mu)">'+esc(sig)+'</div><a href="'+link+'" target="_blank" rel="noopener" style="display:inline-block;margin-top:12px;color:var(--green)">'+esc(t("solView"))+'</a>');
  var n=0;(function poll(){n++;solApi("getSignatureStatuses",[[sig]]).then(function(r){var st=r&&r.value&&r.value[0];var el=document.getElementById("solSt");if(!el)return;
    if(st&&st.err){el.textContent=t("solFailedTx");return}
    if(st&&(st.confirmationStatus==="confirmed"||st.confirmationStatus==="finalized")){el.textContent=t("solConfirmed");solBalance(solAddr);return}
    if(n<20)setTimeout(poll,2000);else el.textContent=t("solPending");
  }).catch(function(){var el=document.getElementById("solSt");if(el)el.textContent=t("solPending")})})();
}


document.addEventListener("click",function(e){
  var el=e.target.closest?e.target.closest("[data-solcopy]"):null;if(!el)return;
  try{navigator.clipboard.writeText(el.getAttribute("data-solcopy"));toast(t("solCopied"))}catch(x){}
});

/* ---- Solana as a network (NETS "solana", kind "solana"). Home shows SOL, USDC and the listed tokens.
   Balances come from /api/solana only. Prices are not wired yet: Solana rows show no value. ---- */
window.SOL_HOME=null;
/* The address the header, copy and share use: the Solana address while Solana is selected (empty until it is known). */
function solCurAddr(){if(N().kind==="bitcoin")return BTC_STATE.addr||"";if(N().kind==="tron")return TRON_STATE.addr||"";if(!S.addr)return "";if(N().kind!=="solana")return S.addr;try{return localStorage.getItem(solKey(S.addr))||""}catch(e){return ""}}
function solGo(){if(N().kind!=="solana"||typeof window.tzSolSheet!=="function")return false;window.tzSolSheet();return true}
function solTokens(){
  var H=window.SOL_HOME||{},um=solToken("USDC").mint[SOL_NET],tk=H.tok||{};
  var a=[{id:"native",sym:"SOL",name:"Solana",bal:H.SOL==null?null:H.SOL,raw:null,img:"app/browser/layout/logos/coins/solana.png",dec:9,sol:true,listed:true},
         {id:"sol:"+um,sym:"USDC",name:"USD Coin",bal:tk[um]==null?null:tk[um],raw:null,img:"app/browser/layout/logos/coins/usdc.png",addr:um,dec:6,sol:true,listed:true,ver:false}];
  shownSolana().forEach(function(k){if(k.mint===um)return;/* USDC is already the row above */a.push({id:"sol:"+k.mint,sym:k.symbol,name:k.name,bal:tk[k.mint]==null?null:tk[k.mint],raw:null,img:k.logo||"",addr:k.mint,dec:k.decimals,sol:true,listed:true,ver:!!k.cmcId})});
  return a;
}
/* one balance call and one token-account call; a locked wallet or a failure shows dashes */
function solHomeLoad(){
  var H=window.SOL_HOME||(window.SOL_HOME={tok:{}}),mk=typeof loadMk==="function"?loadMk():null;
  return solNow().then(function(a){
    if(!a){H.SOL=null;H.tok={};return}
    return Promise.all([solApi("getBalance",[a]),solApi("getTokenAccountsByOwner",[a])]).then(function(r){
      var lp=r[0]&&r[0].value;H.SOL=(typeof lp==="number"&&isFinite(lp))?lp/1e9:null;
      var by=solSumByMint(r[1]),tok={};
      /* every known token, including the user's own mints, so their balances show on home */
      solAllTokens().forEach(function(k){tok[k.mint]=solHomeAmount(by[k.mint])});
      var um=solToken("USDC").mint[SOL_NET];tok[um]=solHomeAmount(by[um]);H.tok=tok;
    });
  }).then(function(){S.balErr=false;S.balDone=true},function(){S.balErr=true;S.balDone=true}).catch(function(){}).then(function(){
    if(S.net==="solana"&&S.tab==="home"&&typeof render==="function")render();
  });
}
/* Total of the rows that have a price (SOL, USDC). Listed tokens without a price are left out of the total. */
function solTotal(){var sum=0,any=false;tokens().forEach(function(k){var p=rowPx(k);if(p==null||k.bal==null)return;sum+=k.bal*p;any=true});return any?sum:null}

Object.assign(L.en,{solMax:"Max",solOverBal:"Amount is more than your balance.",solNetRow:"Network",solNetVal:"Solana",solFeeRow:"Network fee",solRentRow:"USDC account (if the recipient has none)"});
Object.assign(L.hi,{solMax:"अधिकतम",solOverBal:"रकम आपके बैलेंस से ज़्यादा है।",solNetRow:"नेटवर्क",solNetVal:"Solana",solFeeRow:"नेटवर्क फ़ीस",solRentRow:"USDC खाता (अगर प्राप्तकर्ता के पास नहीं है)"});
/* History: the latest 10 signatures of this wallet, each transaction read once (cached by signature).
   Rows show the change for this wallet: SOL without the fee we paid, and USDC. Shape matches the EVM rows. */
var SOL_TX_CACHE={};
/* A null/incomplete RPC result is retryable; cache only a confirmed transaction response with metadata. */
function solCacheTxRows(signature,tx,rows){
  if(tx&&tx.meta)SOL_TX_CACHE[signature]=rows;
  return rows;
}
function solTxUrl(h){return "https://solscan.io/tx/"+encodeURIComponent(h)+(SOL_NET==="devnet"?"?cluster=devnet":"")}
function solTxRows(tx,addr,s){
  var meta=tx&&tx.meta;if(!meta)return [];
  var keys=((tx.transaction&&tx.transaction.message&&tx.transaction.message.accountKeys)||[]).map(function(k){return typeof k==="string"?k:((k&&k.pubkey)||"")});
  var i=keys.indexOf(addr),rows=[];
  var base={hash:s.signature,time:(s.blockTime||0)*1000,net:"solana",ok:!meta.err};
  if(i>=0&&meta.preBalances&&meta.postBalances){
    var d=(meta.postBalances[i]||0)-(meta.preBalances[i]||0);if(i===0)d+=(meta.fee||0);/* the fee payer paid the fee: not part of the transfer */
    if(d!==0)rows.push(Object.assign({},base,{type:d<0?"out":"in",amt:solUnitStr(BigInt(Math.abs(d)),9),symbol:"SOL"}));
  }
  var um=solToken("USDC").mint[SOL_NET];
  var held=function(list){
    var amount=BigInt(0),decimals=null;
    (list||[]).forEach(function(x){
      if(!x||x.owner!==addr||x.mint!==um)return;
      var u=x.uiTokenAmount||{};
      if(!/^\d+$/.test(String(u.amount||""))||!Number.isInteger(u.decimals)||u.decimals<0||u.decimals>255)return;
      if(decimals===null)decimals=u.decimals;
      if(decimals!==u.decimals)return;
      amount+=BigInt(u.amount);
    });
    return {amount:amount,decimals:decimals===null?6:decimals};
  };
  var post=held(meta.postTokenBalances),pre=held(meta.preTokenBalances),du=post.amount-pre.amount;
  if(du!==BigInt(0))rows.push(Object.assign({},base,{type:du<0?"out":"in",amt:solUnitStr(du<0?-du:du,post.decimals),symbol:"USDC"}));
  if(!rows.length&&meta.err)rows.push(Object.assign({},base,{type:"out",amt:"0",symbol:"SOL"}));
  return rows;
}
/* Run a small number of RPC detail reads at once; keep results in input order. */
function solMapLimit(items,limit,worker){
  var out=new Array(items.length),next=0,active=0;
  limit=Math.max(1,Math.floor(Number(limit)||1));
  return new Promise(function(resolve,reject){
    if(!items.length){resolve(out);return}
    function pump(){
      while(active<limit&&next<items.length){
        (function(i){
          active++;
          Promise.resolve().then(function(){return worker(items[i],i)}).then(function(value){
            out[i]=value;active--;
            if(next===items.length&&active===0)resolve(out);else pump();
          },reject);
        })(next++);
      }
    }
    pump();
  });
}
function solLoadHistory(){
  return solNow().then(function(a){
    if(!a)return;
    return solApi("getSignaturesForAddress",[a]).then(function(list){
      var sigs=(Array.isArray(list)?list:[]).slice(0,10);
      return solMapLimit(sigs,3,function(s){
        var c=SOL_TX_CACHE[s.signature];if(c)return c;
        return solApi("getTransaction",[s.signature]).then(function(tx){var rows=solTxRows(tx,a,s);return solCacheTxRows(s.signature,tx,rows)}).catch(function(){return []});
      }).then(function(all){REMOTE.solana=[].concat.apply([],all);if(S.net==="solana"&&(S.tab==="home"||S.tab==="act"))render()});
    });
  }).catch(function(){});
}

/* Receive only (Solana): the token's logo and name, then its QR, address and copy button. No balance, list or send form. */
function solRecvSheet(sym){
  var all=tokens(),k=all.find(function(x){return x.id===solIdOf(sym||"SOL")})||all[0];
  if(!k)return;
  var coin='<div class="tz-recv-coin"><span class="tz-recv-coin-mark">'+(k.img?'<img src="'+esc(k.img)+'" alt="">':'<b>'+esc(k.sym.slice(0,1))+'</b>')+'</span><div><b>'+esc(k.name)+'</b><small>'+esc(k.sym+" · Solana")+'</small></div></div>';
  sheet(tzSheetHTML({title:k.name,note:t("solNote"),body:[coin,'<div id="solBody"></div>']}));
  solNow().then(function(a){
    var b=document.getElementById("solBody");if(!b)return;
    b.innerHTML=solCardHTML(a);
    if(!a)return;
    if(window.QRCode){try{new QRCode(document.getElementById("solqr"),{text:a,width:212,height:212,colorDark:"#000000",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.H})}catch(e){}}
  });
}
window.tzSolRecv=solRecvSheet;
Object.assign(L.en,{solUnknown:"Could not confirm. It may or may not have been sent. Check Solscan before you try again."});
Object.assign(L.hi,{solUnknown:"पक्का नहीं हो सका। शायद भेज दिया गया हो। दोबारा कोशिश करने से पहले Solscan पर देखें।"});
