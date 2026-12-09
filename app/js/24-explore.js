/* Tazvera wallet · 24-explore.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Top 20 coins in Explore, in market-cap order: [CoinGecko id, name, symbol, CG logo key]. Prices come from /api/market. */
var TOP20=[["bitcoin","Bitcoin","BTC","BTC"],["tether","Tether","USDT","USDT"],["ethereum","Ethereum","ETH","ETH"],["usd-coin","USD Coin","USDC","USDC"],["binancecoin","BNB","BNB","BNB"],["ripple","XRP","XRP","XRP"],["solana","Solana","SOL","SOL"],["tron","Tron","TRX","TRX"],["hyperliquid","Hyperliquid","HYPE","HYPE"],["zcash","Zcash","ZEC","ZEC"],["leo-token","UNUS SED LEO","LEO","LEO"],["dogecoin","Dogecoin","DOGE","DOGE"],["chainlink","Chainlink","LINK","LINK"],["monero","Monero","XMR","XMR"],["ethena-usde","Ethena USDe","USDe","USDe"],["cardano","Cardano","ADA","ADA"],["dai","Dai","DAI","DAI"],["stellar","Stellar","XLM","XLM"],["near","NEAR Protocol","NEAR","NEAR"],["bitcoin-cash","Bitcoin Cash","BCH","BCH"]];
/* ---------- EXPLORE ---------- */
async function loadMk(){if(S.mk&&Date.now()-(S.mkt||0)<60000)return;S.mkt=Date.now();try{var ac=new AbortController(),tm=setTimeout(function(){ac.abort()},5000);
  try{var r=await fetch("/api/market",{signal:ac.signal});S.mk=await r.json()}finally{clearTimeout(tm)}
 }catch(e){S.mk=S.mk||{}}if(S.tab==="exp")render()}
function expHTML(){var tl=[["bell","alarm","tAlarm"],["conv","conv","tConv"],["book","book","tBook"],["split","split","tSplit"],["pl","pl","tPl"],["drop","nfee","tFee"]];var mk=S.mk||{};var q=(S.q||"").trim().toLowerCase();
 /* A price under 1 needs more decimals, or it shows as 0.00 (Shardeum is a fraction of a rupee):
    two significant digits, at least 2 and at most 8 decimals. Prices of 1 and above use money(). */
 function pxMoney(p){var v=Number(p),usd=curC()==="usd";if(!isFinite(v)||v===0||Math.abs(v)>=1)return money(p);
   var d=Math.min(8,Math.max(2,-Math.floor(Math.log10(Math.abs(v)))+1));
   return (usd?"$":"₹ ")+v.toLocaleString(usd?"en-US":"en-IN",{minimumFractionDigits:2,maximumFractionDigits:d})}
 function row(img,name,sym,p,ch,extra){var up=(ch||0)>=0,hasChart=typeof CHID!=="undefined"&&!!CHID[sym];return '<div class="it"'+(hasChart?' data-mkc="'+esc(sym)+'" style="cursor:pointer"':'')+'>'+(img?'<span class="ci"><img src="'+img+'" alt=""></span>':'<span class="ci" style="font-weight:700;font-size:13px">'+esc(sym.slice(0,1))+'</span>')+'<div class="m"><b>'+esc(name)+'</b><small>'+esc(sym)+(extra?' · '+esc(extra):'')+'</small></div><div class="r"><b>'+(p?esc(pxMoney(p)):"—")+'</b><small class="'+(ch==null?"":(up?"up2":"dn2"))+'">'+(ch==null?"":(up?"+":"")+money(ch,"%"))+'</small></div></div>'}
 var tiles=tl.filter(function(x){return !q||t(x[1]).toLowerCase().indexOf(q)>=0||t(x[2]).toLowerCase().indexOf(q)>=0||String(L.en[x[2]]).toLowerCase().indexOf(q)>=0});
 var C=curC(),CH=C+"_24h_change";var rows=[[SHMLOGO,"Shardeum","SHM",dpx(),S.chg,S.pt?t("upd")+" "+ago(S.pt):""]].concat(TOP20.map(function(x){var m=mk[x[0]];return [CG[x[3]]||"",x[1],x[2],m&&m[C],m&&m[CH]]})).filter(function(r){return !q||(r[1]+" "+r[2]).toLowerCase().indexOf(q)>=0});
 return '<div class="tb"><button class="ib" data-tab="home" aria-label="back">'+ic("back",20)+'</button><b>'+esc(t("exp"))+'</b></div><div class="srch">'+ic("search",19)+'<input id="xq" value="'+esc(S.q||"")+'" placeholder="'+esc(t("srch"))+'" autocomplete="off" style="flex:1;border:0;outline:0;background:none;font:500 14.5px Inter,Noto Sans Devanagari,system-ui,sans-serif;color:var(--tx)"></div>'+
 (tiles.length?'<div class="sec"><b>'+esc(t("tools"))+'</b></div><div class="grid6">'+tiles.map(function(x){return '<button class="tl" data-tool="'+x[1]+'"><span>'+ic(x[0],21)+'</span>'+esc(t(x[2]))+'</button>'}).join("")+'</div>':'')+
 (rows.length?'<div class="sec"><b>'+esc(t("prices"))+'</b></div><div class="card">'+rows.map(function(r){return row(r[0],r[1],r[2],r[3],r[4],r[5])}).join("")+'</div>':'')+
 (!tiles.length&&!rows.length?'<div class="card" style="margin-top:14px"><div class="empty">'+esc(t("nothing"))+'</div></div>':'')}
