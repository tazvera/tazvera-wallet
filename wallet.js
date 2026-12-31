/* Tazvera in-app wallet: Shardeum Mainnet + test networks (Shardeum Testnet, BNB Testnet, Sepolia). Keys are encrypted with your PIN and never leave this device. */
(function(){
var E=window.ethers;
/* If the ethers library did not load, the app still runs: the wallet says it is empty and locked, and any real action fails with a clear message (M2). */
if(!E){var NOENG="The wallet engine did not load. Reload the app and try again.";var fail=function(){return Promise.reject({code:-32603,message:NOENG})};window.CPW={has:function(){return false},unlocked:function(){return false},address:function(){return""},lock:function(){},remove:function(){},chainHex:function(){return"0x1fb6"},create:fail,imp:fail,unlock:fail,phrase:fail,unlockKs:fail,verifyPin:fail,approveTransaction:function(){throw{code:-32603,message:NOENG}},quoteFee:fail,sendApproved:fail,signTypedData:fail,signMessage:fail};window.tazveraProvider={isCpWallet:true,request:fail,on:function(){},removeListener:function(){}};return}
var KS="cp3_inapp_keystore",W=null,SEND_PERMIT=null;
var MAX_UINT256=(1n<<256n)-1n;
function positiveUint256(value,label){var n;try{n=BigInt(value)}catch(e){throw new Error("Invalid "+label+". Nothing was sent.")}if(n<=0n||n>MAX_UINT256)throw new Error("Invalid "+label+". Nothing was sent.");return n}
function txKey(t,g){return [curChain(),W&&W.address||"",String(t.from||"").toLowerCase(),String(t.to||"").toLowerCase(),String(t.value||"0x0").toLowerCase(),String(t.data||"0x").toLowerCase(),g||"",String(t.nonce==null?"":t.nonce)].join("|")}
function clearSendPermit(){SEND_PERMIT=null;TRON_PERMIT=null;MSG_PERMIT=null}
/* A message or typed-data signature needs its own one-time approval (30 s), set right after the PIN. */
var MSG_PERMIT=null;
function msgKey(d){var j=function(v){return v==null?null:v};return JSON.stringify([d.kind,j(d.msg)==null?null:String(d.msg),j(d.domain),j(d.types),j(d.value),j(d.primaryType)==null?null:String(d.primaryType)],function(k,v){return typeof v==="bigint"?v.toString():v})}
function takeMsgPermit(key){if(!MSG_PERMIT||MSG_PERMIT.key!==key||Date.now()>MSG_PERMIT.until){MSG_PERMIT=null;return false}MSG_PERMIT=null;return true}
/* a Tron token transfer: a 30-second, single-use approval for one exact transfer (sender, recipient, contract, amount, id).
   tronSign signs only after the transaction the server built has been checked against that approval; the seed never leaves this file. */
var TRON_PERMIT=null;
function tronKey(d){return JSON.stringify([String(d.from),String(d.to),String(d.contract),String(d.amount),String(d.txid)])}
/* Shardeum: the price at approval goes stale within minutes. A send uses the higher of the approved price and the current price x buf/10,
   so it is not left underpriced in the mempool. Only a current price above 3 times the approved one asks for a new approval (null). */
/* Broadcast the SAME signed bytes to each RPC of the network, in order. A second copy of the same bytes has the same hash, so a retry cannot send twice. Only transport failures (timeout, server, network) move on to the next RPC; a node's answer (for example "insufficient funds") is returned as it is. */
function provAt(url){var n=netFor(curChain());var rq=new E.FetchRequest(url);rq.timeout=15000;return new E.JsonRpcProvider(rq,n.id,{staticNetwork:true})}
/* The network the user chose. Never falls back to testnet: a mainnet send signed with the testnet chain ID is refused by the node. */
function netFor(k){var r=NetworkRegistry.resolve(k);if(!r)throw new Error("Network is not available. Nothing was sent. [diag: asked for chain "+String(k)+", known "+NetworkRegistry.keys().join(",")+"]");return {id:r.id,r:r.rpcs}}
function transportErr(e){return !!e&&/^(TIMEOUT|SERVER_ERROR|NETWORK_ERROR)$/.test(String(e.code||""))}
async function broadcastRaw(raw){var expId=netFor(curChain()).id;if(E.Transaction){var gotId=E.Transaction.from(raw).chainId;if(Number(gotId)!==Number(expId))throw new Error("The signed transaction is for chain "+gotId+", not "+expId+". Nothing was sent.")}var urls=netFor(curChain()).r,want=null;try{want=E.Transaction.from(raw).hash}catch(e){}var last=null;for(var i=0;i<urls.length;i++){try{var h=await provAt(urls[i]).send("eth_sendRawTransaction",[raw]);if(want&&String(h).toLowerCase()!==String(want).toLowerCase())throw{code:-32603,message:"The node returned a different transaction hash."};return h}catch(e){last=e;if(!transportErr(e))throw e}}throw last}
/* Signed transactions are kept until the network has them (or clearly refuses them). If the app is cut off between signing and the
   network answer, the next unlock checks the chain and sends it again if needed. A signed transaction is not a secret: it is already
   meant for the network, and the private key and PIN are never part of it. */
var PEND_KEY="tz_pending_tx";
function pendList(){try{var a=JSON.parse(localStorage.getItem(PEND_KEY)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}}
function pendSave(a){try{localStorage.setItem(PEND_KEY,JSON.stringify(a.slice(-50)))}catch(e){}}
function pendDone(hash){var h=String(hash||"").toLowerCase();pendSave(pendList().filter(function(x){return String(x.hash).toLowerCase()!==h}))}
/* broadcastRaw, but the signed transaction is stored first and removed only when the network has it or refuses it for good */
async function broadcastTracked(raw){var tx=null;try{tx=E.Transaction.from(raw)}catch(e){}if(!tx||!tx.hash)return broadcastRaw(raw);var rec={hash:tx.hash,raw:raw,chain:curChain(),from:tx.from,nonce:String(tx.nonce),to:tx.to||"",value:String(tx.value||0),data:tx.data||"0x",t:Date.now()};
 pendDone(rec.hash);pendSave(pendList().concat([rec]));
 try{var h=await broadcastRaw(raw);pendDone(rec.hash);return h}catch(e){if(!transportErr(e))pendDone(rec.hash);throw e}}
/* on unlock: every stored signed transaction of this chain is checked; sent again only when the network does not have it yet */
function pendInfo(rec){return{hash:rec.hash,to:rec.to,value:rec.value,data:rec.data,time:rec.t}}
async function pendRecover(){if(!W)return;var a=pendList();if(!a.length)return;var keep=[],cur=curChain();
 for(var i=0;i<a.length;i++){var rec=a[i];if(rec.chain!==cur){keep.push(rec);continue}
  try{
   var pv=prov(),receipt=await pv.send("eth_getTransactionReceipt",[rec.hash]);
   if(receipt){window.dispatchEvent(new CustomEvent("tz-pending-confirmed",{detail:Object.assign(pendInfo(rec),{status:receipt.status,blockNumber:receipt.blockNumber})}));continue}
   var got=await pv.send("eth_getTransactionByHash",[rec.hash]);
   if(got){window.dispatchEvent(new CustomEvent("tz-pending-found",{detail:pendInfo(rec)}));keep.push(rec);continue}
   await broadcastRaw(rec.raw);
   window.dispatchEvent(new CustomEvent("tz-pending-sent",{detail:pendInfo(rec)}));
   keep.push(rec);
  }catch(e){
   var m=String((e&&(e.shortMessage||e.message))||e);
   if(/nonce too low|nonce has already been used/i.test(m)){
    try{var latest=BigInt(await prov().send("eth_getTransactionCount",[rec.from,"latest"]));
     if(latest>BigInt(rec.nonce)){window.dispatchEvent(new CustomEvent("tz-pending-replaced",{detail:pendInfo(rec)}));continue}
    }catch(checkError){}
   }
   keep.push(rec);
  }
 }
 pendSave(keep);}
/* The nonce for a new send: the node's count including transactions it has not mined yet ("pending"), and above any signed
   transaction of this wallet (same chain) that is still on this device, so two sends never take the same nonce. */
async function nextNonce(addr){var n=BigInt(await prov().send("eth_getTransactionCount",[addr,"pending"]));var cur=curChain(),me=String(addr).toLowerCase();
 pendList().forEach(function(r){if(r.chain!==cur||String(r.from).toLowerCase()!==me||r.nonce==null)return;var k=BigInt(r.nonce);if(k>=n)n=k+1n});return n}
/* Serialize transaction signing/submission per chain+account. Web Locks also coordinates separate tabs; the promise queue is the fallback in this tab. */
var SEND_LOCKS=Object.create(null);
async function withSendLock(key,fn){
  var name="tazvera-send:"+String(key);
  if(typeof navigator!=="undefined"&&navigator.locks&&typeof navigator.locks.request==="function")return navigator.locks.request(name,{mode:"exclusive"},fn);
  var prior=SEND_LOCKS[name]||Promise.resolve();
  var run=prior.then(fn,fn);
  var tail=run.then(function(){},function(){});
  SEND_LOCKS[name]=tail;
  try{return await run}finally{if(SEND_LOCKS[name]===tail)delete SEND_LOCKS[name]}
}
function gasPick(ap,cp,buf){if(cp>ap*3n)return null;var t=cp*buf/10n;return t>ap?t:ap}
/* The private key is never written to browser storage. A refresh asks for the PIN again. keepS only stamps the activity time; clearS removes the key that older versions left in sessionStorage. */
function keepS(){try{if(W)sessionStorage.setItem("v2_act",String(Date.now()))}catch(e){}}
function clearS(){try{sessionStorage.removeItem("tz_sess")}catch(e){}}
/* The stored keystore is shared by every tab. If another tab changed it, this tab must not keep signing or showing the old wallet. */
function inSync(){if(!W)return;var ok=false;try{var j=JSON.parse(ks()||"null");ok=!!j&&String(j.address||"").toLowerCase()===W.address.slice(2).toLowerCase()}catch(e){}if(!ok){W=null;clearSendPermit();clearS()}}
/* The gas the wallet would send with now: price and limit (estimate + 20%). An approval stores this; a send with other numbers needs a new approval. */
async function gasFor(tx){var pv=prov(),gp=positiveUint256(await pv.send("eth_gasPrice",[]),"network gas price"),est=positiveUint256(await pv.estimateGas({from:W.address,to:tx.to,data:tx.data,value:tx.value}),"estimated gas limit"),gl=est*12n/10n;if(gl>MAX_UINT256)throw new Error("Estimated gas limit exceeds uint256. Nothing was sent.");return gp.toString()+"|"+gl.toString()}
/* Test networks; Shardeum Mainnet is added in nets() unless switched off */
/* Real and test networks come from networks.js (window.NETS), so one list serves the picker and the wallet. Shardeum Mainnet is off unless the user turned the mainnet beta on in About (cp3_mainnet_beta = "1"). The same default as the app (beta() in 00-config.js), so a dApp cannot reach a network the app hides (M14). The local table above is only the fallback used before networks.js has loaded. */
function nets(){var src=window.NETS,n={};if(!src)return n;for(var k in src){var c=src[k];if(!c||!c.chainId)continue;if(k=="shardeum"){try{if(localStorage.getItem("cp3_mainnet_beta")!=="1")continue}catch(e){continue}}n[String(c.chainId).toLowerCase()]={id:c.dec,r:[c.rpc].concat(c.alt||[])}}return n}
/* ONE source for the chain: the network the screen shows (S.net, set by the picker or by a dApp switch). No second copy. */
function curChain(){var k=typeof S!=="undefined"&&S&&S.net,n=k&&window.NETS&&window.NETS[k];if(n&&n.kind==="solana"){try{k=localStorage.getItem("v2net_evm")||"shardeum"}catch(e){k="shardeum"}n=window.NETS&&window.NETS[k]}return n&&n.chainId?String(n.chainId).toLowerCase():"0x1fb6"}
var RI=0;
/* every RPC call gives up after 15 s; ethers waits 5 minutes by default, so a hung node blocked a send (M10) */
function prov(){var n=netFor(curChain());var rq=new E.FetchRequest(n.r[RI%n.r.length]);rq.timeout=15000;return new E.JsonRpcProvider(rq,n.id,{staticNetwork:true})}
async function tryP(f){try{return await f(prov())}catch(e){if((function(){try{return netFor(curChain()).r.length}catch(e){return 0}})()>1){RI++;return await f(prov())}throw e}}
function setChain(c){c=String(c||"").toLowerCase();var list=window.NETS||{},key="";for(var k in list){if(list[k]&&String(list[k].chainId).toLowerCase()===c)key=k}
if(!key||!nets()[c])throw{code:4902,message:"This network is not available in the Tazvera wallet."};
/* Shardeum Mainnet keeps its one-time real-money check; a dApp cannot skip it */
if(key==="shardeum"){var ok=false;try{ok=localStorage.getItem("tz_mn_ok")==="1"}catch(e){}if(!ok)throw{code:4001,message:"Shardeum Mainnet needs your one-time real-money check in the app first."}}
if(c!==curChain()){RI=0;clearSendPermit();if(typeof lss==="function")lss("v2net",key);S.net=key;if(typeof netReset==="function")netReset();setTimeout(function(){try{if(typeof load==="function")load();if(typeof window.render==="function")window.render()}catch(e){}},0)}
return null}
var P={isCpWallet:true,
request:async function(a){var m=a.method,p=a.params||[];
if(m==="eth_chainId")return curChain();
if(m==="wallet_switchEthereumChain"||m==="wallet_addEthereumChain")return setChain(p[0]&&p[0].chainId);
switch(m){
case"eth_getBalance":return"0x"+(await tryP(function(v){return v.getBalance(p[0])})).toString(16);
case"eth_call":return await tryP(function(v){return v.call(p[0])});
case"eth_blockNumber":return"0x"+(await tryP(function(v){return v.getBlockNumber()})).toString(16);
case"eth_gasPrice":return await tryP(function(v){return v.send("eth_gasPrice",[])});
case"eth_estimateGas":return"0x"+(await tryP(function(v){return v.estimateGas(p[0])})).toString(16);
}
/* EIP-1193: eth_accounts never fails. A locked wallet has no accounts to show, so it answers [] and says nothing about
   which address it holds. eth_requestAccounts asks the user for access, so a locked wallet refuses it (4100). */
if(m==="eth_accounts")return W?[W.address]:[];
inSync();if(!W)throw{code:4100,message:"Wallet is locked"};
switch(m){
case"eth_requestAccounts":return[W.address];
case"eth_sendTransaction":{var t=p[0],pm=SEND_PERMIT;clearSendPermit();if(!t||typeof t!=="object"||Array.isArray(t))throw{code:-32602,message:"Invalid transaction parameters."};if(!pm||pm.until<Date.now()||pm.base!==txKey(t,""))throw{code:4001,message:"Transaction needs a fresh approval in the Tazvera confirmation screen."};return await withSendLock(String(curChain())+"|"+String(W.address).toLowerCase(),async function(){var cp=positiveUint256(await prov().send("eth_gasPrice",[]),"network gas price");var gp=gasPick(positiveUint256(pm.gp,"approved gas price"),cp,13n);if(gp===null)throw{code:4001,message:"Gas rose more than 3 times since approval. Approve the transaction again."};gp=positiveUint256(gp,"calculated gas price");var sg=W.connect(prov());var base={to:t.to,data:t.data,value:t.value,gasLimit:positiveUint256(pm.gl,"approved gas limit"),nonce:t.nonce==null?await nextNonce(W.address):BigInt(t.nonce)};var pop=await sg.populateTransaction(Object.assign({type:2,maxFeePerGas:gp,maxPriorityFeePerGas:gp},base));var raw=await sg.signTransaction(pop);try{return await broadcastTracked(raw)}catch(e){var m=(e&&(e.shortMessage||e.message))||String(e);if(!/tx type|transaction type|unsupported (transaction )?type|not supported|eip-?1559/i.test(m)){var tg="";try{var dx=E.Transaction.from(raw);var sb=BigInt(await prov().send("eth_getBalance",[dx.from,"latest"]));tg=" [diag: chainId "+dx.chainId+", sender "+dx.from+", value "+dx.value+" wei, gas "+dx.gasLimit+", maxFee "+dx.maxFeePerGas+" wei, tip "+dx.maxPriorityFeePerGas+" wei, nonce "+dx.nonce+", type "+dx.type+", node balance of sender "+sb.toString()+" wei]"}catch(y){tg=" [diag: could not decode the signed transaction]"}throw Object.assign(new Error(m+tg),{shortMessage:m+tg,code:e&&e.code})}var pop0=await sg.populateTransaction(Object.assign({type:0,gasPrice:gp},base));var raw0=await sg.signTransaction(pop0);return await broadcastTracked(raw0)}}); }
default:throw{code:-32601,message:"Not supported: "+m}}},
on:function(){},removeListener:function(){}};
function ks(){return localStorage.getItem(KS)}
/* The BIP-39 seed (hex) of the unlocked wallet. Used only inside this file; it is never returned to the page. */
function solSeedHex(){if(!W||!W.mnemonic)return"";try{return String(W.mnemonic.computeSeed()).replace(/^0x/,"")}catch(e){return""}}
function mnGate(){if(curChain()!=="0x1fb6")return false;try{if(localStorage.getItem("tz_mn_ok")==="1")return false}catch(e){}try{if(typeof window.mainnetSheet==="function")setTimeout(window.mainnetSheet,0)}catch(e){}return true}
window.CPW={has:function(){return!!ks()},unlocked:function(){return!!W},
/* Solana: the seed stays inside this file. The page gets only the public address and the signed transaction. */
solAddress:function(){inSync();var sol=window.TAZVERA_SOL,s=solSeedHex();if(!sol||!s)return"";try{return sol.solanaAddress(s)}catch(e){return""}},
/* the Bitcoin receive address (BIP84, index 0): only the address leaves this file, never the seed */
btcAddress:function(){inSync();var b=window.TAZVERA_BTC,s=solSeedHex();if(!b||!s)return"";try{return b.btcAddress(s,0)}catch(e){return""}},
/* the Tron receive address (BIP44 coin 195, index 0): only the address leaves this file, never the seed */
tronApprove:function(d){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};if(!d||typeof d.from!=="string"||typeof d.to!=="string"||typeof d.contract!=="string"||!/^[0-9]+$/.test(String(d.amount))||!/^[0-9a-f]{64}$/.test(String(d.txid||"")))throw new Error("Invalid Tron send details. Nothing was approved.");TRON_PERMIT={key:tronKey(d),until:Date.now()+30000};return true},
/* signs the transaction id of one approved transfer (a token transfer, or a native TRX transfer when the contract is ""), after checking that the transaction carries exactly that transfer from this wallet */
tronSign:async function(d){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};if(!TRON_PERMIT||TRON_PERMIT.key!==tronKey(d)||Date.now()>TRON_PERMIT.until){TRON_PERMIT=null;throw new Error("Not approved. Nothing was signed.")}TRON_PERMIT=null;var b=window.TAZVERA_TRON,s=solSeedHex();if(!b||!b.tronSignTxid||!s)throw new Error("Tron engine is not loaded. Nothing was signed.");if(b.tronAddress(s,0)!==d.from)throw new Error("This is not the sending address. Nothing was signed.");if(!(d.contract===""?b.tronCheckNative({rawHex:d.rawHex,txid:d.txid,from:d.from,to:d.to,amount:d.amount}):b.tronCheckTransfer({rawHex:d.rawHex,txid:d.txid,contract:d.contract,to:d.to,amount:d.amount})))throw new Error("The transaction does not match what you approved. Nothing was signed.");return b.tronSignTxid(s,0,d.txid)},
tronAddress:function(){inSync();var b=window.TAZVERA_TRON,s=solSeedHex();if(!b||!s)return"";try{return b.tronAddress(s,0)}catch(e){return""}},
solSign:function(kind,p){inSync();var sol=window.TAZVERA_SOL,s=solSeedHex();if(!sol||!s)throw{code:4100,message:"Wallet is locked"};sol.unlockSolana(s);try{return kind==="spl"?sol.buildAndSignSplTransfer(p):sol.buildAndSignSolTransfer(p)}finally{sol.lockSolana()}},
address:function(){inSync();if(W)return W.address;try{return E.getAddress("0x"+JSON.parse(ks()).address)}catch(e){return""}},
create:async function(pin){var w=E.Wallet.createRandom();localStorage.setItem(KS,await TzKeystore.seal(w,pin));W=w;keepS();if(window.tzSolRemember)window.tzSolRemember(w);return w.mnemonic.phrase},
imp:async function(phrase,pin){var w=E.Wallet.fromPhrase(String(phrase).trim().toLowerCase().replace(/\s+/g," "));localStorage.setItem(KS,await TzKeystore.seal(w,pin));W=w;keepS();if(window.tzSolRemember)window.tzSolRemember(w)},
unlock:async function(pin){try{W=await TzKeystore.openStored(ks(),pin)}catch(e){window.TZ_DK_MISSING=/device key missing/.test(String(e&&e.message));throw e}window.TZ_DK_MISSING=false;keepS();if(window.tzSolRemember)window.tzSolRemember(W);setTimeout(function(){pendRecover().catch(function(){})},0);setTimeout(function(){if(typeof dkMigrate==="function")dkMigrate(pin).catch(function(){})},0)},
/* Always false: nothing is kept between page loads, so restoreSession locks the wallet and the PIN is asked again. Also drops an old tz_sess key left by earlier versions. */
restore:function(){clearS();return false},
phrase:async function(pin){var w=await TzKeystore.openStored(ks(),pin);return w.mnemonic?w.mnemonic.phrase:""},
unlockKs:async function(js,pw,expect){var x=await TzKeystore.open(js,pw);if(expect&&x.address.toLowerCase()!==String(expect).toLowerCase())throw new Error("wrong wallet");W=x;clearSendPermit();keepS()},
approveTransaction:function(tx,fee){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};if(mnGate())throw{code:4001,message:"Shardeum Mainnet needs your one-time real-money check first. Nothing was sent."};if(!tx||String(tx.from||"").toLowerCase()!==W.address.toLowerCase()||!/^0x[0-9a-fA-F]{40}$/.test(String(tx.to||""))||!/^0x[0-9a-fA-F]*$/.test(String(tx.value||"0x0"))||!/^0x[0-9a-fA-F]*$/.test(String(tx.data||"0x")))throw new Error("Invalid transaction approval details");var gp=String(fee&&fee.gasPrice||""),gl=String(fee&&fee.gasLimit||"");if(!/^[1-9]\d*$/.test(gp)||!/^[1-9]\d*$/.test(gl))throw new Error("Fee details are missing. Nothing was approved.");gp=positiveUint256(gp,"approved gas price").toString();gl=positiveUint256(gl,"approved gas limit").toString();SEND_PERMIT={base:txKey(tx,""),gp:gp,gl:gl,until:Date.now()+30000};return true},
verifyPin:async function(pin){var x=await TzKeystore.openStored(ks(),pin);if(!W||x.address.toLowerCase()!==W.address.toLowerCase())throw new Error("wrong pin");return true},
chainHex:function(){return curChain()},
approveMessage:function(d){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};if(!d||(d.kind!=="personal"&&d.kind!=="typed"))throw new Error("Invalid signing details. Nothing was approved.");MSG_PERMIT={key:msgKey(d),until:Date.now()+30000};return true},
signTypedData:async function(domain,types,value,primaryType){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};if(mnGate())throw{code:4001,message:"Shardeum Mainnet needs your one-time real-money check first."};if(!takeMsgPermit(msgKey({kind:"typed",domain:domain,types:types,value:value,primaryType:primaryType})))throw{code:4001,message:"Not approved. Nothing was signed."};var enc=E.TypedDataEncoder.from(types);if(primaryType&&enc.primaryType!==primaryType)throw{code:4200,message:"Typed data does not match its primary type"};var dc=domain&&domain.chainId;if(dc!==undefined&&dc!==null&&dc!==""){var dn=null;try{if(typeof dc==="bigint")dn=dc;else if(typeof dc==="number"&&Number.isSafeInteger(dc)&&dc>=0)dn=BigInt(dc);else if(typeof dc==="string"&&/^(0x[0-9a-fA-F]+|[0-9]+)$/.test(dc))dn=BigInt(dc)}catch(e){}var active=null;try{active=BigInt(curChain())}catch(e){}if(dn===null||dn<0n||dn>((1n<<256n)-1n)||active===null||dn!==active)throw{code:4901,message:"This signature is for another network. Switch the wallet first."}}return W.signTypedData(domain,types,value)},
signMessage:async function(msg){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};if(mnGate())throw{code:4001,message:"Shardeum Mainnet needs your one-time real-money check first."};var m=String(msg);if(!takeMsgPermit(msgKey({kind:"personal",msg:m})))throw{code:4001,message:"Not approved. Nothing was signed."};return W.signMessage(/^0x[0-9a-fA-F]*$/.test(m)?E.getBytes(m):m)},
/* WalletConnect transactions: the same approval rule as the in-app send (approve, then send with the gas we quoted) */
/* the fee the confirmation screen shows; approval is a separate step that the caller makes after the user confirms */
quoteFee:async function(tx){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};var g=(await gasFor(tx)).split("|");return{gasPrice:g[0],gasLimit:g[1]}},
/* only sends a transaction that was approved just before (approveTransaction); it never approves on its own */
sendApproved:async function(tx){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};return P.request({method:"eth_sendTransaction",params:[tx]})},
btcApprove:function(d){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};if(!d||typeof d.to!=="string"||!/^[0-9]+$/.test(String(d.amount))||!/^[1-9][0-9]*$/.test(String(d.feeRate))||!Array.isArray(d.utxos)||!d.utxos.length)throw new Error("Invalid Bitcoin send details. Nothing was approved.");BTC_PERMIT={key:btcKey(d),until:Date.now()+30000};return true},
btcSign:async function(d){inSync();if(!W)throw{code:4100,message:"Wallet is locked"};if(!BTC_PERMIT||BTC_PERMIT.key!==btcKey(d)||Date.now()>BTC_PERMIT.until){BTC_PERMIT=null;throw new Error("Not approved. Nothing was signed.")}BTC_PERMIT=null;var b=window.TAZVERA_BTC,seed=solSeedHex();if(!b||!b.buildSend||!seed)throw new Error("Bitcoin engine is not loaded. Nothing was signed.");return b.buildSend({seedHex:seed,utxos:d.utxos,to:d.to,amount:Number(d.amount),feeRate:Number(d.feeRate),changeIndex:0})},
lock:function(){BTC_PERMIT=null;W=null;clearSendPermit();clearS()},remove:function(){BTC_PERMIT=null;localStorage.removeItem(KS);W=null;clearSendPermit();clearS()}};
/* Bitcoin send: a 30-second, single-use approval for one exact send (to, amount, fee rate and the coins used). The seed is used
   only inside btcSign and never leaves this file. */
var BTC_PERMIT=null;
function btcKey(d){return JSON.stringify([String(d.to),String(d.amount),String(d.feeRate),(d.utxos||[]).map(function(u){return [u.txid,u.vout,u.value,u.index].join(":")})])}
window.tazveraProvider=P; /* used only by the Tazvera app itself; it is not exposed as window.ethereum */
})();
