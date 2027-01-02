/* Tazvera wallet · app/browser/networks/networks.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Everything about networks lives here. To add a chain, add one entry to NETS and, if it needs a
   second node, one line to RPCB in features/send-safety.js. Nothing else has to be touched. */
var NETS={"shardeum-testnet":{name:"Shardeum Testnet",chainId:"0x1fb7",dec:8119,sym:"SHM",rpc:(typeof TAZVERA_SHARDEUM!=="undefined"&&TAZVERA_SHARDEUM.testnetRpc)||"https://api-mezame.shardeum.org",exp:"https://explorer-mezame.shardeum.org",test:true,badge:"Testnet",tzt:"0xc75149e5C95a41b0a4c9E3378D5fc6aAAc2CC5F0"},
"bsc-testnet":{name:"BNB Testnet",chainId:"0x61",dec:97,sym:"tBNB",rpc:"https://data-seed-prebsc-1-s1.bnbchain.org:8545",alt:["https://bsc-testnet-rpc.publicnode.com"],exp:"https://testnet.bscscan.com",test:true},
"sepolia":{name:"Sepolia",chainId:"0xaa36a7",dec:11155111,sym:"SepoliaETH",rpc:"https://ethereum-sepolia-rpc.publicnode.com",alt:["https://sepolia.drpc.org"],exp:"https://sepolia.etherscan.io",test:true},
"bsc":{name:"BNB Smart Chain",chainId:"0x38",dec:56,sym:"BNB",rpc:"https://bsc-rpc.publicnode.com",exp:"https://bscscan.com",test:false,src:"https://chainlist.org/chain/56"},
"ethereum":{name:"Ethereum",chainId:"0x1",dec:1,sym:"ETH",rpc:"https://ethereum-rpc.publicnode.com",alt:["https://eth.drpc.org"],exp:"https://etherscan.io",test:false,src:"https://chainlist.org/chain/1"},
"shardeum":{name:"Shardeum Mainnet",chainId:"0x1fb6",dec:8118,sym:"SHM",rpc:(typeof TAZVERA_SHARDEUM!=="undefined"&&TAZVERA_SHARDEUM.mainnetRpc)||"https://api.shardeum.org",exp:"https://explorer.shardeum.org",alt:["https://partner-api.shardeum.org","https://rpc.shardeum.org"],test:false,tzv:"0x4cC2d29b65E6a2cd788a144a81e5e99bd892dE73"},
"polygon":{name:"Polygon",chainId:"0x89",dec:137,sym:"POL",rpc:"https://polygon-bor-rpc.publicnode.com",exp:"https://polygonscan.com",test:false,src:"https://chainlist.org/chain/137"},
"arbitrum":{name:"Arbitrum One",chainId:"0xa4b1",dec:42161,sym:"ETH",rpc:"https://arb1.arbitrum.io/rpc",alt:["https://arbitrum-one-rpc.publicnode.com"],exp:"https://arbiscan.io",test:false,src:"https://chainlist.org/chain/42161"},
"robinhood":{name:"Robinhood Chain",chainId:"0x1237",dec:4663,sym:"ETH",rpc:"https://rpc.mainnet.chain.robinhood.com",exp:"https://robinhoodchain.blockscout.com",test:false,src:"https://robinhoodchain.blockscout.com"},
"optimism":{name:"Optimism",chainId:"0xa",dec:10,sym:"ETH",rpc:"https://mainnet.optimism.io",exp:"https://optimistic.etherscan.io",test:false,src:"https://chainlist.org/chain/10"},
"base":{name:"Base",chainId:"0x2105",dec:8453,sym:"ETH",rpc:"https://mainnet.base.org",exp:"https://basescan.org",test:false,src:"https://chainlist.org/chain/8453"},
"avalanche":{name:"Avalanche C-Chain",chainId:"0xa86a",dec:43114,sym:"AVAX",rpc:"https://api.avax.network/ext/bc/C/rpc",exp:"https://snowtrace.io",test:false,src:"https://chainlist.org/chain/43114"},
"linea":{name:"Linea",chainId:"0xe708",dec:59144,sym:"ETH",rpc:"https://rpc.linea.build",exp:"https://lineascan.build",test:false,src:"https://chainlist.org/chain/59144"},
"scroll":{name:"Scroll",chainId:"0x82750",dec:534352,sym:"ETH",rpc:"https://rpc.scroll.io",exp:"https://scrollscan.com",test:false,src:"https://chainlist.org/chain/534352"},
"zksync":{name:"zkSync Era",chainId:"0x144",dec:324,sym:"ETH",rpc:"https://mainnet.era.zksync.io",exp:"https://explorer.zksync.io",test:false,src:"https://chainlist.org/chain/324"},
"mantle":{name:"Mantle",chainId:"0x1388",dec:5000,sym:"MNT",rpc:"https://rpc.mantle.xyz",exp:"https://explorer.mantle.xyz",test:false,src:"https://chainlist.org/chain/5000"},
"celo":{name:"Celo",chainId:"0xa4ec",dec:42220,sym:"CELO",rpc:"https://forno.celo.org",exp:"https://celoscan.io",test:false,src:"https://chainlist.org/chain/42220"},
"gnosis":{name:"Gnosis",chainId:"0x64",dec:100,sym:"XDAI",rpc:"https://rpc.gnosischain.com",exp:"https://gnosisscan.io",test:false,src:"https://chainlist.org/chain/100"},
"cronos":{name:"Cronos",chainId:"0x19",dec:25,sym:"CRO",rpc:"https://evm.cronos.org",exp:"https://explorer.cronos.com",test:false,src:"https://chainlist.org/chain/25"},
"opbnb":{name:"opBNB",chainId:"0xcc",dec:204,sym:"BNB",rpc:"https://opbnb-mainnet-rpc.bnbchain.org",exp:"https://opbnbscan.com",test:false,src:"https://chainlist.org/chain/204"},
"solana":{name:"Solana",kind:"solana",chainId:"solana",sym:"SOL",rpc:"",test:false},
"bitcoin":{name:"Bitcoin",kind:"bitcoin",chainId:"bitcoin",sym:"BTC",rpc:"",exp:"https://blockstream.info",test:false},"tron":{name:"Tron",kind:"tron",chainId:"tron",sym:"TRX",rpc:"",exp:"https://tronscan.org",test:false},"xrp":{name:"XRP Ledger",kind:"xrp",chainId:"xrp",sym:"XRP",rpc:"https://xrplcluster.com",alt:["https://s1.ripple.com:51234"],exp:"https://xrpscan.com",test:false,beta:true},"cardano":{name:"Cardano",kind:"cardano",chainId:"cardano",sym:"ADA",rpc:"https://api.koios.rest/api/v1",exp:"https://cardanoscan.io",test:false,beta:true},"sui":{name:"Sui",kind:"sui",chainId:"sui",sym:"SUI",rpc:"https://fullnode.mainnet.sui.io:443",exp:"https://suiscan.xyz",test:false,beta:true},"near":{name:"NEAR Protocol",kind:"near",chainId:"near",sym:"NEAR",rpc:"https://rpc.mainnet.near.org",exp:"https://nearblocks.io",test:false,beta:true},"hedera":{name:"Hedera",chainId:"0x127",dec:295,sym:"HBAR",rpc:"https://mainnet.hashio.io/api",alt:["https://hedera.linkpool.pro"],exp:"https://hederaexplorer.io",test:false,src:"https://chainlist.org/chain/295"},"etc":{name:"Ethereum Classic",chainId:"0x3d",dec:61,sym:"ETC",rpc:"https://etc.rivet.link",alt:["https://geth-at.etc-network.info"],exp:"https://etc.blockscout.com",test:false,src:"https://chainlist.org/chain/61"},"xdc":{name:"XDC Network",chainId:"0x32",dec:50,sym:"XDC",rpc:"https://rpc.xinfin.network",alt:["https://rpc.xdc.org"],exp:"https://xdcscan.com",test:false,src:"https://chainlist.org/chain/50"},"memecore":{name:"MemeCore",chainId:"0x1100",dec:4352,sym:"M",rpc:"https://rpc.memecore.net",exp:"https://memecorescan.io",test:false,src:"https://chainlist.org/chain/4352"}};

