"use strict";
// broadcastRaw: the same signed bytes go to the main RPC, then to the alternative, and only on transport failures.
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const wsrc=fs.readFileSync(path.join(__dirname,"..","wallet.js"),"utf8");
const start=wsrc.indexOf("function provAt(url)");
const end=wsrc.indexOf("function gasPick(");
assert.ok(start>0&&end>start,"broadcast helpers not found");
const helpers=wsrc.slice(start,end);
function make(behaviour){
  const calls=[];
  class P{constructor(rq){this.url=rq.url}async send(m,p){calls.push({url:this.url,m,raw:p[0]});return behaviour(this.url,p[0])}}
  const ctx={E:{FetchRequest:class{constructor(u){this.url=u}},JsonRpcProvider:P},NETS:{shardeum:{}},
    NetworkRegistry:{resolve:()=>({key:"shardeum",chainId:"0x1fb6",id:8118,rpcs:["https://api.shardeum.org","https://partner-api.shardeum.org"],explorer:""}),keys:()=>["shardeum"]},
    nets:()=>({"0x1fb6":{id:8118,r:["https://api.shardeum.org","https://partner-api.shardeum.org"]}}),
    curChain:()=>"0x1fb6",Promise,console,BigInt,String};
  vm.createContext(ctx);vm.runInContext(helpers,ctx);
  return {ctx,calls};
}
test("transport timeout on main moves to the alternative with the same bytes",async()=>{
  const {ctx,calls}=make((url)=>{if(url.includes("partner"))return "0xabc";throw Object.assign(new Error("timeout"),{code:"TIMEOUT"})});
  const h=await ctx.broadcastRaw("0x02raw");
  assert.equal(h,"0xabc");
  assert.deepEqual(calls.map(c=>c.url),["https://api.shardeum.org","https://partner-api.shardeum.org"]);
  assert.ok(calls.every(c=>c.raw==="0x02raw"));
});
test("a node's own refusal is returned at once, never retried",async()=>{
  const {ctx,calls}=make(()=>{throw Object.assign(new Error("insufficient funds for intrinsic transaction cost"),{code:"UNKNOWN_ERROR"})});
  await assert.rejects(ctx.broadcastRaw("0x02raw"),e=>String(e&&e.message).includes("insufficient funds"));
  assert.equal(calls.length,1);
});
test("a hash the node returns that does not match the signed bytes is refused",async()=>{
  const {ctx}=make(()=>"0x"+"11".repeat(32));
  ctx.E.Transaction={from:()=>({hash:"0x"+"22".repeat(32),chainId:ctx.netFor(ctx.curChain()).id})};
  await assert.rejects(ctx.broadcastRaw("0x02raw"),e=>String(e&&e.message).includes("different transaction hash"));
});
test("the send path signs once and broadcasts the signed bytes, not a re-signed copy",()=>{
    const m=wsrc.match(/var sg=W\.connect\(prov\(\)\);[^]*?var raw=await sg\.signTransaction\(pop\);try\{return await broadcastTracked\(raw\)\}/);
  assert.ok(m,"send path not found");
  assert.ok(!/sendTransaction\(/.test(m[0]));
});
