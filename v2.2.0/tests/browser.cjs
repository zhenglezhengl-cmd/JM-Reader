// Usage: NODE_PATH=... CHROME=... node browser.cjs path/to/assets/public
// Exercise the actual APK's program, IndexedDB, blob URLs, renderer and fullscreen with synthetic pages.
const {chromium}=require("playwright-core"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.argv[2],read=f=>fs.readFileSync(path.join(root,f),"utf8");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",headless:true});
 const page=await browser.newPage({viewport:{width:390,height:800}});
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
   await page.setViewportSize({width:850,height:480});await page.waitForFunction(()=>document.querySelectorAll(".jb-page canvas").length===2);
   await click("沉浸");await page.locator('.jb-immersive').waitFor({timeout:3000});
   await page.mouse.click(440,208);await click("下一话");await visible("第 2 话");
   await click("‹ 返回");await click("缓存管理");await click("清空临时缓存");await click("‹ 返回");
   await visible("2 / 2 话已完成");console.log("PASS Browser: dual page, immersive view, next chapter and cache isolation");
   await click("删除");await click("取消");await visible("2 / 2 话已完成");
   await click("删除");await click("确认删除");await visible("1 / 1 话已完成");
   assert.equal(images,zero);console.log("PASS Browser: cancel deletion then remove a single chapter");
   await click("关闭");await page.context().setOffline(false);offline=false;
   await page.setViewportSize({width:360,height:760});
   await page.evaluate(()=>JMBooks.online(book,"356800","356801",data("356801")));
   await page.locator(".jb-page canvas").waitFor({timeout:5500});
   await page.waitForFunction(()=>document.querySelector('.jb-reader')&&document.querySelector('.jb-page img')?.naturalWidth>0);
   await click("下载");await visible("已加入离线书架");await click("关闭");
   await page.evaluate(()=>JMBooks.library());await visible("2 / 2 话已完成");
   assert.deepEqual(errors,[]);console.log("PASS Browser: online reader and download into the same library");
   const cdp=await page.context().newCDPSession(page);
   await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
   const swipe=async(x=355,y=345,dx=100,dy=0)=>{
     const at=(type,k)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x:x-k*dx,y:y+k*dy,id:1}]});
     await at("touchStart",0);
     for(const i of [.24,.5,.75,1])await at("touchMove",i);
     await at("touchEnd",1);
     await page.waitForTimeout(440);
     assert.equal(await page.locator(".jm-edge").count(),0);
   };
   await click("删除");await swipe();await visible("2 / 2 话已完成");
   await click("缓存管理");await swipe();await visible("2 / 2 话已完成");
   await click("离线阅读");await page.locator('.jb-page canvas').first().waitFor({timeout:5000});
   await swipe(355,410,10,112);assert.equal(await page.locator(".jb-reader").count(),1);
   await swipe(255);assert.equal(await page.locator(".jb-reader").count(),1);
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
 }catch(e){
   console.log('Test screen',await page.locator('body').innerText().catch(()=>""),errors);
   throw e
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
