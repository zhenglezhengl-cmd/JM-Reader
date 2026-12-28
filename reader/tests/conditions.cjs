// Reproduce plausible failure conditions with production scripts and no live account.
const fs=require("node:fs"),assert=require("node:assert/strict");
const helpers=fs.readFileSync(__dirname+"/network.cjs","utf8").split("let count=0;")[0];
const simulate=new Function("require","process",helpers+";return simulate")(require,process);
const previous=process.argv[3]==='previous';
const next=previous?'2.2.1':'2.2.2',name='JMComic-'+next+'.apk';
const href='https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v'+next+'/'+name;
const data={draft:false,prerelease:false,tag_name:'v'+next,assets:[{name,state:"uploaded",size:5e6,browser_download_url:href}]};
(async()=>{
 const h=simulate();await h.boot();
 const ctx=h.context,plus=ctx.JMPlus;
 const R={createElement:(type,props,...children)=>({type,props,children}),useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:f=>f()};
 const cfg={hostReady:true,host:h.net.snapshot().active,imgSource:'1',app_img_shunt:'1',setting:{img_host:'https://images.example.org',app_shunts:[{key:1}]}};
 const flat=n=>!n?[]:Array.isArray(n)?n.flatMap(flat):[n,...(n.children?flat(n.children):[])];
 const view=()=>flat(plus.Tools({R}));
 const images=[];
 ctx.Image=class{
   set src(url){
     images.push(url);
     const blocked=this.crossOrigin==='anonymous'||url.includes("nopic-.gif");
     this.naturalWidth=blocked?0:28;
     ctx.setTimeout(()=>blocked?this.onerror?.():this.onload?.(),40)
   }
 };
 h.behaviour.probe=({host})=>host==='api.github.com'?{status:403}:{body:data};
 plus.useServices(R,cfg,()=>{});await h.untilIdle();
 const contents=view().filter(x=>typeof x==='string').join(' ');
 if(previous){
   assert.match(contents,/登录失效或访问受限/);assert.match(contents,/图片测速失败/);
   console.log('REPRO 旧版在 GitHub 403 下显示登录失效；固定图片缺失或无跨域授权时测速失败。');
 }else{
   assert.doesNotMatch(contents,/登录失效/);assert.ok(view().find(x=>x.props?.href===href));
   assert.match(contents,/图片线路 1 · 40 ms/);
   console.log('PASS 相同环境下更新源返回 403 时切换到仓库清单，普通图片加载成功');
 }
})().catch(e=>{console.error(e);process.exitCode=1})
