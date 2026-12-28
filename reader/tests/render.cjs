// Use the exact React, ReactDOM, grid and Love from the APK with a small in-memory DOM.
// This exercises component scheduling and error recovery. It does not test Android layout.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=x=>fs.readFileSync(path.join(process.argv[2],x),'utf8');
const doc={nodeType:9,addEventListener(){},removeEventListener(){}};
class Element{
 constructor(tag,type=1){
   this.nodeType=type;this.tagName=this.nodeName=tag.toUpperCase();this.ownerDocument=doc;
   this.namespaceURI='http://www.w3.org/1999/xhtml';this.childNodes=[];this.style={setProperty(){}};this.attrs={};
 }
 addEventListener(){} removeEventListener(){}
 setAttribute(k,v){this.attrs[k]=String(v)} removeAttribute(k){delete this.attrs[k]}
 getAttribute(k){return this.attrs[k]??null}
 appendChild(c){this.insertBefore(c,null);return c}
 insertBefore(c,b){if(c.parentNode)c.parentNode.removeChild(c);c.parentNode=this;this.childNodes.splice(b?this.childNodes.indexOf(b):this.childNodes.length,0,c)}
 removeChild(c){this.childNodes.splice(this.childNodes.indexOf(c),1);c.parentNode=null}
 get options(){return this.childNodes}
 get firstChild(){return this.childNodes[0]||null}
 get lastChild(){return this.childNodes.at(-1)||null}
 get textContent(){return this.nodeType===3?this.nodeValue:this.childNodes.map(x=>x.textContent).join('')}
 set textContent(s){this.childNodes=[];if(s)this.appendChild(doc.createTextNode(s))}
}
doc.createElement=tag=>new Element(tag);doc.createElementNS=(ns,tag)=>new Element(tag);
doc.createTextNode=s=>Object.assign(new Element('#text',3),{nodeValue:s});
doc.documentElement=doc.createElement('html');doc.body=doc.createElement('body');doc.activeElement=doc.body;
const ctx=vm.createContext({console:{error(){},warn(){},log(){}},document:doc,HTMLElement:Element,HTMLIFrameElement:class extends Element{},
   URL,URLSearchParams,navigator:{userAgent:'offline'},performance,queueMicrotask,setTimeout,clearTimeout,setImmediate,AbortController,
   location:{href:'http://localhost/?jm=love',pathname:'/',search:'?jm=love'},localStorage:{getItem:()=>null},addEventListener(){},removeEventListener(){}});
