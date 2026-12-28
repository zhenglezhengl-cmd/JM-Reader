// Run the APK's logging code without an Android device or a live account.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const dir=process.argv[2],read=n=>fs.readFileSync(path.join(dir,n),"utf8");
const src=read("jm-shelf.js").split("// Local device diagnostics.")[1].split("// Edge navigation")[0];
const code=src.slice(src.indexOf("(()=>{")).replace('W.JMDoctor={open,','W.JMDoctor={start,stop,report,clear,exportFile,checkLocal,open,');
const key="jm.diagnostics.1",map=new Map(),pass=s=>console.log("PASS 诊断 / "+s);
let now=1700000000000;
const secret="secret-book-title https://private.example.net/token=example 17700009999";
function boot(){
 const events={},calls=[],ctx={Date:{now:()=>now},setTimeout,clearTimeout,
   addEventListener(k,f){events[k]=f},
   localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},
   navigator:{onLine:true,userAgent:"Android 17; "+secret+" Chrome/136.0.1"},
   JMBooks:{checkStorage:async()=>{}},
   JMNet:{snapshot:()=>({ready:true,active:secret,lines:[{host:secret,ms:24,rate:89,label:secret},{ms:secret,rate:secret}]})},
   Capacitor:{isNativePlatform:()=>true,nativePromise:async(...args)=>{calls.push(args);return {uri:secret}}},
   fetch(){throw Error("Unexpected network access")}
 };
 ctx.window=ctx;vm.runInNewContext(code,ctx);
 return {d:ctx.JMDoctor,ctx,events,calls};
}
const safe=value=>assert.doesNotMatch(value,/secret|private|example|17700009999|https?:|token|__proto__/);
(async()=>{
 const {d,events,ctx,calls}=boot();
 d.log("api","timeout",243,504);
 assert.equal(map.size,0);assert.match(d.report(),/接口 · 请求超时 · HTTP 504 · 243 ms/);safe(d.report());
 pass("普通异常只在内存，当前线路不导出地址和名称");
 d.start();d.log("api","timeout",100,401);d.log("api","timeout",120,401);
 d.log("__proto__","ok");d.log("constructor","stop");d.log("image",secret);d.log("api","network",secret,secret);
 events.error({error:new TypeError(secret)});events.unhandledrejection({reason:{name:secret,message:secret,stack:secret}});
 events.error({target:{tagName:"SCRIPT",src:secret}});d.failure("download",{name:"QuotaExceededError",message:secret});
 const text=d.report();safe(text);safe(map.get(key));assert.match(text,/HTTP 401 · 120 ms ×2/);
 assert.match(text,/类型错误/);assert.match(text,/异步任务 · 未处理异常/);assert.match(text,/脚本加载失败/);assert.match(text,/下载 · 空间不足/);
 pass("错误、堆栈、请求参数和账号样本不进入存储或导出报告");
 const after=boot();assert.match(after.d.report(),/最近记录/);const before=map.get(key);after.d.log("ui","render");assert.equal(map.get(key),before);
 pass("重开可读上次记录，未经用户再次开启不会继续追加");
 const file=await d.exportFile(text);safe(file);
 assert.equal(calls.length,1);const [plugin,fn,opt]=calls[0];
 assert.equal(plugin,"Filesystem");assert.equal(fn,"writeFile");assert.equal(opt.data,text);assert.equal(opt.directory,"DOCUMENTS");
 assert.equal(opt.encoding,"utf8");assert.match(opt.path,/^JMComic-diagnostic-\d+-\d+\.txt$/);
 const app=read("static/js/main.e24b45fb.js");assert(app.includes('e.Documents="DOCUMENTS"')&&app.includes('e.UTF8="utf8"'));
 pass("模拟系统文件写入，限定文档目录、固定文件名格式和预览原文");
 ctx.Capacitor.nativePromise=async()=>({});await assert.rejects(d.exportFile(text));
 ctx.Capacitor.nativePromise=async()=>{throw Error(secret)};await assert.rejects(d.exportFile(text));
 pass("拒绝写入或未返回文件地址时不会宣称已保存");
 for(let i=0;i<92;i++){now+=1000;d.log("read","ok")}
 assert.equal(JSON.parse(map.get(key)).rows.length,80);
 now+=901000;d.log("api","timeout");assert.match(d.report(),/已满 15 分钟/);
 const done=map.get(key);d.log("download","missing");assert.equal(map.get(key),done);
 pass("满 80 条滚动保留，后台超过 15 分钟停止写入");
 now+=86400001;assert.doesNotMatch(boot().d.report(),/已满 15 分钟/);assert(!map.has(key));
 pass("超过 24 小时的记录在重开时清除");
 for(const raw of ["?broken",JSON.stringify({at:now,rows:[[1,"ui",secret,0,0,1]]}),JSON.stringify({at:now,rows:[[1,"__proto__","ok",0,0,1]]}),
  JSON.stringify({at:now,rows:[[1,"app","start",0,secret,1]]}),JSON.stringify({at:now+100,rows:[[1,"app","ok",0,0,1]]})]){
   map.set(key,raw);safe(boot().d.report());assert(!map.has(key));
 }
 pass("破损记录、异常字段和时间异常均丢弃");
 const clean=boot();clean.d.start();clean.d.log("image","timeout");clean.d.stop();
 clean.d.clear();assert(!map.size);assert.doesNotMatch(clean.d.report(),/请求超时/);
 pass("停止并清空已保存记录与内存记录");
 assert.match(await clean.d.checkLocal(),/设置读写 正常 · 书架数据库 可读/);assert(!map.size);
 clean.ctx.localStorage.setItem=()=>{throw Error(secret)};clean.ctx.JMBooks.checkStorage=async()=>{throw Error(secret)};
 assert.match(await clean.d.checkLocal(),/设置读写 失败 · 书架数据库 未通过/);
 clean.d.start();clean.d.log("storage","storage");clean.d.stop();assert.match(clean.d.report(),/存储不可用/);assert(!map.size);safe(clean.d.report());
 pass("存储不可用时可在内存中生成报告，自检不依赖网络");
 assert(app.includes('JMDoctor?.exception("ui",e)')&&app.includes('JMDoctor.open()'));
 assert(read('jm-shelf.js').includes('JMDoctor?.log("back","edge")'));
 pass("应用错误页入口与右侧手势已接入诊断");
})().catch(e=>{console.error(e);process.exitCode=1});
