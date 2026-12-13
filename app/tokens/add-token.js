/* Tazvera wallet · app/tokens/add-token.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Adding a token lives here on its own, so new token work never touches the rest of the app. */
function addTokSheet(){sheet('<div class="grab"></div><div class="sht">'+esc(t("addTok"))+'</div><div class="note2">'+esc(N().name)+'</div>'+fld("tA",t("tokAddr"),"0x…","")+'<div class="err" id="tE" style="margin:8px 2px 0"></div><div style="margin-top:10px"><button class="btn" id="tGo">'+esc(t("tokFind"))+'</button></div>');
 $("tGo").onclick=async function(){var a=$("tA").value.trim(),n=N();if(!/^0x[0-9a-fA-F]{40}$/.test(a)){$("tE").textContent=t("eAddr");return}$("tE").textContent=t("loading");
  try{var sr=await rpc(n.rpc,"eth_call",[{to:a,data:"0x95d89b41"},"latest"]);var dr=await rpc(n.rpc,"eth_call",[{to:a,data:"0x313ce567"},"latest"]);if(!sr||sr==="0x")throw 0;var sym="TOKEN";try{sym=ethers.AbiCoder.defaultAbiCoder().decode(["string"],sr)[0]}catch(e){try{sym=ethers.decodeBytes32String(sr.slice(0,66))}catch(_){}}sym=String(sym).replace(/[^\w.$-]/g,"").slice(0,12)||"TOKEN";var dec=parseInt(dr,16);if(!(dec>=0&&dec<=36)){$("tE").textContent=t("tokNo");return}
   try{var bq=await rpc(n.rpc,"eth_call",[{to:a,data:"0x70a08231"+S.addr.slice(2).toLowerCase().padStart(64,"0")},"latest"]);if(!bq||bq==="0x")throw 0}catch(_){$("tE").textContent=t("tokNo");return}
   var SY=sym.toUpperCase(),offi=[n.sym,"TZV","TZT"].map(function(x){return String(x).toUpperCase()});if(offi.indexOf(SY)>=0){$("tE").textContent=t("tokFake").replace("%s",sym);return}
   var l=ls("customTokens",[]);if(!Array.isArray(l))l=[];var inList=[].concat(EXTRA_TOKEN_LIST[n.chainId]||[],EXTRA_UNVERIFIED_LIST[n.chainId]||[]).some(function(x){return String(x.address).toLowerCase()===a.toLowerCase()});if(inList||l.some(function(x){return String((x&&x.addr)||x).toLowerCase()===a.toLowerCase()&&(!x.net||x.net===S.net)})){$("tE").textContent=t("dup");return}var hid=((typeof EXTRA_UNVERIFIED_HIDDEN!=="undefined")&&EXTRA_UNVERIFIED_HIDDEN[n.chainId]||[]).some(function(x){return String(x.address).toLowerCase()===a.toLowerCase()});l.push({addr:a,symbol:sym,decimals:dec,net:S.net,time:Date.now(),unv:hid||undefined});lss("customTokens",l);closeSheet();toast(t("tokAdded")+": "+sym);load()}
  catch(e){$("tE").textContent=t("tokNo")}}}


/* Which tokens show on home, per network. Saved under tokShown[key]; the first 10 of a list show until the user changes it. */
function tokAddr(x){return String(x.address||x.mint||"").toLowerCase()}
function shownSet(key,list){var m=ls("tokShown",{});if(!m||typeof m!=="object"||!Array.isArray(m[key]))return list.slice(0,10).map(tokAddr);return m[key].map(function(a){return String(a).toLowerCase()})}
function shownBuiltins(chainId){var list=(typeof TOKEN_LIST!=="undefined"&&TOKEN_LIST[chainId])||[];var set=shownSet(chainId,list);return list.filter(function(x){return set.indexOf(tokAddr(x))>=0})}
function shownSolana(){var list=(typeof SOL_TOKEN_LIST!=="undefined"&&SOL_TOKEN_LIST)||[];var set=shownSet("solana",list);return list.filter(function(x){return set.indexOf(tokAddr(x))>=0})}
function setShownFor(key,list,addr,on){var m=ls("tokShown",{});if(!m||typeof m!=="object")m={};var cur=Array.isArray(m[key])?m[key].slice():shownSet(key,list);var a=String(addr).toLowerCase();cur=cur.filter(function(x){return String(x).toLowerCase()!==a});if(on)cur.push(a);m[key]=cur;lss("tokShown",m)}

