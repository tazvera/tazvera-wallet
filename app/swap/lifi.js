/* Tazvera wallet · app/swap/lifi.js · MIT License · https://github.com/tazvera/tazvera-wallet
   LI.FI quote client, read-only: it checks the inputs, builds the /quote request, and reads the answer.
   Nothing here signs or sends a transaction. Approve and swap are a separate step. */
"use strict";
var LiFi=(function(){
  var BASE="https://li.quest/v1";
  var TIMEOUT_MS=9000;
  var MAX_SLIPPAGE=0.05;
  var ADDR=/^0x[0-9a-fA-F]{40}$/;
  /* amounts are base units (a whole number as text), never a decimal string */
  var UINT=/^[1-9][0-9]*$/;
  function need(ok,msg){if(!ok)throw new Error(msg)}
  /* the /quote URL. Throws on a bad input, so a malformed request is never sent. */
  function quoteUrl(p){
    p=p||{};
    need(Number.isInteger(p.fromChain)&&p.fromChain>0,"fromChain must be a chain id");
    need(Number.isInteger(p.toChain)&&p.toChain>0,"toChain must be a chain id");
    need(ADDR.test(String(p.fromToken)),"fromToken must be a 0x address");
    need(ADDR.test(String(p.toToken)),"toToken must be a 0x address");
    need(ADDR.test(String(p.fromAddress)),"fromAddress must be a 0x address");
    need(UINT.test(String(p.fromAmount)),"fromAmount must be a whole number in base units");
    var slip=p.slippage==null?0.005:Number(p.slippage);
    need(slip>0&&slip<=MAX_SLIPPAGE,"slippage must be above 0 and at most 5 %");
    var q=new URLSearchParams({fromChain:String(p.fromChain),toChain:String(p.toChain),fromToken:String(p.fromToken),toToken:String(p.toToken),fromAmount:String(p.fromAmount),fromAddress:String(p.fromAddress),slippage:String(slip)});
    return BASE+"/quote?"+q.toString();
  }
  /* reads the answer: the amount out, the minimum out, which tool routes it, and USD values when LI.FI gives them */
  function parse(j){
    need(j&&j.estimate&&j.estimate.toAmount!=null,"no estimate in the answer");
    var e=j.estimate;
    return {
      toAmount:String(e.toAmount),
      toAmountMin:e.toAmountMin!=null?String(e.toAmountMin):null,
      tool:(j.toolDetails&&j.toolDetails.name)||j.tool||"",
      fromAmountUSD:e.fromAmountUSD||null,
      toAmountUSD:e.toAmountUSD||null,
      approvalAddress:e.approvalAddress||null,
      transactionRequest:j.transactionRequest||null
    };
  }
  /* checks LI.FI's transaction before anything is signed: the chain, the sender and the contract must all be right.
     Returns the object the wallet signs (value as hex). Throws on anything off. */
  function checkTx(tx,chainDec,from){
    need(tx&&typeof tx==="object","no transaction in the answer");
    need(ADDR.test(String(tx.to)),"bad contract address in the transaction");
    need(Number(tx.chainId)===chainDec,"the transaction is for another chain");
    need(tx.from==null||String(tx.from).toLowerCase()===String(from||"").toLowerCase(),"the transaction is for another sender");
    need(/^0x([0-9a-fA-F]{2})*$/.test(String(tx.data)),"bad transaction data");
    var v=tx.value==null?"0":String(tx.value),value;
    try{value=/^0x[0-9a-fA-F]+$/.test(v)?v:"0x"+BigInt(v).toString(16)}catch(e){throw new Error("bad value in the transaction")}
    return {from:from,to:tx.to,data:tx.data,value:value,chainId:chainDec};
  }
  /* asks LI.FI for a quote. fetchFn is the app's fetch (injected so it can be tested). A timeout and a clear error for every failure. */
  async function quote(p,fetchFn){
    var url=quoteUrl(p);
    var ac=new AbortController(),tm=setTimeout(function(){ac.abort()},TIMEOUT_MS);
    try{
      var r=await fetchFn(url,{method:"GET",signal:ac.signal,headers:{"Accept":"application/json"}});
      if(!r.ok){
        var msg="LI.FI answered "+r.status;
        try{var body=await r.json();if(body&&body.message)msg=String(body.message)}catch(e){}
        throw new Error(msg);
      }
      return parse(await r.json());
    }finally{clearTimeout(tm)}
  }
  /* the chains LI.FI can swap on, as { chainId: name }. Kept for an hour; a failed read is an error, not an empty list. */
  var chainsCache=null,chainsAt=0,CHAINS_TTL=3600000;
  async function chains(fetchFn){
    if(chainsCache&&Date.now()-chainsAt<CHAINS_TTL)return chainsCache;
    var ac=new AbortController(),tm=setTimeout(function(){ac.abort()},TIMEOUT_MS);
    try{
      var r=await fetchFn(BASE+"/chains",{method:"GET",signal:ac.signal,headers:{"Accept":"application/json"}});
      if(!r.ok)throw new Error("LI.FI chains "+r.status);
      var j=await r.json();
      need(j&&Array.isArray(j.chains),"no chain list in the answer");
      var set={};
      j.chains.forEach(function(c){if(c&&Number.isInteger(c.id))set[c.id]=c.name||String(c.id)});
      chainsCache=set;chainsAt=Date.now();
      return set;
    }finally{clearTimeout(tm)}
  }
  function supports(set,chainId){return !!(set&&Number.isInteger(chainId)&&set[chainId])}
  function resetChains(){chainsCache=null;chainsAt=0}
  return {quoteUrl:quoteUrl,parse:parse,quote:quote,checkTx:checkTx,chains:chains,supports:supports,resetChains:resetChains,BASE:BASE};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LiFi;
