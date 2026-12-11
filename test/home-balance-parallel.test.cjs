"use strict";
// The home balance waited for every token balance one after another (2 RPC calls each).
// loadCustoms must run them in parallel and keep the list order.
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const src=fs.readFileSync(path.join(__dirname,"..","app","js","02-core.js"),"utf8");
const start=src.indexOf("async function loadCustoms(){");
assert.ok(start>=0,"loadCustoms not found");
const end=src.indexOf("\nfunction homeHTML",start);
const fn=src.slice(start,end);
function fakeCtx(n,delay){
  const calls=[];
  const tokens=Array.from({length:n},(_,i)=>({addr:"0x"+String(i+1).padStart(40,"0"),symbol:"T"+i,decimals:18,unv:i%2===0}));
  const ctx={S:{addr:"0x1111111111111111111111111111111111111111"},N:()=>({rpc:"https://x"}),customs:()=>tokens,BigInt,Number,Math,parseInt,Promise,console,
    rpc:async(url,m,p)=>{calls.push(p[0].data.slice(0,10));await new Promise(r=>setTimeout(r,delay));return p[0].data==="0x313ce567"?"0x12":"0x"+(1000n+BigInt(calls.length)).toString(16)}};
  vm.createContext(ctx);vm.runInContext(fn,ctx);
  return {ctx,calls,tokens};
}
test("14 token balances load in parallel, not one after another",async()=>{
  const {ctx,calls}=fakeCtx(14,100);
  const t0=Date.now();await ctx.loadCustoms();const ms=Date.now()-t0;
  assert.equal(calls.length,28);
  assert.ok(ms<700,"took "+ms+" ms; sequential would be about 2800 ms");
  assert.equal(ctx.S.cust.length,14);
});
test("list order is kept and tokens that return nothing are skipped",async()=>{
  const {ctx,tokens}=fakeCtx(5,1);
  const wrap=ctx.customs;ctx.customs=()=>tokens;
  ctx.rpc=async(url,m,p)=>p[0].to===tokens[2].addr?"0x":"0x05";
  await ctx.loadCustoms();
  assert.deepEqual(ctx.S.cust.map(c=>c.addr),[tokens[0].addr,tokens[1].addr,tokens[3].addr,tokens[4].addr]);
  assert.equal(typeof wrap,"function");
});
