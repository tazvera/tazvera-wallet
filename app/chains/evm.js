/* Tazvera wallet · app/chains/evm.js · MIT License · https://github.com/tazvera/tazvera-wallet
   EVM chain adapter (phase 2 of docs/CHAIN-ADAPTERS.md). It holds the EVM pieces that the send screen already uses, so
   they can be reused by the adapter interface. The send screen is not changed yet, so the behaviour stays the same. */
"use strict";
var EvmAdapter=(function(){
  var HEX_ADDR=/^0x[0-9a-fA-F]{40}$/;
  return {
    id:"evm",
    /* chain ids in the app are hex strings such as "0x1" or "0x38" */
    handles:function(chainId){return /^0x[0-9a-fA-F]+$/.test(String(chainId||""))},
    isAddress:function(a){return HEX_ADDR.test(String(a||""))},
    /* same rule as the send screen: a value with at most `dec` decimals, returned as a BigInt base amount, or null */
    amountToBase:function(v,dec){return amtWei(v,dec)},
    /* the ERC-20 transfer(address,uint256) call data, as the send screen builds it */
    transferData:function(to,base){
      return "0xa9059cbb"+String(to).slice(2).toLowerCase().padStart(64,"0")+BigInt(base).toString(16).padStart(64,"0");
    },
    /* a native transfer carries the amount as value, an ERC-20 transfer carries value 0 and the call data */
    txFor:function(from,token,to,base){
      if(token==="native")return {from:from,to:to,value:"0x"+BigInt(base).toString(16)};
      return {from:from,to:token,value:"0x0",data:this.transferData(to,base)};
    },
    /* balance reads: the native balance params and the ERC-20 balanceOf call data */
    nativeBalanceParams:function(addr){return [addr,"latest"]},
    balanceOfData:function(addr){return "0x70a08231"+String(addr).slice(2).toLowerCase().padStart(64,"0")},
    /* the transaction used for gas estimation: an ERC-20 estimate has no value field (the send screen's own shape) */
    estimateTx:function(from,token,to,base){
      if(token.id==="native")return {from:from,to:to,value:"0x"+BigInt(base).toString(16)};
      return {from:from,to:token.addr,data:this.transferData(to,base)};
    }
  };
})();
