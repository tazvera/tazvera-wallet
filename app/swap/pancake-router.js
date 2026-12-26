/* Tazvera wallet · app/swap/pancake-router.js · MIT License · https://github.com/tazvera/tazvera-wallet
   PancakeSwap V2 price quote on BNB Smart Chain. Read-only: it builds the router call and decodes the answer.
   Nothing here signs or sends a transaction. Swap (approve + swap) is a separate step. */
"use strict";
var PancakeRouter=(function(){
  /* PancakeSwap V2 router and wrapped BNB on BNB Smart Chain (chain 0x38) */
  var ROUTER="0x10ED43C718714eb63d5aA57B78B54704E256024E";
  var WBNB="0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c";
  var HEX_ADDR=/^0x[0-9a-fA-F]{40}$/;
  function word(hex){return String(hex).padStart(64,"0")}
  function addrWord(a){return word(String(a).slice(2).toLowerCase())}
  return {
    router:ROUTER,
    wbnb:WBNB,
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
