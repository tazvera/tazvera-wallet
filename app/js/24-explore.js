/* Tazvera wallet · 24-explore.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Top 20 coins in Explore, in market-cap order: [CoinGecko id, name, symbol, CG logo key]. Prices come from /api/market. */
var TOP20=[["bitcoin","Bitcoin","BTC","BTC"],["tether","Tether","USDT","USDT"],["ethereum","Ethereum","ETH","ETH"],["usd-coin","USD Coin","USDC","USDC"],["binancecoin","BNB","BNB","BNB"],["ripple","XRP","XRP","XRP"],["solana","Solana","SOL","SOL"],["tron","Tron","TRX","TRX"],["hyperliquid","Hyperliquid","HYPE","HYPE"],["zcash","Zcash","ZEC","ZEC"],["leo-token","UNUS SED LEO","LEO","LEO"],["dogecoin","Dogecoin","DOGE","DOGE"],["chainlink","Chainlink","LINK","LINK"],["monero","Monero","XMR","XMR"],["ethena-usde","Ethena USDe","USDe","USDe"],["cardano","Cardano","ADA","ADA"],["dai","Dai","DAI","DAI"],["stellar","Stellar","XLM","XLM"],["near","NEAR Protocol","NEAR","NEAR"],["bitcoin-cash","Bitcoin Cash","BCH","BCH"]];
/* ---------- EXPLORE ---------- */
async function loadMk(){if(S.mk&&Date.now()-(S.mkt||0)<60000)return;S.mkt=Date.now();try{var ac=new AbortController(),tm=setTimeout(function(){ac.abort()},12000);
  try{var r=await fetch("/api/market",{signal:ac.signal});S.mk=await r.json()}finally{clearTimeout(tm)}
 }catch(e){S.mk=S.mk||{};S.mkt=0}if(S.tab==="exp")render()}
function expHTML(){var tl=[["bell","alarm","tAlarm"],["conv","conv","tConv"],["book","book","tBook"],["split","split","tSplit"],["pl","pl","tPl"],["drop","nfee","tFee"]];var mk=S.mk||{};var q=(S.q||"").trim().toLowerCase();
 function row(img,name,sym,p,ch,extra){var up=(ch||0)>=0,hasChart=typeof CHID!=="undefined"&&!!CHID[sym];return '<div class="it"'+(hasChart?' data-mkc="'+esc(sym)+'" style="cursor:pointer"':'')+'>'+(img?'<span class="ci"><img src="'+img+'" alt=""></span>':'<span class="ci" style="font-weight:700;font-size:13px">'+esc(sym.slice(0,1))+'</span>')+'<div class="m"><b>'+esc(name)+'</b><small>'+esc(sym)+(extra?' · '+esc(extra):'')+'</small></div><div class="r"><b>'+(p?esc(pxMoney(p)):"—")+'</b><small class="'+(ch==null?"":(up?"up2":"dn2"))+'">'+(ch==null?"":(up?"+":"")+money(ch,"%"))+'</small></div></div>'}
 var tiles=tl.filter(function(x){return !q||t(x[1]).toLowerCase().indexOf(q)>=0||t(x[2]).toLowerCase().indexOf(q)>=0||String(L.en[x[2]]).toLowerCase().indexOf(q)>=0});
 var C=curC(),CH=C+"_24h_change";
 /* the Shardeum row reads its own price (S.shm). S.inr/S.usd/S.chg hold the active network's coin, which is ETH on Ethereum. */
 var shm=S.shm||{},shmP=(C==="usd"?shm.usd:shm.inr)>0?(C==="usd"?shm.usd:shm.inr):null;
 var rows=[[SHMLOGO,"Shardeum","SHM",shmP,shm.chg,shm.pt?t("upd")+" "+ago(shm.pt):""]].concat(TOP20.map(function(x){var m=mk[x[0]];return [CG[x[3]]||"",x[1],x[2],m&&m[C],m&&m[CH]]})).filter(function(r){return !q||(r[1]+" "+r[2]).toLowerCase().indexOf(q)>=0});
 return '<div class="tb"><button class="ib" data-tab="home" aria-label="back">'+ic("back",20)+'</button><b>'+esc(t("exp"))+'</b></div><div class="srch">'+ic("search",19)+'<input id="xq" value="'+esc(S.q||"")+'" placeholder="'+esc(t("srch"))+'" autocomplete="off" style="flex:1;border:0;outline:0;background:none;font:500 14.5px Inter,Noto Sans Devanagari,system-ui,sans-serif;color:var(--tx)"></div>'+
 expBlueHTML(C)+
 (tiles.length?'<div class="sec"><b>'+esc(t("tools"))+'</b></div><div class="grid6">'+tiles.map(function(x){return '<button class="tl" data-tool="'+x[1]+'"><span>'+ic(x[0],21)+'</span>'+esc(t(x[2]))+'</button>'}).join("")+'</div>':'')+
 (rows.length?'<div class="sec"><b>'+esc(t("prices"))+'</b></div><div class="card">'+rows.map(function(r){return row(r[0],r[1],r[2],r[3],r[4],r[5])}).join("")+'</div>':'')+
 (!tiles.length&&!rows.length?'<div class="card" style="margin-top:14px"><div class="empty">'+esc(t("nothing"))+'</div></div>':'')}
