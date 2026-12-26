/* Tazvera wallet · app/tron/tron-tokens.js · MIT License
   TRC-20 tokens on Tron, added by contract address. The symbol, name and decimals are read from the chain
   (through /api/tron). A token that cannot be read is not added, and a token named like the native coin is refused.
   Sending TRC-20 comes in the next step. Tokens are matched by address, never by symbol. */
var TRON_ADDR_RE=/^T[1-9A-HJ-NP-Za-km-z]{33}$/;
/* which built-in Tron tokens show on home (Manage tokens switches). Default: all of them. Saved under tokShown.tron. */
function tronShownAddrs(){var m=ls("tokShown",{});if(m&&typeof m==="object"&&Array.isArray(m.tron))return m.tron.map(function(a){return String(a).toLowerCase()});return (typeof TRON_BUILTIN!=="undefined"?TRON_BUILTIN:[]).map(function(x){return String(x.address).toLowerCase()})}
/* Logo of a built-in Tron token from CoinMarketCap (host allowed in the CSP img-src). Looked up by the CoinMarketCap id. */
function tronLogoUrl(id){return "https://s2.coinmarketcap.com/static/img/coins/64x64/"+Number(id)+".png"}
function tronSetShown(addr,on){var m=ls("tokShown",{});if(!m||typeof m!=="object")m={};var a=String(addr).toLowerCase();var cur=tronShownAddrs().filter(function(x){return x!==a});if(on)cur.push(a);m.tron=cur;lss("tokShown",m)}
/* this network's added tokens (customTokens, net "tron"); other networks never see them */
/* the built-in tokens first, then the ones the user added; one entry per address */
function tronCustoms(){var l=ls("customTokens",[]);if(!Array.isArray(l))l=[];var seen={},out=[];
  var built=(typeof TRON_BUILTIN!=="undefined"?TRON_BUILTIN:[]).map(function(x){return {addr:x.address,symbol:x.symbol,name:x.name,decimals:x.decimals,net:"tron",builtin:true,cmcId:x.cmcId,time:0}});
  built.concat(l.filter(function(x){return x&&x.net==="tron"&&TRON_ADDR_RE.test(String(x.addr||""))})).forEach(function(x){var k=x.addr.toLowerCase();if(seen[k])return;seen[k]=true;out.push(x)});
  return out}
/* one call to /api/tron; resolves with the status and the answer, never rejects for an HTTP error */
function tronApi(body){return fetch("/api/tron",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){return {status:r.status,ok:r.ok,j:j||{}}})})}
/* the built-in Tron token with this symbol at a different address, or null. Tokens are matched by address, never by symbol. */
function tronLookalike(sym,addr){
  var s=String(sym||"").toUpperCase(),a=String(addr).toLowerCase();
  var hit=(typeof TRON_BUILTIN!=="undefined"?TRON_BUILTIN:[]).filter(function(x){return String(x.symbol).toUpperCase()===s&&String(x.address).toLowerCase()!==a});
  return hit[0]||null;
}
function addTronTokenSheet(){
  sheet('<div class="grab"></div><div class="sht">'+esc(t("addTok"))+'</div><div class="note2">Tron</div>'+fld("trTok",t("tokAddr"),"T…","")+'<div class="err" id="trE" style="margin:8px 2px 0"></div><div style="margin-top:10px"><button class="btn" id="trFind">'+esc(t("tokFind"))+'</button></div>');
  $("trFind").onclick=function(){
    var a=$("trTok").value.trim();
    if(!TRON_ADDR_RE.test(a)){$("trE").textContent=t("tronBadAddr");return}
    if(tronCustoms().some(function(x){return x.addr.toLowerCase()===a.toLowerCase()})){$("trE").textContent=t("tronTokDup");return}
    $("trE").textContent=t("loading");
    tronApi({action:"tokeninfo",contract:a}).then(function(x){
      if(x.status===422){$("trE").textContent=t("tronUnreadable");return}
      if(!x.ok){$("trE").textContent=t("tronNet");return}
      var sym=String(x.j.symbol||""),name=String(x.j.name||""),dec=Number(x.j.decimals);
      if(!sym||!(dec>=0&&dec<=36)){$("trE").textContent=t("tronUnreadable");return}
      if(sym.toUpperCase()==="TRX"){$("trE").textContent=t("tokFake").replace("%s",sym);return}
      /* same lookalike rule as EVM: a built-in symbol at another address is refused */
      var look=tronLookalike(sym,a);
      if(look){$("trE").textContent=t("tokLook").replace("%s",look.symbol);return}
      tronConfirmSheet(a,sym,name,dec);
    }).catch(function(){$("trE").textContent=t("tronNet")});
  };
}
/* the last step before adding: the symbol, name and decimals as the chain reports them, with the address */
function tronConfirmSheet(a,sym,name,dec){
  sheet('<div class="grab"></div><div class="sht">'+esc(sym)+'</div><div class="note2">'+esc(name)+'</div><div class="sol btca" style="word-break:break-all;margin-top:10px">'+esc(a)+'</div><small class="soln">'+esc(t("tronTokConfirm").replace("%s",dec))+'</small><div style="margin-top:12px"><button class="btn" id="trAdd">'+esc(t("tronTokAdd"))+'</button></div>');
  $("trAdd").onclick=function(){var l=ls("customTokens",[]);if(!Array.isArray(l))l=[];l.push({addr:a,symbol:sym,name:name,decimals:dec,net:"tron",time:Date.now()});lss("customTokens",l);closeSheet();toast(t("tronTokAdded")+": "+sym);load()};
}
if(typeof L!=="undefined"){
  Object.assign(L.en,{tronBadAddr:"This is not a Tron address. It starts with T and has 34 characters.",tronUnreadable:"This token cannot be read from the Tron network, so it is not added.",tronNet:"Could not reach the Tron network. Try again.",tronTokDup:"This token is already added.",tronTokConfirm:"Decimals: %s. Check the address before you add it.",tronTokAdd:"Add token",tronTokAdded:"Token added"});
  Object.assign(L.hi,{tronBadAddr:"यह Tron एड्रेस नहीं है। यह T से शुरू होता है और इसमें 34 अक्षर होते हैं।",tronUnreadable:"यह टोकन Tron नेटवर्क से नहीं पढ़ा जा सकता, इसलिए नहीं जोड़ा गया।",tronNet:"Tron नेटवर्क से जुड़ नहीं सके। फिर कोशिश करें।",tronTokDup:"यह टोकन पहले से जुड़ा है।",tronTokConfirm:"दशमलव: %s। जोड़ने से पहले एड्रेस जांच लें।",tronTokAdd:"टोकन जोड़ें",tronTokAdded:"टोकन जुड़ गया"});
}