function coinName(n){var y=String(n&&n.sym||"").toLowerCase();
  if(y==="shm")return "Shardeum";
  if(y==="sol")return "Solana";
  if(y==="bnb"||y==="tbnb")return "BNB";
  /* the name comes from this network's own chain id, never from another chain's symbol: ETH on Arbitrum is shown as ETH */
  if((y==="eth"||y==="sepoliaeth")&&(n.chainId==="0x1"||n.chainId==="0xaa36a7"))return "Ethereum";
  return (n&&n.sym)||""}
/* the networks that have a logo file of ours in app/browser/layout/logos/chains/ */
var NET_LOGO_FILES=["bsc-testnet","sepolia","ethereum","polygon","arbitrum","optimism","base","avalanche","robinhood","linea","scroll","zksync","mantle","celo","gnosis","cronos","opbnb","xrp","cardano","sui","near","hedera","etc","xdc","memecore"];
/* the native coin row shows the coin's own logo: ETH is the Ethereum logo on every ETH-gas network (Arbitrum, Base, ...), not the network logo */
function nativeLogo(){var n=N();var y=String(n&&n.sym||"").toLowerCase();if(y==="eth"||y==="sepoliaeth")return "app/browser/layout/logos/chains/ethereum.svg";return netLogo(S.net)}
function netLogo(k){if(k==="bsc")return "app/browser/layout/logos/chains/bnb-chain.png";if(k==="solana")return "app/browser/layout/logos/coins/solana.png";if(k==="bitcoin")return "app/browser/layout/logos/coins/bitcoin.png";if(k==="tron")return "app/browser/layout/logos/coins/tron.png";if(k==="shardeum"||k==="shardeum-testnet")return SHMLOGO;return NET_LOGO_FILES.indexOf(k)>=0?"app/browser/layout/logos/chains/"+k+".svg":""}

