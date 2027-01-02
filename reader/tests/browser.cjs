// Usage: NODE_PATH=... CHROME=... node browser.cjs path/to/assets/public
// Exercise the actual APK's program, IndexedDB, blob URLs, renderer and fullscreen with synthetic pages.
const {chromium}=require("playwright-core"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.argv[2],read=f=>fs.readFileSync(path.join(root,f),"utf8");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",headless:true});
 // Explicit context lets a second same-origin page share the WebView's local data.
 const context=await browser.newContext({viewport:{width:390,height:800}});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const click=async label=>page.getByRole('button',{name:label,exact:true}).first().click({timeout:6000});
 const visible=async text=>page.getByText(text,{exact:false}).first().waitFor({state:"visible",timeout:6000});
 const main=read('static/js/main.e24b45fb.js'),cut=main.indexOf(',(()=>{"use strict";"function"!==typeof Object.hasOwn');
 assert(cut>0);
 const script=main.slice(0,cut)+';window.req=n})();';
 const css=read("static/css/main.8297eba6.css")+read("jm-theme.css");
 const shelf=read("jm-shelf.js");
 let images=0,offline=false;
 await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='local.example.org'&&u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><div id="root"></div>'});
   if(u.hostname==='images.example.org'){
     images++;if(offline)return route.abort();
     await new Promise(r=>setTimeout(r,110));
     await route.fulfill({contentType:'image/webp',body:buffer,headers:{'Access-Control-Allow-Origin':'*'}}).catch(()=>{});
     return;
   }
   return route.abort();
 });
 let buffer;
 async function boot(){
   await page.goto('https://local.example.org/');
   await page.addStyleTag({content:css});await page.addScriptTag({content:shelf});await page.addScriptTag({content:script});
   const bytes=await page.evaluate(()=>{
     const canvas=document.createElement("canvas");canvas.width=240;canvas.height=1080;
     const ctx=canvas.getContext("2d");ctx.fillStyle="#888";ctx.fillRect(0,0,240,1080);ctx.fillStyle="#222";ctx.fillRect(0,0,60,400);
     window.book={id:"356800",purchased:"",name:"Fixture",series:[{id:"356801",sort:1},{id:"356802",sort:2}]};
     window.data=id=>({id,scramble_id:"220980",images:[1,2,3].map(page=>({page,image:"https://images.example.org/media/photos/"+id+"/00"+page+".webp"}))});
     window.service={async fetchGet(route,{id},ok){if(!navigator.onLine)throw Error("offline");ok({code:200,data:data(id)})}};
     window.setup=()=>JMBooks.bind({hostReady:true,logined:true,memberInfo:{uid:42}},service,()=>"comic_read",req(63751).wR);
     setup();return canvas.toDataURL("image/webp").split(",")[1];
   });
   buffer=Buffer.from(bytes,"base64");
 }
 try{
   await boot();
   // Run the foreground app code without external images or a real account.
   await page.evaluate(()=>{
     const decode=HTMLImageElement.prototype.decode;
     window.decodes=0;
     HTMLImageElement.prototype.decode=function(){if(this.src.startsWith("blob:"))decodes++;return decode.call(this)};
     localStorage.setItem("jm.reading.preload","1");
     window.openLong=()=>{
       const id="356860",story=data(id);
       story.images=Array.from({length:35},(_,i)=>({page:i+1,image:"https://images.example.org/media/photos/"+id+"/"+(i+1)+".webp"}));
       JMBooks.online({id,name:"远山日记"},id,id,story);
     };
     openLong();
   });
   await page.locator(".jb-page canvas").first().waitFor({timeout:5500});
   assert.equal(await page.evaluate(()=>decodes),1);
   console.log("PASS Browser: the newly fetched visible page is decoded only once");
   await click("阅读设置");await page.locator('.jr-sheet select[aria-label="翻页方式"]').selectOption("3");
   await click("完成");
   const loadedPage=i=>page.locator('.jf-pages [data-index="'+i+'"][data-state="ready"] canvas').first().waitFor({timeout:5400});
   await loadedPage(0);
   await page.locator('.jf-scroll').evaluate(b=>b.scrollTop=1510);
   await loadedPage(1);
   await page.locator('.jf-scroll').evaluate(b=>b.scrollTop=1990);
   await page.waitForFunction(()=>document.querySelector(".jb-foot input").value==="2",null,{timeout:3500});
   await page.waitForTimeout(270);
   const lastFraction=await page.evaluate(()=>JMBooks.readPos("42/356860/356860").f);
   assert(lastFraction>.08&&lastFraction<.25);
   await click("关闭");await page.evaluate(()=>openLong());await loadedPage(1);
   await page.waitForTimeout(240);
   const anchor=()=>page.evaluate(()=>{const b=document.querySelector(".jf-scroll"),c=b.querySelector('[data-index="1"]');return (b.scrollTop-c.offsetTop)/c.offsetHeight});
   assert(Math.abs(await anchor()-lastFraction)<.015);
   console.log("PASS Browser: continuous scroll saves and restores the exact chapter page and offset");
   await page.setViewportSize({width:430,height:800});await page.waitForTimeout(170);
   assert(Math.abs(await anchor()-lastFraction)<.015);
   await page.setViewportSize({width:390,height:800});
   await page.evaluate(()=>{const s=document.querySelector(".jb-foot input");for(const p of [28,12,20,9,32]){s.value=p;s.dispatchEvent(new Event("change"))}});
   await loadedPage(31);assert((await page.locator(".jf-pages canvas").count())<=3);
   assert.equal(await page.locator(".jb-foot input").inputValue(),"32");
   await click("关闭");assert.equal(await page.locator(".jf-pages").count(),0);
   console.log("PASS Browser: resize and rapid slider jumps retain the active page and evict stale canvases");
   await page.evaluate(()=>{
     const R=req(9950),dom=req(17119),root=dom.createRoot(document.getElementById("root"));
     const Link=({to,children,state,onClick,...attrs})=>R.createElement("a",{href:to,...attrs,onClick:e=>{onClick(e);e.preventDefault();window.historyTarget=state.jmRecent}},children);
     dom.flushSync(()=>root.render(R.createElement(JMRecent.Panel,{R,Link})));
   });
   await page.locator(".jr-recent summary").click({timeout:3500});
   await visible("远山日记");await visible("第 32 / 35 页");
   const recentSearch=page.getByRole("searchbox",{name:"搜索最近阅读"});
   await recentSearch.fill("没有的作品");await visible("没有匹配的阅读记录");
   await recentSearch.fill("356860");
   await page.getByRole("link",{name:"继续阅读 远山日记"}).click({timeout:3500});
   assert.equal(await page.evaluate(()=>historyTarget),"356860/356860");
   await page.getByRole("switch",{name:"记录最近阅读"}).click({timeout:3000});
   await page.evaluate(()=>JMRecent.visit({a:"76",c:"78",key:"42/76/78",title:"暂停记录"},0,8));
   assert.equal(await page.evaluate(()=>JMRecent.matches("42","76","78")),false);
   await click("清空列表");await click("取消");await visible("远山日记");
   await click("清空列表");await click("确认清空最近阅读");await visible("暂无最近阅读");
   assert.equal(await page.evaluate(()=>JMBooks.readPos("42/356860/356860").p),31);
   await page.evaluate(()=>{for(const k of ["jm.timeline.1.42","jm.reading.preload","jm.reading.turn"])localStorage.removeItem(k)});
   console.log("PASS Browser: local timeline search, link, pause, cancel and clear preserve page positions");
   await boot();
   // The same React hook that replaces the stock online route when its data is ready.
   await page.evaluate(()=>{
     const R=req(9950),dom=req(17119),root=dom.createRoot(document.getElementById('root'));
     const album={id:"356890",name:"Route",series:[{id:"356891",sort:1},{id:"356892",sort:2}]};
     const story=data("356891"),original=window.fetch;
     window.misses=0;window.routes=0;window.ignored=0;
     localStorage.setItem("jm.reading.preload","1");
     for(const page of story.images)page.image=page.image.replace("images.","failed.");
     JMNet.imageOrigin=async key=>{routes++;return "https://images.example.org"};
     window.fetch=(url,opts)=>{
       if(String(url).startsWith("https://failed.example.org/")){
         misses++;return Promise.resolve(new Response("",{status:503}));
       }
       if(String(url).includes("/356893/001.webp")){
         window.waiting=true;
         return new Promise((_,reject)=>opts.signal.addEventListener("abort",()=>{ignored++;reject(new Error("cancelled"))}));
       }
       if(String(url).includes("/356894/"))return Promise.resolve(new Response("",{status:403}));
       return original(url,opts);
     };
     JMBooks.bind({hostReady:true,logined:true,memberInfo:{uid:42},setting:{app_shunts:[{key:"1"},{key:"2"}]}},service,()=>"comic_read",req(63751).wR);
     function Fixture(){
       const ui=JMBooks.useUnified(R,album,album.id,story.id,story,story.images,()=>{},true);
       return ui.active?null:R.createElement("button",{onClick:ui.open},"统一阅读");
     }
     dom.flushSync(()=>root.render(R.createElement(Fixture)));
     window.stopRoute=()=>root.unmount();
   });
   const canvasReady=()=>page.locator(".jb-page canvas").first().waitFor({timeout:6200});
   await canvasReady();
   assert.equal(await page.locator('select[aria-label="切换在线章节"]').inputValue(),"356891");
   await click("下一页");await canvasReady();
   assert.deepEqual(await page.evaluate(()=>[misses,routes]),[1,1]);
   console.log("PASS Browser: unified online route starts automatically and promotes a decoded fallback within this chapter");
   await click("阅读设置");await click("切换经典阅读");await visible("统一阅读");
   assert.equal(await page.locator(".jb-reader").count(),0);
   await click("统一阅读");await canvasReady();
   await page.locator('select[aria-label="切换在线章节"]').selectOption("356892");
   await page.waitForFunction(()=>document.querySelector('.jb-toc select')?.value==="356892",null,{timeout:4500});
   await canvasReady();await page.evaluate(()=>stopRoute());
   assert.equal(await page.locator(".jb-reader").count(),0);
   console.log("PASS Browser: switch to classic and back, change chapter, clean up on unmount");
   await page.evaluate(()=>JMBooks.online({id:"356893",name:"Skip"},"356893","356893",data("356893")));
   await page.waitForFunction(()=>window.waiting,null,{timeout:3500});
   await click("下一页");await canvasReady();
   assert.equal(await page.evaluate(()=>ignored),1);
   assert.equal(await page.locator(".jb-page img").first().getAttribute("alt"),"第 2 页");
   await click("关闭");
   console.log("PASS Browser: a skipped in-flight page is aborted without replacing the new page");
   const used=await page.evaluate(()=>routes);
   await page.evaluate(()=>JMBooks.online({id:"356894",name:"Denied"},"356894","356894",data("356894")));
   await visible("重试");assert.equal(await page.evaluate(()=>routes),used);await click("关闭");
   await page.evaluate(()=>{
     const story=data("356895");
     story.images[0].image=story.images[0].image.replace("images.","failed.")+"?t=fixture";
     JMBooks.online({id:"356895",name:"Query"},"356895","356895",story);
   });
   await visible("重试");assert.equal(await page.evaluate(()=>routes),used);await click("关闭");
   await page.evaluate(()=>localStorage.removeItem("jm.reading.preload"));
   console.log("PASS Browser: neither forbidden responses nor image query strings trigger alternate routing");
   await boot();
   await page.evaluate(()=>{
     const R=req(9950),dom=req(17119),h=R.createElement,root=dom.createRoot(document.getElementById("root"));
     localStorage.setItem("memberInfo",JSON.stringify({uid:42}));
     localStorage.setItem("jwttoken",JSON.stringify("fixture-login"));
     window.fixtureBook={id:"356875",name:"追更测试",purchased:"",series:[{id:"356876",sort:1}]};
     window.destination=null;
     const mock={async fetchGet(url,params,ok){
       ok({code:200,data:url.endsWith("API_FAVORITE_LIST")?{list:[{id:fixtureBook.id}],total:1}:fixtureBook});
     }};
     const Link=({to,children,state})=>h("a",{href:to,onClick:e=>{e.preventDefault();destination={to,state}}},children);
     function Profile(){
       JMPlus.useAuto(R,{hostReady:true,logined:true,memberInfo:{uid:42}},mock,x=>"https://api.example.org/"+x);
       return h(JMPlus.Settings,{R,Link});
     }
     window.closeProfile=()=>root.unmount();
     dom.flushSync(()=>root.render(h(Profile)));
   });
   await page.locator(".js-watch summary").click({timeout:3500});
   await page.getByRole("switch",{name:"应用内更新提醒"}).click({timeout:3000});
   await visible("已检查 1 部");
   assert.equal(await page.locator(".js-watch article").count(),0);
   await page.evaluate(()=>fixtureBook.series.push({id:"356877",sort:2}));
   await click("立即检查");await visible("1 话未读");
   assert.equal(await page.locator("html").getAttribute("data-jm-news"),"yes");
   assert.equal(await page.locator(".js-watch article a").count(),1);
   await page.locator(".js-watch article a").click({timeout:3000});
   assert.deepEqual(await page.evaluate(()=>[destination.to,destination.state.jmUpdate]),["/comic/detail?id=356875&readId=356877","356875/356877"]);
   await page.evaluate(()=>JMBooks.online(fixtureBook,fixtureBook.id,"356877",data("356877")));
   await canvasReady();await click("关闭");await page.locator(".js-watch article").waitFor({state:"detached",timeout:3000});
   assert.equal(await page.locator("html").getAttribute("data-jm-news"),"no");
   await page.evaluate(()=>{closeProfile();for(const key of ["memberInfo","jwttoken","jm.fav.changes.1.42"])localStorage.removeItem(key)});
   console.log("PASS Browser: signed-in fixture opts in, checks a new chapter and clears the badge on a decoded page");
   await boot();
   const key='42/356899/356899';
   const saved=()=>page.evaluate(k=>JMBooks.readPos(k),key);
   const openOnline=()=>page.evaluate(()=>JMBooks.online({id:"356899",name:"Retry"},"356899","356899",data("356899")));
   await page.evaluate(k=>JMBooks.savePos(k,1,.23),key);
   await page.context().setOffline(true);
   await openOnline();await visible("重试");await click("下一页");await visible("重试");await click("关闭");
   assert.deepEqual(await saved(),{p:1,f:.23});
   await openOnline();await visible("重试");
   await visible("联网后自动重试");
   await page.context().setOffline(false);await visible("2 / 3");
   await page.locator('.jb-page canvas').waitFor({timeout:5500});
   await page.waitForFunction(()=>document.querySelector('.jb-book')?.scrollTop>200);
   await click("关闭");assert(Math.abs((await saved()).f-.23)<.01);
   console.log("PASS Browser: a failed restore and turn preserve the last readable position through retry");
   await page.context().setOffline(true);
   await page.evaluate(()=>JMBooks.online({id:"356898",name:"Reconnect"},"356898","356898",data("356898")));
   await visible("联网后自动重试");await click("下一页");await visible("联网后自动重试");
   await page.context().setOffline(false);await page.locator('.jb-page canvas').waitFor({timeout:5500});
   assert.equal(await page.locator(".jb-page img").first().getAttribute("alt"),"第 2 页");
   await click("关闭");
   console.log("PASS Browser: reconnection resumes the current page without jumping back");
   await boot();
   await page.context().setOffline(true);
   await page.evaluate(()=>JMBooks.picker(book,book.id));
   await click("全选");await click("下载所选 · 2");await visible("0 / 2 话已完成");
   const search=page.getByRole('searchbox',{name:'搜索离线书架'});
   const state=page.getByRole('combobox',{name:'下载状态'});
   const shown=page.locator('.jb-task:visible');
   await search.fill("fixture ３５６８０２");assert.equal(await shown.count(),1);
   await click("暂停筛选结果");await visible("已暂停");
   await click("清除筛选");assert.equal(await shown.count(),2);
   assert.equal(await shown.filter({hasText:"等待中"}).count(),1);
   await click("删除");await click("确认删除");await visible("0 / 1 话已完成");
   await click("删除");await click("确认删除");await visible("暂无下载");await click("关闭");
   await page.context().setOffline(false);
   console.log("PASS Browser: the filtered batch affects only matching downloads");
   await page.evaluate(()=>JMBooks.picker(book,book.id));
   await click("全选");await click("下载所选 · 2");
   await page.waitForFunction(()=>document.querySelector(".jb-task progress")?.value===1);
   await page.evaluate(()=>[...document.querySelectorAll(".jb-task button")].filter(x=>x.textContent==="暂停").reverse().forEach(b=>b.click()));
   await visible("已暂停");await page.waitForTimeout(300);
   const done=await page.locator('.jb-task progress').evaluateAll(nodes=>nodes.reduce((s,n)=>s+n.value,0));assert(done>=1&&done<6);
   console.log("PASS Browser: pick two chapters and pause with durable progress");
   await boot();const before=images;await page.evaluate(()=>JMBooks.library());
   await click("继续未完成");await visible("2 / 2 话已完成");
   assert.equal(images-before,6-done);
   console.log("PASS Browser: reload and only request remaining pages");
   await boot();offline=true;await page.context().setOffline(true);
   const zero=images;await page.evaluate(()=>JMBooks.openFromStart());
   await click("我已符合年龄要求，进入书架");await click("离线阅读");
   await page.locator('.jb-page canvas').waitFor({timeout:5500});
   await click("下一页");await visible("2 / 3");await page.locator('.jb-page canvas').waitFor({timeout:5500});
   await page.locator('.jb-book').evaluate(el=>el.scrollTop=260);await page.waitForTimeout(280);
   await click("‹ 返回");await click("离线阅读");await visible("2 / 3");await page.waitForFunction(()=>document.querySelector(".jb-book")?.scrollTop>150);
   assert.equal(images,zero);console.log("PASS Browser: offline access and restore page + offset with zero image requests");
   await click("‹ 返回");await visible("第 2 页");
   await state.selectOption("started");assert.equal(await shown.count(),1);
   assert.match(await shown.innerText(),/读到第 2 页/);
   await state.selectOption("unread");assert.equal(await shown.count(),1);assert.match(await shown.innerText(),/第 2 话/);
   await search.fill("356801");await visible("没有符合条件的章节");await search.fill("");
   console.log("PASS Browser: progress and unread filters combine with chapter search");
   await state.selectOption("pending");await visible("没有符合条件的章节");
   await state.selectOption("ready");await search.fill("356801");assert.equal(await shown.count(),1);
   await click("离线阅读");await visible("2 / 3");await click("‹ 返回");
   assert.equal(await search.inputValue(),"356801");assert.equal(await state.inputValue(),"ready");
   await click("清除筛选");await click("关闭");
   await page.evaluate(()=>JMBooks.online(book,"356800","356801",data("356801")));
   await page.locator(".jb-page canvas").waitFor({timeout:5500});
   await page.waitForFunction(()=>document.querySelector(".jb-book")?.scrollTop>150);
   assert.equal(images,zero);
   await click("关闭");await page.evaluate(()=>JMBooks.library());
   console.log("PASS Browser: the enhanced reader restores an already downloaded chapter without a network");
   await click("继续阅读");await visible("2 / 3");
   await page.waitForFunction(()=>document.querySelector(".jb-book")?.scrollTop>150);
   assert.equal(images,zero);console.log("PASS Browser: remember shelf filters and offer one-tap offline resume");
   await page.setViewportSize({width:850,height:480});await page.waitForFunction(()=>document.querySelectorAll(".jb-page canvas").length===2);
   await click("沉浸");await page.locator('.jb-immersive').waitFor({timeout:3000});
   await page.mouse.click(440,208);await click("下一话");await visible("第 2 话");
   await click("‹ 返回");await click("缓存管理");await click("清空临时缓存");await click("‹ 返回");
   await visible("2 / 2 话已完成");console.log("PASS Browser: dual page, immersive view, next chapter and cache isolation");
   await click("删除");await click("取消");await visible("2 / 2 话已完成");
   await click("删除");await click("确认删除");await visible("1 / 1 话已完成");
   assert.equal(images,zero);console.log("PASS Browser: cancel deletion then remove a single chapter");
   await click("关闭");await page.context().setOffline(false);offline=false;
   await page.evaluate(()=>JMBooks.picker(book,book.id));
   await click("全选");await visible("下载所选 · 1");
   assert.equal(await page.locator('.jb-chapters button:disabled').count(),1);
   await click("关闭");
   await page.setViewportSize({width:360,height:760});
   await page.evaluate(()=>JMBooks.online(book,"356800","356801",data("356801")));
   await page.locator(".jb-page canvas").waitFor({timeout:5500});
   await page.waitForFunction(()=>document.querySelector('.jb-reader')&&document.querySelector('.jb-page img')?.naturalWidth>0);
   await click("下载");await visible("已加入离线书架");await click("关闭");
   await page.evaluate(()=>JMBooks.library());await visible("2 / 2 话已完成");
   assert.deepEqual(errors,[]);console.log("PASS Browser: online reader and download into the same library");
   await click("关闭");await page.evaluate(()=>JMBooks.picker(book,book.id));
   assert.equal(await page.locator('.jb-chapters button:disabled').count(),2);
   assert.equal(await page.locator('.jb-pick').count(),0);
   await click("查看离线书架");await visible("2 / 2 话已完成");
   console.log("PASS Browser: existing chapters stay out of the count and offer a direct shelf link");
   await search.fill("356801");
   await page.evaluate(async()=>{
     JMBooks.bind({hostReady:true,logined:true,memberInfo:{uid:43}},service,()=>"comic_read",req(63751).wR);
     await JMBooks.library();
   });
   await visible("暂无下载");
   assert.equal(await page.locator('.jb-filter input').inputValue(),"");
   assert.equal(await page.locator('.jb-resume button').count(),0);
   await page.evaluate(()=>{setup();return JMBooks.library()});
   await visible("2 / 2 话已完成");await visible("继续阅读");
   assert.equal(await search.inputValue(),"");
   console.log("PASS Browser: switching accounts hides previous searches and the recent chapter");
   await page.evaluate(async()=>{
     const db=await new Promise((ok,no)=>{const r=indexedDB.open('jm-offline-v1');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
     await new Promise((ok,no)=>{
       const tx=db.transaction(['tasks','index'],'readwrite');
       tx.objectStore('tasks').put(null,'42/1/1');tx.objectStore('index').put(null,'broken');
       tx.oncomplete=ok;tx.onabort=()=>no(tx.error);
     });
     db.close();
     JMBooks.bind({hostReady:true,logined:true,memberInfo:{uid:43}},service,()=>"comic_read",req(63751).wR);
     setup();await JMBooks.library();
   });
   await visible("已跳过 1 条异常记录");await visible("2 / 2 话已完成");await visible("继续阅读");
   assert.equal(await shown.count(),2);
   console.log("PASS Browser: malformed database entries do not hide valid downloads or reading progress");
   const cdp=await page.context().newCDPSession(page);
   await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
   const swipe=async(x=355,y=345,dx=100,dy=0)=>{
     const at=(type,k)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x:x-k*dx,y:y+k*dy,id:1}]});
     await at("touchStart",0);
     for(const i of [.24,.5,.75,1])await at("touchMove",i);
     if(x===255&&y===345){
       await page.waitForTimeout(52);
       assert(await page.locator(".js-curl").evaluate(c=>c.width>0&&c.width*c.height<=1060000&&c.getContext("2d").getImageData(1,1,1,1).data[3]>0));
       if(process.env.JM_SHOTS)await page.screenshot({path:path.join(process.env.JM_SHOTS,"curl.png")});
     }
     await at("touchEnd",1);
     await page.waitForTimeout(440);
     assert.equal(await page.locator(".jm-edge").count(),0);
   };
   await click("删除");await swipe();await visible("2 / 2 话已完成");
   await click("缓存管理");await swipe();await visible("2 / 2 话已完成");
   await click("离线阅读");await page.locator('.jb-page canvas').first().waitFor({timeout:5000});
   await click("阅读设置");
   await page.locator('.jr-sheet select[aria-label="阅读亮度"]').selectOption("2");
   await page.locator('.jr-sheet select[aria-label="夜间护眼"]').selectOption("1");
   await page.locator('.jr-sheet select[aria-label="预加载"]').selectOption("1");
   assert.equal(await page.evaluate(()=>JMBooks.preloads()),0);
   assert.match(await page.locator(".jb-book").evaluate(x=>x.style.filter),/brightness.*sepia/);
   await page.locator('.jr-sheet select[aria-label="翻页方式"]').selectOption("2");
   await page.locator('.jr-sheet select[aria-label="预加载"]').selectOption("0");
   await click("完成");assert.equal(await page.locator(".jr-sheet").count(),0);
   console.log("PASS Browser: offline reader settings apply and persist while open");
   const posBefore=await page.locator(".jb-foot input").inputValue();
   await page.mouse.click(48,315);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:190,y:316,id:1}]});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:190,y:351,id:1}]});
   await page.waitForTimeout(300);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   assert.equal(await page.locator(".jb-foot input").inputValue(),posBefore);
   console.log("PASS Browser: dragging cancels an earlier pending edge tap");
   await page.waitForTimeout(430);
   await page.mouse.dblclick(164,310);
   await page.locator(".jb-book.jr-zoom").waitFor({timeout:2200});
   assert(await page.locator(".jb-book").evaluate(b=>b.scrollWidth>b.clientWidth));
   assert(await page.evaluate(()=>JMBack.perform()));
   assert.equal(await page.locator(".jr-zoom").count(),0);
   const pinch=(type,span)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:
     [{x:180-span,y:275,id:1},{x:180+span,y:275,id:2}]});
   await pinch("touchStart",40);await pinch("touchMove",65);await pinch("touchMove",92);await pinch("touchEnd",0);
   await page.locator(".jr-zoom").waitFor({timeout:2200});
   assert(await page.evaluate(()=>JMBack.perform()));
   console.log("PASS Browser: double tap and two-finger zoom return to the same page");
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:180,y:390,id:1}]});
   await page.waitForTimeout(620);await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   await visible("查看原图");
   await page.evaluate(()=>{
     window.mockOriginal=window.Capacitor;
     window.Capacitor={isNativePlatform:()=>true,nativePromise:async(a,b,c)=>{
       window.savedFile=[a,b,c.directory,c.data.slice(0,8)];return {uri:"fixture"}
     }};
   });
   await click("保存图片");await visible("已保存至文档目录");
   assert.deepEqual(await page.evaluate(()=>savedFile),["Filesystem","writeFile","DOCUMENTS","iVBORw0K"]);
   await page.evaluate(()=>window.Capacitor=window.mockOriginal);
   await click("完成");
   console.log("PASS Browser: long press previews the reconstructed canvas and saves its PNG through a mock file bridge");
   await swipe(355,410,10,112);assert.equal(await page.locator(".jb-reader").count(),1);
   const beforeSwipe=Number(await page.locator(".jb-foot input").inputValue());
   await swipe(255,345,beforeSwipe<3?105:-70);assert.equal(await page.locator(".jb-reader").count(),1);
   assert.equal(Number(await page.locator(".jb-foot input").inputValue()),beforeSwipe+(beforeSwipe<3?1:-1));
   assert.equal(await page.locator(".js-curl").count(),0);
   console.log("PASS Browser: a bounded canvas follows the drag and is released on turn");
   console.log("PASS Browser: horizontal page gesture remains independent of the back edge");
   await swipe();await visible("2 / 2 话已完成");await swipe();assert.equal(await page.locator(".jb").count(),0);
   console.log("PASS Browser: right edge returns from deletion, cache, reader and library, ignoring scrolling and middle swipes");
   await page.evaluate(()=>{
     const R=req(9950),dom=req(17119),h=R.createElement,root=dom.createRoot(document.getElementById("root"));
     const api={path:()=> "https://example.org/search",client:{async fetchGet(url,args,ok){
       ok({code:200,data:{content:[{id:args.page,name:"Fixture"}],per_page:1,total:2}});
     }}};
     const go=(url,idx)=>{history.pushState({idx,key:"key"+idx},"",url);mount()};
     const Link=({to,children,...attrs})=>h("a",{...attrs,href:to,onClick:e=>{
       e.preventDefault();go(to,history.state.idx+1)
     }},children);
     function mount(){
       const author=new URLSearchParams(location.search).get("name")||"";
       const back=h("a",{href:"/",onClick:JMBack.link},"‹ 返回");
       const node=!location.search?h(Link,{to:"/?jm=love"},"进入纯爱"):
         h(JMPlus.Love,{R,Link,back,api,author,key:author||"love",render:rows=>h("div",null,"Fixture page "+rows[0].id)});
       dom.flushSync(()=>root.render(node));
     }
     history.replaceState({idx:0,key:"home"},"","/");addEventListener("popstate",mount);mount();
   });
   await page.getByText("进入纯爱").click();await visible("Fixture page 1");await click("下一页");await visible("Fixture page 2");
   await click("关注作者 · 0");await page.locator(".jm-manager input").fill("作者 甲");await click("关注");
   await page.locator(".jm-manager a").click();await visible("最新作品");
   await swipe();await visible("Fixture page 2");await page.locator(".jm-manager a").waitFor({timeout:4500});
   assert.equal(await page.locator(".jm-manager a").innerText(),"作者 甲");
   console.log("PASS Browser: author returns to the expanded follow list and page two of the love ranking");
   await swipe();assert.equal(await page.locator(".jm-manager").count(),0);await visible("Fixture page 2");
   await click("黑名单 · 0");await swipe();assert.equal(await page.locator(".jm-manager").count(),0);
   await swipe();await visible("进入纯爱");assert.equal(await page.evaluate(()=>JMBack.perform()),false);
   console.log("PASS Browser: follows, blacklist and love ranking collapse one level at a time, home remains native");
   await page.getByText("进入纯爱").click();await visible("Fixture page 1");await click("关注作者 · 1");
   assert(await page.evaluate(()=>JMBack.perform()));await page.locator(".jm-manager").waitFor({state:"detached",timeout:3000});
   await page.locator(".jm-love-head a").click();await visible("进入纯爱");
   assert.deepEqual(errors,[]);console.log("PASS Browser: Android back handler and the header share navigation");
   async function settings(){
     await boot();
     await page.evaluate(()=>{
       const R=req(9950),dom=req(17119),root=dom.createRoot(document.getElementById("root"));
       dom.flushSync(()=>root.render(R.createElement(JMPlus.Settings,{R})));
     });
     await page.locator(".jr-network summary").click();await click("诊断中心");
     assert.equal(await page.locator(".jd-panel").count(),1);
   }
   const report=()=>page.getByRole('textbox',{name:"报告预览"}).inputValue({timeout:4000});
   await settings();
   await click("本机自检");await visible("设置读写 正常 · 书架数据库 可读");
   await click("开始记录");await visible("记录中 · 最长 15 分钟");
   await swipe(355,114);assert.equal(await page.locator(".jd-panel").count(),0);
   await page.evaluate(()=>{
     JMPlus.report("api",new Error("HTTP 503"));
     JMDoctor.exception("js",new TypeError("private author + https://bad.example.org/account?t=secret"));
     JMDoctor.failure("download",{message:"decode",stack:"private value"});
   });
   await click("诊断中心");
   const live=await report();assert.match(live,/右侧手势/);assert.match(live,/HTTP 503/);assert.match(live,/下载 · 图片损坏/);
   assert.doesNotMatch(live,/private|secret|https:|example.org/);
   console.log("PASS Browser: run local settings and IndexedDB check, record across a back swipe, mask exception details");
   await settings();
   const last=await report();assert.match(last,/最近记录/);assert.match(last,/HTTP 503/);assert.match(last,/页面脚本 · 类型错误/);
   await click("查看本次异常");assert.doesNotMatch(await report(),/HTTP 503/);await click("查看最近记录");assert.equal(await report(),last);
   console.log("PASS Browser: after reloading, recorded diagnostics survive and stay separate from live errors");
   const file=page.waitForEvent("download",{timeout:5500});await click("导出 TXT");
   const dl=await file;assert(dl.suggestedFilename().endsWith(".txt"));assert.equal(fs.readFileSync(await dl.path(),"utf8"),last);
   await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async s=>{window.copied=s}}}));
   await click("复制报告");await visible("已复制预览中的报告");assert.equal(await page.evaluate(()=>window.copied),last);
   console.log("PASS Browser: downloaded TXT and simulated clipboard match the exact preview");
   await page.evaluate(()=>{window.Capacitor={isNativePlatform:()=>true,nativePromise:async(p,f,args)=>{
     window.captured=[p,f,args];return {uri:"file://private/ignored"}
   }}});
   await click("导出 TXT");await visible("已保存至 Documents");
   const native=await page.evaluate(()=>window.captured);assert.deepEqual(native.slice(0,2),["Filesystem","writeFile"]);assert.equal(native[2].data,last);
   await page.evaluate(()=>{Capacitor.nativePromise=async()=>{throw Error("private failure")}});
   await click("导出 TXT");await visible("无法写入文档目录");
   await click("清空记录");assert.equal(await report(),last);
   await click("清空记录");await visible("已清空诊断记录");
   assert.equal(await page.evaluate(()=>localStorage.getItem("jm.diagnostics.1")),null);
   await page.evaluate(()=>JMBack.perform());assert.equal(await page.locator(".jd-panel").count(),0);
   assert.deepEqual(errors,[]);console.log("PASS Browser: native bridge mock handles export and permission denial, confirmed clearing and system back");
   await boot();
   await page.setViewportSize({width:320,height:700});
   await page.evaluate(async()=>{
     JMBooks.bind({hostReady:true,logined:true,memberInfo:{uid:61}},service,()=>"comic_read",req(63751).wR);
     window.trilogy={id:"356900",name:"Offline fixture",series:[1,2,3].map(sort=>({sort,id:String(356900+sort)}))};
     await JMBooks.picker(trilogy,trilogy.id);
   });
   await click("第 1 话");await click("第 3 话");await click("下载所选 · 2");
   await visible("2 / 2 话已完成");
   await page.context().setOffline(true);const beforeJump=images;
   await click("离线阅读");
   const toc=page.getByRole("combobox",{name:"切换离线章节"});
   const chapterTitle=page.locator(".jb-reader .jb-bar strong");
   const onPage=async(n,c)=>{
     await page.waitForFunction(([n,c])=>document.querySelector(".jb-reader .jb-bar strong")?.textContent==="第 "+c+" 话"&&
       document.querySelector(".jb-page img")?.alt==="第 "+n+" 页"&&document.querySelector(".jb-page canvas"),[n,c],{timeout:5000});
   };
   await onPage(1,1);await click("下一页");await onPage(2,1);await click("下一页");await onPage(3,1);
   await visible("第 2 话未下载");assert.equal(await toc.locator("option").count(),2);
   assert(await page.getByRole("button",{name:"下一页",exact:true}).isDisabled());
   await page.keyboard.press("ArrowRight");await page.evaluate(()=>window.dispatchEvent(new CustomEvent("volumeKeyPressed",{detail:{direction:"down"}})));
   assert.equal(await chapterTitle.textContent(),"第 1 话");
   assert(await page.locator(".jb-foot").evaluate(x=>x.scrollWidth<=x.clientWidth+1));
   console.log("PASS Browser: missing offline chapters block page and hardware navigation at 320px");
   await toc.selectOption("356903");await onPage(1,3);
   await visible("第 2 话未下载");await page.keyboard.press("ArrowLeft");
   assert.equal(await chapterTitle.textContent(),"第 3 话");
   await toc.selectOption("356901");await onPage(3,1);assert.equal(images,beforeJump);
   console.log("PASS Browser: explicit offline chapter selection restores each bookmark with no image requests");
   await click("‹ 返回");await click("关闭");
   await page.evaluate(()=>JMBooks.picker(trilogy,trilogy.id));await click("下载所选 · 1");
   await visible("2 / 3 话已完成");await click("离线阅读");await onPage(3,1);
   await visible("第 2 话等待中");
   const secondOption=toc.locator('option[value="356902"]');
   // Test the native option itself, separate from its enabled parent select.
   assert.deepEqual(await secondOption.evaluate(o=>[o.disabled,o.matches(":disabled")]),[true,true]);
   await toc.evaluate(s=>{s.value="356902";s.dispatchEvent(new Event("change",{bubbles:true}))});
   assert.equal(await toc.inputValue(),"356901");assert.equal(await chapterTitle.textContent(),"第 1 话");
   await page.context().setOffline(false);
   await page.getByRole("button",{name:"下一话",exact:true}).waitFor({timeout:8500});
   assert.equal(await chapterTitle.textContent(),"第 1 话");
   assert.deepEqual(await secondOption.evaluate(o=>[o.disabled,o.matches(":disabled")]),[false,false]);
   await click("下一话");await onPage(1,2);await click("上一话");await onPage(3,1);
   assert.deepEqual(errors,[]);
   console.log("PASS Browser: queue completion updates the open reader without reopening or turning automatically");
   // Persist an interrupted download with one truncated WebP and one absent page.
   // The remaining, valid page and the reader's bookmark must survive a reload.
   await click("‹ 返回");await visible("3 / 3 话已完成");
   await page.evaluate(()=>new Promise((resolve,reject)=>{
     const db=indexedDB.open("jm-offline-v1",1);
     db.onerror=()=>reject(db.error);
     db.onsuccess=()=>{
       const tx=db.result.transaction(["tasks","pages"],"readwrite");
       const tasks=tx.objectStore("tasks"),pages=tx.objectStore("pages"),key="61/356900/356902";
       const row=tasks.get(key);
       row.onsuccess=()=>{
         const t=row.result;
         t.state="run";t.done=2;tasks.put(t,key);
         pages.put(new Blob(["RIFFxxxxWEBP"],{type:"image/webp"}),key+"/0");
         pages.delete(key+"/2");
       };
       tx.oncomplete=()=>{db.result.close();resolve()};
       tx.onabort=()=>reject(tx.error);
     };
   }));
   const beforeResume=images;
   await boot();
   await page.evaluate(async()=>{
     JMBooks.bind({hostReady:true,logined:true,memberInfo:{uid:61}},service,()=>"comic_read",req(63751).wR);
     await JMBooks.library();
   });
   await visible("已保留进度");assert.equal(images,beforeResume);
   await click("继续");await visible("3 / 3 话已完成");assert.equal(images-beforeResume,2);
   await page.context().setOffline(true);
   await click("继续阅读");await onPage(3,1);await click("下一话");await onPage(1,2);
   await click("下一页");await onPage(2,2);await click("下一页");await onPage(3,2);
   assert.equal(images-beforeResume,2);assert.deepEqual(errors,[]);
   console.log("PASS Browser: IndexedDB recovery replaces only the corrupt and absent pages, preserving offline resume");
   await page.context().setOffline(false);await boot();
   await page.evaluate(async()=>{
     const held={async fetchGet(...args){
       if(!window.releaseOld)await new Promise(resolve=>window.releaseOld=resolve);
       return service.fetchGet(...args);
     }};
     JMBooks.bind({hostReady:true,logined:true,memberInfo:{uid:62}},held,()=>"comic_read",req(63751).wR);
     await JMBooks.picker(book,book.id);
   });
   await click("全选");await click("下载所选 · 2");
   await page.waitForFunction(()=>!!window.releaseOld);
   await page.context().setOffline(true);await visible("联网后自动继续");
   await shown.nth(1).getByRole("button",{name:"暂停",exact:true}).click();
   await visible("已暂停");
   const beforeOnline=images;
   await page.context().setOffline(false);
   await visible("1 / 2 话已完成");
   await page.evaluate(()=>window.releaseOld());
   await click("离线阅读");await onPage(1,1);await click("‹ 返回");
   await visible("1 / 2 话已完成");await visible("已暂停");
   assert.equal(images-beforeOnline,3);assert.deepEqual(errors,[]);
   console.log("PASS Browser: reconnect bypasses a stalled response without restarting a manually paused download");
   // Keep a readable chapter alongside a failed page and a queued chapter.
   // Inject write errors, but use Chromium's own IndexedDB, renderer and buttons.
   await boot();
   const beforeFull=images;
   await page.evaluate(async()=>{
     const put=IDBObjectStore.prototype.put;
     let full=false;
     IDBObjectStore.prototype.put=function(value,key){
       if(this.name==="pages"&&key==="63/356800/356802/1")full=true;
       if(full)throw new DOMException("full","QuotaExceededError");
       return put.call(this,value,key);
     };
     book.series.push({id:"356803",sort:3});
     JMBooks.bind({hostReady:true,logined:true,memberInfo:{uid:63}},service,()=>"comic_read",req(63751).wR);
     await JMBooks.picker(book,book.id);
   });
   await click("全选");await click("下载所选 · 3");
   await visible("空间不足");await visible("已暂停");
   assert.match(await shown.nth(1).innerText(),/未完成 · 1\/3 页/);
   assert.match(await shown.nth(2).innerText(),/已暂停.*空间不足/);
   assert.equal(images-beforeFull,5);
   console.log("PASS Browser: a failed page and status write stop the queue at the last committed page");
   await boot();await page.context().setOffline(true);
   await page.evaluate(async()=>{
     const put=IDBObjectStore.prototype.put;
     window.restoreWrites=()=>IDBObjectStore.prototype.put=put;
     IDBObjectStore.prototype.put=function(value,key){
       if(this.name==="tasks")throw new DOMException("full","QuotaExceededError");
       return put.call(this,value,key);
     };
     JMBooks.bind({hostReady:true,logined:true,memberInfo:{uid:63}},service,()=>"comic_read",req(63751).wR);
     await JMBooks.library();
   });
   await visible("1 / 3 话已完成");await visible("空间不足");
   await click("离线阅读");await onPage(1,1);await click("下一页");await onPage(2,1);
   await click("‹ 返回");await page.context().setOffline(false);
   await visible("已暂停");assert.equal(images-beforeFull,5);
   console.log("PASS Browser: after a read-only restart the completed chapter still opens offline");
   await page.evaluate(()=>{window.restoreWrites()});
   await click("继续未完成");await visible("3 / 3 话已完成");
   assert.equal(images-beforeFull,10);assert.deepEqual(errors,[]);
   await click("继续阅读");await onPage(2,1);
   console.log("PASS Browser: freeing space and resuming requests only missing pages and preserves the bookmark");
   // Drive the packaged React controls against local responses. Never open the APK.
   await boot();
   const repo="zhenglezhengl-cmd/JM-Reader",requests=[];
   const apk=v=>"https://github.com/"+repo+"/releases/download/v"+v+"/JMComic-"+v+".apk";
   const latest="https://api.github.com/repos/"+repo+"/releases/latest";
   const manifest="https://raw.githubusercontent.com/"+repo+"/main/update/jmcomic.json";
   let limited=false,version="10";
   async function updateRoute(route){
     const url=route.request().url();requests.push(url);
     const limit=limited&&url===latest;
     await route.fulfill({status:limit?403:200,headers:{"Access-Control-Allow-Origin":"*"},
       json:limit?{}:{draft:false,prerelease:false,tag_name:"v"+version,assets:[{name:"JMComic-"+version+".apk",
         size:5659472,state:"uploaded",browser_download_url:apk(version)}]}});
   }
   await page.route(latest,updateRoute);await page.route(manifest,updateRoute);
   await page.evaluate(()=>{
     localStorage.setItem("jm.update.checked",String(Date.now()));
     localStorage.removeItem("jm.update.new");localStorage.removeItem("jm.update.retryAfter");
     const R=req(9950),dom=req(17119),root=dom.createRoot(document.getElementById("root"));
     function Screen(){
       JMPlus.useServices(R,{hostReady:false},()=>{});
       return R.createElement(JMPlus.Settings,{R});
     }
     dom.flushSync(()=>root.render(R.createElement(Screen)));
   });
   const downloadLink=page.getByRole("link",{name:"下载正式版 APK",exact:true});
   await click("检查更新");await visible("可更新至 10");
   assert.equal(await downloadLink.getAttribute("href"),apk("10"));
   limited=true;version="9";
   await click("检查更新");await visible("备用清单较旧");
   assert.equal(await downloadLink.getAttribute("href"),apk("10"));
   assert.deepEqual(requests,[latest,latest,manifest]);
   console.log("PASS Browser: an out-of-date fallback cannot remove the confirmed APK button");
   await page.context().setOffline(true);
   await click("检查更新");await visible("恢复后自动重试");
   assert.equal(await downloadLink.getAttribute("href"),apk("10"));assert.equal(requests.length,3);
   version="11";await page.context().setOffline(false);await visible("可更新至 11");
   assert.equal(await downloadLink.getAttribute("href"),apk("11"));
   assert.deepEqual(requests,[latest,latest,manifest,manifest]);assert.deepEqual(errors,[]);
   console.log("PASS Browser: reconnect refreshes the APK button once without hitting the rate-limited API");
   // Simulate a failed local read while writes would still succeed.
   await page.evaluate(()=>localStorage.setItem("jm.lists.v1",JSON.stringify({follow:["青山"],tag:["旅行"]})));
   await boot();
   await page.evaluate(()=>{
     const R=req(9950),dom=req(17119),root=dom.createRoot(document.getElementById("root"));
     dom.flushSync(()=>root.render(R.createElement(JMPlus.Lists,{R})));
   });
   await click("关注作者 · 1");
   const draft=page.locator(".jm-manager input");
   await draft.fill("远山");
   await page.evaluate(()=>{
     const get=Storage.prototype.getItem;
     window.restoreReads=()=>{Storage.prototype.getItem=get};
     Storage.prototype.getItem=function(k){
       if(k==="jm.lists.v1")throw new DOMException("unavailable","SecurityError");
       return get.call(this,k);
     };
   });
   await click("关注");await visible("保存失败，无法读取本机名单");
   assert.equal(await draft.inputValue(),"远山");await visible("青山");
   const readLists=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("jm.lists.v1")));
   await page.evaluate(()=>window.restoreReads());
   assert.deepEqual(await readLists(),{follow:["青山"],tag:["旅行"]});
   await click("重新读取名单");await click("关注");await visible("关注作者 · 2");
   assert.equal(await draft.inputValue(),"");
   assert.deepEqual(await readLists(),{follow:["青山","远山"],tag:["旅行"]});
   console.log("PASS Browser: a failed list read keeps the draft and both lists intact through retry");
   const other=await context.newPage();
   await other.route("**/*",route=>route.fulfill({contentType:"text/html",body:"<!doctype html>"}));
   await other.goto("https://local.example.org/");
   await other.evaluate(()=>localStorage.setItem("jm.lists.v1",JSON.stringify({follow:["晚风"],tag:["旅行",null]})));
   await visible("晚风");await click("黑名单 · 1");await visible("暂时只读");
   assert.ok(await page.getByRole("button",{name:"移除 旅行"}).isDisabled());
   await draft.fill("星空");await click("添加");await visible("黑名单 · 2");
   assert.deepEqual(await readLists(),{follow:["晚风"],tag:["旅行",null],title:["星空"]});
   await other.evaluate(()=>localStorage.removeItem("jm.lists.v1"));await visible("黑名单 · 0");
   await visible("尚未添加屏蔽规则");assert.deepEqual(errors,[]);
   console.log("PASS Browser: storage events refresh the list and an unreadable category stays protected");
   // Mount the packaged shelf with a fixed list and another page sharing its storage.
   await page.bringToFront();await boot();
   const pinKey="jm.reader.stars.1.comic.42";
   await page.evaluate(k=>{
     localStorage.setItem(k,'["1","4"]');
     const R=req(9950),dom=req(17119),h=R.createElement;
     const data={list:[1,2,3,4].map(id=>({id,name:"样书"+id})),folder_list:[],
       jmSource:{owner:"42",paged:false,folder_id:"",o:"mr",page:1}};
     function Shelf(){
       const [edit,setEdit]=R.useState({edit:false,folder_id:"",o:"mr"});
       const model=JMShelf.use(R,{kind:"comic",data,edit,setEdit,user:{uid:42},loggedIn:true,
         page:1,paged:false,setPage:()=>{}});
       return h("div",{className:model.wrapper},model.toolbar,model.books.map(b=>
         h("div",{key:b.id,style:{position:"relative",minHeight:48}},b.name,model.pin(b))));
     }
     const root=dom.createRoot(document.getElementById("root"));
     dom.flushSync(()=>root.render(h(Shelf)));
     const put=Storage.prototype.setItem;
     Storage.prototype.setItem=function(key,v){
       if(key===k)throw new DOMException("full","QuotaExceededError");
       return put.call(this,key,v);
     };
     window.restorePins=()=>{Storage.prototype.setItem=put};
   },pinKey);
   const readPins=()=>page.evaluate(k=>localStorage.getItem(k),pinKey);
   await click("取消置顶 样书1");await click("置顶 样书2");await visible("置顶更改尚未保存");
   assert.equal(await readPins(),'["1","4"]');
   await page.evaluate(()=>window.restorePins());
   await other.evaluate(k=>localStorage.setItem(k,'["1","3"]'),pinKey);
   await page.getByRole("button",{name:"取消置顶 样书3"}).waitFor({timeout:5000});
   assert.equal(await readPins(),'["1","3"]');
   await click("重试保存置顶");await click("置顶");
   assert.deepEqual(JSON.parse(await readPins()),["3","2"]);
   assert.equal(await page.locator(".jm-pin").count(),2);
   console.log("PASS Browser: retry merges pending pins with another page's edits without background writes");
   await other.evaluate(k=>localStorage.setItem(k,"{"),pinKey);await visible("无法完整读取置顶记录");
   await click("取消置顶 样书3");assert.equal(await readPins(),"{");
   await page.evaluate(k=>localStorage.setItem(k,'["4"]'),pinKey);
   await click("重新读取置顶");
   await page.getByRole("button",{name:"取消置顶 样书4"}).waitFor({timeout:5000});
   assert.equal(await page.locator(".jm-pin").count(),1);assert.equal(await readPins(),'["4"]');
   assert.deepEqual(errors,[]);
   console.log("PASS Browser: a broken pin record cannot be overwritten and can be reloaded in the saved filter");
   // Exercise the packaged shelf and toolbar. Simulate the dialogs and server writes.
   await boot();
   await page.evaluate(()=>{
     const R=req(9950),dom=req(17119),h=R.createElement;
     const data={list:[101,102,103].map(id=>({id,name:"样书"+id})),folder_list:[{FID:"22",name:"长篇"}],
       jmSource:{owner:"42",paged:false,folder_id:"21",o:"mr",page:1}};
     window.writes=[];
     // Like the app's modal layer, the fixture must sit above the sticky batch toolbar.
     const modal={ref:node=>{if(node&&!node.open)node.showModal()}};
     function Batch(){
       const [edit,setEdit]=R.useState({edit:false,folder_id:"21",folder_name:"短篇",o:"mr"});
       const [dialogs,dialog]=R.useState({}),[notice,notify]=R.useState("");
       const m=JMShelf.use(R,{kind:"comic",data,edit,setEdit,dialog,notify,user:{uid:42},loggedIn:true,
         page:1,paged:false,setPage:()=>{},loading:()=>{},clear:()=>{},commit:()=>{},
         load:async q=>JMShelf.receive(q,data,()=>{}),
         remove:async ids=>{writes.push(["remove",ids]);return {status:"ok",type:"remove"}},
         move:async (folder,ids)=>{writes.push(["move",folder.folder_id,ids]);return {status:"ok"}}});
       const d=m.moveProps;
       return h("div",{className:m.wrapper},m.toolbar,h("p",null,notice),
         edit.alert&&h("dialog",modal,h("button",{onClick:()=>m.alertProps.handleAction("mark",edit.aid)},edit.message)),
         dialogs.folder&&h("dialog",modal,
           h("button",{onClick:()=>d.setEditFolder({folder_id:"22",folder_name:"长篇"})},"选择长篇"),
           // Production move dialogs close first, then confirm within this same event.
           d.editFolder.folder_id&&h("button",{onClick:()=>{
             d.setDialogOpen({folder:false});d.handleEditFolder("move");
           }},"确认移动")));
     }
     const root=dom.createRoot(document.getElementById("root"));
     dom.flushSync(()=>root.render(h(Batch)));
   });
   await click("批量管理");await click("全选结果");await click("取消收藏");await visible("确认取消这 3 项收藏");
   await other.evaluate(()=>localStorage.setItem("jm.lists.v1",JSON.stringify({id:["102"]})));
   await visible("请重新确认选择");await visible("已选 2 / 2");
   assert.equal(await page.getByText("确认取消这 3 项收藏").count(),0);
   assert.deepEqual(await page.evaluate(()=>window.writes),[]);
   console.log("PASS Browser: a new blacklist entry dismisses the outdated confirmation without a write");
   await click("移动到文件夹");await click("选择长篇");await click("确认移动");await visible("已移动");
   assert.deepEqual(await page.evaluate(()=>window.writes),[["move","22","101,103"]]);
   await other.close();assert.deepEqual(errors,[]);
   console.log("PASS Browser: fresh confirmation moves exactly the two remaining visible works");
   await boot();
   // Load the virtual image component and its render queue directly from the reader chunk.
   // The store, chapter layout and Swiper are fixtures. React and the WebP renderer are real.
   const chunk=read('static/js/2914.f2beecca.chunk.js');
   const queue=chunk.slice(chunk.indexOf("const X=new class"),chunk.indexOf("var Q=n(50965)"));
   const imageComponent=chunk.slice(chunk.indexOf("function ee(e){let t=e.nextElementSibling"),chunk.lastIndexOf("}}]);"));
   assert.ok(queue.startsWith("const X=")&&imageComponent.includes("const te="));
   await page.addScriptTag({content:"(()=>{const u=req(9950),D=req(44414),U=req(63751),l={A:()=>null};"+
     queue+imageComponent+";window.OrdinaryImage=te})()"});
   await page.addStyleTag({content:"html,body,#root{height:auto!important;overflow:visible!important;scroll-behavior:auto!important}#root{min-height:3000px}"});
   await page.evaluate(()=>{
     const R=req(9950),dom=req(17119),root=dom.createRoot(document.getElementById("root"));
     const chapter="356977",album="356976",story=data(chapter);
     const swiper={activeIndex:0,slideTo(n){this.activeIndex=n}};
     const list={current:{scrollToIndex(){}}},slider={current:{swiper}};
     const k=JMBooks.pageKey(album,chapter);
     window.position=()=>{dispatchEvent(new Event('pagehide'));return JMBooks.readPos(k)};
     window.seek=(n,f)=>JMBooks.savePos(k,n,f);
     function Reader({n,vertical,show,version}){
       JMBooks.usePosition(R,album,chapter,story,story.images,vertical,list,slider,1,()=>{});
       const image=story.images[n].image+version;
       return R.createElement(OrdinaryImage,{key:image,index:n,page:n+1,image,aid:chapter,
         scrambleId:story.scramble_id,shouldRender:show});
     }
     window.draw=(n,vertical=false,show=true,version="")=>{
       swiper.activeIndex=n;
       dom.flushSync(()=>root.render(R.createElement(Reader,{n,vertical,show,version})));
     };
     window.activePage=()=>swiper.activeIndex;
     seek(1,.45);draw(1);swiper.activeIndex=0;
   });
   await page.waitForFunction(()=>activePage()===1&&document.querySelector('[data-jm-chapter="356977"][data-jm-index="1"][data-jm-ready="1"]'));
   assert.deepEqual(await page.evaluate(()=>position()),{p:1,f:.45});
   offline=true;
   await page.evaluate(()=>draw(2));
   await page.waitForFunction(()=>{const img=document.querySelector('[data-jm-index="2"][data-jm-ready="0"] img');return img?.complete&&!img.naturalWidth});
   assert.deepEqual(await page.evaluate(()=>position()),{p:1,f:.45});
   offline=false;
   await page.evaluate(()=>draw(2,false,true,"?retry=1"));
   await page.waitForFunction(()=>document.querySelector('[data-jm-index="2"][data-jm-ready="1"]'));
   assert.deepEqual(await page.evaluate(()=>position()),{p:2,f:0});
   console.log("PASS Browser: the ordinary reader preserves a same-page offset and skips broken WebP images until retry succeeds");
   await page.evaluate(async()=>{
     seek(1,.35);draw(1,true,false,"?late=1");
     for(let i=0;i<105;i++)await new Promise(requestAnimationFrame);
   });
   assert.deepEqual(await page.evaluate(()=>position()),{p:1,f:.35});
   await page.evaluate(()=>draw(1,true,true,"?late=1"));
   await page.waitForFunction(()=>{
     const r=document.querySelector('[data-jm-index="1"][data-jm-ready="1"]')?.getBoundingClientRect();
     return r&&r.height>100&&Math.abs(r.top+r.height*.35)<2;
   });
   assert.deepEqual(errors,[]);
   console.log("PASS Browser: a delayed vertical image restores the saved in-page offset after the frame budget expires");
   await boot();
   const member=read('static/js/8346.6f22d6d6.chunk.js');
   assert.equal((member.match(/JMPlus\.Settings,\{[^}]+filters:true/g)||[]).length,1);
   assert.ok(member.includes('filters:true}),(0,K.jsx)("ul",{className:"pt-1 text-base"'));
   assert.ok(!read('static/js/5169.f3744612.chunk.js').includes('filters:true'));
   await page.evaluate(()=>{
     const R=req(9950),dom=req(17119),root=dom.createRoot(document.getElementById("root"));
     window.showChoices=mode=>dom.flushSync(()=>root.render(R.createElement("div",
       {className:"jm-account","data-page":mode},
       R.createElement(JMPlus.Settings,{R,compact:mode==="home",filters:mode==="settings"}))));
     showChoices("home");
   });
   const switches=page.getByRole('switch',{name:/屏蔽 (NTR|AI)/});
   assert.equal(await switches.count(),0);
   await page.evaluate(()=>showChoices("profile"));assert.equal(await switches.count(),0);
   await page.evaluate(()=>showChoices("settings"));assert.equal(await switches.count(),2);
   for(const width of [320,390,430]){
     await page.setViewportSize({width,height:810});
     for(const dark of [false,true]){
       const result=await page.evaluate(dark=>{
         document.documentElement.classList.toggle('dark',dark);
         const panel=document.querySelector('.jm-content-prefs'),style=getComputedStyle(panel);
         return [document.documentElement.scrollWidth<=innerWidth,style.backdropFilter.includes('blur'),
           [...panel.querySelectorAll('button')].every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth)];
       },dark);
       assert.deepEqual(result,[true,true,true],width+"px dark="+dark);
       if(width===390&&process.env.JM_SHOTS)await page.screenshot({path:path.join(process.env.JM_SHOTS,dark?"dark.png":"light.png")});
     }
   }
   await switches.first().click();assert.equal(await switches.first().getAttribute('aria-checked'),'false');
   assert.equal(await switches.last().getAttribute('aria-checked'),'true');
   await page.evaluate(()=>{showChoices("home");showChoices("settings")});
   assert.equal(await switches.first().getAttribute('aria-checked'),'false');
   assert.deepEqual(errors,[]);
   console.log("PASS Browser: content switches are settings-only, independently persistent, 320/390/430px light and dark");
 }catch(e){
   console.log('Test screen',await page.locator('body').innerText().catch(()=>""),errors);
   throw e
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
