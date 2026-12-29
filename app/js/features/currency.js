/* Tazvera wallet · app/js/features/currency.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Show money in ₹ or $ (USDT). / ₹ या $ में बैलेंस। */
/* ----- Version 9: show money in ₹ or in US dollars (USDT) ----- */
Object.assign(L.en,{curT:"Currency",curInr:"₹ Indian Rupee (INR)",curUsd:"$ US Dollar (USD / USDT)",curNote:"Balances and prices are shown in this currency. Tools like the converter and bill split stay in ₹."});
Object.assign(L.hi,{curT:"मुद्रा",curInr:"₹ भारतीय रुपया (INR)",curUsd:"$ अमेरिकी डॉलर (USD / USDT)",curNote:"बैलेंस और भाव इसी मुद्रा में दिखेंगे। कन्वर्टर, बिल बाँटें जैसे औज़ार ₹ में ही रहेंगे।"});
function curC(){return raw("tz_cur","inr")==="usd"?"usd":"inr"}
function dpx(){var p=curC()==="usd"?S.usd:S.inr;return (p>0)?p:null}
/* Price of the network's own coin. dpx() is Shardeum only; BNB and ETH use CoinGecko. */
/* Symbol → market id for the token rows (api/market.js), besides the native coins in NATIVE_PRICE_ID. */
var TOKEN_PRICE_ID={USDT:"tether",USDC:"usd-coin",CAKE:"pancakeswap-token",DOT:"polkadot"};
/* Price of one balance row in the current currency. The native coin uses dpx(); other listed tokens use the
   market table by symbol. 0 when the table has no price for it. null for tokens we do not price (TZT, TZV). */
function rowPx(k){if(!k)return null;if(k.trx){var tm=S.mk&&S.mk[NATIVE_PRICE_ID.TRX],tp=tm&&tm[curC()];return tp>0?tp:null}if(k.btc){var bm=S.mk&&S.mk[NATIVE_PRICE_ID.BTC],bp=bm&&bm[curC()];return bp>0?bp:null}if(k.sol){var sid=TOKEN_PRICE_ID[k.sym]||NATIVE_PRICE_ID[k.sym],sm=sid&&S.mk&&S.mk[sid],sp=sm&&sm[curC()];return sp>0?sp:null}if(k.id==="native")return dpx();if(k.id==="tzt"||k.id==="tzv")return null;
 var id=TOKEN_PRICE_ID[k.sym]||NATIVE_PRICE_ID[k.sym];var m=id&&S.mk&&S.mk[id];var p=m&&m[curC()];return (p>0)?p:0}
function npx(){var n=N(),c=curC();if(!n)return null;if(n.sym==="SHM")return dpx();var id=NATIVE_PRICE_ID[n.sym];var m=S.mk&&S.mk[id];var p=m&&m[c];return (p>0)?p:null}
document.addEventListener("click",function(e){if(!e.target.closest("[data-curset]"))return;
 anchorPick(e.target.closest("[data-curset]"),[["inr","₹ INR"],["usd","$ USD"]],curC(),function(v){rawSet("tz_cur",v==="usd"?"usd":null);S.mkt=0;if(typeof loadMk==="function")loadMk();render();toast(t("curNote"))})});
