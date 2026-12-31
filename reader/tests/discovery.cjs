'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {instance}=require('./harness.cjs');
const read=n=>fs.readFileSync(path.join(process.argv[2],n),'utf8');
const bundle=read('jm-shelf.js');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
let pass=0;
async function test(label,f){
  try{await f();console.log('PASS',label);pass++}
  catch(e){console.error('FAIL',label,String(e.stack).slice(-500));process.exitCode=1}
}
function fixture(shared=new Map()){
 const callbacks=new Map(),events=new Map(),requests=[],storage=shared;
 const listen=(k,f)=>{if(!events.has(k))events.set(k,new Set());events.get(k).add(f)};
 const off=(k,f)=>events.get(k)?.delete(f);
 const emit=k=>events.get(k)?.forEach(f=>f({type:k}));
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))};
 const ctx={localStorage,addEventListener:listen,removeEventListener:off,navigator:{onLine:true},document:{hidden:false,addEventListener:listen,removeEventListener:off}};
 ctx.window=ctx;
 vm.runInNewContext(bundle.replace('window.JMPlus={','window.JMPlus={edit,contains,authorPath,search,runDaily,configure,dayRecord,toggle,'),ctx);
 const plus=ctx.JMPlus;
 const R={createElement:(type,props,...children)=>({type,props,children}),useState:f=>[typeof f==='function'?f():f,()=>{}],
   useRef:v=>({current:v}),useEffect:fn=>{const off=fn();if(off)callbacks.set(fn,off)},useMemo:fn=>fn()};
 const cleanup=()=>{callbacks.forEach(f=>f());callbacks.clear()};
 const today=new Date().getDate();
 const config={signed:false,post:{status:'ok'},list:[{id:8,likes:32},{id:4,likes:27}],total:90};
 const request=method=>async(url,args,ok)=>{
   const key=url.split('/').pop();requests.push({method,key,args:{...args}});
   if(config.wait)await config.wait;
   if(method==='POST'&&config.timeout)throw Error('timeout');
   const data=key==='API_DAILY'?config.info||{daily_id:23,record:[[{date:today,signed:config.signed}]]}:
    key==='API_DAILY_CHECK'?config.post:{list:config.list,total:config.total};
   ok({code:config.code||200,data})
 };
 const api={path:k=>'https://example.org/'+k,client:{fetchGet:request('GET'),fetchPost:request('POST')}};
 const login=(id='7')=>{
   cleanup();storage.set('memberInfo',JSON.stringify({uid:id}));storage.set('jwttoken','"example-'+id+'"');
   plus.useAuto(R,{logined:true,hostReady:true,memberInfo:{uid:id}},api.client,api.path);
 };
 return {plus,R,storage,requests,config,api,ctx,login,emit,cleanup,posts:()=>requests.filter(x=>x.method==='POST'),
  async start(){login();assert.equal(plus.configure('7',true),true);await tick()}};
}
// Use the same position hook as the packaged reader. Drive delayed rendering without a real network.
function ordinary(vertical=false,swiper={activeIndex:0,slideTo(n){this.activeIndex=n}}){
 const {ctx,R,cleanup,emit}=fixture(),books=ctx.JMBooks,frames=new Set(),timers=new Set();
 const bind=uid=>books.bind({logined:true,memberInfo:{uid}});
 bind(8);
 const key=books.pageKey(12,13),slider={current:{swiper}};
 books.savePos(key,2,.45);
 let watch,top=-120,writes=0,blocked=false;
 const save=ctx.localStorage.setItem;
 ctx.localStorage.setItem=(k,v)=>{if(blocked)throw Error('quota');if(k==="jm.pos."+key)writes++;save(k,v)};
 const page={dataset:{jmIndex:'2',jmChapter:'13',jmReady:'0'},
   querySelector:()=>({naturalWidth:page.dataset.jmReady==='1'?480:0}),
   getBoundingClientRect:()=>({top,height:600,bottom:top+600})};
 ctx.document.querySelectorAll=()=>[page];
 ctx.document.querySelector=s=>s.includes('data-jm-index="'+page.dataset.jmIndex+'"')&&
   (!s.includes('data-jm-chapter')||s.includes('data-jm-chapter="'+page.dataset.jmChapter+'"'))?page:null;
 Object.assign(ctx,{innerHeight:800,scrollBy:(x,y)=>{top-=y},
   requestAnimationFrame:fn=>{frames.add(fn);return fn},cancelAnimationFrame:fn=>frames.delete(fn),
   setInterval:fn=>{watch=fn;return 1},clearInterval:()=>{watch=null},
   setTimeout:fn=>{timers.add(fn);return fn},clearTimeout:fn=>timers.delete(fn)});
 books.usePosition(R,12,13,{id:13},[1,2,3,4],vertical,{current:{scrollToIndex(){}}},slider,1,()=>{});
 return {books,page,slider,bind,cleanup,emit,block:v=>{blocked=v},watch:()=>watch?.(),
   flush(){
     for(let n=0;n<110&&frames.size;n++)for(const fn of [...frames]){frames.delete(fn);fn()}
     for(const fn of [...timers]){timers.delete(fn);fn()}
   },get top(){return top},get writes(){return writes},pos:()=>JSON.parse(JSON.stringify(books.readPos(key)))};
}
(async()=>{
 await test('普通阅读器未挂载或尚未翻到目标页时退出，保留原进度',()=>{
   for(const swiper of [null,{activeIndex:0,slideTo(){}}]){
     const h=ordinary(false,swiper);
     Object.assign(h.page.dataset,{jmIndex:'0',jmReady:'1'});
     h.flush();h.watch();h.emit('pagehide');h.cleanup();
     assert.deepEqual(h.pos(),{p:2,f:.45});assert.equal(h.writes,0);
   }
 });
 await test('横向续读保留同页的纵向位置，坏图不写入，成功换页后可重试保存',()=>{
   const h=ordinary();h.page.dataset.jmReady='1';h.flush();h.watch();
   assert.equal(h.slider.current.swiper.activeIndex,2);
   assert.deepEqual(h.pos(),{p:2,f:.45});
   h.slider.current.swiper.activeIndex=3;
   Object.assign(h.page.dataset,{jmIndex:'3',jmReady:'0'});
   h.watch();h.emit('pagehide');assert.deepEqual(h.pos(),{p:2,f:.45});
   h.page.dataset.jmReady='1';h.block(true);h.watch();assert.equal(h.writes,0);
   h.block(false);h.watch();h.watch();h.cleanup();
   assert.deepEqual(h.pos(),{p:3,f:0});assert.equal(h.writes,1);
 });
 await test('纵向续读等待慢图，超时后图片显示成功仍能恢复页内位置',()=>{
   const h=ordinary(true);h.flush();h.emit('pagehide');
   assert.deepEqual(h.pos(),{p:2,f:.45});assert.equal(h.top,-120);
   h.page.dataset.jmReady='1';h.books.pageReady(13,2);h.flush();assert.equal(h.top,-270);
   h.cleanup();assert.deepEqual(h.pos(),{p:2,f:.45});
 });
 await test('慢图返回前用滑块或音量键跳页，不会被拉回原处',()=>{
   const h=ordinary(true);h.flush();h.books.positionInput();
   h.page.dataset.jmReady='1';h.books.pageReady(13,2);h.flush();
   assert.equal(h.top,-120);
   h.page.dataset.jmIndex='3';h.emit('scroll');h.flush();h.cleanup();
   assert.deepEqual(h.pos(),{p:3,f:.2});
 });
 await test('纵向翻页时跳过占位图、其他章节和异常页码，显示有效页后继续保存',()=>{
   const h=ordinary(true);h.emit('touchmove');h.emit('wheel');
   for(const [jmChapter,jmIndex,jmReady] of [['13','1','0'],['14','0','1'],['13','4','1'],['13','','1']]){
     Object.assign(h.page.dataset,{jmChapter,jmIndex,jmReady});
     h.emit('scroll');h.flush();h.emit('pagehide');assert.deepEqual(h.pos(),{p:2,f:.45});
   }
   h.page.dataset.jmIndex='1';h.books.pageReady(13,1);h.flush();
   assert.deepEqual(h.pos(),{p:1,f:.2});h.cleanup();
 });
 await test('切换账号或销毁翻页控件后，旧阅读页不再写入',()=>{
   for(const change of [h=>h.bind(9),h=>{h.slider.current.swiper.destroyed=true},h=>{h.slider.current=null}]){
     const h=ordinary();h.flush();h.slider.current.swiper.activeIndex=3;
     Object.assign(h.page.dataset,{jmIndex:'3',jmReady:'1'});
     change(h);h.watch();h.emit('pagehide');h.cleanup();
     assert.deepEqual(h.pos(),{p:2,f:.45});assert.equal(h.writes,0);
   }
 });
 await test('普通阅读器在图片绘制完成后标记当前章节和页码',()=>{
   const s=read('static/js/2914.f2beecca.chunk.js');
   for(const pattern of ['"data-jm-chapter":s','"data-jm-ready":p','window.JMBooks.pageReady(s,e.index)',
     'onRenderStateChange:Ue},t.image)','window.JMBooks.positionInput()'])assert.ok(s.includes(pattern),pattern);
 });
 await test('原包定义的爱心最多排序与纯爱标签查询一致',async()=>{
   assert.match(read('static/js/'+fs.readdirSync(path.join(process.argv[2],'static/js')).find(x=>x.startsWith('5255.'))),/cat_sort.mostHearts"\),key:"tf"/);
   const h=fixture(),v=await h.plus.search(h.api,1);
   assert.deepEqual(h.requests[0],{method:'GET',key:'API_COMIC_SEARCH',args:{search_type:'tag',search_query:'純愛',o:'tf',page:1}});
   assert.equal(v.more,true);assert.equal(v.list[0].id,8);
 });
 await test('使用原版搜索接口的 content 字段，兼容旧 list，保留服务端爱心顺序',async()=>{
   const main=read('static/js/main.e24b45fb.js');
   assert.match(main,/GET_SEARCH_LIST:\(e,t\)=>\{const\{searchList:n,isLoadMore:o\}=e,\{content:a,/);
   const h=fixture();
   h.api.client.fetchGet=async(url,args,ok)=>ok({code:200,data:{content:[{id:'19'},{id:4}],total:'81'}});
   const result=await h.plus.search(h.api,1);
   assert.equal(result.list.map(x=>x.id).join(','),'19,4');assert.equal(result.more,true);
   h.api.client.fetchGet=async(url,args,ok)=>ok({code:200,data:{content:[],total:0}});
   assert.equal((await h.plus.search(h.api,1)).list.length,0)
 });
 await test('纯爱榜翻页保持排序，页内去重且丢弃无效编号',async()=>{
   const h=fixture();h.config.list=[{id:6},{id:'6'},null,{id:2},{id:'x'}];
   const v=await h.plus.search(h.api,2);assert.equal(v.more,false);assert.equal(h.requests[0].args.o,'tf');assert.deepEqual(v.list.map(b=>b.id),[6,2]);
 });
 await test("作者与纯爱榜处理不同每页条数以及末页标志",async()=>{
   const h=fixture(),payload={content:[{id:1}],total:33,per_page:16};
   h.api.client.fetchGet=async(u,a,ok)=>ok({code:200,data:payload});
   assert((await h.plus.search(h.api,2,"名字")).more);assert(!(await h.plus.search(h.api,3)).more);
   payload.total_pages=2;assert(!(await h.plus.search(h.api,2)).more);
   payload.has_more="1";assert((await h.plus.search(h.api,2)).more);
   payload.has_more=false;assert(!(await h.plus.search(h.api,1)).more);
 });
 await test("存储拒绝写入时筛选开关与实际显示保持一致",async()=>{
   const h=fixture();h.ctx.localStorage.setItem=()=>{throw Error("quota")};
   assert(h.plus.hidden({name:"NTR"}));assert.equal(h.plus.toggle("ntr"),false);assert(h.plus.hidden({name:"NTR"}));
 });
 await test('纯爱榜区分空结果、损坏响应和业务失败',async()=>{
   const h=fixture();h.config.list=[];assert.equal((await h.plus.search(h.api,1)).more,false);
   h.config.list=null;await assert.rejects(h.plus.search(h.api,1));h.config.code=401;await assert.rejects(h.plus.search(h.api,1));
 });
 await test('简繁体和全角标题、标签对象识别',()=>{
   const {hidden}=fixture().plus;
   for(const v of ['ＮＴＲ','n.t.r','牛頭人','寝取','綠帽','AI繪圖','ＡＩ生成','AI漫画','AI生成','人工智能','NovelAI'])assert.ok(hidden({tags:[{name:v}]}),v);
   assert.ok(hidden({is_ai:1}));assert.ok(hidden({category:{title:'AI'}}));
 });
 await test('防止误屏蔽普通英文单词和否定标签',()=>{
   const {hidden}=fixture().plus;
   for(const name of ['RAIN','train','control','纯爱','非NTR','無牛頭人','非AI绘制','无NTR'])assert.ok(!hidden({name}),name);
 });
 await test('两种屏蔽独立控制，重启保留，原始列表保持完整',()=>{
   const h=fixture(),all=Object.freeze([{name:'NTR'},{name:'AI'},{name:'清晨'}]);
   assert.equal(h.plus.visible(all).length,1);h.plus.toggle('ai');assert.equal(fixture(h.storage).plus.visible(all).length,2);
   h.plus.toggle('ntr');assert.equal(h.plus.visible(all).length,3);
 });
 await test('首页隐藏空分组，小说和资讯不参与漫画筛选',()=>{
   const p=fixture().plus,b={name:'AI'};assert.equal(p.useSections({useState:()=>[0],useMemo:f=>f(),useEffect:()=>{}},[{type:'promote',content:[b]},{type:'novels',content:[b]},{type:'blogs',content:[b]}]).length,2);
 });
 await test('详情标签只作用于相同作品，不额外请求接口',()=>{
   const h=fixture();h.plus.remember('8',{id:7,tags:['NTR']});assert.ok(!h.plus.hidden({id:8}));
   h.plus.remember('8',{id:8,tags:['NTR']});assert.ok(h.plus.hidden({id:8}));assert.equal(h.requests.length,0);
 });
 await test('屏蔽不删除收藏，批量操作只选择可见作品',async()=>{
   const h=instance('comic');h.net.list=[{id:4,name:'AI作画'},{id:5,name:'清晨'}];await h.wait();
   assert.equal(h.cards().list.length,1);h.click('批量管理');h.click('全选结果');assert.equal(h.cards().editFolder.aid,'5');
   h.click('取消');const settings=h.ctx.JMPlus.Settings,R=fixture().R;
   for(const props of [{compact:true},{},{compact:true,filters:true}])
     assert.equal(settings({R,...props}).children[0],false);
   const node=settings({R,filters:true});node.children[0].children[2].props.onClick();
   assert.equal(h.cards().list.length,2);assert.equal(h.calls.length,1);
 });
 await test('未登录或未授权不签到',async()=>{
   const h=fixture();assert.equal(h.plus.configure('7',true),false);h.login();h.emit('focus');await tick();assert.equal(h.requests.length,0);
 });
 await test('已签到只查询，不重复提交',async()=>{
   const h=fixture();h.config.signed=true;await h.start();h.emit('focus');await tick();assert.equal(h.requests.length,1);assert.equal(h.posts().length,0);
 });
 await test('仅提交本人日常签到，不携带补签日期或领奖参数',async()=>{
   const h=fixture();await h.start();assert.deepEqual(h.posts(),[{key:'API_DAILY_CHECK',method:'POST',args:{user_id:'7',daily_id:23}}]);
 });
 await test('并发回前台、网络恢复和组件重新挂载不会重复签到',async()=>{
   const h=fixture();h.login();h.plus.configure('7',true);h.emit('focus');h.emit('online');h.emit('pageshow');await tick();
   h.login();await tick();assert.equal(h.posts().length,1);
 });
 await test('切换账号后原请求不再提交，开关相互隔离',async()=>{
   const h=fixture();let resume;h.config.wait=new Promise(r=>resume=r);await h.start();h.login('9');resume();await tick();
   assert.equal(h.posts().length,0);assert.equal(h.requests.length,1);
 });
 await test('签到过程中关闭开关不会发起写入',async()=>{
   const h=fixture();let resume;h.config.wait=new Promise(r=>resume=r);await h.start();
   h.plus.configure('7',false);resume();await tick();assert.equal(h.posts().length,0);
 });
 await test('签到响应超时跨重启也不自动重发',async()=>{
   const h=fixture();h.config.timeout=true;await h.start();h.emit('focus');await tick();assert.equal(h.posts().length,1);
   const b=fixture(h.storage);b.login();await tick();assert.equal(b.posts().length,0);
 });
 await test('损坏日历或响应异常不签到',async()=>{
   for(const info of [{},{daily_id:7,record:[]},{record:[[{date:new Date().getDate(),signed:'unknown'}]],daily_id:2}]){
     const h=fixture();h.config.info=info;await h.start();assert.equal(h.posts().length,0);
   }
 });
 await test('离线不发送，联网后自动检查',async()=>{
   const h=fixture();h.ctx.navigator.onLine=false;await h.start();assert.equal(h.requests.length,0);
   h.ctx.navigator.onLine=true;h.emit('online');await tick();assert.equal(h.posts().length,1);
 });
 await test('存储失败不发送无法防重的签到',async()=>{
   const h=fixture();h.login();h.ctx.localStorage.setItem=()=>{throw Error('quota')};
   assert.equal(h.plus.configure('7',true),false);await tick();assert.equal(h.posts().length,0);
 });
 await test('服务端拒绝签到时不虚报已签到',async()=>{
   const h=fixture();h.config.post={status:'error',msg:'请求失败'};await h.start();
   assert.equal(JSON.parse(h.storage.get('jm.daily.last.7')).done,false);
 });
 await test('广告组件、首页轮播、推广条和赞助卡片已移除',()=>{
   for(const name of fs.readdirSync(path.join(process.argv[2],'static/js')).filter(x=>x.endsWith('.js'))){
     const s=read('static/js/'+name);
     assert.ok(!/\.jsx[s]?\)\([^,]+,\{adKey:|exchange_link_top|app_coffeicon|banner\.sponsor|member_v2\.sponsor_card_title|week\.gif|watchAds:!0|app_splash|main_banner_ads|exchange_link_setting|app_detail_between_author_and_related/.test(s),name)
   }
 });
 await test('阅读器滑块、横向虚拟页、纵向进度使用同一页码',()=>{
   const s=read('static/js/2914.f2beecca.chunk.js');
   for(const pattern of ['je=ne.length,','Math.min(e-1,ne.length-1)','g.slideTo(a)','virtualIndex:t,','Ae(Math.min(ne.length,e.startIndex+1))'])assert.ok(s.includes(pattern),pattern);
   assert.equal(s.match(/virtualIndex:/g).length,1)
 });
 await test('所有打包页面调用的 JMPlus、JMShelf 和 JMNet 接口在正式脚本中可用',()=>{
   const ctx={};ctx.window=ctx;vm.runInNewContext(bundle,ctx);
   const names=new Set();
   for(const file of fs.readdirSync(path.join(process.argv[2],'static/js')).filter(x=>x.endsWith('.js'))){
     for(const [expr,obj,key] of read('static/js/'+file).matchAll(/\bwindow\.(JMPlus|JMShelf|JMNet)\.([\w$]+)/g)){
       names.add(expr);assert.equal(typeof ctx[obj]?.[key],'function',expr);
     }
   }
   assert.ok(names.has('window.JMPlus.useSections')&&names.size>=20);
 });
 await test('关注按作者名去重，重启恢复，取消关注不更改黑名单',()=>{
   const h=fixture(),p=h.plus;
   assert.equal(p.edit('follow',' Ａ春  '),'');assert.equal(p.edit('follow','a春'),'已在名单中');
   assert.equal(p.edit('author','A春'),'');
   const q=fixture(h.storage).plus;assert.ok(q.contains('follow','a春'));q.edit('follow','a春',true);
   assert.ok(!fixture(h.storage).plus.contains('follow','a春'));
   assert.ok(q.hidden({author:'A春'}));assert.equal(h.requests.length,0);
 });
 await test('两个页面先后增删名单，旧页面不会抹去新关注或恢复已经移除的规则',()=>{
   const a=fixture(),p=a.plus;
   p.edit('author','甲');p.edit('follow','乙');
   const q=fixture(a.storage).plus;
   assert.equal(p.edit('author','甲',true),'');assert.equal(p.edit('follow','丙'),'');
   assert.equal(q.edit('follow','丁'),'');assert.equal(q.edit('title','清晨'),'');
   const saved=fixture(a.storage).plus;
   for(const name of ['乙','丙','丁'])assert.ok(saved.contains('follow',name),name);
   assert.ok(!saved.hidden({author:'甲'}));assert.ok(saved.hidden({name:'清晨'}));
   assert.equal(p.edit('follow','丁'),'已在名单中');
   assert.ok(p.hidden({name:'清晨'}));
 });
 await test('读取名单失败时拒绝写入，恢复读取后重试保留原有关注和屏蔽',()=>{
   const key='jm.lists.v1',raw=JSON.stringify({follow:['甲'],tag:['旅行']});
   const store=new Map([[key,raw]]),get=store.get.bind(store);
   store.get=k=>{if(k===key)throw Error('unavailable');return get(k)};
   const h=fixture(store),p=h.plus;
   assert.match(p.edit('follow','乙'),/保存失败/);assert.equal(get(key),raw);
   store.get=get;h.emit('pageshow');assert.ok(p.contains('follow','甲'));assert.ok(p.hidden({tag:'旅行'}));
   assert.equal(p.edit('follow','乙'),'');
   assert.deepEqual(JSON.parse(get(key)).follow,['甲','乙']);assert.equal(h.requests.length,0);
 });
 await test('名单损坏时保留原文与上次有效的屏蔽，重读后允许继续编辑',()=>{
   const h=fixture(),p=h.plus,key='jm.lists.v1';
   p.edit('id','88');
   const original=h.storage.get(key);
   for(const value of ['{"follow":', 'null', '[]', '"bad"', 'false']){
     h.storage.set(key,value);
     assert.match(p.edit('id','88',true),/保存失败/);assert.equal(h.storage.get(key),value);
     assert.ok(p.hidden({id:88}));
   }
   h.storage.set(key,original);assert.equal(p.edit('id','88',true),'');assert.ok(!p.hidden({id:88}));
 });
 await test('保护异常和超长的分类，不丢弃其他字段，正常分类仍可增删',()=>{
   const key='jm.lists.v1',data={tag:[null,'旅行'],author:'坏数据',title:Array.from({length:501},(_,i)=>'词'+i),extra:['保留']};
   const h=fixture(new Map([[key,JSON.stringify(data)]])),p=h.plus;
   assert.ok(p.hidden({tags:['旅行']}));
   for(const k of ['tag','author','title'])assert.match(p.edit(k,k==='title'?'词1':'甲',true),/保存失败/);
   assert.equal(p.edit('follow','乙'),'');
   assert.deepEqual(JSON.parse(h.storage.get(key)),{...data,follow:['乙']});
 });
 await test('恰好 500 条关注仍能移除，旧页面不能突破上限或丢掉最后一项',()=>{
   const h=fixture(),key='jm.lists.v1',follow=Array.from({length:500},(_,i)=>'作者'+i);
   const full=JSON.stringify({follow});h.storage.set(key,full);
   assert.match(h.plus.edit('follow','新人'),/已满/);assert.equal(h.storage.get(key),full);
   assert.equal(h.plus.edit('follow','作者2',true),'');assert.equal(h.plus.edit('follow','新人'),'');
   assert.deepEqual(JSON.parse(h.storage.get(key)).follow,[...follow.filter(x=>x!=='作者2'),'新人']);
 });
 await test('回到前台后跟随最新的屏蔽，清空后不复活旧名单，写入失败不修改界面',()=>{
   const h=fixture(),p=h.plus,key='jm.lists.v1';
   p.edit('follow','甲');
   h.storage.set(key,JSON.stringify({author:['乙']}));h.emit('visibilitychange');
   assert.ok(!p.contains('follow','甲'));assert.ok(p.hidden({author:'乙'}));
   h.storage.delete(key);h.emit('storage');assert.ok(!p.hidden({author:'乙'}));
   h.ctx.localStorage.setItem=()=>{throw Error('quota')};
   assert.match(p.edit('author','丙'),/保存失败/);assert.ok(!p.hidden({author:'丙'}));assert.ok(!h.storage.has(key));
 });
 await test('作者分隔、多作者和对象标签精确匹配，关键词支持符号，不把规则当正则',()=>{
   const h=fixture(),p=h.plus;
   for(const [kind,v] of [['author','小明'],['tag','#晨光'],['title','[星.*]'],['id','JM８８']])assert.equal(p.edit(kind,v),'');
   for(const v of [{author:['小明','阿灵']},{author:'小红、小明'},{authors:[{name:'小明'}]},{tags:[{title:'晨光'}]},{tag:'晨光,远行'},{title:'夏天[星.*]'},{id:88}])assert.ok(p.hidden(v),JSON.stringify(v));
   assert.ok(!p.hidden({id:188,name:'夏天星光',tag:'晨光微亮',author:'小明子'}));
   assert.ok(!p.hidden({author:'明'}));assert.ok(p.edit('tag',' # '));assert.ok(p.edit('id','abc'));assert.ok(p.edit('__proto__','x'));
   assert.ok(!p.hidden({name:'好天气'}));
 });
 await test('已读详情标签可事后屏蔽，删除规则后实时恢复，不请求详情',()=>{
   const h=fixture(),p=h.plus;p.remember(55,{id:'55',tags:['小雨'],author:['甲']});
   assert.ok(!p.hidden({id:55}));p.edit('tag','小雨');assert.ok(p.hidden({id:'55'}));p.edit('tag','小雨',true);
   assert.ok(!p.hidden({id:55}));p.edit('author','甲');assert.ok(p.hidden({id:55}));assert.equal(h.requests.length,0)
 });
 await test('本机存储失败不假装保存，损坏的条目不会误屏蔽所有作品',()=>{
   const h=fixture(new Map([['jm.lists.v1','{"title":["",null,{}],"author":"fault"}']]));
   h.ctx.localStorage.setItem=()=>{throw Error('quota')};
   assert.match(h.plus.edit('title','夏日'),/保存失败/);assert.ok(!h.plus.hidden({name:'夏日'}));
   assert.ok(h.plus.edit('follow','  '));assert.ok(h.plus.edit('title','x'.repeat(121)));
 });
 await test('作者页使用专门的作者搜索，保留特殊字符，翻页不改纯爱排序',async()=>{
   const h=fixture(),author='A+B & #晨雨/';
   const url=new URL(h.plus.authorPath(author),'https://example.org');
   assert.equal(url.searchParams.get('name'),author);
   await h.plus.search(h.api,2,author);await h.plus.search(h.api,1);
   assert.deepEqual(h.requests[0].args,{search_query:author,search_type:'author',o:'',page:2});
   assert.equal(h.requests[1].args.o,'tf');assert.equal(h.requests[1].args.search_type,'tag');
 });
 await test('黑名单只过滤作品，不误删同名首页分组、资讯与小说',()=>{
   const h=fixture();h.plus.edit('title','晨雨');
   const content=[{id:1,name:'晨雨'},{id:2,name:'日落'}],raw=[{title:'晨雨',content},{type:'novels',content},{type:'blogs',content}];
   const groups=h.plus.useSections(h.R,raw);
   assert.equal(groups[0].content.length,1);assert.equal(groups[0].content[0].id,2);assert.equal(groups[1].content.length,2);assert.equal(groups[2].content.length,2);
   assert.equal(raw[0].content.length,2);
 });
 await test('自定义黑名单过滤收藏且全选不包含隐藏条目，移除后恢复原收藏',async()=>{
   const h=instance('comic');h.net.list=[{id:4,name:'春日',author:'甲'},{id:5,name:'清晨',author:'乙'}];await h.wait();
   const R=fixture().R,book={id:4,author:['甲']};
   const change=()=>h.ctx.JMPlus.AuthorActions({R,book,Link:'a'}).children[1][0].children[2].props.onClick();
   change();assert.equal(h.cards().list.length,1);h.click('批量管理');h.click('全选结果');assert.equal(h.cards().editFolder.aid,'5');
   h.click('取消');change();assert.equal(h.cards().list.length,2);assert.equal(h.calls.length,1)
 });
 await test('两个页面先后修改筛选时合并改动，返回前台时同步设置',()=>{
   const a=fixture(),b=fixture(a.storage);
   assert(a.plus.toggle('ai'));assert(b.plus.toggle('ntr'));
   const c=fixture(a.storage);
   assert(!c.plus.hidden({name:'NTR'}));assert(!c.plus.hidden({is_ai:true}));
   a.emit('pageshow');assert(!a.plus.hidden({name:'NTR'}));
   assert(b.plus.toggle('ai'));a.emit('visibilitychange');assert(a.plus.hidden({is_ai:true}));
 });
 await test('收藏确认时重新读取其他页面刚开启的筛选，隐藏项不参与批量操作',()=>{
   const a=fixture();a.plus.toggle('ntr');
   const b=fixture(a.storage);b.plus.toggle('ntr');
   assert.equal(a.plus.visibleSelection([{id:1,name:'NTR'},{id:2,name:'春日'}]).length,1);
 });
 await test('损坏或暂时不可读的设置不被默认值覆盖',()=>{
   const h=fixture(),key='jm.discovery.v1';
   for(const value of ['{','[]','{"ai":"false"}']){
     h.storage.set(key,value);assert.equal(h.plus.toggle('ai'),false);assert.equal(h.storage.get(key),value);
   }
   h.ctx.localStorage.getItem=()=>{throw Error('busy')};assert.equal(h.plus.toggle('ntr'),false);
 });
 await test('签到查询返回前另一个页面已提交，不重复发送也不覆盖成功状态',async()=>{
   let resume;const slow=fixture();slow.config.wait=new Promise(r=>resume=r);
   await slow.start();const second=fixture(slow.storage);second.login();await tick();
   assert.equal(second.posts().length,1);
   resume();await tick();assert.equal(slow.posts().length,0);
   assert.equal(JSON.parse(slow.storage.get('jm.daily.last.7')).done,true);
 });
 await test('签到防重记录损坏时保留原文，不自动提交',async()=>{
   const h=fixture();h.storage.set('jm.daily.last.7','{');await h.start();
   assert.equal(h.posts().length,0);assert.equal(h.storage.get('jm.daily.last.7'),'{');
 });
 await test('同一图片节点切换地址后重新计算重试次数，旧定时器不干扰新图',()=>{
   const h=fixture(),pending=[];h.ctx.setTimeout=f=>pending.push(f);
   let url='first',seen=[];
   const img={isConnected:true,dataset:{},getAttribute:()=>url,set src(s){seen.push(s)}};
   h.ctx.JMBooks.retry(img,url);h.ctx.JMBooks.retry(img,url);
   url='second';h.ctx.JMBooks.retry(img,url);h.ctx.JMBooks.retry(img,url);h.ctx.JMBooks.retry(img,url);
   pending.forEach(f=>f());assert.deepEqual(seen,['second','second']);
 });
 console.log('Discovery passed',pass);
})().catch(e=>{console.error(e);process.exitCode=1});
