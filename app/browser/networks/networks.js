/* Tazvera wallet · app/browser/networks/networks.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Everything about networks lives here. To add a chain, add one entry to NETS and, if it needs a
   second node, one line to RPCB in features/send-safety.js. Nothing else has to be touched. */
var NETS={"shardeum-testnet":{name:"Shardeum Testnet",chainId:"0x1fb7",dec:8119,sym:"SHM",rpc:(typeof TAZVERA_SHARDEUM!=="undefined"&&TAZVERA_SHARDEUM.testnetRpc)||"https://api-mezame.shardeum.org",exp:"https://explorer-mezame.shardeum.org",test:true,tzt:"0xc75149e5C95a41b0a4c9E3378D5fc6aAAc2CC5F0"},
"bsc-testnet":{name:"BNB Testnet",chainId:"0x61",dec:97,sym:"tBNB",rpc:"https://data-seed-prebsc-1-s1.bnbchain.org:8545",alt:["https://bsc-testnet-rpc.publicnode.com"],exp:"https://testnet.bscscan.com",test:true},
"sepolia":{name:"Sepolia",chainId:"0xaa36a7",dec:11155111,sym:"SepoliaETH",rpc:"https://ethereum-sepolia-rpc.publicnode.com",alt:["https://sepolia.drpc.org"],exp:"https://sepolia.etherscan.io",test:true},
"bsc":{name:"BNB Smart Chain",chainId:"0x38",dec:56,sym:"BNB",rpc:"https://bsc-rpc.publicnode.com",exp:"https://bscscan.com",test:false,src:"https://chainlist.org/chain/56"},
"ethereum":{name:"Ethereum",chainId:"0x1",dec:1,sym:"ETH",rpc:"https://ethereum-rpc.publicnode.com",exp:"https://etherscan.io",test:false,src:"https://chainlist.org/chain/1"},
"shardeum":{name:"Shardeum Mainnet",chainId:"0x1fb6",dec:8118,sym:"SHM",rpc:(typeof TAZVERA_SHARDEUM!=="undefined"&&TAZVERA_SHARDEUM.mainnetRpc)||"https://api.shardeum.org",exp:"https://explorer.shardeum.org",test:false,tzv:"0x4cC2d29b65E6a2cd788a144a81e5e99bd892dE73"},
"polygon":{name:"Polygon",chainId:"0x89",dec:137,sym:"POL",rpc:"https://polygon-bor-rpc.publicnode.com",exp:"https://polygonscan.com",test:false,src:"https://chainlist.org/chain/137"},
"arbitrum":{name:"Arbitrum One",chainId:"0xa4b1",dec:42161,sym:"ETH",rpc:"https://arb1.arbitrum.io/rpc",exp:"https://arbiscan.io",test:false,src:"https://chainlist.org/chain/42161"},
"optimism":{name:"Optimism",chainId:"0xa",dec:10,sym:"ETH",rpc:"https://mainnet.optimism.io",exp:"https://optimistic.etherscan.io",test:false,src:"https://chainlist.org/chain/10"},
"base":{name:"Base",chainId:"0x2105",dec:8453,sym:"ETH",rpc:"https://mainnet.base.org",exp:"https://basescan.org",test:false,src:"https://chainlist.org/chain/8453"},
"avalanche":{name:"Avalanche C-Chain",chainId:"0xa86a",dec:43114,sym:"AVAX",rpc:"https://api.avax.network/ext/bc/C/rpc",exp:"https://snowtrace.io",test:false,src:"https://chainlist.org/chain/43114"},
"fantom":{name:"Fantom",chainId:"0xfa",dec:250,sym:"FTM",rpc:"https://rpcapi.fantom.network",exp:"https://ftmscan.com",test:false,src:"https://chainlist.org/chain/250"},
"linea":{name:"Linea",chainId:"0xe708",dec:59144,sym:"ETH",rpc:"https://rpc.linea.build",exp:"https://lineascan.build",test:false,src:"https://chainlist.org/chain/59144"},
"scroll":{name:"Scroll",chainId:"0x82750",dec:534352,sym:"ETH",rpc:"https://rpc.scroll.io",exp:"https://scrollscan.com",test:false,src:"https://chainlist.org/chain/534352"},
"zksync":{name:"zkSync Era",chainId:"0x144",dec:324,sym:"ETH",rpc:"https://mainnet.era.zksync.io",exp:"https://explorer.zksync.io",test:false,src:"https://chainlist.org/chain/324"},
"mantle":{name:"Mantle",chainId:"0x1388",dec:5000,sym:"MNT",rpc:"https://rpc.mantle.xyz",exp:"https://explorer.mantle.xyz",test:false,src:"https://chainlist.org/chain/5000"},
"celo":{name:"Celo",chainId:"0xa4ec",dec:42220,sym:"CELO",rpc:"https://forno.celo.org",exp:"https://celoscan.io",test:false,src:"https://chainlist.org/chain/42220"},
"gnosis":{name:"Gnosis",chainId:"0x64",dec:100,sym:"XDAI",rpc:"https://rpc.gnosischain.com",exp:"https://gnosisscan.io",test:false,src:"https://chainlist.org/chain/100"},
"cronos":{name:"Cronos",chainId:"0x19",dec:25,sym:"CRO",rpc:"https://evm.cronos.org",exp:"https://explorer.cronos.com",test:false,src:"https://chainlist.org/chain/25"},
"opbnb":{name:"opBNB",chainId:"0xcc",dec:204,sym:"BNB",rpc:"https://opbnb-mainnet-rpc.bnbchain.org",exp:"https://opbnbscan.com",test:false,src:"https://chainlist.org/chain/204"},
"aurora":{name:"Aurora",chainId:"0x4e454152",dec:1313161554,sym:"ETH",rpc:"https://mainnet.aurora.dev",exp:"https://explorer.aurora.dev",test:false,src:"https://chainlist.org/chain/1313161554"},
"metis":{name:"Metis",chainId:"0x440",dec:1088,sym:"METIS",rpc:"https://andromeda.metis.io/?owner=1088",exp:"https://andromeda-explorer.metis.io",test:false,src:"https://chainlist.org/chain/1088"},
"kava":{name:"Kava EVM",chainId:"0x8ae",dec:2222,sym:"KAVA",rpc:"https://evm.kava.io",exp:"https://kavascan.com",test:false,src:"https://chainlist.org/chain/2222"},
"astar":{name:"Astar",chainId:"0x250",dec:592,sym:"ASTR",rpc:"https://evm.astar.network",exp:"https://astar.subscan.io",test:false,src:"https://chainlist.org/chain/592"},
"rootstock":{name:"Rootstock",chainId:"0x1e",dec:30,sym:"RBTC",rpc:"https://public-node.rsk.co",exp:"https://rootstock.blockscout.com",test:false,src:"https://chainlist.org/chain/30"},
"kaia":{name:"Kaia",chainId:"0x2019",dec:8217,sym:"KAIA",rpc:"https://public-en.node.kaia.io",exp:"https://kaiascan.io",test:false,src:"https://chainlist.org/chain/8217"},
"iotex":{name:"IoTeX",chainId:"0x1251",dec:4689,sym:"IOTX",rpc:"https://babel-api.mainnet.iotex.io",exp:"https://iotexscan.io",test:false,src:"https://chainlist.org/chain/4689"},
"fuse":{name:"Fuse",chainId:"0x7a",dec:122,sym:"FUSE",rpc:"https://rpc.fuse.io",exp:"https://explorer.fuse.io",test:false,src:"https://chainlist.org/chain/122"},
"core":{name:"Core",chainId:"0x45c",dec:1116,sym:"CORE",rpc:"https://rpc.coredao.org",exp:"https://scan.coredao.org",test:false,src:"https://chainlist.org/chain/1116"},
"sonic":{name:"Sonic",chainId:"0x92",dec:146,sym:"S",rpc:"https://rpc.soniclabs.com",exp:"https://sonicscan.org",test:false,src:"https://chainlist.org/chain/146"}};