/* Manage tokens: a row of network chips on top, then one line per token: logo, symbol and name, and an On/Off switch. */
var MT_KEY="bsc";
function mtNets(){return [{key:"bsc",name:"BNB Smart Chain",logo:null,chainKey:"bsc"},{key:"ethereum",name:"Ethereum",logo:"app/browser/layout/logos/chains/ethereum.svg"},{key:"solana",name:"Solana",logo:"app/browser/layout/logos/coins/solana.png"}]}
function mtRows(key){
  if(key==="solana"){var on=shownSolana().map(tokAddr);return (SOL_TOKEN_LIST||[]).map(function(x){return {addr:x.mint,sym:x.symbol,name:x.name,img:x.logo||"",on:on.indexOf(tokAddr(x))>=0,list:SOL_TOKEN_LIST}})}
  var ck=key==="bsc"?"0x38":key==="ethereum"?"0x1":key;
  var list=(TOKEN_LIST&&TOKEN_LIST[ck])||[];var sh=shownBuiltins(ck).map(tokAddr);return list.map(function(x){return {addr:x.address,sym:x.symbol,name:x.name||"",img:"",on:sh.indexOf(tokAddr(x))>=0,list:list,chain:ck}})
}
function mtLogo(img,sym){return img?'<img src="'+esc(img)+'" alt="" style="width:30px;height:30px;border-radius:50%;object-fit:cover">':'<span style="width:30px;height:30px;border-radius:50%;background:var(--soft);display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;color:var(--mu)">'+esc(String(sym).slice(0,1))+'</span>'}
function manageTokSheet(pick){
  if(pick)MT_KEY=pick;var n=N();var nets=mtNets();
  var chips=nets.map(function(c){var sel=c.key===MT_KEY;return '<button type="button" data-mtnet="'+c.key+'" aria-pressed="'+(sel?"true":"false")+'" style="display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;border:1px solid '+(sel?'var(--green)':'var(--line)')+';background:'+(sel?'var(--pill)':'transparent')+';color:var(--tx);font-weight:600;font-size:14px;white-space:nowrap">'+(c.logo?'<img src="'+esc(c.logo)+'" alt="" style="width:18px;height:18px;border-radius:50%">':chainIcon(c.chainKey||"bsc",18))+esc(c.name)+'</button>'}).join("");
  var rows=mtRows(MT_KEY).map(function(r,i){return '<div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)">'+mtLogo(r.img,r.sym)+'<div style="flex:1;min-width:0"><div style="font-weight:700;font-size:15px;color:var(--tx)">'+esc(r.sym)+'</div><div style="font-size:13px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(r.name)+'</div></div><button type="button" role="switch" aria-checked="'+(r.on?"true":"false")+'" data-mttok="'+i+'" aria-label="'+esc(r.sym)+'" style="position:relative;width:46px;height:28px;border-radius:14px;border:0;background:'+(r.on?'var(--green)':'var(--line)')+';flex-shrink:0"><span style="position:absolute;top:3px;left:'+(r.on?"21px":"3px")+';width:22px;height:22px;border-radius:50%;background:#fff;transition:left .15s"></span></button></div>'}).join("");
  sheet('<div class="grab"></div><div class="sht">'+esc(t("manTok"))+'</div>'+mtTopHTML()+'<div style="display:flex;gap:8px;overflow-x:auto;padding:8px 0 8px;margin:0 -4px">'+chips+'</div><div style="max-height:60vh;overflow-y:auto">'+(rows||'<div class="note2">'+esc(t("manTokNote"))+'</div>')+'</div><div class="note2" style="margin-top:10px">'+esc(t("manTokNote"))+'</div>');
  document.querySelectorAll("[data-mtnet]").forEach(function(b){b.onclick=function(){manageTokSheet(b.getAttribute("data-mtnet"))}});
  var rowsNow=mtRows(MT_KEY);
  document.querySelectorAll("[data-mttok]").forEach(function(b){b.onclick=function(){var r=rowsNow[Number(b.getAttribute("data-mttok"))];if(!r)return;if(MT_KEY==="solana"){setShownFor("solana",SOL_TOKEN_LIST,r.addr,!r.on)}else{setShownFor(r.chain,TOKEN_LIST[r.chain],r.addr,!r.on)}load();manageTokSheet()}});
}
/* Manage tokens, top row: a card for every token that is on (all networks), with its logo, symbol, network and price when we have one. */
function mtTopHTML(){
  var mk=S.mk||{},C=curC(),CH=C+"_24h_change";
  var items=[];
  shownBuiltins("0x38").forEach(function(x){items.push({sym:x.symbol,img:"app/assets/tokens/"+tokAddr(x)+".png",chain:"BNB"})});
  shownBuiltins("0x1").forEach(function(x){items.push({sym:x.symbol,img:"app/assets/tokens/"+tokAddr(x)+".png",chain:"Ethereum"})});
  shownSolana().forEach(function(x){items.push({sym:x.symbol,img:x.logo||"",chain:"Solana"})});
  if(!items.length)return '<div class="note2" style="padding:8px 0 12px">'+esc(t("manTokNote"))+'</div>';
  var cards=items.map(function(it){
    var m=null;TOP20.forEach(function(x){if(!m&&x[2]===it.sym&&mk[x[0]])m=mk[x[0]]});
    var p=m&&m[C],ch=m&&m[CH];
    return '<div style="flex:0 0 auto;width:150px;padding:12px;border-radius:14px;background:var(--card);border:1px solid var(--line)">'+
      '<div style="display:flex;align-items:center;gap:8px">'+mtLogo(it.img,it.sym)+'<div style="min-width:0"><b style="display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--tx)">'+esc(it.sym)+'</b><small style="color:var(--mu);font-size:11px">'+esc(it.chain)+'</small></div></div>'+
      '<div style="margin-top:10px;font-weight:700;font-size:15px;color:var(--tx)">'+(p?esc(pxMoney(p)):"—")+'</div>'+
      '<small class="'+(ch==null?"":(ch>=0?"up2":"dn2"))+'" style="font-size:12px">'+(ch==null?"":(ch>=0?"+":"")+money(ch,"%"))+'</small></div>';
  }).join("");
  return '<div style="display:flex;gap:10px;overflow-x:auto;padding:12px 0 4px;margin:0 -4px;scrollbar-width:none">'+cards+'</div>';
}
