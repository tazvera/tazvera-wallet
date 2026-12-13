/* Tazvera wallet · app/solana/custom-mints.js · MIT License · https://github.com/tazvera/tazvera-wallet
   Solana tokens the user adds by mint address (phase 4 of docs/CHAIN-ADAPTERS.md). The decimals come from the chain
   (through api/solana.js, method getMintInfo). There is no name or symbol on chain here, so these show as "Unknown token"
   and never get the verified tick. Saved per network, under its own key. */
"use strict";
var SolCustomMints=(function(){
  var ADDR=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  function key(){return "solCustomMints:"+(typeof SOL_NET!=="undefined"?SOL_NET:"mainnet")}
  function list(){var l=ls(key(),[]);return Array.isArray(l)?l.filter(function(x){return x&&ADDR.test(String(x.mint||""))}):[]}
  return {
    valid:function(m){return ADDR.test(String(m||""))},
    list:list,
    /* the same shape as an entry of SOL_TOKEN_LIST, so the home and Manage tokens code can use it as it is */
    asToken:function(c){return {symbol:"TOKEN",name:"Unknown token",mint:c.mint,decimals:c.decimals,logo:"",cmcId:null,checked:false,custom:true}},
    add:function(c){var l=list().filter(function(x){return x.mint!==c.mint});l.push({mint:c.mint,decimals:c.decimals,time:Date.now()});lss(key(),l)}
  };
})();
/* asks the server for the decimals of one mint. status: "ok" | "not_mint" (404 from the server) | "error" (anything else) */
async function solMintInfo(mint){
  try{
    var r=await fetch("/api/solana",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({net:SOL_NET,method:"getMintInfo",params:[mint]}),signal:AbortSignal.timeout(15000)});
    if(r.status===404)return {ok:false,status:"not_mint"};
    if(!r.ok)return {ok:false,status:"error"};
    var j=await r.json();
    var d=j&&j.result&&j.result.decimals;
    if(!Number.isInteger(d))return {ok:false,status:"error"};
    return {ok:true,status:"ok",decimals:d};
  }catch(e){return {ok:false,status:"error"}}
}
/* every Solana token the app knows: the verified list plus the user's own mints */
function solAllTokens(){
  var base=(typeof SOL_TOKEN_LIST!=="undefined"&&SOL_TOKEN_LIST)||[];
  return base.concat(SolCustomMints.list().map(SolCustomMints.asToken));
}
if(typeof L!=="undefined"){
  Object.assign(L.en,{solAddMintT:"Add a Solana token",solMintIn:"Token mint address",solMintFind:"Find token",solMintNo:"No token mint found at this address on this network.",solMintErr:"Could not check the chain now. Try again.",solMintFound:"Found a token with %d decimals. Its name and symbol are not on chain, so it shows as Unknown token and is not verified.",solMintDup:"This token is already in your list.",solMintAdd:"Add token",solMintAdded:"Token added"});
  Object.assign(L.hi,{solAddMintT:"Solana टोकन जोड़ें",solMintIn:"टोकन mint पता",solMintFind:"टोकन खोजें",solMintNo:"इस नेटवर्क पर इस पते पर कोई टोकन mint नहीं मिला।",solMintErr:"अभी chain से जाँच नहीं हो सकी। फिर कोशिश करें।",solMintFound:"%d decimals वाला टोकन मिला। इसका नाम और symbol chain पर नहीं है, इसलिए यह Unknown token दिखेगा और सत्यापित नहीं है।",solMintDup:"यह टोकन आपकी सूची में पहले से है।",solMintAdd:"टोकन जोड़ें",solMintAdded:"टोकन जोड़ दिया गया"});
}