function coinName(n){var y=String(n&&n.sym||"").toLowerCase();
  if(y==="shm")return "Shardeum";
  if(y==="bnb"||y==="tbnb")return "BNB";
  if(y==="eth"||y==="sepoliaeth")return "Ethereum";
  return (n&&n.sym)||""}
function netLogo(k){return (k==="bsc"||k==="bsc-testnet")?CG.BNB:(k==="ethereum"||k==="sepolia")?CG.ETH:(k==="shardeum"||k==="shardeum-testnet")?SHMLOGO:""}

/* the network picker */
function netSheet(){var h='<div class="grab"></div><div class="sht">'+esc(t("netT"))+'</div><input id="nSearch" class="inp" type="search" autocomplete="off" spellcheck="false" placeholder="'+esc(t("searchNet"))+'" style="margin:0 0 8px">';
 function opt(k,n){return '<button class="opt" data-pick="'+k+'" data-q="'+esc((n.name+" "+n.sym+" "+n.chainId+" "+k).toLowerCase())+'"><span class="ci">'+(netLogo(k)?'<img src="'+netLogo(k)+'" alt="">':'<b>'+esc(String(n.sym||"").slice(0,2))+'</b>')+'</span><div class="m"><b>'+esc(n.name)+(n.test?'':' <span class="rtag">'+esc(t("realTag"))+'</span>')+'</b><small>'+esc(n.sym)+'</small></div>'+(S.net===k?'<span class="tick">'+ic("check",20,2.4)+'</span>':"")+'</button>'}
 /* two groups only: test networks (fake money) and real-money networks, each with its own heading */
 var tests="",reals="";
 Object.keys(NETS).forEach(function(k){var n=NETS[k];if(n.beta)return;if(n.test)tests+=opt(k,n);else reals+=opt(k,n)});
 h+='<button class="opt" data-nodes="1"><span class="ci">'+ic("globe",18)+'</span><div class="m"><b>'+esc(t("nodesRow"))+'</b><small>'+esc(N().name)+'</small></div></button>';
 h+='<div id="nList" style="max-height:58vh;overflow-y:auto"><div class="grp">'+esc(t("realN"))+'</div>'+reals+'<div class="grp">'+esc(t("testN"))+'</div>'+tests+'</div>';sheet(h);
 /* search filters the rows already on screen; nothing is sent or stored */
 var box=document.getElementById("nSearch");if(box)box.oninput=function(){var q=box.value.trim().toLowerCase();document.querySelectorAll("#nList .opt").forEach(function(b){b.style.display=(!q||String(b.getAttribute("data-q")).indexOf(q)>=0)?"":"none"})}}