/* ---------- EXPLORE: the top row shows only the tokens turned on in Manage tokens ---------- */
var EX_NETS=[["all","All"],["0x38","BNB Chain"],["0x1","Ethereum"],["solana","Solana"]];
function expBlueItems(sel){var out=[];
 function add(list,chain,logoOf){(list||[]).forEach(function(x){out.push({sym:x.symbol,name:x.name||x.symbol,img:logoOf(x),chain:chain})})}
 var repoLogo=function(x){return "app/assets/tokens/"+tokAddr(x)+".png"};
 if(sel==="all"||sel==="0x38")add(shownBuiltins("0x38"),"BNB",repoLogo);
 if(sel==="all"||sel==="0x1")add(shownBuiltins("0x1"),"Ethereum",repoLogo);
 if(sel==="all"||sel==="solana")add(shownSolana(),"Solana",function(x){return x.logo||""});
 return out}
function expBlueHTML(C){var sel=S.exNet||"all";var mk=S.mk||{};var CH=C+"_24h_change";
 var items=expBlueItems(sel);
 var chips='<div style="display:flex;gap:8px;overflow-x:auto;padding:4px 20px 10px;scrollbar-width:none">'+EX_NETS.map(function(n){var on=n[0]===sel;return '<button data-exnet="'+n[0]+'" aria-pressed="'+on+'" style="flex:0 0 auto;padding:6px 12px;border-radius:999px;border:1px solid '+(on?'var(--green)':'var(--line)')+';background:'+(on?'var(--pill)':'transparent')+';color:var(--tx);font-weight:600;font-size:13px;white-space:nowrap">'+esc(n[1])+'</button>'}).join("")+'</div>';
 var cards=items.length?items.map(function(it){var m=null;TOP20.forEach(function(x){if(!m&&x[2]===it.sym&&mk[x[0]])m=mk[x[0]]});var p=m&&m[C];var ch=m&&m[CH];
   return '<div style="flex:0 0 auto;width:156px;padding:12px;border-radius:14px;background:var(--card);border:1px solid var(--line)"><div style="display:flex;align-items:center;gap:8px">'+(it.img?'<img src="'+esc(it.img)+'" alt="" style="width:28px;height:28px;border-radius:50%;object-fit:cover">':'<span style="width:28px;height:28px;border-radius:50%;background:var(--soft);display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;color:var(--mu)">'+esc(it.sym.slice(0,1))+'</span>')+'<div style="min-width:0"><b style="display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(it.sym)+'</b><small style="color:var(--mu);font-size:11px">'+esc(it.chain)+'</small></div></div><div style="margin-top:10px;font-weight:700;font-size:15px">'+(p?esc(pxMoney(p)):"—")+'</div><small class="'+(ch==null?"":(ch>=0?"up2":"dn2"))+'" style="font-size:12px">'+(ch==null?"":(ch>=0?"+":"")+money(ch,"%"))+'</small></div>'}).join(""):'<div class="empty" style="padding:14px 0">Turn tokens on in Manage tokens.</div>';
 return '<div class="sec"><b>Your tokens</b></div>'+chips+'<div style="display:flex;gap:10px;overflow-x:auto;padding:0 20px 6px;scrollbar-width:none">'+cards+'</div>'}
document.addEventListener("click",function(e){var b=e.target.closest("[data-exnet]");if(!b)return;S.exNet=b.getAttribute("data-exnet");render()});
