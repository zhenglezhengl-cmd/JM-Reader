// Unit and transaction tests for the JS from the APK, using an in-memory IDB fixture.
'use strict';
const fs=require("fs"),assert=require("node:assert/strict"),vm=require("vm"),path=require("path");
let src=fs.readFileSync(path.join(process.argv[2],"jm-shelf.js"),"utf8");
src=src.replace('W.JMBooks={usePosition','W.JMBooks={pageBlob,progressPage,matchesMode,offlineChapters,chapters,manifest,compatible,modes,add,modify,load,validated,bytes,remember,prune,nextOrigin,db,cached,viewTasks:()=>[...tasks.values()],viewTemp:()=>[...tmp.values()],usePosition');
let count=0,pageReads=0;
function pass(s){count++;console.log("PASS 离线 / "+s)}
const stores={tasks:new Map,pages:new Map,index:new Map,temp:new Map};
let quota=false,taskQuota=false,delay=false,requested=[],denied=false,version="v",broken=false;
const delayMs=n=>new Promise(r=>setTimeout(r,n));
const wait=async fn=>{for(let i=0;i<300;i++){if(fn())return;await delayMs(4)}throw Error("timeout: "+fn)};
const fixture={transaction(names){
 const staged=Object.fromEntries(names.map(n=>[n,new Map(stores[n])]));
 const matches=(m,r)=>[...m.keys()].filter(k=>k>=r.lo&&k<=r.hi);
 const tx={abort(){this.error=Error("abort")},objectStore(n){
  const m=staged[n];return {get:k=>{if(n==='pages')pageReads++;return {result:structuredClone(m.get(k))}},getAll:()=>({result:structuredClone([...m.values()])}),
   clear:()=>m.clear(),count:()=>({result:m.size}),getAllKeys:r=>({result:r?matches(m,r):[...m.keys()]}),delete:k=>typeof k==="string"?m.delete(k):matches(m,k).forEach(x=>m.delete(x)),
   add(v,k){assert(!m.has(k));this.put(v,k)},put(v,k){
     if(n==="pages"&&(quota===true||quota==="cache"&&stores.temp.size)||n==="tasks"&&taskQuota)
       tx.error=new DOMException("quota","QuotaExceededError");
     m.set(k,structuredClone(v))
   }
  }
 }};
 setImmediate(()=>{if(tx.error)tx.onabort();else {Object.assign(stores,staged);tx.oncomplete()}});return tx
}};
const indexedDB={open(){
 let closed=false;
 const req={result:{close(){closed=true},transaction(...args){
   if(closed)throw new DOMException("closed","InvalidStateError");return fixture.transaction(...args)
 }}};setImmediate(()=>req.onsuccess());return req}};
