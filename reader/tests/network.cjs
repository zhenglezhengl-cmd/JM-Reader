'use strict';
// Offline transport contract tests. Everything runs with a virtual clock and a fake fetch.
// Production Webpack modules, real path store and backup loader. Inject only fixture decoding.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2];
const read=p=>fs.readFileSync(path.join(base,p),'utf8');
const alpha='a.example.org',beta='b.example.org',gamma='c.example.org',delta='d.example.org';
const directory={Server:[alpha,beta,gamma,delta],jm3_Server:[alpha,beta,gamma,delta].map((x,i)=>[x,'线路'+(i+1)])};
const settings={code:200,data:{img_host:'https://images.example.org'}};
const ok={code:200,data:{list:[1,2]}};
const tick=()=>new Promise(r=>setImmediate(r));
function simulate({raw=false,hosts=directory}={}){
  const records=[],timer=new Map(),events={},storage=new Map(),behaviour={};
  let now=0,seq=0;
  const setTimeout=(fn,ms=0)=>{timer.set(++seq,{time:now+ms,fn});return seq};
  const clearTimeout=id=>timer.delete(id);
  const step=async()=>{
    await tick();
    const first=[...timer].sort((a,b)=>a[1].time-b[1].time)[0];
    if(!first)return false;
    timer.delete(first[0]);now=first[1].time;first[1].fn();await tick();return true;
  };
  async function untilIdle(){
    await tick();
    for(let i=0;i<300;i++){if(!await step())return}
    throw Error('unbounded timer loop');
  }
  async function wait(p){
    let done=false,result,err;
    Promise.resolve(p).then(r=>{done=true;result=r},e=>{done=true;err=e});
    for(let i=0;i<300;i++){
      await tick();
      if(done){if(err)throw err;return result}
      if(!await step())break;
    }
    throw Error('unsettled request');
  }
  const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
  const emit=name=>events[name]?.forEach(fn=>fn());
  function fetch(url,opts={}){
    const u=new URL(url),kind=u.pathname.endsWith('.txt')?'config':opts.method==='POST'?'post':opts.credentials==='omit'?'probe':'read';
    const item={kind,host:u.hostname,href:url,opts,start:now,stopped:false};records.push(item);
    const plan=behaviour[kind]?.(item,records)||{};
    const response={
      ok:(plan.status??200)>=200&&(plan.status??200)<300,status:plan.status??200,
      url,headers:{get:k=>k==='Retry-After'?plan.retryAfter:null},body:{cancel:()=>Promise.resolve()},
      clone(){return this},arrayBuffer:async()=>new ArrayBuffer(512),text:async()=>JSON.stringify(hosts),
      json:async()=>{if(plan.blockBody)return new Promise(()=>{});if(plan.html)throw SyntaxError('html');return plan.body??(kind==='probe'?settings:ok)}
    };
    return new Promise((yes,no)=>{
      const t=plan.hang?null:setTimeout(()=>plan.reject?no(Error('unreachable')):yes(response),plan.ms??12);
      opts.signal?.addEventListener('abort',()=>{item.stopped=true;if(!plan.ignore){clearTimeout(t);no(Error('cancelled'))}},{once:true});
    });
  }
  class TestDate extends Date{static now(){return 1798070000000+now}}
  const context=vm.createContext({fetch,setTimeout,clearTimeout,Date:TestDate,performance:{now:()=>now},localStorage,
    location:{pathname:'/member',origin:'http://localhost'},navigator:{onLine:true,connection:{addEventListener:(k,f)=>(events[k]??=[]).push(f)}},
    addEventListener:(k,f)=>(events[k]??=[]).push(f),removeEventListener:(k,f)=>{events[k]=(events[k]||[]).filter(x=>x!==f)},
    URL,URLSearchParams,AbortController,FormData,atob,btoa,TextEncoder,TextDecoder,
    console:{warn(){},error(){},log(){}},crypto:require('node:crypto').webcrypto});
  context.window=context.self=context;
  const run=s=>vm.runInContext(s,context,{timeout:2500});
  run(read('jm-shelf.js'));
  let main=read('static/js/main.e24b45fb.js');const end=main.indexOf(',(()=>{"use strict";"function"!==typeof Object.hasOwn');
  main=main.slice(0,end)+';window.req=n})();';
  if(!raw){
    const a=main.indexOf('const w=async(e,t,n)=>{const r=await e.json()',main.indexOf('83450:(e,t,n)=>{'));
    const b=main.indexOf(',A=function(e,t){',a);assert.ok(a>0&&b>a);
    main=main.slice(0,a)+'const w=async(res,fn)=>fn(await res.json())'+main.slice(b);
  }
  run(main);
  const req=context.req;
  req.m[1352]=m=>m.exports={};req.m[52457]=m=>m.exports={};
  if(!raw)req.m[63751]=m=>m.exports={af:async txt=>JSON.parse(txt),i2:x=>x,b_:()=>''};
  const api=req(83450).Ay,paths=req(71361),store=req(79830).A,net=context.JMNet;
  let app={};
  const boot=async()=>{
    const p=paths.ke();
    net.connect(step=>{app=step(app)},()=>p);
    return wait(p)
  };
  const subset=k=>records.filter(x=>x.kind===k);
  function request(key='API_FAVORITE_LIST',onOk=()=>{},onError=()=>{},query={page:2}){
    return api.fetchGet(paths.G6(key),query,onOk,onError);
  }
  return {boot,records,behaviour,request,subset,context,net,paths,store,api,storage,emit,step,wait,untilIdle,now:()=>now,app:()=>app,timers:()=>timer.size,
    start:()=>net.start({store,paths:req(91142).A,directoryURL:'https://config.example.org/list.txt',parse:JSON.parse,backup:async()=>hosts,
      probeHeaders:()=>({}),decode:async(res,fn)=>fn(await res.json())})};
}
let count=0;
async function test(title,fn){
  try{await fn();count++;console.log('PASS',title)}
  catch(e){console.error('FAIL',title,String(e.message).slice(0,175),e.stack.split('\n').slice(-4).join('\n'));process.exitCode=1}
}
async function suite(){
  await test('离线启动不做无效请求，联网后只启动一次',async()=>{
    const h=simulate();h.context.navigator.onLine=false;await h.boot();
    assert.equal(h.records.length,0);assert.match(h.net.snapshot().phase,/断开/);
    h.context.navigator.onLine=true;h.emit('online');h.emit('online');await h.untilIdle();
    assert.equal(h.subset('config').length,1);assert.equal(h.net.snapshot().ready,true);
  });
  await test('切网时丢弃迟到的旧线路目录，不阻塞新网络',async()=>{
    const h=simulate();h.behaviour.config=()=>({ms:2200,ignore:true});
    const init=h.boot();await tick();h.emit("offline");h.emit("online");h.behaviour.config=()=>({ms:15});
    await init;await h.untilIdle();assert(h.subset("config")[0].stopped);
    assert.equal(h.subset('config').length,2);assert(h.subset("config")[1].start<600);
    assert.equal(h.net.snapshot().ready,true);
  });
  await test('切网防抖期间手动选线后不被排队中的自动测速覆盖',async()=>{
    const h=simulate();await h.boot();h.emit("online");
    assert(h.net.manual(delta));await h.untilIdle();assert.equal(h.net.snapshot().active,delta);
  });
  await test('断网后旧接口即使成功也不能回填，恢复后可以继续读取',async()=>{
    const h=simulate();await h.boot();h.behaviour.read=()=>({ms:950,ignore:true});let called=0;
    const job=h.request(undefined,()=>called++).catch(e=>e);await tick();h.emit("offline");h.emit("online");
    await h.wait(job);await h.untilIdle();assert.equal(called,0);
    await h.wait(h.request(undefined,()=>called++));assert.equal(called,1);
  });
  await test('账号变化时不把上一账号的书架结果返回给当前页面',async()=>{
    const h=simulate();await h.boot();h.storage.set('jwttoken','"first"');let hits=0;
    h.behaviour.read=()=>{h.storage.set('jwttoken','"next"');return {ms:45}};
    await assert.rejects(h.wait(h.request(undefined,()=>hits++)));assert.equal(hits,0);
    assert.equal(h.subset("read").length,1);assert.equal(h.net.snapshot().lines[0].failed,false);
  });
  await test('网络等待时间过长时不提前下载，恢复后按链路状态调整',async()=>{
    const h=simulate();const n=h.context.navigator.connection;
    n.type="wifi";n.rtt=1700;assert.equal(h.context.JMBooks.preloads(),0);
    n.rtt=550;assert.equal(h.context.JMBooks.preloads(),1);
    n.rtt=40;assert.equal(h.context.JMBooks.preloads(),2);
    h.context.navigator.onLine=false;assert.equal(h.context.JMBooks.preloads(),0);
  });
  await test('暂停章节请求会取消底层读取，不切线、不降权、不重复请求',async()=>{
    for(const phase of ['pending','body']){
      const h=simulate();await h.boot();
      h.behaviour.read=()=>phase==='pending'?{hang:true,ignore:true}:{blockBody:true};
      const ac=new AbortController(),before=h.net.snapshot(),at=h.now();
      let calls=0;
      const req=h.api.fetchGet(h.paths.G6('API_COMIC_READ'),{id:13},()=>calls++,()=>{},0,{signal:ac.signal});
      const outcome=req.then(()=>null,e=>e);
      await tick();if(phase==='body')await h.step();
      ac.abort();await h.untilIdle();
      assert.equal((await outcome)?.message,'cancelled');
      assert.equal(calls,0);assert.equal(h.subset('read').length,1);
      assert.equal(h.subset('read')[0].stopped,true);assert(h.now()-at<100);
      assert.equal(h.net.snapshot().active,before.active);
      assert.equal(h.net.snapshot().phase,before.phase);
      assert.deepEqual(h.net.snapshot().lines,before.lines);
    }
  });
  await test('冷启动降权近期失败、抖动大的历史线路，不向陌生域名发请求',async()=>{
    const h=simulate(),when=1798070000000;
    h.storage.set('jm.route.last.v2',JSON.stringify({host:alpha,when}));
    h.storage.set('jm.net.quality.1',JSON.stringify([{host:alpha,ms:40,rate:.2,jitter:850,when},{host:beta,ms:23,rate:1,jitter:4,when},
      {host:gamma,ms:14,rate:1,jitter:200,when},{host:'bad.example.org',ms:1,rate:1,jitter:1,when}]));
    await h.boot();assert.equal(h.subset('probe')[0].host,beta);assert.equal(h.net.snapshot().active,beta);
    assert.equal(h.records.some(x=>x.host==='bad.example.org'),false);
    assert.equal(h.net.snapshot().lines[1].rate,100);
  });
  await test('历史质量过期或数据损坏时回到原线路，手动选择可用',async()=>{
    for(const saved of ['bad',JSON.stringify([{host:gamma,ms:3,rate:1,jitter:1,when:1}])]){
      const h=simulate();h.storage.set('jm.net.quality.1',saved);await h.boot();assert.equal(h.net.snapshot().active,alpha);assert.ok(h.net.manual(gamma));
    }
  });
  await test('纯爱真实搜索模块从 content 返回列表，失败切线后仍按爱心排序',async()=>{
    const h=simulate();await h.boot();
    h.behaviour.read=({host})=>host===alpha?{status:503}:{body:{code:200,data:{content:[{id:23,name:'清晨'}],total:1}}};
    const p=h.context.JMPlus,R={useState:v=>[v,x=>{if(x?.list)R.result=x}],useRef:v=>({current:v}),useEffect:f=>f(),createElement:()=>null,useMemo:f=>f()};
    p.Love({R,api:{client:h.api,path:h.paths.G6}});await h.untilIdle();
    assert.equal(R.result.list[0].id,23);assert.equal(h.subset('read').length,2);
    for(const r of h.subset('read'))assert.equal(new URL(r.href).searchParams.get('o'),'tf')
  });
  function services(h){
    const ctx=h.context,net=h.net;
    const src=read('jm-shelf.js').split('// JMComic. Keep diagnostic')[1];
    vm.runInContext(src.slice(src.indexOf('(()=>{')).replace('Object.assign(plus,{','Object.assign(plus,{release,check,summary,testImages,state:()=>({imageText,download:offer?.url||"",updateText}),'),ctx);
    const p=ctx.JMPlus,images=[];
    const cfg={hostReady:true,host:net.snapshot().active,imgSource:'1',app_img_shunt:'1',lang:'TW',setting:{img_host:'https://slow.example.org',app_shunts:[{key:0},{key:1},{key:2},{key:3},{key:2}]}};
    let saved=cfg;
    ctx.Image=class {
      set src(url){
        images.push(url);this.naturalWidth=8;
        ctx.setTimeout(()=>this.onload?.(),url.includes('slow')?320:30)
      }
    };
    h.behaviour.probe=x=>{
      const key=new URL(x.href).searchParams.get('app_img_shunt');
      return {body:{code:200,data:{img_host:key==='2'?'https://fast.example.org':'http://127.0.0.1'}}}
    };
    p.useServices({useEffect:f=>{const off=f();off?.()}},cfg,f=>saved=f(saved));
    return {p,images,current:()=>saved.app_img_shunt};
  }
  await test('独立图片测速只测普通分流，选择最快图片源，不变更 API 和登录态',async()=>{
    const h=simulate();await h.boot();const x=services(h);
    h.storage.set('jwttoken','"private"');await h.wait(x.p.testImages(true));
    assert.equal(x.current(),'2');assert.equal(x.p.readerKey([{key:1},{key:2}],'1'),'2');
    assert.equal(h.net.snapshot().active,alpha);assert.equal(x.images.length,2);
    assert.ok(x.images.every(u=>u.startsWith('https://')&&u.includes('/media/users/nopic-Male.gif')));
    for(const r of h.subset('probe')){
      assert.equal(r.opts.credentials,'omit');assert.ok(!r.opts.headers.Authorization&&!r.opts.headers.Cookie);
      assert.notEqual(new URL(r.href).searchParams.get('app_img_shunt'),'0');
    }
  });
  await test('手选图片线路后取消在途测速并保留手动选择',async()=>{
    const h=simulate();await h.boot();const x=services(h);const first=x.p.testImages();
    x.p.manualImage();await h.wait(first);await h.wait(x.p.testImages());
    assert.equal(x.current(),'1');assert.equal(x.p.readerKey([{key:1},{key:2}],'2'),'2')
  });
  await test('图片测速挂起时按时结束，不阻塞接口请求或切换',async()=>{
    const h=simulate();await h.boot();const x=services(h);h.context.Image=class {};
    const start=h.now();await h.wait(x.p.testImages());assert.ok(h.now()-start<=6800);
    assert.equal(x.current(),'1');assert.match(x.p.state().imageText,/保留/);await h.wait(h.request());
  });
  const versionData=(v='10')=>{
    const name='JMComic-'+v+'.apk';
    return {tag_name:'v'+v,draft:false,prerelease:false,assets:[{name,state:'uploaded',size:5300000,
      browser_download_url:'https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v'+v+'/'+name}]}
  };
  await test('GitHub 正式版按数字比较，拒绝草稿、测试版、降级和异站附件',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);
    assert.equal(p.release(versionData('9')),null);assert.equal(p.release(versionData('8')),null);assert.equal(p.release(versionData('7')),null);assert.equal(p.release(versionData('6')),null);assert.equal(p.release(versionData('5')),null);assert.equal(p.release(versionData('4')),null);assert.equal(p.release(versionData('3')),null);assert.equal(p.release(versionData('2')),null);assert.equal(p.release(versionData('1')),null);assert.throws(()=>p.release(versionData('2.2.2')));assert.throws(()=>p.release(versionData('01')));
    assert.equal(p.release(versionData('10')).version,'10');
    for(const flag of ['draft','prerelease'])assert.throws(()=>p.release({...versionData(),[flag]:true}));
    const data=versionData();data.assets[0].browser_download_url='https://bad.example.org/';assert.throws(()=>p.release(data));
    const corrupt=versionData('1');corrupt.assets=[];assert.throws(()=>p.release(corrupt));
    assert.throws(()=>p.release({...versionData(),tag_name:['v2']}));
    for(const size of [0,-1,12.5,'5300000',true]){
      const invalid=versionData();invalid.assets[0].size=size;assert.throws(()=>p.release(invalid));
    }
    assert.throws(()=>p.release(versionData('2-beta')));
  });
  await test('自动更新查询合并且限频，手动检查不受限，下载只指向本仓库',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);
    h.behaviour.probe=()=>({body:versionData('1')});
    const q=p.check();assert.equal(p.check(),q);await h.wait(q);assert.equal(p.check(),undefined);
    const r=h.records.at(-1);assert.equal(r.href,'https://api.github.com/repos/zhenglezhengl-cmd/JM-Reader/releases/latest');
    assert.equal(r.opts.credentials,'omit');h.behaviour.probe=()=>({body:versionData()});
    await h.wait(p.check(true));assert.equal(p.state().download,versionData().assets[0].browser_download_url)
  });
  await test('更新超时或 403 时显示原因且不改变当前线路',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);
    h.behaviour.probe=()=>({hang:true});await h.wait(p.check(true));assert.match(p.state().updateText,/超时/);
    h.behaviour.probe=()=>({status:403});await h.wait(p.check(true));assert.match(p.state().updateText,/受限/);
    assert.equal(h.net.snapshot().active,alpha);assert.equal(p.state().download,'');
  });
  await test('403 时从公开静态清单取更新，不带凭据，不要求重新登录',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);
    h.behaviour.probe=({host})=>host==='api.github.com'?{status:403}:{body:versionData()};
    const before=h.records.length;await h.wait(p.check(true));
    const req=h.records.slice(before);assert.deepEqual(req.map(x=>x.host),['api.github.com','raw.githubusercontent.com']);
    for(const r of req){assert.equal(r.opts.credentials,'omit');assert.ok(!r.opts.headers);assert.equal(r.opts.redirect,'error')}
    assert.equal(p.state().download,versionData().assets[0].browser_download_url);assert.doesNotMatch(p.summary(),/登录失效/);
    await h.wait(p.check(true));assert.equal(h.records.at(-1).host,'raw.githubusercontent.com');
    assert.equal(h.records.length,before+3);
  });
  await test('接口超时、静态文件损坏时从备用 CDN 恢复，链接仍指向 GitHub',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);const start=h.now();
    h.behaviour.probe=({host})=>host==='api.github.com'?{hang:true}:host==='raw.githubusercontent.com'?{html:true}:{body:versionData()};
    await h.wait(p.check(true));assert.equal(h.records.at(-1).host,'cdn.jsdelivr.net');
    assert.equal(p.state().download,versionData().assets[0].browser_download_url);assert.ok(h.now()-start<4800);
  });
  await test('更新源全部失败时保留上次的已验证链接，不接受外部下载地址',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);
    h.behaviour.probe=()=>({body:versionData()});await h.wait(p.check(true));
    const fake=versionData('3');fake.assets[0].browser_download_url='https://bad.example.org/1.apk';
    h.behaviour.probe=()=>({body:fake});await h.wait(p.check(true));
    assert.equal(p.state().download,versionData().assets[0].browser_download_url);assert.match(p.state().updateText,/保留/);
  });
  const updateRequests=h=>h.records.filter(r=>['api.github.com','raw.githubusercontent.com','cdn.jsdelivr.net'].includes(r.host));
  async function advance(h,ms){h.context.setTimeout(()=>{},ms);await h.untilIdle()}
  await test('限流后备用清单滞后，不撤掉或降级已确认的新版；主源恢复后以正式发布为准',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);
    const high=versionData('10');
    h.behaviour.probe=()=>({body:high});await h.wait(p.check(true));
    for(const version of ['1','9']){
      h.behaviour.probe=({host})=>host==='api.github.com'?{status:429,retryAfter:'120'}:{body:versionData(version)};
      await h.wait(p.check(true));assert.equal(p.state().download,high.assets[0].browser_download_url);
      assert.match(p.state().updateText,/10/);assert.match(p.state().updateText,/保留/);
      assert.equal(h.storage.get('jm.update.new'),'10');
    }
    assert.equal(updateRequests(h).filter(r=>r.host==='api.github.com').length,2);
    await advance(h,301000);
    h.behaviour.probe=()=>({body:versionData('1')});await h.wait(p.check());
    assert.equal(p.state().download,'');assert.equal(h.storage.get('jm.update.new'),'');
    assert.match(p.state().updateText,/最新正式版/);
  });
  await test('备用源未发现新版不沿用六小时缓存，回到前台能查到刚发布的版本',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);
    h.storage.set('jm.update.checked',String(h.context.Date.now()));
    h.behaviour.probe=({host})=>host==='api.github.com'?{status:403}:{body:versionData('1')};
    await h.wait(p.check(true));assert.equal(p.state().download,'');
    assert.match(p.state().updateText,/备用清单/);
    await advance(h,1000);assert.equal(p.check(),undefined);
    h.behaviour.probe=()=>({body:versionData()});await advance(h,300000);await h.wait(p.check());
    assert.equal(updateRequests(h).length,3);
    assert.equal(p.state().download,versionData().assets[0].browser_download_url);
  });
  await test('限流期内备用清单可以升级，冷启动不从本地缓存拼接下载链接',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);
    h.storage.set('jm.update.new','999.0.0');h.storage.set('jm.update.retryAfter',String(h.context.Date.now()+900000));
    h.behaviour.probe=()=>({body:versionData('1')});await h.wait(p.check());assert.equal(p.state().download,'');
    await advance(h,301000);
    h.behaviour.probe=({host})=>host==='raw.githubusercontent.com'?{status:503}:{body:versionData()};
    await h.wait(p.check());assert.equal(p.state().download,versionData().assets[0].browser_download_url);
    assert.deepEqual(updateRequests(h).map(r=>r.host),['raw.githubusercontent.com','raw.githubusercontent.com','cdn.jsdelivr.net']);
  });
  function listenForUpdates(p){
    let cleanup;
    p.useServices({useEffect:f=>{cleanup=f()}},{hostReady:false},()=>{});
    return cleanup;
  }
  await test('离线点击检查更新不发请求，联网后自动补查一次并绕过旧的无更新缓存',async()=>{
    const h=simulate();await h.boot();const {p}=services(h),cleanup=listenForUpdates(p);
    h.behaviour.probe=()=>({body:versionData('1')});await h.wait(p.check(true));
    h.context.navigator.onLine=false;h.emit('offline');await h.wait(p.check(true));
    assert.equal(updateRequests(h).length,1);assert.match(p.state().updateText,/恢复后/);
    h.behaviour.probe=()=>({body:versionData()});
    h.context.navigator.onLine=true;h.emit('online');h.emit('online');await h.untilIdle();
    assert.equal(updateRequests(h).length,2);assert.equal(p.state().download,versionData().assets[0].browser_download_url);
    cleanup();assert.equal(h.timers(),0);
  });
  await test('更新查询途中断网和瞬间重连，旧请求迟到的限流响应不能覆盖新结果',async()=>{
    const h=simulate();await h.boot();const {p}=services(h),cleanup=listenForUpdates(p);
    h.behaviour.probe=()=>({status:429,ignore:true,ms:800,retryAfter:'600'});
    const started=p.check(true);await tick();
    const first=updateRequests(h)[0];assert(first);
    h.context.navigator.onLine=false;h.emit('offline');
    h.behaviour.probe=()=>({body:versionData()});
    h.context.navigator.onLine=true;h.emit('online');await h.wait(started);await h.untilIdle();
    assert.equal(first.stopped,true);assert.equal(updateRequests(h).length,2);
    assert.equal(p.state().download,versionData().assets[0].browser_download_url);
    assert(!h.storage.get('jm.update.retryAfter'));cleanup();assert.equal(h.timers(),0);
  });
  await test('图片测速不要求跨域读取授权，首张不存在时改测第二张',async()=>{
    const h=simulate();await h.boot();const {p,current}=services(h);const paths=[];
    h.context.Image=class{
      set src(url){
        assert.equal(this.crossOrigin,undefined);assert.equal(this.referrerPolicy,'no-referrer');
        paths.push(new URL(url).pathname);
        this.naturalWidth=16;h.context.setTimeout(()=>url.includes('Female')?this.onload?.():this.onerror?.(),35)
      }
    };
    await h.wait(p.testImages(true));assert.equal(paths.length,4);assert.equal(paths.filter(x=>x.includes('Female')).length,2);
    assert.match(p.state().imageText,/35 ms/);assert.equal(current(),'1');assert.equal(h.timers(),0)
  });
  await test('图片线路支持省略协议与路径前缀，相同地址只发一份测速请求',async()=>{
    const h=simulate();await h.boot();const x=services(h);
    h.behaviour.probe=({href})=>({body:{code:200,data:{img_host:href.includes('shunt=2')?'//fast.example.org/cache/':'fast.example.org/cache'}}});
    await h.wait(x.p.testImages(true));assert.equal(x.images.length,2);
    assert.equal(new URL(x.images[1]).pathname,'/cache/media/users/nopic-Male.gif');
    assert.equal(x.current(),'2');
  });
  await test('没有测速文件时只展示已加载图片耗时，不用它切换线路',async()=>{
    const h=simulate();await h.boot();const x=services(h);
    const url='https://slow.example.org/media/users/private.jpg';
    h.context.document={images:[{complete:true,naturalWidth:8,currentSrc:url}]};
    h.context.performance.getEntriesByType=()=>[{name:url,startTime:1,duration:225,initiatorType:'img'}];
    h.context.Image=class{set src(v){h.context.setTimeout(()=>this.onerror?.(),12)}};
    await h.wait(x.p.testImages(true));assert.match(x.p.state().imageText,/225 ms/);assert.equal(x.current(),'1');
    assert.doesNotMatch(x.p.summary(),/private|example.org/);
  });
  await test('常规线路全部失败时验证原配置中的备用线路，不按名称盲选',async()=>{
    const h=simulate({hosts:{Server:[alpha,beta],jm3_Server:[[beta,'線路5']]}});
    h.behaviour.probe=({host})=>host===alpha?{status:503}:{ms:50};
    await h.boot();assert.equal(h.net.snapshot().active,beta);assert.equal(h.subset('probe').length,2)
  });
  await test('直连优选合并实时与内置列表，过滤重复主机，并复测第一名',async()=>{
    const h=simulate({hosts:{Server:[alpha,beta,beta],jm3_Server:[[beta,'线路5']]}});
    await h.boot();const before=h.records.length;
    h.behaviour.probe=({host})=>({ms:host===beta?30:350});
    assert.equal(await h.wait(h.net.direct()),beta);
    const probes=h.records.slice(before).filter(r=>r.kind==='probe');
    assert.equal(probes.filter(r=>r.host===beta).length,2);
    assert.ok(probes.every(r=>r.opts.credentials==='omit'&&!r.opts.headers.Authorization&&!r.opts.headers.Cookie));
    assert.match(h.net.snapshot().direct,/已复测/);
  });
  await test('当前网络首选不稳定时复测次选，全部失败保留原配置',async()=>{
    const h=simulate();await h.boot();let n=0;
    h.behaviour.probe=({host})=>host===gamma?(++n===1?{ms:10}:{status:503}):host===delta?{ms:80}:{ms:700};
    assert.equal(await h.wait(h.net.direct()),delta);assert.equal(h.net.snapshot().active,delta);
    h.behaviour.probe=()=>({status:503});await h.wait(h.net.direct());
    assert.equal(h.net.snapshot().active,delta);assert.match(h.net.snapshot().direct,/未测到/);
  });
  await test('直连优选期间掉线，废弃迟到结果，不影响手动重试',async()=>{
    const h=simulate();await h.boot();h.behaviour.probe=()=>({ms:75,ignore:true});
    const p=h.net.direct();await h.step();h.emit('offline');await h.wait(p);await h.untilIdle();
    assert.equal(h.net.snapshot().direct,'');assert.equal(h.net.snapshot().busy,false);
    h.emit('online');await h.untilIdle();assert.equal(h.net.snapshot().ready,true)
  });
  await test('诊断只记录白名单字段，不泄露链接、令牌、书目和请求体',async()=>{
    const h=simulate();await h.boot();const {p}=services(h);
    for(const err of ['HTTP 503','HTTP 401','HTTP 429','timeout','render','书目格式异常','offline','https://private.example.org?token=secret 书名'])
      p.report('api',Error(err));
    const out=p.summary();assert.doesNotMatch(out,/example|token|secret|书名|https:/);
    for(const word of ['过于频繁','服务器','显示异常','超时','受限','格式异常','断开'])assert.ok(out.includes(word));
  });
  await test('打包版 React 错误边界只替换单张卡片并提供重试',async()=>{
    const h=simulate(),R=h.context.req(9950),p=h.context.JMPlus;
    const one=p.guard(R,1,()=>{throw Error('bad title')},1,'card'),two=p.guard(R,2,()=>42,2,'card');
    const bad=new one.type(one.props),ok=new two.type(two.props);
    assert.throws(()=>bad.render().type(bad.render().props));bad.state=one.type.getDerivedStateFromError();bad.componentDidCatch();
    assert.equal(bad.render().type,'button');assert.equal(ok.render().type(ok.render().props),42);
    bad.setState=v=>bad.state=v;bad.render().props.onClick();assert.equal(bad.state.broken,false)
  });

  await test('原版内置配置可离线加载，线路解析结果有效',async()=>{
    const h=simulate({raw:true});h.behaviour.config=()=>({reject:true});h.behaviour.probe=()=>({status:503});
    await h.boot();assert.equal(h.store.hostServer.length,4);assert.equal(h.net.snapshot().ready,false);assert.equal(h.subset('probe').length,4);
  });
  await test('冷启动选首个有效响应并取消慢连接',async()=>{
    const h=simulate();h.behaviour.probe=({host})=>({ms:host===alpha?1400:86});
    await h.boot();assert.equal(h.store.apiUrl,'https://'+beta+'/');assert.equal(h.app().host,h.store.apiUrl);
    assert.equal(h.subset('probe')[0].stopped,true);assert.equal(h.subset('probe').length,2);assert.equal(h.now(),98);
    assert.equal(h.net.snapshot().lines[1].ms,86);assert.equal(h.timers(),0);
  });
  await test('不向测速请求写入身份信息',async()=>{
    const h=simulate();h.storage.set('jwttoken','"fixture"');h.storage.set('memberInfo','{"s":"fixture"}');await h.boot();
    for(const {opts} of h.records){assert.equal(opts.credentials,'omit');assert(!opts.headers?.Authorization&&!opts.headers?.Cookie)}
  });
  await test('历史优选只作为候选提示并重新验证',async()=>{
    const h=simulate();h.storage.set('jm.route.last.v2',JSON.stringify({host:gamma,when:1798070000000}));
    await h.boot();assert.equal(h.net.snapshot().active,gamma);assert.equal(h.subset('probe').length,1);
  });
  await test('恶意或过期缓存不能注入新主机',async()=>{
    const h=simulate();h.storage.set('apiUrl','https://bad.example.org/');h.storage.set('jm.route.last.v2',JSON.stringify({host:delta,when:0}));
    assert.equal(h.store.apiUrl,'');await h.boot();assert.equal(h.net.snapshot().active,alpha);
    assert.equal(h.net.manual('bad.example.org'),false);
  });
  await test('仅接受配置中的合法主机名并去重',async()=>{
    const h=simulate({hosts:{Server:['localhost','127.0.0.1','bad/path.net','u@bad.net','https://bad.net','a.local','a.lan','a.net:81',beta,beta.toUpperCase()],jm3_Server:[[alpha,'额外']]}});await h.boot();
    assert.equal(h.store.hostServer.length,1);assert.equal(h.net.snapshot().active,beta);
  });
  await test('先返回的错误页面或空设置不算连通',async()=>{
    const h=simulate();h.behaviour.probe=({host})=>host===alpha?{html:true}:host===beta?{body:{code:200,data:{}}}:host===gamma?{status:500}:{ms:69};
    await h.boot();assert.equal(h.net.snapshot().active,delta);
  });
  await test('两条线路同时卡住时分批启动备用线路',async()=>{
    const h=simulate();h.behaviour.probe=({host})=>host===gamma?{ms:34}:{hang:true};
    await h.boot();assert.equal(h.now(),226);assert.equal(h.net.snapshot().active,gamma);assert.equal(h.timers(),0);
  });
  await test('目录请求无响应后使用原包配置',async()=>{
    const h=simulate();h.behaviour.config=()=>({hang:true,ignore:true});await h.wait(h.start());
    assert.equal(h.now(),2312);assert.ok(h.subset('config')[0].stopped);assert.equal(h.storage.get('fetchHost'),'backup');
  });
  await test('全部线路不可用时退出等待并支持恢复网络',async()=>{
    const h=simulate();h.behaviour.probe=()=>({hang:true,ignore:true});await h.boot();
    assert.equal(h.net.snapshot().busy,false);assert.equal(h.net.snapshot().ready,false);assert(h.now()<4300);
    h.behaviour.probe=()=>({ms:90});h.emit('online');h.emit('change');await h.untilIdle();
    assert.equal(h.net.snapshot().ready,true);assert.equal(h.subset('config').length,2);
  });
  await test('手动切换不拼接当前页面路径，保留会话',async()=>{
    const h=simulate();h.storage.set('jwttoken','"example"');await h.boot();
    assert.equal(h.net.manual(delta),true);assert.equal(h.app().host,'https://'+delta+'/');assert.equal(h.storage.get('jwttoken'),'"example"');
  });
  await test('全量复测按响应时间重新选择',async()=>{
    const h=simulate();await h.boot();h.behaviour.probe=({host})=>({ms:host===gamma?43:400});
    await h.wait(h.net.retest());assert.equal(h.net.snapshot().active,gamma);assert.equal(h.timers(),0);
  });
  await test('503 后切换备用，保留原查询参数且只回调一次',async()=>{
    const h=simulate();await h.boot();let ok=0,err=0;
    h.behaviour.read=({host})=>host===alpha?{status:503}:{ms:45};
    await h.wait(h.request(undefined,()=>ok++,()=>err++,{page:3,folder_id:'18',search:'春 天'}));
    const reads=h.subset('read');assert.equal(reads.length,2);assert.notEqual(reads[0].host,reads[1].host);
    assert.equal(new URL(reads[0].href).search,new URL(reads[1].href).search);
    assert.equal(h.net.snapshot().active,reads[1].host);assert.equal(ok,1);assert.equal(err,0);assert.equal(h.timers(),0);
  });
  await test('正文卡住时取消读取并切换',async()=>{
    const h=simulate();await h.boot();h.behaviour.read=({host})=>host===alpha?{blockBody:true}:{ms:75};
    const before=h.now();await h.wait(h.request());assert.equal(h.now()-before,4287);assert.ok(h.subset('read')[0].stopped);
  });
  await test('并发故障共用一次备用线路选择',async()=>{
    const h=simulate();await h.boot();const prior=h.subset('probe').length;
    h.behaviour.read=({host})=>host===alpha?{reject:true}:{};h.behaviour.probe=()=>({ms:85});
    await h.wait(Promise.all([h.request(),h.request('API_COMIC_SEARCH'),h.request('API_BLOGS_LIST')]));
    assert.equal(h.subset('probe').length-prior,2);assert.equal(h.subset('read').length,6);
  });
  await test('两次读取均失败时不再循环，回调一次',async()=>{
    const h=simulate();await h.boot();let failures=0;h.behaviour.read=()=>({status:502});
    await assert.rejects(h.wait(h.request(undefined,undefined,()=>failures++)));assert.equal(failures,1);assert.equal(h.subset('read').length,2);assert.equal(h.timers(),0);
  });
  await test('服务端限流、权限或明确拒绝不切线',async()=>{
    const h=simulate();await h.boot();for(const status of [400,403,404,429,503]){
      h.behaviour.read=()=>({status,retryAfter:status===503?'60':null});await assert.rejects(h.wait(h.request()));
    }
    assert.equal(h.subset('read').length,5);assert.equal(h.net.snapshot().active,alpha);
  });
  await test('401 与业务错误保持原有回调，不触发换线',async()=>{
    const h=simulate();await h.boot();let seen=[];
    for(const status of [401,200]){h.behaviour.read=()=>({status,body:{code:401}});await h.wait(h.request(undefined,x=>seen.push(x.code)))}
    assert.deepEqual(seen,[401,401]);assert.equal(h.subset('read').length,2);
  });
  await test('带副作用的 GET 不重试',async()=>{
    const h=simulate();await h.boot();h.behaviour.read=()=>({reject:true});
    for(const key of ['API_ICHIBAN_DRAW','API_AD_FREE_PAY','API_USEREDIT','API_BAITU_CREATE_TOKEN'])await assert.rejects(h.wait(h.request(key)));
    assert.equal(h.subset('read').length,4);
  });
  await test('表单及 JSON 写入失败不重放',async()=>{
    const h=simulate();await h.boot();let errors=0;
    for(const op of ['fetchPost','fetchPostJson']){
      h.behaviour.post=()=>({status:502});await assert.rejects(h.wait(h.api[op](h.paths.G6('API_FAVORITE_LIST'),{},()=>{},()=>errors++)));
    }
    assert.equal(h.subset('post').length,2);assert.equal(errors,2);
  });
  await test('写入超时也不重放',async()=>{
    const h=simulate();await h.boot();h.behaviour.post=()=>({hang:true,ignore:true});
    await assert.rejects(h.wait(h.api.fetchPost(h.paths.G6('API_MEMBER_LOGIN'),{},()=>{},()=>{})),/timeout/);
    assert.equal(h.subset('post').length,1);assert.ok(h.subset('post')[0].stopped);
  });
  await test('读取过程中登出，不把旧会话重发到备用线路',async()=>{
    const h=simulate();await h.boot();h.storage.set('jwttoken','"abc"');h.behaviour.read=()=>{h.storage.delete('jwttoken');return {reject:true}};
    await assert.rejects(h.wait(h.request()));assert.equal(h.subset('read').length,1);
  });
  await test('用户回调抛错不会发起第二次网络访问',async()=>{
    const h=simulate();await h.boot();
    await assert.rejects(h.wait(h.request(undefined,()=>{throw Error('UI fault')})));assert.equal(h.subset('read').length,1);
  });
  await test('当前线路详细测速排除错误响应并有超时上限',async()=>{
    const h=simulate();await h.boot();const check=h.context.req(38030).Gk;
    h.behaviour.probe=()=>({status:503});assert.equal((await h.wait(check(alpha,'线路1'))).latency,null);
    h.behaviour.probe=()=>({hang:true});const t=h.now();assert.equal((await h.wait(check(alpha,'线路1'))).latency,null);
    assert.equal(h.now()-t,6500);
  });
  await test('持续高延迟触发后台比较，单次慢响应不切线',async()=>{
    const h=simulate();await h.boot();const n=h.subset('probe').length;
    h.behaviour.read=()=>({ms:1850});h.behaviour.probe=({host})=>({ms:host===gamma?65:600});
    await h.wait(h.request());assert.equal(h.subset('probe').length,n);
    await h.wait(h.request());await h.untilIdle();assert.equal(h.net.snapshot().active,gamma);
    const count=h.subset('probe').length;
    await h.wait(h.request());await h.wait(h.request());await h.untilIdle();assert.equal(h.subset('probe').length,count);
  });
  await test('手动选线短期内不因速度波动立即切回',async()=>{
    const h=simulate();await h.boot();h.net.manual(beta);h.behaviour.read=()=>({ms:1900});
    await h.wait(h.request());await h.wait(h.request());await h.untilIdle();assert.equal(h.net.snapshot().active,beta);
  });
  await test('旧请求迟到时不覆盖手工选择',async()=>{
    const h=simulate();await h.boot();h.behaviour.read=()=>({ms:260});
    const job=h.request();await tick();h.net.manual(delta);await h.wait(job);assert.equal(h.net.snapshot().active,delta);
  });
  await test('真实读取遇到无效响应后可恢复',async()=>{
    const h=simulate();await h.boot();h.behaviour.read=({host})=>host===alpha?{body:{code:200,data:""}}:{};
    let result;await h.wait(h.request(undefined,x=>result=x));assert.equal(result.data.list[0],1);assert.equal(h.subset('read').length,2);
  });
  await test('单线路读取只有一次且不会无限等待',async()=>{
    const h=simulate({hosts:{Server:[alpha]}});await h.boot();h.behaviour.read=()=>({hang:true});const t=h.now();
    await assert.rejects(h.wait(h.request()));assert.equal(h.now()-t,15000);assert.equal(h.subset('read').length,1);
  });
  await test('非线路域名不参与跨线路重试',async()=>{
    const h=simulate();await h.boot();h.behaviour.read=()=>({reject:true});
    await assert.rejects(h.wait(h.api.fetchGet('https://outside.example.org/favorite',{},()=>{},()=>{})));assert.equal(h.subset('read').length,1);
  });
  await test('首页和测速页入口与选线组件可协同工作',async()=>{
    const h=simulate();await h.boot();const net=h.net;
    const R={createElement:(type,props,...children)=>({type,props,children}),useState:f=>[typeof f==='function'?f():f,()=>{}],
      useRef:value=>({current:value}),useEffect:fn=>fn()};
    let advance=0;
    const env=h.context,req=env.req;
    const home=read('static/js/5169.f3744612.chunk.js').replace('s.d(t,{default:()=>ge});var i=s(46639)','s.d(t,{default:()=>ge,lines:()=>X});var i=s(46639)');
    vm.runInContext(home,env,{timeout:2500});
    req.m[9950]=m=>m.exports=R;
    req.m[44414]=m=>m.exports={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
    const target={};
    const fake=id=>id===9950?R:id===44414?req(id):new Proxy({},{get:()=>()=>({})});
    fake.d=req.d;fake.r=req.r;fake.n=req.n;
    req.m[15169]({},target,fake);
    const node=target.lines({config:h.app(),adFreeStatus:true,onNext:n=>advance+=n});
    const panel=node.props.children[1];assert.equal(panel.type,net.Panel);assert.equal(panel.props.R,R);
    net.Panel(panel.props);assert.equal(advance,2);
    const member=net.Panel({R,compact:true,advance:()=>advance++});assert.equal(advance,2);assert.equal(member.type,'section');
    const list=member.children[2].children[0];assert.equal(list.length,4);
    assert.ok(list[0].children[1].children[0].endsWith('ms'));
    list[2].props.onClick();assert.equal(h.net.snapshot().active,gamma);
  });
  await test('首页网络失败结束加载，手动重试后恢复书目',async()=>{
    const h=simulate();await h.boot();const req=h.context.req,store=req(26242).U1({reducer:{main:req(63514).Ay}});
    const state=()=>store.getState().main;
    h.behaviour.read=()=>({status:503});
    await h.wait(store.dispatch(req(12964).Ys()));assert.equal(state().isLoading,false);assert.equal(state().jmMainError,true);
    h.behaviour.read=()=>({body:{code:200,data:[{id:'7'}]}});
    await h.wait(store.dispatch(req(12964).Ys()));assert.equal(state().jmMainError,false);assert.equal(state().mainList[0].id,'7');
  });
  await test('无效首页数据不留在加载中',async()=>{
    const h=simulate();await h.boot();const req=h.context.req,store=req(26242).U1({reducer:{main:req(63514).Ay}});
    h.behaviour.read=()=>({body:{code:200,data:null}});
    await h.wait(store.dispatch(req(12964).Ys()));assert.equal(store.getState().main.jmMainError,true);assert.equal(store.getState().main.isLoading,false);
  });
  await test('最新页失败后恢复同一页',async()=>{
    const h=simulate();await h.boot();const req=h.context.req,store=req(26242).U1({reducer:{main:req(63514).Ay}});
    h.behaviour.read=()=>({reject:true});await h.wait(store.dispatch(req(12964).or(3)));
    const s=store.getState().main;assert.equal(s.isLastLoading,false);assert.equal(s.jmLatestError,true);
    h.behaviour.read=()=>({body:{code:200,data:{list:[{id:123}]}}});await h.wait(store.dispatch(req(12964).or(3)));
    assert.equal(store.getState().main.latestList.list[0].id,123);assert.equal(store.getState().main.jmLatestError,false);
  });
  await test('切网后不能沿用刚才的测速保留已无响应的旧线路',async()=>{
    const h=simulate();await h.boot();assert.equal(h.net.snapshot().active,alpha);
    h.behaviour.probe=({host})=>host===alpha?{hang:true}:{ms:80};
    h.emit('offline');h.emit('online');await h.untilIdle();
    assert.equal(h.net.snapshot().active,beta);
    assert.equal(h.net.snapshot().lines[0].ms,null);
  });
  await test('断网后重连重测刚才失败的线路',async()=>{
    const h=simulate();await h.boot();
    h.behaviour.probe=({host})=>host===beta?{reject:true}:{ms:55};
    await h.wait(h.net.retest());
    h.behaviour.probe=({host})=>host===beta?{ms:8}:{hang:true};
    h.emit('online');await h.untilIdle();assert.equal(h.net.snapshot().active,beta);
  });
  await test('收到 401 后响应体超时也不重发',async()=>{
    const h=simulate();await h.boot();h.behaviour.read=()=>({status:401,blockBody:true});
    await assert.rejects(h.wait(h.request()));assert.equal(h.subset('read').length,1);
    assert.equal(h.net.snapshot().lines[0].failed,false);
  });
  await test('已断网时不因先前排队的重测重新标记已连接',async()=>{
    const h=simulate();await h.boot();h.behaviour.probe=()=>({ms:800});
    h.emit('online');await h.step();h.emit('offline');await h.untilIdle();
    assert.match(h.net.snapshot().phase,/断开/);
  });
  await test('切网后手动选择未测通线路不显示历史成功延迟',async()=>{
    const h=simulate();await h.boot();await h.wait(h.net.retest());
    h.emit('offline');h.behaviour.probe=({host})=>host===alpha?{ms:60}:{hang:true};
    h.emit('online');await h.untilIdle();h.net.manual(beta);
    assert.match(h.net.snapshot().phase,/等待连接/);
  });
  await test('断网恢复后全部线路失效时明确告知重试',async()=>{
    const h=simulate();await h.boot();h.behaviour.probe=()=>({status:502});
    h.emit('offline');h.emit('online');await h.untilIdle();
    assert.match(h.net.snapshot().phase,/未检测到可用线路/);
    h.behaviour.probe=()=>({ms:35});await h.wait(h.net.retest());assert.equal(h.net.snapshot().phase,'已连接');
  });
  await test('入口渲染不需要广告数据，纯爱栏可用真实搜索请求翻页',async()=>{
    const h=simulate();await h.boot();const ctx=h.context,req=ctx.req;
    const source=read('static/js/5169.f3744612.chunk.js').replace('s.d(t,{default:()=>ge});var i=s(46639)','s.d(t,{default:()=>ge,menu:()=>P,confirm:()=>Q,lines:()=>X});var i=s(46639)');
    vm.runInContext(source,ctx);const data=new Map([['state','true']]);ctx.sessionStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
    let search='',effects=[],step=0,store=[],index=0;
    const set=(v)=>{const i=index++;if(!(i in store))store[i]=typeof v==='function'?v():v;return [store[i],a=>store[i]=typeof a==='function'?a(store[i]):a]};
    const R={createElement:(type,props,...children)=>({type,props:{...props,children}}),useState:set,useCallback:f=>f,
      useRef:v=>({current:v}),useEffect:fn=>effects.push(fn),useMemo:fn=>fn()};
    const state={main:{mainList:[],latestList:{}},blogs:{homeBlogsList:{}},hotUpdate:{},member:{favoriteList:{}}};
    const mods={9950:R,44414:{Fragment:'fragment',jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})},
      83450:{Ay:h.api},71361:h.paths,81941:{G:fn=>fn(state),j:()=>()=>{}},27375:{N_:'link',zy:()=>({pathname:'/',search})},
      59963:{H:()=>({config:{...h.app(),setting:{},memberInfo:{}}})},67818:{Bd:()=>({t:s=>s})},
      63751:simulate({raw:true}).context.req(63751),43372:{Wx:()=>({inView:false})},74760:{q:()=>({})},25733:{hL:()=>0,Zt:()=>0,Sn:()=> 'blog',Ot:[]}};
    const fake=id=>mods[id]||new Proxy({},{get:()=>()=>({})});
    fake.d=req.d;fake.r=req.r;fake.n=req.n;
    const v={};req.m[15169]({},v,fake);
    const walk=x=>!x?[]:Array.isArray(x)?x.flatMap(walk):[x,...(x.props?.children?walk(x.props.children):[])];
    const render=()=>{index=0;effects=[];return walk(v.default())};
    render();effects[2]();const normal=render();
    const menu=normal.find(x=>x.type===v.menu);assert.ok(menu);
    const shortcuts=v.menu(menu.props);
    await test('首页只渲染六个分类，不插入阅读工具或深色实底容器',()=>{
      assert.equal(shortcuts.type,'nav');assert.equal(shortcuts.props['aria-label'],'首页分类');
      assert.equal(walk(shortcuts).some(x=>x.type===ctx.JMPlus.Settings),false);
      assert.equal(walk(shortcuts).some(x=>/bg-(nbk|black|bbk|white)/.test(x.props?.className)),false);
      assert.equal(normal.some(x=>x.type===ctx.JMPlus.Settings),false);
      assert.equal(normal[0].props.className,'jm-home');
    });
    const links=walk(shortcuts).filter(x=>x.type==='link');assert.equal(links.length,6);
    const group={id:'26',type:'promote',title:'更新',content:[{id:1,name:'清晨'},{id:2,name:'NTR'},{id:3,name:'AI 生成'}]};
    const home=()=>{
      const tree=render(),section=tree.find(x=>x.props?.listName==='mainList');
      assert.ok(section);assert.ok(tree.some(x=>x.props?.listName==='latestList'));
      const child=section.type(section.props);assert.ok(child);
      return JSON.parse(JSON.stringify(section.props.list));
    };
    await test('连接后首页从空列表切换为非空书目并渲染分组',()=>{
      state.main.mainList=[group];
      assert.deepEqual(home(),[{...group,content:[group.content[0]]}]);
      assert.equal(group.content.length,3);
    });
    await test('首页全部被屏蔽时保留最新列表，刷新后恢复',()=>{
      state.main.mainList=[{...group,content:group.content.slice(1)}];
      assert.deepEqual(home(),[]);
      state.main.mainList=[group];assert.equal(home().length,1);
    });
    await test('首页跳过缺损分组、空条目并保留博客和书库顺序',()=>{
      state.main.mainList=[null,{...group,content:null},{...group,id:'27',content:[null,...group.content]},{type:'library',id:'lib',content:[]}];
      state.blogs.homeBlogsList={list:[{id:23,title:'日记'}]};
      assert.deepEqual(home().map(r=>r.id),['27','blogs','lib']);
    });
    state.blogs.homeBlogsList={};state.main.mainList=[];
    assert.equal(links[5].props.to,'/?jm=love');search=links[5].props.to.slice(1);
    const loves=render().filter(x=>x.type===ctx.JMPlus.Love);assert.equal(loves.length,1);
    h.behaviour.read=()=>({body:{code:200,data:{list:[{name:'冬日',id:'34'}],total:81}}});
    const node=loves[0];effects=[];node.type(node.props);effects.at(-1)();await h.untilIdle();
    const url=new URL(h.subset('read').at(-1).href);
    assert.equal(url.pathname,'/search');assert.equal(url.searchParams.get('o'),'tf');
    assert.equal(url.searchParams.get('search_type'),'tag');assert.equal(url.searchParams.get('search_query'),'純愛');
    await test('从首页作者路由进入实际搜索，不继承普通搜索的排序与类型',async()=>{
      const author='A+B & #晨雨';search='?jm=author&name='+encodeURIComponent(author);
      const node=render().find(x=>x.type===ctx.JMPlus.Love);
      assert.equal(node.props.author,author);assert.equal(node.props.Link,'link');
      effects=[];node.type(node.props);effects.at(-1)();await h.untilIdle();
      const params=new URL(h.subset('read').at(-1).href).searchParams;
      assert.equal(params.get('search_type'),'author');assert.equal(params.get('search_query'),author);assert.ok(!params.get('o'));
      assert.equal(data.get('fromPage'),'/'+search);
    });
    const gate=v.confirm({config:{},onNext:n=>step+=n});assert.equal(step,0);
    const press=walk(gate).find(x=>x.type==='button').props.onClick;press();press();assert.equal(step,2);
    let moved=0;const line=v.lines({config:h.app(),adFreeStatus:false,onNext:n=>moved+=n});
    line.props.children[1].props.advance();assert.equal(moved,2)
  });
  await test('原应用请求模块发送日常签到，拒绝自动补签或重复提交',async()=>{
    const h=simulate();await h.boot();const p=h.context.JMPlus;
    h.storage.set('jwttoken','"sample"');h.storage.set('memberInfo','{"uid":"23","s":"fake"}');
    h.behaviour.read=()=>({body:{code:200,data:{daily_id:999,record:[[{signed:false,date:new Date().getDate()}],[{signed:false,date:1+(new Date().getDate()%28)}]]}}});
    h.behaviour.post=()=>({body:{code:200,data:{status:"ok"}}});
    p.useAuto({useEffect:f=>f()},{memberInfo:{uid:23},logined:true,hostReady:true},h.api,h.paths.G6);
    assert.equal(h.subset('post').length,0);assert.ok(p.Settings);
    const R={useEffect:f=>f(),useState:n=>[n,()=>{}],createElement:(type,props,...children)=>({type,props,children})};
    const view=p.Settings({R});view.children[1].children[0].props.onClick();await h.untilIdle();
    assert.equal(h.subset('post').length,1);const post=h.subset('post')[0];
    assert.equal(new URL(post.href).pathname,'/daily_chk');assert.deepEqual(Object.fromEntries(post.opts.body),{user_id:'23',daily_id:'999'});
    h.emit('online');await h.untilIdle();assert.equal(h.subset('post').length,1);
  });
  console.log('Network passed',count);
}
suite().catch(e=>{console.error(String(e));process.exitCode=1});
