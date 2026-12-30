'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(process.argv[2],'utf8');
const latest=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
async function verify(reason){
 const store=new Map(),tasks=[],requests=[];
 const ctx={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},navigator:{onLine:true},
   AbortController,URL,setTimeout:(f,ms)=>{if(ms===1000)tasks.push(f);else if(ms>3000)return setTimeout(f,20);return 0},clearTimeout,
   fetch:async(u,opts)=>{requests.push(u);assert.equal(opts.credentials,'omit');
     if(u.startsWith('https://api.github.com/')){
       if(reason===403)return {ok:false,status:403};
       return new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(Error("timeout"))));
     }
     assert.equal(u,"https://raw.githubusercontent.com/zhenglezhengl-cmd/JM-Reader/main/update/stable.json");
     return {ok:true,json:async()=>latest}
   }};
 ctx.window=ctx;vm.runInNewContext(src,ctx);
 const R={createElement:(type,props,...children)=>({type,props,children}),useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:f=>f()};
 const flat=n=>!n?[]:Array.isArray(n)?n.flatMap(flat):[n,...(n.children?flat(n.children):[])];
 ctx.JMPlus.useServices(R,{hostReady:true,setting:{}},()=>{});tasks.shift()();await new Promise(r=>setTimeout(r,200));
 assert.equal(requests.length,2);
 assert.equal(store.get("jm.update.new"),process.argv[4]||"2.2.3");
 assert.ok(flat(ctx.JMPlus.Tools({R})).find(n=>n.type==='a'&&n.props.href===latest.assets[0].browser_download_url));
 console.log('PASS 旧版备用清单',reason)
}
(async()=>{await verify(403);await verify('timeout')})().catch(e=>{console.error(e);process.exitCode=1})