/* the network picker */
/* networks turned off in Settings are hidden from the home switcher; the current network can never be turned off */
function netOff(){try{return JSON.parse(raw("tz_netoff","[]"))||[]}catch(e){return[]}}
function netOn(k){return netOff().indexOf(k)<0}
function netToggle(k){var off=netOff(),i=off.indexOf(k);if(i>=0)off.splice(i,1);else{if(k===S.net)return false;off.push(k)}rawSet("tz_netoff",JSON.stringify(off));return true}
function netSheet(manage){var h='<div class="grab"></div><div class="sht">'+esc(t("netT"))+'</div><input id="nSearch" class="inp" type="search" autocomplete="off" spellcheck="false" placeholder="'+esc(t("searchNet"))+'" style="margin:0 0 8px;width:100%;box-sizing:border-box">';
 function opt(k,n){if(manage)return '<div class="opt" data-q="'+esc((n.name+" "+n.sym+" "+n.chainId+" "+k).toLowerCase())+'"><span class="ci">'+(netLogo(k)?'<img src="'+netLogo(k)+'" alt="">':'<b>'+esc(String(n.sym||"").slice(0,2))+'</b>')+'</span><div class="m"><b>'+esc(n.name)+'</b><small>'+esc(n.sym)+(n.badge?'<em class="nb">'+esc(n.badge)+'</em>':"")+'</small></div><button type="button" class="sw'+(netOn(k)?' on':'')+'" data-ntog="'+k+'" aria-pressed="'+netOn(k)+'" aria-label="'+esc(n.name)+'"'+(k===S.net?' disabled':'')+'></button></div>';return '<button class="opt" data-pick="'+k+'" data-q="'+esc((n.name+" "+n.sym+" "+n.chainId+" "+k).toLowerCase())+'"><span class="ci">'+(netLogo(k)?'<img src="'+netLogo(k)+'" alt="">':'<b>'+esc(String(n.sym||"").slice(0,2))+'</b>')+'</span><div class="m"><b>'+esc(n.name)+'</b><small>'+esc(n.sym)+(n.badge?'<em class="nb">'+esc(n.badge)+'</em>':"")+'</small></div>'+(S.net===k?'<span class="tick">'+ic("check",20,2.4)+'</span>':"")+'</button>'}
 /* All networks: a selectable row like the others, with the check mark while the all view is on; search filters it too */
 /* two groups only: test networks (fake money) and real-money networks, each with its own heading */
 var tests="",reals="";
 loadNatCaps();var capK=function(k){var v=NATCAP[NETS[k].sym];return v>0?v:null};Object.keys(NETS).sort(function(x,y){if(x===S.net)return -1;if(y===S.net)return 1;return String(NETS[x].name).localeCompare(String(NETS[y].name))}).forEach(function(k){var n=NETS[k];if(n.beta)return;if(!manage&&!netOn(k))return;if(n.test)tests+=opt(k,n);else reals+=opt(k,n)});
 h+='<button class="opt" data-nodes="1"><span class="ci">'+ic("globe",18)+'</span><div class="m"><b>'+esc(t("nodesRow"))+'</b><small>'+esc(N().name)+'</small></div></button>';
  h+='<div id="nList" style="max-height:58vh;overflow-y:auto">'+'<div class="grp">'+esc(t("realN"))+'</div>'+reals+'<div class="grp">'+esc(t("testN"))+'</div>'+tests+'</div>';sheet(h);$("sheet").classList.add("netsh");
 /* search filters the rows already on screen; nothing is sent or stored */
 var box=document.getElementById("nSearch");if(box)box.oninput=function(){var q=box.value.trim().toLowerCase();document.querySelectorAll("#nList .opt").forEach(function(b){b.style.display=(!q||String(b.getAttribute("data-q")).indexOf(q)>=0)?"":"none"})}}

