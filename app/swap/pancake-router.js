/* Tazvera wallet · app/swap/pancake-router.js · MIT License · https://github.com/tazvera/tazvera-wallet
   PancakeSwap V2 (BNB Smart Chain) or Uniswap V2 (Ethereum) price quote. Read-only: it builds the router call and decodes the answer.
   Nothing here signs or sends a transaction. Swap (approve + swap) is a separate step. */
"use strict";
var PancakeRouter=(function(){
  /* V2 swap routers by chain: PancakeSwap V2 on BNB Smart Chain, Uniswap V2 on Ethereum. Both use the same router calls. */
  var CHAINS={
    "0x38":{chainId:"0x38",net:"bsc",label:"BNB Smart Chain",name:"PancakeSwap V2",fee:"0.25%",explorer:"https://bscscan.com",nativeSym:"BNB",nativeName:"BNB",router:"0x10ED43C718714eb63d5aA57B78B54704E256024E",wbnb:"0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c"},
    "0x1":{chainId:"0x1",net:"ethereum",label:"Ethereum",name:"Uniswap V2",fee:"0.3%",explorer:"https://etherscan.io",nativeSym:"ETH",nativeName:"Ether",router:"0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",wbnb:"0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2"}
  };
  var CUR=CHAINS["0x38"];
  var ROUTER=CUR.router;
  var WBNB=CUR.wbnb;
  var HEX_ADDR=/^0x[0-9a-fA-F]{40}$/;
  function word(hex){return String(hex).padStart(64,"0")}
  function addrWord(a){return word(String(a).slice(2).toLowerCase())}
  return {
    get router(){return ROUTER},
    get wbnb(){return WBNB},
    info:function(){return CUR},
    setChain:function(id){var c=CHAINS[String(id||"").toLowerCase()];if(!c)return false;CUR=c;ROUTER=c.router;WBNB=c.wbnb;return true},
    /* true when this router covers the chain; no side effects */
    has:function(id){return !!CHAINS[String(id||"").toLowerCase()]},
    /* the path a swap takes: directly, or through WBNB when neither side is WBNB */
    path:function(tokenIn,tokenOut){
      if(!HEX_ADDR.test(String(tokenIn))||!HEX_ADDR.test(String(tokenOut)))return null;
      if(tokenIn.toLowerCase()===tokenOut.toLowerCase())return null;
      var a=tokenIn.toLowerCase(),b=tokenOut.toLowerCase(),w=WBNB.toLowerCase();
      if(a===w||b===w)return [tokenIn,tokenOut];
      return [tokenIn,WBNB,tokenOut];
    },
    /* getAmountsOut(uint256 amountIn, address[] path): selector 0xd06ca61f, then amountIn, the offset of the array, its length, the addresses */
    quoteCall:function(amountIn,path){
      if(!path||path.length<2)return null;
      var data="0xd06ca61f"+word(BigInt(amountIn).toString(16))+word((64).toString(16))+word(path.length.toString(16))+path.map(addrWord).join("");
      return {to:ROUTER,data:data};
    },
    /* allowance(owner, spender) and approve(spender, amount) on an ERC-20 token */
    allowanceCall:function(owner,spender,token){
      return {to:token,data:"0xdd62ed3e"+addrWord(owner)+addrWord(spender)};
    },
    approveData:function(spender,amount){
      return "0x095ea7b3"+addrWord(spender)+word(BigInt(amount).toString(16));
    },
    /* the least acceptable amount out: amountOut minus the slippage in basis points (50 = 0.5%). Rounds down, so the
       limit is never above what the quote promised. Throws for a slippage outside 0 to 50%. */
    minOut:function(amountOut,slipBps){
      var s=BigInt(slipBps);
      if(s<0n||s>5000n)throw new Error("slippage out of range");
      return BigInt(amountOut)*(10000n-s)/10000n;
    },
    /* the swap call for each direction. minOut is the least acceptable amount (slippage already applied by the caller). */
    swapData:function(kind,amountIn,minOut,path,to,deadline){
      var sel={ethForTokens:"0x7ff36ab5",tokensForEth:"0x18cbafe5",tokensForTokens:"0x38ed1739"}[kind];
      if(!sel||!path||path.length<2)return null;
      var pathTail=word(path.length.toString(16))+path.map(addrWord).join("");
      var dl=word(BigInt(deadline).toString(16));
      /* ethForTokens: (amountOutMin, path, to, deadline); the offset of path is 4 words in */
      if(kind==="ethForTokens")return sel+word(BigInt(minOut).toString(16))+word((4*32).toString(16))+addrWord(to)+dl+pathTail;
      /* tokensForEth / tokensForTokens: (amountIn, amountOutMin, path, to, deadline); the offset of path is 5 words in */
      return sel+word(BigInt(amountIn).toString(16))+word(BigInt(minOut).toString(16))+word((5*32).toString(16))+addrWord(to)+dl+pathTail;
    },
    /* the reply is uint256[] amounts: an offset, a length, then one word per hop. The last word is the amount out. */
    decodeAmountOut:function(hex){
      var h=String(hex||"").replace(/^0x/,"");
      if(h.length<192||h.length%64!==0)return null;
      var len=parseInt(h.slice(64,128),16);
      if(!len||len<2||h.length<128+len*64)return null;
      return BigInt("0x"+h.slice(128+(len-1)*64,128+len*64));
    }
  };
})();