ctx.window=ctx.self=doc.defaultView=ctx;
const run=s=>vm.runInContext(s,ctx,{timeout:4000});
const main=read('static/js/main.e24b45fb.js');
run(read('jm-shelf.js'));run(main.slice(0,main.indexOf(',(()=>{"use strict";"function"!==typeof Object.hasOwn'))+';window.req=n})();');
run(read('static/js/6728.a3ef89ec.chunk.js'));
const req=ctx.req,R=req(9950),dom=req(17119),h=R.createElement;
const mods={9950:R,44414:req(44414),27375:{zy:()=>ctx.location,N_:'a',Zp:()=>()=>{}},81941:{j:()=>()=>{},G:f=>f({member:{favoriteList:{}}})}};
const fake=id=>mods[id]||new Proxy({},{get:()=>()=>null});fake.d=req.d;fake.r=req.r;fake.n=req.n;
const output={};req.m[59491]({},output,fake);
const container=new Element('div'),root=dom.createRoot(container);
const mount=node=>dom.flushSync(()=>root.render(node));
const tick=()=>new Promise(r=>setImmediate(r));
const poll=async f=>{for(let i=0;i<40;i++){await tick();if(f())return}throw Error('Unexpected DOM text '+container.textContent)};
const render=list=>h(output.A,{t:k=>k,title:'search',listName:'searchList',list,setting:{},link:true,dialogOpen:{},editFolder:{},comicTags:true,comicMark:true});
let rows=[{id:1,name:'山雨',author:'甲'},{id:2,name:'AI 生成'},{id:3,name:'晨星',author:'乙'}];
const api={path:()=> 'https://example.org/search',client:{async fetchGet(url,args,ok){
 if(!rows)throw Error('timeout');
 ok({code:200,data:{content:rows,total:82}})
}}};
const love=key=>h(ctx.JMPlus.Love,{key,R,api,render});
(async()=>{
 mount(love(1));await poll(()=>container.textContent.includes('晨星'));
 assert.match(container.textContent,/山雨.*晨星/);assert.doesNotMatch(container.textContent,/AI 生成/);
 assert.match(container.textContent,/下一页/);console.log('PASS 打包 ReactDOM 完整渲染纯爱书目、屏蔽、翻页入口');
 rows=[{id:1,name:{bad:1}},{id:3,name:'其他作品'}];mount(love(2));await poll(()=>container.textContent.includes('其他作品'));
 assert.match(container.textContent,/重新显示漫画/);console.log('PASS 真实 React 错误边界隔离异常卡片，不破坏其他书目');
 rows=null;mount(love(3));await poll(()=>container.textContent.includes('请求超时'));
 assert.match(container.textContent,/重试/);console.log('PASS 纯爱超时显示诊断和重试入口');
 mount(h(ctx.JMPlus.Settings,{R}));assert.match(container.textContent,/检查更新.*图片优选.*查看网络诊断/);
 console.log('PASS 实际设置页组件包含更新、图片优选和诊断控制');
 const src=read('static/js/5169.f3744612.chunk.js').replace('s.d(t,{default:()=>ge});var i=s(46639)','s.d(t,{default:()=>ge,rows:()=>L});var i=s(46639)');
 run(src);Object.assign(mods,{63751:{Hq:()=>({today:'周五'}),_2:()=>3},25733:{hL:()=>0},78885:{RC:'div',qr:'article'}});
 const home={};req.m[15169]({},home,fake);
 const mountRows=list=>mount(h(home.rows,{list,t:x=>x,setting:{},dialogOpen:{},listName:'mainList'}));
 const book={id:5,name:'初春',author:'作者'};
 mountRows([{id:'33',type:123,title:'坏栏目',content:[book]},{id:'26',type:'promote',content:[book,{id:6,name:{}}]}]);
 assert.match(container.textContent,/栏目显示失败/);assert.match(container.textContent,/初春/);
 assert.match(container.textContent,/重新显示漫画/);
 mountRows([{id:'33',type:'promote',title:'已恢复',content:[book]}]);await poll(()=>container.textContent.includes('已恢复'));
 console.log('PASS 实际首页分组和卡片分别隔离错误，刷新数据后恢复');
 const nodes=()=>{const walk=n=>[n,...n.childNodes.flatMap(walk)];return walk(container)};
 const props=node=>node[Object.keys(node).find(k=>k.startsWith('__reactProps$'))];
 const click=word=>{
   const node=nodes().find(n=>n.tagName==='BUTTON'&&(n.textContent===word||n.attrs['aria-label']===word));
   assert.ok(node,word);dom.flushSync(()=>props(node).onClick());
 };
 const store=new Map();ctx.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const Link=({to,children})=>h('a',{href:to},children);
 const info=()=>mount(h(ctx.JMPlus.AuthorActions,{R,Link,book:{id:91,author:['甲','B+#'],tags:['花开']}}));
 info();click('＋ 关注 B+#');assert.match(container.textContent,/已关注/);
 click('屏蔽 甲');assert.ok(ctx.JMPlus.hidden({author:'甲'}));
 click('#花开');assert.ok(ctx.JMPlus.hidden({tags:['花开']}));
 click('屏蔽本作');assert.ok(ctx.JMPlus.hidden({id:91}));
 mount(h(ctx.JMPlus.Settings,{R,Link}));click('关注作者 · 1');
 assert.ok(nodes().find(n=>n.attrs.href==='/?jm=author&name=B%2B%23'));
 click('取消关注 B+#');assert.match(container.textContent,/关注作者 · 0/);
 console.log('PASS 详情页分作者关注，首页名单跳转及取消关注');
 click('黑名单 · 3');click('移除 甲');assert.ok(!ctx.JMPlus.hidden({author:'甲'}));
 const input=nodes().find(n=>n.tagName==='INPUT');
 dom.flushSync(()=>props(input).onChange({target:{value:'火星'} }));
 dom.flushSync(()=>props(nodes().find(n=>n.tagName==='FORM')).onSubmit({preventDefault(){}}));
 assert.ok(ctx.JMPlus.hidden({name:'火星纪事'}));assert.match(container.textContent,/火星/);
 click('移除 火星');assert.ok(!ctx.JMPlus.hidden({name:'火星纪事'}));
 console.log('PASS 从详情屏蔽作品和标签，设置面板添加与移除标题规则');
 rows=[{id:68,author:'甲',name:'远方'}];mount(h(ctx.JMPlus.Love,{key:'author',author:'甲',Link,R,api,render}));
 await poll(()=>container.textContent.includes('远方'));assert.match(container.textContent,/最新作品/);
 assert.doesNotMatch(container.textContent,/爱心最多/);
 console.log('PASS 作者页显示最新作品，保持与纯爱栏目独立');
 run(read('static/js/7890.91d4d1ae.chunk.js').replace('s.d(t,{default:()=>$});var a=s(89379)','s.d(t,{default:()=>$,body:()=>V});var a=s(89379)'));
 const detail={};mods[65471]={A:()=>()=>null};mods[63751].Ay={fomatFloat:v=>v};mods[27375].N_=Link;
 req.m[57122]({},detail,fake);
 mount(h(detail.body,{t:s=>s,queryId:'111',setting:{},detailList:{id:111,name:'江南',tags:['春天'],author:['溪流'],related_list:[{id:432,name:'流星',author:'溪流'}]},dialogOpen:{},msgOpen:{},editFolder:{},seriesGroups:[]}));
 assert.match(container.textContent,/流星/);click('屏蔽 溪流');assert.doesNotMatch(container.textContent,/流星/);
 click('解除屏蔽 溪流');assert.match(container.textContent,/流星/);
 console.log('PASS 打包漫画详情页屏蔽作者时，同作者相关推荐立即隐藏并可恢复');
 root.unmount()
})().catch(e=>{console.error(e);process.exitCode=1})