/* NetworkRegistry: the one place that turns a network (by key or by chain ID) into its chain ID, RPC list and explorer.
   wallet.js, the dApp bridge and the Send path all read from here, so they cannot disagree about a network. */
var NetworkRegistry=(function(){
  function all0(){return (typeof window!=="undefined"&&window.NETS)||{}}
  function keys(){return Object.keys(all0())}
  function resolve(k){
    if(k==null||k==="")return null;
    var src=all0(),key=null,n=null,want=String(k).toLowerCase();
    if(src[k]&&src[k].chainId){key=k;n=src[k]}
    else{for(var i=0;i<keys().length;i++){var c=src[keys()[i]];if(c&&String(c.chainId).toLowerCase()===want){key=keys()[i];n=c;break}}}
    if(!n||!n.dec||!n.rpc)return null;
    return {key:key,name:n.name||key,chainId:String(n.chainId).toLowerCase(),id:n.dec,rpcs:[n.rpc].concat(n.alt||[]),explorer:n.exp||""};
  }
  function byDecimal(dec){var src=all0(),ks=keys();for(var i=0;i<ks.length;i++){var n=src[ks[i]];if(n&&n.dec===dec&&n.chainId)return {key:ks[i],name:n.name||ks[i],test:!!n.test,chainId:String(n.chainId).toLowerCase(),id:n.dec,rpcs:[n.rpc].concat(n.alt||[]),explorer:n.exp||""}}return null}
  function all(){var src=all0(),out=[];keys().forEach(function(k){var n=src[k];if(!n||!n.dec||!n.rpc)return;out.push({key:k,name:n.name||k,sym:n.sym||"",test:!!n.test,beta:!!n.beta,kind:n.kind||"evm",chainId:String(n.chainId||"").toLowerCase(),id:n.dec,rpc:n.rpc,rpcs:[n.rpc].concat(n.alt||[]),explorer:n.exp||""})});return out}
  function explorerOf(k){var n=all0()[k];return n&&n.exp?String(n.exp):""}
  return {resolve:resolve,keys:keys,byDecimal:byDecimal,all:all,explorerOf:explorerOf};
})();
