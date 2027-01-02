'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const worker=fs.readFileSync(path.join(process.argv[2],'service-worker.js'),'utf8');
const events={},removed=[],mine='offline-cache-v9';
const ctx={
  URL,Response, self:{skipWaiting(){},location:{origin:'http://localhost'},clients:{claim(){}},addEventListener:(k,f)=>events[k]=f},
  caches:{keys:async()=>['other-app','downloads',mine,'offline-cache-v1','offline-cache-v2','offline-cache-v3','offline-cache-v4','offline-cache-v5','offline-cache-v6','offline-cache-v7','offline-cache-v8','offline-cache-v2.1.15','offline-cache-v2.1.15-fix2','offline-cache-v2.1.15-fix3','offline-cache-v2.1.15-fix4','offline-cache-v2.1.15-fix5','offline-cache-v2.1.16','offline-cache-v2.1.17','offline-cache-v2.1.18','offline-cache-v2.1.19','offline-cache-v2.2.0','offline-cache-v2.2.1','offline-cache-v2.2.2'],delete:async k=>removed.push(k),
    open:async()=>({addAll:async()=>{throw Error('quota')},put:async()=>{throw Error('quota')}}),match:async (r,o)=>o.cacheName===mine?new Response('cached'):null},
  fetch:async()=>new Response('network')
};
vm.runInNewContext(worker,ctx);
async function emit(type,override={}){
  let pending=[],response;
  events[type]({request:{url:'http://localhost/jm-shelf.js',method:'GET',destination:'script',mode:'cors',...override},
    waitUntil:p=>pending.push(p),respondWith:r=>response=r});
  const result=await response;await Promise.all(pending);
  return result?.text();
}
(async()=>{
  await emit('activate');assert.deepEqual(removed,['offline-cache-v1','offline-cache-v2','offline-cache-v3','offline-cache-v4','offline-cache-v5','offline-cache-v6','offline-cache-v7','offline-cache-v8','offline-cache-v2.1.15','offline-cache-v2.1.15-fix2','offline-cache-v2.1.15-fix3','offline-cache-v2.1.15-fix4','offline-cache-v2.1.15-fix5','offline-cache-v2.1.16','offline-cache-v2.1.17','offline-cache-v2.1.18','offline-cache-v2.1.19','offline-cache-v2.2.0','offline-cache-v2.2.1','offline-cache-v2.2.2']);console.log('PASS 只清理已知旧版缓存');
  await emit('install');console.log('PASS 离线预缓存失败不阻止新版本安装');
  const keys=ctx.caches.keys;ctx.caches.keys=async()=>{throw Error('quota')};let claimed=false;
  ctx.self.clients.claim=()=>{claimed=true};await emit('activate');assert.equal(claimed,true);
  ctx.caches.keys=keys;console.log('PASS 缓存不可用仍激活新版本');
  assert.equal(await emit('fetch'),'network');console.log('PASS 缓存写入失败仍返回网络响应');
  ctx.fetch=async()=>{throw Error('offline')};
  assert.equal(await emit('fetch'),'cached');console.log('PASS 离线读取当前版本的缓存');
  assert.equal(await emit('fetch',{url:'https://example.invalid/test'}),undefined);console.log('PASS 跨域请求不读取应用缓存');
  ctx.caches.match=async()=>{throw Error('storage unavailable')};
  assert.match(await emit('fetch',{mode:'navigate'}),/离线/);console.log('PASS 缓存不可用时离线页面仍能显示');
  await assert.rejects(emit('fetch'),/offline/);console.log('PASS 缺失脚本不会错用 HTML');
})().catch(e=>{console.error(e);process.exitCode=1});
