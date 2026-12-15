/* Tazvera wallet · 24-explore.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Top 20 coins in Explore, in market-cap order: [CoinGecko id, name, symbol, CG logo key]. Prices come from /api/market. */
var TOP20=[["bitcoin","Bitcoin","BTC","BTC"],["tether","Tether","USDT","USDT"],["ethereum","Ethereum","ETH","ETH"],["usd-coin","USD Coin","USDC","USDC"],["binancecoin","BNB","BNB","BNB"],["ripple","XRP","XRP","XRP"],["solana","Solana","SOL","SOL"],["tron","Tron","TRX","TRX"],["hyperliquid","Hyperliquid","HYPE","HYPE"],["zcash","Zcash","ZEC","ZEC"],["leo-token","UNUS SED LEO","LEO","LEO"],["dogecoin","Dogecoin","DOGE","DOGE"],["chainlink","Chainlink","LINK","LINK"],["monero","Monero","XMR","XMR"],["ethena-usde","Ethena USDe","USDe","USDe"],["cardano","Cardano","ADA","ADA"],["dai","Dai","DAI","DAI"],["stellar","Stellar","XLM","XLM"],["near","NEAR Protocol","NEAR","NEAR"],["bitcoin-cash","Bitcoin Cash","BCH","BCH"]];
/* ---------- EXPLORE ---------- */
/* one price request; null when it fails or returns nothing */
async function mkFetch(url){var ac=new AbortController(),tm=setTimeout(function(){ac.abort()},12000);try{var r=await fetch(url,{signal:ac.signal});if(!r.ok)return null;var j=await r.json();return (j&&typeof j==="object"&&Object.keys(j).length)?j:null}catch(e){return null}finally{clearTimeout(tm)}}
/* Prices: the main source first; if it fails, the second one (same server, exchanges only, no CoinMarketCap).
   Both failing sets S.pxErr, and the screens show a retry instead of a dash. Balances never wait for this. */
async function loadMk(){if(S.mk&&Date.now()-(S.mkt||0)<60000)return;S.mkt=Date.now();var got=await mkFetch("/api/market")||await mkFetch("/api/market?src=alt");if(got){S.mk=got;S.pxErr=false}else{S.pxErr=true;S.mkt=0}S.pxDone=true;if(S.tab==="exp"||S.tab==="home")render()}
/* the retry for prices: reloads only the prices and shows the spinner again while it does */
document.addEventListener("click",function(e){if(!e.target.closest("[data-pxreload]"))return;S.mkt=0;S.pxDone=false;render();loadMk()});
function expHTML(){var tl=[["bell","alarm","tAlarm"],["conv","conv","tConv"],["book","book","tBook"],["split","split","tSplit"],["pl","pl","tPl"],["drop","nfee","tFee"]];var mk=S.mk||{};var q=(S.q||"").trim().toLowerCase();
 function row(img,name,sym,p,ch,extra){var up=(ch||0)>=0,hasChart=typeof CHID!=="undefined"&&!!CHID[sym];return '<div class="it"'+(hasChart?' data-mkc="'+esc(sym)+'" style="cursor:pointer"':'')+'>'+(img?'<span class="ci"><img src="'+img+'" alt=""></span>':'<span class="ci" style="font-weight:700;font-size:13px">'+esc(sym.slice(0,1))+'</span>')+'<div class="m"><b>'+esc(name)+'</b><small>'+esc(sym)+(extra?' · '+esc(extra):'')+'</small></div><div class="r"><b>'+(p?esc(pxMoney(p)):pxSlot())+'</b><small class="'+(ch==null?"":(up?"up2":"dn2"))+'">'+(ch==null?"":(up?"+":"")+money(ch,"%"))+'</small></div></div>'}
 var tiles=tl.filter(function(x){return !q||t(x[1]).toLowerCase().indexOf(q)>=0||t(x[2]).toLowerCase().indexOf(q)>=0||String(L.en[x[2]]).toLowerCase().indexOf(q)>=0});
 var C=curC(),CH=C+"_24h_change";
 /* the Shardeum row reads its own price (S.shm). S.inr/S.usd/S.chg hold the active network's coin, which is ETH on Ethereum. */
 var shm=S.shm||{},shmP=(C==="usd"?shm.usd:shm.inr)>0?(C==="usd"?shm.usd:shm.inr):null;
 var rows=[[SHMLOGO,"Shardeum","SHM",shmP,shm.chg,shm.pt?t("upd")+" "+ago(shm.pt):""]].concat(TOP20.map(function(x){var m=mk[x[0]];return [CG[x[3]]||"",x[1],x[2],m&&m[C],m&&m[CH]]})).filter(function(r){return !q||(r[1]+" "+r[2]).toLowerCase().indexOf(q)>=0});
 return '<div class="tb"><button class="ib" data-tab="home" aria-label="back">'+ic("back",20)+'</button><b>'+esc(t("exp"))+'</b></div><div class="srch">'+ic("search",19)+'<input id="xq" value="'+esc(S.q||"")+'" placeholder="'+esc(t("srch"))+'" autocomplete="off" style="flex:1;border:0;outline:0;background:none;font:500 14.5px Inter,Noto Sans Devanagari,system-ui,sans-serif;color:var(--tx)"></div>'+
 (tiles.length?'<div class="sec"><b>'+esc(t("tools"))+'</b></div><div class="grid6">'+tiles.map(function(x){return '<button class="tl" data-tool="'+x[1]+'"><span>'+ic(x[0],21)+'</span>'+esc(t(x[2]))+'</button>'}).join("")+'</div>':'')+
 (rows.length?'<div class="sec"><b>'+esc(t("prices"))+'</b></div><div class="card">'+rows.map(function(r){return row(r[0],r[1],r[2],r[3],r[4],r[5])}).join("")+'</div>':'')+
 (!tiles.length&&!rows.length?'<div class="card" style="margin-top:14px"><div class="empty">'+esc(t("nothing"))+'</div></div>':'')}
