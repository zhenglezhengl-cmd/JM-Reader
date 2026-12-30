// Exercise the unmodified updater from the previous APK using a captured or simulated release.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const previous=fs.readFileSync(process.argv[2],'utf8');
const repo='zhenglezhengl-cmd/JM-Reader';
const version=process.argv[4]||'2.2.3';
const name='JMComic-'+version+'.apk';
const href='https://github.com/'+repo+'/releases/download/v'+version+'/'+name;
const example={draft:false,prerelease:false,tag_name:'v'+version,assets:[{name,state:'uploaded',size:5655521,browser_download_url:href}]};
const latest=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):example;
const tick=()=>new Promise(r=>setImmediate(r));
async function verify(manual){
 const store=new Map(),tasks=[],requests=[];
 if(manual)store.set('jm.update.checked',String(Date.now()));
 const ctx={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},navigator:{onLine:true},
   AbortController,URL,setTimeout:(f,ms)=>{if(ms===1000)tasks.push(f);return ms},clearTimeout(){},
   fetch:async(u,opts)=>{requests.push(u);assert.equal(opts.credentials,'omit');return {ok:true,json:async()=>latest}}};
 ctx.window=ctx;vm.runInNewContext(previous,ctx);
 const R={createElement:(type,props,...children)=>({type,props,children}),useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:f=>f()};
 const view=()=>ctx.JMPlus.Tools({R});
 const flat=n=>!n?[]:Array.isArray(n)?n.flatMap(flat):[n,...(n.children?flat(n.children):[])];
 ctx.JMPlus.useServices(R,{hostReady:true,setting:{}},()=>{});tasks.shift()();await tick();
 if(manual){
   assert.equal(requests.length,0);const btn=flat(view()).find(n=>n.type==='button'&&n.children.includes('检查更新'));assert.ok(btn);await btn.props.onClick();
 }
 await tick();assert.deepEqual(requests,['https://api.github.com/repos/'+repo+'/releases/latest']);
 const link=flat(view()).find(n=>n.type==='a'&&n.props.href===href);
 assert.ok(link);assert.equal(store.get('jm.update.new'),version);
 console.log('PASS',manual?'旧版手动检查可忽略六小时缓存':'旧版自动检查识别正式版',version);
}
(async()=>{await verify(false);await verify(true)})().catch(e=>{console.error(e);process.exitCode=1})
