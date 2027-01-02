// Mount the signed application's actual home route. The network,
// state and links use local fixtures. Never fetch catalog images or user data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const base=process.argv[2], read=file=>fs.readFileSync(path.join(base,file),'utf8');
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true});
 const page=await browser.newPage({viewport:{width:390,height:810},locale:'zh-CN'});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 try{
   await page.route('**/*',r=>r.request().url()==='https://local.example.org/'?
     r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"></head><body><div id="root"></div></body></html>'}):r.abort());
   await page.goto('https://local.example.org/');
   const main=read('static/js/main.e24b45fb.js'),cut=main.indexOf(',(()=>{"use strict";"function"!==typeof Object.hasOwn');
   assert(cut>0);
   await page.addStyleTag({content:read('static/css/main.8297eba6.css')+'\n'+read('jm-theme.css')});
   await page.addScriptTag({content:read('jm-shelf.js')});
   await page.addScriptTag({content:main.slice(0,cut)+';window.req=n})();'});
   const catalog=main.slice(main.indexOf('const z={"zh-TW"'),main.indexOf(';v.Ay.use(D)',main.indexOf('const z={"zh-TW"')));
   await page.addScriptTag({content:'(()=>{'+catalog+';JMInterface.language();window.demoStrings=JMInterface.catalog(z)["zh-CN"].translation})()'});
   for(const name of ['3225.e010f57c','5957.775ac26d','5169.f3744612'])
     await page.addScriptTag({content:read('static/js/'+name+'.chunk.js')});
   await page.evaluate(()=>{
     const R=req(9950),h=R.createElement,dom=req(17119),root=dom.createRoot(document.getElementById('root'));
     const t=k=>k.split('.').reduce((o,i)=>o?.[i],demoStrings)||k;
     const Link=({to,state,children,...attrs})=>h('a',{href:to,...attrs},children);
     const cover='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="240"><defs><linearGradient id="sky" x2="0.6" y2="1"><stop stop-color="#65bde2"/><stop offset="1" stop-color="#ffd9bc"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h180v240H0z"/><circle fill="#fff4d0" cx="116" cy="94" r="26"/><path fill="#618898" d="M0 183Q40 138 111 172T180 164V240H0"/><path fill="#34546b" d="M0 208Q44 215 123 189T180 192V240H0"/></svg>');
     const books=['清晨的海岸','蓝色邮局','白云与风'].map((name,i)=>({id:40+i,name,author:'示例书目',category:{title:'更新'}}));
     const state={main:{mainList:[{id:'33',type:'promote',title:'本周更新',content:books},{id:'34',type:'promote',title:'最新上架',content:books}],latestList:{list:[],total:1}},blogs:{homeBlogsList:{}},hotUpdate:{},member:{unread:{},favoriteList:{}}};
     const config={hostReady:true,setting:{},logined:false,defaultCoverImg:cover};
     const mods={
       9950:R,44414:req(44414),89379:req(89379),62496:req(62496),78885:req(78885),60497:req(60497),
       65471:{A:child=>({className,sx})=>h('svg',{className,style:sx,fill:'currentColor',width:24,height:24,viewBox:'0 0 24 24'},child)},
       67818:{Bd:()=>({t})},27375:{N_:Link,zy:()=>location},
       43372:{Wx:()=>({inView:false})},63751:{Hq:()=>({today:'周三'}),_2:()=>4,g9:()=>({items:[]}),S5:()=>null},
       81941:{G:f=>f(state),j:()=>()=>Promise.resolve()},59963:{H:()=>({config})},
       25733:{hL:()=>0,Zt:()=>undefined,Sn:()=>'',Ot:[]},74760:{q:()=>({}),A:()=>null},
       47271:{hz:()=>[]},82398:{P:{span:'span',div:'div'}},18808:{bs:()=>()=>{}},
       76470:{x:{}},56455:{A:()=>null},59491:{A:()=>null},67443:{A:()=>h('span',null,'♥')}
     };
     const stub=new Proxy({},{get:()=>()=>null});
     const use=id=>mods[id]||stub;use.d=req.d;use.r=req.r;use.n=req.n;
     for(const id of [1673,37493,73551,86103,83679,23297,77551,91348,98692,95167,3379,79196,74264,49715,41937,95688,15169]){
       const out={};req.m[id]({},out,use);mods[id]=out;
     }
     sessionStorage.setItem("state","true");
     window.renderFixture=mode=>dom.flushSync(()=>root.render(mode==='home'?h(mods[15169].default):h(JMPlus.Settings,{R,Link,filters:mode==='settings'})));
     renderFixture('home');
   });
   await page.locator('.jm-home-section').first().waitFor({timeout:5000});
   await page.evaluate(()=>document.fonts.ready);
   const links=page.locator('.jm-home-shortcuts a');
   assert.match(await page.locator('.jm-home-shortcuts').innerText(),/热门榜/);
   assert.match(await page.locator('.fixed.bottom-0').first().innerText(),/首页/);
   assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
   console.log("PASS Home: Simplified navigation and shortcuts from the shipped catalog");
   assert.deepEqual(await links.evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),['/categories','/categories?slug=doujin&sort=mv','/categories?slug=hanman','/categories?slug=single','/novels?filter=','/?jm=love']);
   assert.equal(await page.locator('.jm-choices,.jb-entry,.jm-lists,.jm-tools,[role=switch]').count(),0);
   assert.doesNotMatch(await page.locator('body').innerText(),/离线书架|下载管理|关注作者|黑名单|屏蔽 AI|屏蔽 NTR/);
   console.log('PASS Home: navigation contains only six shortcuts, no tools, filters or empty placeholder');
   for(const width of [320,350,390,430]){
     await page.setViewportSize({width,height:810});
     for(const dark of [true,false]){
       await page.evaluate(dark=>document.documentElement.classList.toggle('dark',dark),dark);
       await page.waitForTimeout(180);
       const result=await page.evaluate(()=>{
         const one=s=>document.querySelector(s),bounds=e=>e.getBoundingClientRect();
         const menu=one('.jm-home-shortcuts'),first=one('.jm-home-section');
         const layers=[one('.jm-home-feed'),one('.pull-to-refreshify__body'),menu,first];
         const rects=[...menu.querySelectorAll('a')].map(bounds);
         return {adjacent:menu.nextElementSibling===first,gap:bounds(first).top-bounds(menu).bottom,
           titleGap:bounds(first.querySelector('p')).top-bounds(menu).bottom,
           overflow:document.documentElement.scrollWidth-innerWidth,
           buttons:rects.every((r,i)=>r.left>=0&&r.right<=innerWidth&&r.height>=44&&(!i||r.left>=rects[i-1].right-.5)),
           layers:layers.map(el=>getComputedStyle(el).backgroundColor),
           canvas:getComputedStyle(one('.jm-home')).backgroundImage.includes('gradient'),
           frost:getComputedStyle(menu.firstElementChild).backdropFilter.includes('blur')};
       });
       console.log('Home metrics',width,dark,result);
       if(width===390&&process.env.JM_SHOTS)await page.screenshot({path:path.join(process.env.JM_SHOTS,dark?'home-dark.png':'home-light.png')});
       assert.ok(result.adjacent&&Math.abs(result.gap)<2&&result.titleGap>=0&&result.titleGap<45);
       assert.ok(result.overflow<=1&&result.buttons&&result.canvas&&result.frost);
       assert.ok(result.layers.every(x=>x==='rgba(0, 0, 0, 0)'));
     }
   }
   console.log('PASS Home: shared transparent backgrounds and first section immediately below categories, 320/350/390/430px × light/dark');
   assert.equal(await page.locator('button.fixed.rounded-full').count(),0);
   await page.evaluate(()=>window.scrollTo(0,180));await page.waitForTimeout(140);
   assert.equal(await page.locator('button.fixed.rounded-full').count(),0);
   const homeNav=page.locator('.fixed.bottom-0 a[href="/"]').first();
   assert.ok(await homeNav.count());await homeNav.click();
   await page.waitForFunction(()=>scrollY===0,null,{timeout:3500});
   console.log("PASS Home: no floating cover buttons and active Home returns to top");
   for(const mode of ['profile','settings']){
     await page.evaluate(m=>renderFixture(m),mode);
     const body=await page.locator('body').innerText();
     assert.match(body,/离线书架 · 下载管理/);assert.match(body,/关注作者/);assert.match(body,/黑名单/);
     assert.equal(await page.locator('.jm-content-prefs button').count(),mode==='settings'?2:0);
   }
   await page.evaluate(()=>{
     JMBooks.bind({logined:true,memberInfo:{uid:72}},null,null,null);
     localStorage.setItem("jm.pos.72/25/7",'{"p":9,"f":0.25}');
     localStorage.setItem("jwttoken",'"fake-private-token"');
     localStorage.setItem("jm.lists.v1",'{"follow":["蓝天"]}');
     window.Capacitor={isNativePlatform:()=>true,nativePromise:async(p,m,v)=>{
       if(p==="Filesystem"&&m==="writeFile"){window.download=v;return {uri:"fixture"}}
       if(p==="Preferences"&&m==="get")return {value:"off"};
       if(p==="Preferences"&&m==="set")window.lockRequest=v;
     }};
     window.dispatchEvent(new Event("focus"));
   });
   await page.locator(".jt-lock summary").click({timeout:2500});
   await page.getByRole("button",{name:"开启应用锁"}).click({timeout:2500});
   assert.deepEqual(await page.evaluate(()=>window.lockRequest),{key:"jm.privacy.request",value:"enable"});
   console.log("PASS Home: the web UI requests native confirmation without changing the lock marker");
   await page.locator(".jt-transfer summary").click();
   await page.getByRole("button",{name:"导出本机备份"}).click();
   await page.locator(".jt-transfer [role=status]").waitFor();
   const file=await page.evaluate(()=>window.download);
   assert.equal(file.directory,"DOCUMENTS");assert.equal(file.encoding,"utf8");assert.ok(!file.data.includes("fake-private-token"));
   await page.evaluate(()=>{localStorage.removeItem("jm.pos.72/25/7");localStorage.removeItem("jm.lists.v1")});
   const picker=page.locator('.jt-file input'),upload=()=>picker.setInputFiles({name:file.path,mimeType:'application/json',buffer:Buffer.from(file.data)});
   await upload();
   await page.getByRole("button",{name:"取消",exact:true}).last().click();
   assert.equal(await page.evaluate(()=>localStorage.getItem("jm.pos.72/25/7")),null);
   await upload();await page.getByRole("button",{name:"确认恢复"}).click();
   await page.getByText("已恢复，重新打开书架后查看进度和置顶。").waitFor();
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("jm.pos.72/25/7")).p),9);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   console.log("PASS Home: local backup export, import preview, cancellation and confirmed restore");
   await page.getByText("首页分类排序",{exact:true}).click();
   await page.getByRole("button",{name:"上移纯爱"}).click();
   await page.getByText("阅读与外观",{exact:true}).click();
   await page.locator('select[aria-label="主题色"]').selectOption("2");
   assert.equal(await page.locator('html').getAttribute('data-jm-tone'),'2');
   await page.evaluate(()=>renderFixture('home'));
   await page.locator('.jm-home-shortcuts').waitFor({timeout:3000});
   assert.equal(await links.nth(4).getAttribute("href"),"/?jm=love");
   assert.equal(await page.locator('.jm-choices,.jm-lists,.jm-content-prefs').count(),0);
   console.log("PASS Home: personal theme and category order are applied without adding tools");
   await page.evaluate(()=>renderFixture('settings'));
   const toggle=label=>page.getByText(label,{exact:true}).click({timeout:3000});
   await toggle("阅读与外观");
   await page.locator('select[aria-label="主题色"]').selectOption("3");
   await page.locator('input[aria-label="自定义色值"]').fill("#fa2891");
   await page.locator('select[aria-label="玻璃效果"]').selectOption("2");
   assert.equal(await page.locator("html").getAttribute("data-jm-glass"),"2");
   assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue("--js-rgb")),"250,40,145");
   const motion=page.locator('select[aria-label="界面动效"]');
   const waitMotion=state=>page.waitForFunction(v=>document.documentElement.dataset.jmMotion===v,state,{timeout:3000});
   await motion.selectOption("1");await waitMotion("reduce");
   await motion.selectOption("0");await waitMotion("full");
   await page.emulateMedia({reducedMotion:"reduce"});await waitMotion("reduce");assert.equal(await motion.inputValue(),"0");
   await page.emulateMedia({reducedMotion:"no-preference"});await waitMotion("full");
   console.log("PASS Home: live reduced motion from user settings and system preference");
   await toggle("首页分类排序");await page.getByRole("button",{name:"隐藏纯爱"}).click({timeout:3500});
   await toggle("首页栏目");await page.getByRole("button",{name:"上移最新上架"}).click({timeout:3500});
   await page.evaluate(()=>renderFixture('home'));
   assert.equal(await links.count(),5);
   assert.match(await page.locator('.jm-home-section').first().innerText(),/最新上架/);
   await page.evaluate(()=>renderFixture('settings'));await toggle("首页栏目");
   await page.getByRole("button",{name:"隐藏本周更新"}).click({timeout:3500});
   assert.equal(await page.getByRole("button",{name:"隐藏最新上架"}).isDisabled(),true);
   await page.evaluate(()=>renderFixture('home'));
   assert.equal(await page.locator('.jm-home-section').count(),1);
   assert.equal(await page.locator("html").getAttribute("data-jm-tone"),"3");
   console.log("PASS Home: custom hex color, reduced transparency, shortcut hiding, section order and last visible section");
   const material=await page.evaluate(()=>{
     const probe=document.createElement("div");probe.className="ji-page";
     probe.innerHTML='<div class="ji-dock"><button>搜索</button></div><div class="ji-panel"><div class="ji-field"><input></div></div>';
     document.querySelector("#root").append(probe);
     const style=s=>getComputedStyle(probe.querySelector(s));
     const result=[style(".ji-dock").backdropFilter,style(".ji-panel").backgroundImage];
     document.documentElement.setAttribute("data-jm-glass","0");
     result.push(style(".ji-dock").backdropFilter.includes("blur"),style(".ji-panel").backgroundImage.includes("gradient"),
       style(".ji-panel").backdropFilter,parseFloat(style(".ji-field").minHeight));
     probe.remove();return result;
   });
   assert.deepEqual(material,["none","none",true,true,"none",46]);
   console.log("PASS Home: low transparency, toolbar blur and non-blurred scrolling cards");
   const offline=read("offline.html");
   for(const colorScheme of ["light","dark"]){
     await page.emulateMedia({colorScheme});await page.setViewportSize({width:320,height:568});
     await page.setContent(offline);
     assert.equal(await page.getByRole("button",{name:"重新加载"}).count(),1);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector("button").getBoundingClientRect().height>=44));
   }
   console.log("PASS Home: offline retry page fits 320px in both themes");
   assert.deepEqual(errors,[]);
   console.log('PASS Home: personal tools remain available, returning to home does not restore the removed panel');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