const pic=new Blob(["GIF89a","unit-test"]);
const data=(c="13")=>({id:c,scramble_id:"0",images:Array.from({length:4},(_,i)=>({page:i+1,image:"https://cdn.example.org/media/photos/"+c+"/"+version+i+".webp?token=secret"}))});
const client={async fetchGet(url,params,cb){assert.equal(url,"comic_read");cb(denied?{code:403}:{code:200,data:data(params.id)})}};
const cfg={logined:true,memberInfo:{uid:8},setting:{app_shunts:[{key:"1"}]},hostReady:true};
const local=new Map;
function boot(){
 const listeners={};
 const ctx={addEventListener:(k,fn)=>listeners[k]=fn,emit:k=>listeners[k](),URL,Blob,Image:class {async decode(){this.naturalWidth=22;this.naturalHeight=25}removeAttribute(){}},AbortController,atob,
  indexedDB,IDBKeyRange:{bound:(lo,hi)=>({lo,hi})},setTimeout,clearTimeout,localStorage:{getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},
  navigator:{onLine:true,connection:{}},fetch:async(url,opt)=>{
    requested.push(url);
    assert.equal(opt.credentials,"omit");
    if(delay&&url.includes("v1.webp"))await delayMs(90);
    return new Response(broken?"invalid":pic)
  }};
 ctx.window=ctx;vm.runInNewContext(src,ctx);
 ctx.JMNet.imageOrigin=async()=>"https://alt.example.org";
 ctx.JMBooks.bind(cfg,client,()=>"comic_read",()=>{});
 return ctx;
}
(async()=>{
 let ctx=boot(),p=ctx.JMBooks;await p.load();
 const rows=p.chapters({id:"12",name:"测试",series:[{id:14,sort:2},{id:13,sort:1},{id:13},{id:15,purchased:false},{id:"bad"}]},"12");
 assert.equal(rows.map(x=>x.c).join(","),"13,14");pass("多话按序选择，跳过重复、锁定和无效条目");
 assert.equal(p.chapters({id:1,name:"测试"}).length,1);assert.equal(p.chapters({id:2,purchased:0}).length,0);assert.equal(p.chapters({id:3,can_download:false}).length,0);pass("单篇与不可下载作品");
 for(const u of ["http://cdn.example.org/test","https://127.0.0.1/a","https://name:pw@cdn.example.org/a","data:image/png,1","javascript:alert(1)"])
   assert.throws(()=>p.manifest(rows[0],{images:[{image:u}]}));
 assert.throws(()=>p.manifest(rows[0],data("14")));assert.throws(()=>p.manifest(rows[0],{images:[]}));
 pass("拒绝非 HTTPS、异常主机、章节错配与空响应");
 let m=p.manifest(rows[0],data());
 assert.equal(m.pages[0].render,"v0");assert.equal(m.pages[3].page,"4");pass("保留原图片文件编号用于绘制");
 let ac=new AbortController();
 await assert.rejects(p.validated(new Blob(["<html>"]),ac.signal),/decode/);
 assert.equal((await p.validated(pic,ac.signal)).type,"image/gif");pass("拦截错误页并校验图片格式");
 const route=await p.nextOrigin(p.manifest(rows[0],{images:[{image:"https://cdn.example.org/media/photos/1.webp"}]}),ac.signal);
 assert.equal(route.pages[0].url,"https://alt.example.org/media/photos/1.webp");
 await assert.rejects(p.nextOrigin(m,ac.signal),/route/);pass("只使用配置内图片线路，签名参数不跨站转发");
 delay=true;
 assert.equal(await p.add([rows[0],rows[0]]),1);
 await wait(()=>requested.length>=2);
 const t=()=>p.viewTasks()[0],key=t().key;
 assert.equal(await p.add([rows[0]]),0);pass("重复提交只创建一个任务");
 await p.modify(key,"pause");await delayMs(115);assert.equal(t().done,1);assert.equal(t().state,"pause");assert.equal(stores.pages.size,1);pass("暂停后迟到的响应不会写入");
 assert(!JSON.stringify(t()).includes("secret"));pass("持久化记录不含网址和查询凭证");
 stores.tasks.get(key).state="run";ctx=boot();p=ctx.JMBooks;await p.load();assert.equal(t().state,"pause");assert.equal(t().done,1);pass("进程中断后恢复为可继续状态");
 version="z";await p.modify(key,"resume");await wait(()=>t().state==="error");assert.match(t().error,/变更/);pass("章节清单改变时拒绝拼接");
 version="v";delay=false;requested=[];await p.modify(key,"resume");await wait(()=>t().state==="done");
 assert.equal(t().done,4);assert.equal(requested.length,3);assert.equal(stores.pages.size,4);assert.equal(t().bytes,4*pic.size);pass("断点续传只补缺少的页面并核对大小");
 requested=[];ctx.navigator.onLine=false;
 const previously=t();
 const readLocal=(task,manifest=m)=>p.pageBlob(task,manifest,0,ac.signal,true);
 assert.equal(await (await readLocal(previously)).text(),await pic.text());
 assert.equal(requested.length,0);assert.equal(stores.temp.size,0);
 pass("增强阅读断网时复用本账号已下载页，不产生重复缓存或图片请求");
 for(const mismatch of [{...m,scramble:"other"},{...m,pages:m.pages.slice(1)},
    {...m,pages:m.pages.map((x,i)=>i?x:{...x,file:"changed.webp"})}]){
   await assert.rejects(readLocal(previously,mismatch),/offline/);
 }
 assert.equal(requested.length,0);pass("页数、图片名或绘制参数变更时不混用本机下载");
 const freshTab=boot();freshTab.navigator.onLine=false;
 assert.equal(await (await freshTab.JMBooks.pageBlob(previously,m,0,ac.signal,true)).text(),await pic.text());
 freshTab.JMBooks.bind({...cfg,memberInfo:{uid:9}},client,()=>"comic_read",()=>{});
 await assert.rejects(freshTab.JMBooks.pageBlob(previously,m,0,ac.signal,true),/offline/);
 pass("冷启动等待读取书架，切换账号后不复用其他账号的下载");
 ctx.navigator.onLine=true;
 const oldPage=stores.pages.get(key+"/0");
 stores.pages.set(key+"/0",new Blob(["bad"]));
 assert.equal(await (await readLocal(previously)).text(),await pic.text());
 assert.equal(requested.length,1);assert.equal(await stores.pages.get(key+"/0").text(),"bad");
 pass("本机图片损坏时改用在线图片，不自动改写手动下载");
 stores.pages.set(key+"/0",oldPage);await p.prune(await p.db(),true);
 stores.temp.set("orphan",pic);stores.index.set("bad",null);
 await p.prune(await p.db(),true);
 assert.equal(stores.temp.size,0);assert.equal(stores.index.size,0);
 assert.equal(stores.pages.size,4);assert.equal(stores.tasks.size,1);
 pass("清空临时缓存同时清理无索引图片和异常索引，保留下载数据");
 assert(p.matchesMode("unread",t(),p.progressPage(t())));
 p.savePos(key,0,.25);assert.equal(p.progressPage(t()),1);
 assert(p.matchesMode("started",t(),p.progressPage(t())));assert(!p.matchesMode("unread",t(),1));
 p.savePos(key,4,.25);assert.equal(p.progressPage(t()),0);
 for(const state of ["queue","pause","run","error"]){
   for(const mode of ["started","unread"])assert(!p.matchesMode(mode,{state},1));
 }
 pass("有进度和未读只统计可读章节，首页页码有效，越界的记录忽略");
 requested=[];stores.pages.delete(key+"/2");stores.pages.set(key+"/1",new Blob(["bad"]));await p.modify(key,"repair");await wait(()=>t().state==="done");
 assert.equal(requested.length,2);assert.equal(stores.pages.size,4);pass("修复缺页及损坏图片");
 denied=true;await p.modify(key,"repair");await wait(()=>t().state==="done"&&t().error);
 assert.match(t().error,/未完成/);assert.equal(stores.pages.size,4);denied=false;pass("修复请求失败后已完成的章节仍可离线打开");
 local.set("jm.pos."+key,JSON.stringify({p:1.5,f:100}));assert.equal(p.readPos(key).p,undefined);
 local.set("jm.pos."+key,JSON.stringify({p:1,f:-2}));assert.equal(p.readPos(key).f,0);pass("忽略损坏的续读页码并限制偏移量");
 await p.remember("test",pic,0);assert.equal((await p.cached("test")).size,pic.size);await p.prune(await p.db(),true);assert.equal(stores.temp.size,0);assert.equal(stores.pages.size,4);pass("清理缓存不触碰手动下载");
 await p.remember("expired",pic,0);p.viewTemp()[0].at=0;await p.prune(await p.db());assert(!stores.temp.size);pass("超过保留期限自动清理");
 p.bind({...cfg,memberInfo:{uid:9}},client,()=>"comic_read",()=>{});await p.load();assert.equal(p.viewTasks().length,0);
 p.bind(cfg,client,()=>"comic_read",()=>{});await p.load();assert.equal(t().state,"done");pass("不同账号的离线书架隔离");
 p.savePos(key,3,.25);assert.equal(p.readPos(key).f,.25);await p.modify(key,"remove");assert.equal(stores.pages.size,0);assert.equal(stores.tasks.size,0);assert.equal(p.readPos(key).p,undefined);pass("删除清理对应页面和续读位置");
 quota=true;await p.add(rows.slice(0,1));await wait(()=>t().state==="error");assert.match(t().error,/空间/);assert.equal(t().done,0);assert(!stores.pages.size);pass("配额失败时页面和进度一同回滚");
 quota=false;denied=true;requested=[];await p.modify(key,"resume");await wait(()=>t().state==="error");assert.equal(requested.length,0);pass("接口拒绝后不请求图片");
 denied=false;delay=true;await p.modify(key,"resume");await wait(()=>requested.length>=2);await p.modify(key,"remove");await delayMs(125);assert(!stores.pages.size&&!stores.tasks.size);pass("删除正在运行的任务后没有孤立页");
 requested=[];await p.add(rows);await wait(()=>requested.length>=2);
 ctx.navigator.onLine=false;ctx.emit("offline");await wait(()=>t().state==="queue");
 assert.equal(t().done,1);await p.modify(p.viewTasks()[1].key,"pause");
 pageReads=0;ctx.navigator.onLine=true;ctx.emit("online");delay=false;
 await wait(()=>t().state==="done");assert.equal(p.viewTasks()[1].state,"pause");
 assert.equal(requested.filter(u=>u.includes("v0.webp")).length,1);
 assert.equal(pageReads,0);pass("同一会话重连时只核对已有页面的键，不重读每张大图");
 pass("断网重连后补齐当前章节，其他手动暂停的任务不重启");
 for(const row of p.viewTasks())await p.modify(row.key,"remove");
 ctx.navigator.onLine=false;await p.add(rows);assert.equal(t().state,"queue");ctx.navigator.onLine=true;delay=false;p.kick();await wait(()=>p.viewTasks().every(t=>t.state==="done"));assert.equal(stores.pages.size,8);pass("离线排队、联网继续、串行批量下载");
 assert.equal(p.modes(390,900,1),1);assert.equal(p.modes(820,1100,1),2);assert.equal(p.modes(700,400,1),2);assert.equal(p.modes(850,400,0),1);pass("竖屏单页与横屏平板双页");
 assert.equal(p.preloads(),2);ctx.navigator.connection.type="cellular";assert.equal(p.preloads(),1);ctx.navigator.connection.saveData=true;assert.equal(p.preloads(),0);pass("省流量和慢速网络降低预加载");
 const real=ctx.fetch;let calls=0;
 ctx.fetch=async()=>{throw Error("cors")};
 ctx.Capacitor={isNativePlatform:()=>true,nativePromise:async(plugin,op,args)=>{calls++;assert.equal(plugin,"CapacitorHttp");assert.equal(args.disableRedirects,true);return {status:200,data:btoa("GIF89a")}}};
 const got=await p.bytes(m.pages[0].url,ac.signal);assert.equal(got.size,6);await assert.rejects(p.bytes("https://cdn.example.org/settings",ac.signal));assert.equal(calls,1);pass("跨域失败时仅允许图片路径使用系统请求");
 const chapter=(n,state="done",a="123")=>({a,c:String(8700+n),key:"8/"+a+"/"+(8700+n),sort:n,state});
 const first=chapter(1),second=chapter(2),third=chapter(3),other=chapter(2,"done","999");
 const links=(current,rows)=>p.offlineChapters(current,rows);
 let nav=links(first,[third,other,first]);
 assert.equal(nav.after.task,undefined);assert.match(nav.after.hint,/第 2 话未下载/);
 assert.equal(links(third,[third,first]).before.task,undefined);
 assert.equal(nav.rows.map(x=>x.sort).join(","),"1,3");pass("离线目录只列出本作，前后翻均不跨越未下载的章节");
 for(const state of ["run","pause","error","queue"]){
   const waiting=chapter(2,state),rows=[third,waiting,first];
   assert(!links(first,rows).after.task);assert(!links(third,rows).before.task);
   assert.match(links(first,rows).after.hint,/第 2 话/);
 }
 pass("暂停、排队、下载中或失败的章节不能被静默跳过");
 nav=links(second,[third,first,second]);
 assert.equal(nav.before.task,first);assert.equal(nav.after.task,third);
 assert.equal(links(first,[first,second,third]).after.task,second);
 assert(!links(first,[first]).after.hint);pass("补下缺章后恢复双向连读，单篇不提示缺失");
 const duplicate={...second,c:"9000",key:"8/123/9000"};
 assert(!links(first,[first,second,duplicate,third]).after.task);
 assert(!links(second,[first,second,duplicate,third]).before.task);
 assert(!links(third,[first,second,duplicate,third]).before.task);
 pass("重复话号只允许手动选章，避免连读到错误章节");
 // Hold one transport forever, then let its stale reply arrive *after* the
 // replacement job has finished. No sleeps are needed to force the ordering.
 async function stalled(kind){
   for(const store of Object.values(stores))store.clear();
   const tab=boot(),books=tab.JMBooks;await books.load();
   const fetchPage=tab.fetch;let held=false,release;
   const pending=new Promise(r=>release=r);
   if(kind==="chapter"){
     const slow={async fetchGet(...args){
       if(!held){held=true;await pending}
       return client.fetchGet(...args)
     }};
     books.bind(cfg,slow,()=>"comic_read",()=>{});
   }else{
     tab.fetch=async(...args)=>{
       if(!held){
         if(kind==="native")throw Error("cors");
         held=true;await pending;
       }
       return fetchPage(...args);
     };
     tab.Capacitor={isNativePlatform:()=>true,nativePromise:async()=>{
       held=true;await pending;return {status:200,data:btoa("GIF89a")}
     }};
   }
   await books.add(rows);
   try{
     await wait(()=>held);
     if(kind==="chapter"){
       tab.navigator.onLine=false;tab.emit("offline");
       await wait(()=>books.viewTasks()[0].state==="queue");
       tab.navigator.onLine=true;tab.emit("online");
     }else await books.modify(key,"pause");
     await wait(()=>books.viewTasks().at(-1).state==="done");
     assert.equal(books.viewTasks()[0].state,kind==="chapter"?"done":"pause");
   }finally{release()}
   await new Promise(r=>setImmediate(r));
   assert.equal(stores.pages.size,kind==="chapter"?8:4);
   assert.equal(stores.tasks.get(key).done,kind==="chapter"?4:0);
 }
 await stalled("chapter");pass("断网前的章节请求无响应时，重连后可立即续传");
 await stalled("fetch");pass("网页图片请求忽略取消时，暂停仍能让下一话开始下载");
 await stalled("native");pass("原生图片请求迟到不阻塞后续章节，也不覆盖暂停状态");

 // Simulate a process kill with valid, missing and undecodable pages on disk.
 const partial=stores.tasks.get("8/12/14");
 partial.state="run";partial.done=3;
 stores.pages.delete(partial.key+"/3");
 stores.pages.set(partial.key+"/1",new Blob(["bad"]));
 const cachedKey=[partial.key,partial.scramble,1,partial.files[1]].join("/");
 stores.temp.set(cachedKey,new Blob(["bad"]));
 stores.index.set(cachedKey,{key:cachedKey,bytes:3,at:Date.now()});
 requested=[];const restarted=boot().JMBooks;await restarted.load();
 assert.equal(stores.tasks.get(partial.key).state,"pause");
 assert.equal(requested.length,0);
 await restarted.modify(partial.key,"resume");
 await wait(()=>stores.tasks.get(partial.key).state==="done");
 assert.deepEqual(requested.map(url=>new URL(url).pathname.split("/").pop()),["v1.webp","v3.webp"]);
 assert.equal(stores.tasks.get(partial.key).bytes,4*pic.size);
 assert.equal(stores.tasks.get(key).state,"pause");
 for(let i=0;i<4;i++)assert.equal(await stores.pages.get(partial.key+"/"+i).text(),await pic.text());
 pass("强退重开后只补损坏页与缺页，不把坏缓存写回下载");
 assert(!stores.temp.has(cachedKey)&&!stores.index.has(cachedKey));
 pass("损坏的临时图片与索引一起清除");
 // A full counter in a stale 'run' record is not proof the last write survived.
 stores.tasks.get(partial.key).state="run";requested=[];
 const complete=boot().JMBooks;await complete.load();
 assert.equal(stores.tasks.get(partial.key).state,"done");
 assert.equal(requested.length,0);
 stores.tasks.get(partial.key).state="run";stores.pages.delete(partial.key+"/0");
 const missing=boot().JMBooks;await missing.load();
 assert.equal(stores.tasks.get(partial.key).state,"pause");
 assert.equal(stores.tasks.get(partial.key).done,3);
 assert.equal(stores.tasks.get(partial.key).bytes,3*pic.size);
 assert.equal(requested.length,0);
 await missing.modify(partial.key,"resume");await wait(()=>stores.tasks.get(partial.key).state==="done");
 assert.equal(requested.length,1);assert(requested[0].includes("/v0.webp"));
 pass("最后一页写入后中断时核对实际页数，完整可直接读，缺页保留进度");
 stores.tasks.get(partial.key).state="run";
 const transient=boot(),decodable=transient.Image;
 transient.Image=class {async decode(){throw new DOMException("busy","NotReadableError")}removeAttribute(){}};
 await transient.JMBooks.load();
 assert.equal(transient.JMBooks.viewTasks().length,2);
 assert.equal(stores.tasks.get(partial.key).state,"pause");assert.equal(stores.pages.size,4);
 assert.match(stores.tasks.get(partial.key).error,/校验中断/);
 transient.Image=decodable;requested=[];
 await transient.JMBooks.modify(partial.key,"resume");
 await wait(()=>stores.tasks.get(partial.key).state==="done");
 assert.equal(requested.length,0);
 pass("单话暂时无法读取不影响打开书架，恢复后校验不重复下载");
 const native=boot();await native.JMBooks.load();
 const timers=new Map();let fired=0;
 native.setTimeout=(fn,ms)=>{timers.set(fn,ms);return fn};native.clearTimeout=fn=>timers.delete(fn);
 native.fetch=async()=>{throw Error("cors")};
 native.Capacitor={isNativePlatform:()=>true,nativePromise:()=>{fired++;return new Promise(()=>{})}};
 const read=native.JMBooks.bytes(m.pages[0].url,ac.signal);
 const timeout=assert.rejects(read,/timeout/);
 await wait(()=>fired);
 assert.equal(timers.size,1);const [[expire,ms]]=timers;assert.equal(ms,15000);expire();
 await timeout;assert.equal(timers.size,0);
 pass("原生桥无响应时按总时限结束本次请求并清理计时器");
 // Abort the complete transaction, including its task counter, just as IndexedDB does.
 for(const store of Object.values(stores))store.clear();
 requested=[];delay=false;quota="cache";
 const tab=boot(),books=tab.JMBooks;await books.load();
 const series=[1,2,3,4,5].map(sort=>({sort,id:String(200+sort)}));
 const batch=books.chapters({id:"123",name:"Fixture",series},"123");
 const states=api=>Array.from(api.viewTasks(),row=>row.state+"/"+row.done);
 await books.remember("expendable",pic,0);
 await books.add(batch.slice(0,1));await wait(()=>books.viewTasks()[0].state==="done");
 assert.equal(stores.temp.size,0);assert.equal(requested.length,4);
 pass("腾出临时缓存后原地重试写入，不重复请求图片");
 const finished=books.viewTasks()[0].key;
 books.savePos(finished,2,.3);requested=[];quota=true;
 await books.add(batch.slice(1));
 await wait(()=>books.viewTasks().slice(1).every(t=>["pause","error"].includes(t.state)));
 assert.deepEqual(states(books),["done/4","error/0","pause/0","pause/0","pause/0"]);
 assert(books.viewTasks().slice(1).every(t=>/空间不足/.test(t.error)));
 tab.emit("online");await delayMs(15);
 assert.equal(requested.length,1);assert.equal(stores.pages.size,4);
 pass("空间持续不足时暂停后续章节，网络恢复不重复下载");
 const pending=books.viewTasks()[1].key;
 quota=false;delay=true;requested=[];
 await books.modify(pending,"resume");await wait(()=>requested.length>=2);
 taskQuota=true;
 await assert.rejects(books.modify(pending,"pause"),e=>e.name==="QuotaExceededError");
 tab.emit("online");await delayMs(110);
 assert.equal(requested.length,2);assert.equal(stores.pages.size,5);
 assert.equal(stores.tasks.get(pending).state,"run");
 assert.equal(states(books)[1],"pause/1");
 pass("暂停写入失败时仍能继续操作，迟到的图片不覆盖进度");
 const reopened=boot().JMBooks;await reopened.load();reopened.kick();
 assert.deepEqual(states(reopened),["done/4","pause/1","pause/0","pause/0","pause/0"]);
 assert.equal(reopened.readPos(finished).p,2);assert.equal(stores.pages.size,5);
 assert.equal(requested.length,2);
 pass("重启时无法写入任务状态也能读取已下载章节和书签");
 taskQuota=false;delay=false;requested=[];
 await reopened.modify(pending,"resume");await wait(()=>states(reopened)[1]==="done/4");
 assert.deepEqual(requested.map(url=>url.split("/").pop().split("?")[0]),["v1.webp","v2.webp","v3.webp"]);
 assert.deepEqual(states(reopened),["done/4","done/4","pause/0","pause/0","pause/0"]);
 assert.equal(stores.pages.size,8);
 pass("释放空间后只续传所选章节的三张缺页，其他任务保持暂停");
 const good=stores.tasks.get(finished),savedPages=stores.pages.size;
 stores.tasks.set("bogus",null);
 stores.tasks.set("8/123/999",{...good,key:"8/123/999",c:"999",label:null});
 stores.tasks.set("8/123/777",{...good,key:"8/123/777",c:"778"});
 stores.tasks.set("8/123/780",{...good,title:"wrong"});
 const isolated=boot().JMBooks;await isolated.load();
 assert.equal(isolated.viewTasks()[0].title,good.title);assert.deepEqual(states(isolated),states(reopened));assert.equal(stores.tasks.get("bogus"),null);
 assert.equal(stores.pages.size,savedPages);assert.equal(isolated.readPos(finished).p,2);
 pass("单条损坏的任务不会锁死整座书架或串到其他章节，保留原始记录");
 stores.index.set("bad",null);stores.index.set("broken",{key:"broken",bytes:"?",at:0});
 const intactShelf=boot().JMBooks;await intactShelf.load();
 assert.equal(intactShelf.viewTemp().length,0);assert.equal(intactShelf.viewTasks().length,5);
 assert.equal(stores.pages.size,savedPages);
 pass("缓存索引异常时照常加载手动下载并隔离异常条目");
 const normal=fixture.transaction;
 fixture.transaction=names=>{if(names.includes("index"))throw Error("unavailable");return normal(names)};
 const noCache=boot().JMBooks;await noCache.load();
 assert.deepEqual(states(noCache),states(reopened));assert.equal(stores.pages.size,savedPages);
 fixture.transaction=normal;
 pass("临时缓存无法读取时仍能使用手动下载和续读记录");
 const dbBefore=await intactShelf.db();dbBefore.onversionchange();
 await intactShelf.checkStorage();
 pass("数据库连接被关闭后重新打开，诊断和书架无需重启应用");
 console.log("Offline passed",count);
})().catch(e=>{console.error(e);process.exitCode=1});
