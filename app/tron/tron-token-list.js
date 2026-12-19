/* Tazvera wallet · app/tron/tron-token-list.js · MIT License
   Tron TRC-20 tokens shown to every user. Matched by contract address, never by symbol.
   Source: the list from the team (symbol, name, address, CoinMarketCap id, decimals). The decimals are checked on the chain
   when a balance is read. */
var TRON_BUILTIN=[
  {symbol:"USDT",  name:"Tether USDt",   address:"TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", cmcId:825,   decimals:6},
  {symbol:"BTT",   name:"BitTorrent",    address:"TAFjULxiVgT4qWk6UZwjqwZXTSaGaqnVp4", cmcId:16086, decimals:18},
  {symbol:"SUN",   name:"Sun",           address:"TSSMHYeV2uE9qYH95DqyoCuNCzEL1NvU3S", cmcId:10529, decimals:18},
  {symbol:"USDD",  name:"USDD",          address:"TXDk8mbtRbXeYuMNS83CfKPaYYT8XWv9Hz", cmcId:19891, decimals:18},
  {symbol:"NFT",   name:"APENFT",        address:"TFczxzPhnThNSqr5by8tvxsdCFRRz6cPNq", cmcId:9816,  decimals:6},
  {symbol:"WIN",   name:"WINkLink",      address:"TLa2f6VPqDgRE67v1736s7bJ8Ray5wYjU7", cmcId:4206,  decimals:6},
  {symbol:"USDJ",  name:"USDJ",          address:"TMwFHYXLJaRUPeW6421aqXL4ZEzPRFGkGT", cmcId:5446,  decimals:18},
  {symbol:"STUSDT",name:"Staked USDT",   address:"TThzxNRLrW2Brp9DcTQU8i4Wd9udCWEdZ3", cmcId:27793, decimals:18},
  {symbol:"SUNDOG",name:"SUNDOG",        address:"TXL6rJbvmjD46zeN1JssfgxvSo99qC8MRT", cmcId:32717, decimals:18},
  {symbol:"STRX",  name:"Staked TRX",    address:"TU3kjFuhtEo42tsCBtfYUAZxoqQ4yuSLQ5", cmcId:24875, decimals:18},
  {symbol:"MUNCAT",name:"MUNCAT",        address:"TE2T2vLnEQT1XW647EAQAHWqd6NZL1hweR", cmcId:32862, decimals:18},
  {symbol:"USDC",  name:"USDC",          address:"TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8", cmcId:3408,  decimals:6},
  {symbol:"TUSD",  name:"TrueUSD",       address:"TUpMhErZL2fhh4sVNULAbNKLokS4GjC1F4", cmcId:2563,  decimals:18},
  {symbol:"DICE",  name:"TRONbetDice",   address:"TKttnV3FSY1iEoAwB4N52WK2DxdV94KpSd", cmcId:6501,  decimals:18},
  {symbol:"WTRX",  name:"Wrapped TRON",  address:"TNUC9Qb1rRpS5CbWLmNMxXBjyFoydXjWFR", cmcId:18579, decimals:6}
];
