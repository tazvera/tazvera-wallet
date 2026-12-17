/* Tazvera wallet · app/tazvera/tazvera-chain.js · MIT License
   The Tazvera devnet adapter, read-only part: /chain, /balance/<addr>, /pending/<addr>.
   Not loaded by the app yet (behind the beta flag; nothing reads it). No keys here, nothing is signed or sent.
   Amounts are kept as strings (utzv, 6 decimals). The fee is taken from the sender, so a send needs amount + fee. */
var TZ_CHAIN_ID="tazvera-local-prototype-v1";
var TZ_NODE_DEFAULT="http://127.0.0.1:8001";
var TZ_DECIMALS=6;
var TZ_ADDR_RE=/^[0-9a-fA-F]{40}$/;
/* one GET; any failure (node off, refused, timeout) becomes a short reason, never a throw */
function tzGet(node,path,timeoutMs){
  return fetch(node+path,{headers:{accept:"application/json"},signal:AbortSignal.timeout(timeoutMs||5000)})
    .then(function(r){
      if(!r.ok)return {ok:false,reason:"http_"+r.status};
      return r.json().then(function(body){return {ok:true,body:body}},function(){return {ok:false,reason:"bad_json"}});
    },function(){return {ok:false,reason:"node_offline"}});
}
/* GET /chain: is this the Tazvera devnet node? */
function tzChain(node){
  return tzGet(node||TZ_NODE_DEFAULT,"/chain").then(function(r){
    if(!r.ok)return r;
    var b=r.body||{};
    if(b.chain_id!==TZ_CHAIN_ID)return {ok:false,reason:"wrong_chain"};
    return {ok:true,chainId:b.chain_id,protocol:b.protocol_version,fee:String(b.transfer_fee),height:String(b.height)};
  });
}
/* GET /balance/<addr>: balance and confirmed nonce. The address is 40 hex characters, with no 0x. */
function tzBalance(node,addr){
  if(typeof addr!=="string"||!TZ_ADDR_RE.test(addr))return Promise.resolve({ok:false,reason:"bad_address"});
  return tzGet(node||TZ_NODE_DEFAULT,"/balance/"+addr.toLowerCase()).then(function(r){
    if(!r.ok)return r;
    return {ok:true,balance:String(r.body.balance),nonce:String(r.body.nonce)};
  });
}
/* GET /pending/<addr>: the next nonce to sign with (producer mode only; a standalone node answers 405) */
function tzPending(node,addr){
  if(typeof addr!=="string"||!TZ_ADDR_RE.test(addr))return Promise.resolve({ok:false,reason:"bad_address"});
  return tzGet(node||TZ_NODE_DEFAULT,"/pending/"+addr.toLowerCase()).then(function(r){
    if(!r.ok)return r;
    return {ok:true,pending:String(r.body.pending),nextNonce:String(r.body.next_nonce)};
  });
}
/* can this sender pay the amount and the fee? (the fee comes out of the sender's balance) */
function tzCanSend(balance,amount,fee){
  return BigInt(balance)>=BigInt(amount)+BigInt(fee);
}
/* utzv to TZV text, exact: 5000000 -> "5", 1000 -> "0.001" */
function tzFmt(utzv){
  var n=BigInt(utzv),unit=BigInt(Math.pow(10,TZ_DECIMALS));
  var w=n/unit,f=n%unit;
  if(f===0n)return String(w);
  return String(w)+"."+String(f).padStart(TZ_DECIMALS,"0").replace(/0+$/,"");
}
/* the short message shown for each reason */
function tzMessage(reason){
  if(reason==="node_offline")return "नोड से नहीं जुड़ पाए। क्या नोड इसी कंप्यूटर पर चालू है?";
  if(reason==="wrong_chain")return "यह नोड Tazvera devnet का नहीं है।";
  if(reason==="bad_address")return "पता सही नहीं है।";
  if(reason==="http_405")return "यह नोड बैलेंस के बाद वाला नॉनस नहीं बताता (producer मोड चाहिए)।";
  return "नोड से सही जवाब नहीं आया।";
}
