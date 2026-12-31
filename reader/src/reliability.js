// JMComic. Keep diagnostic text strictly independent of exception details and user data.
(()=>{
  "use strict";
  const plus=window.JMPlus,net=window.JMNet,VERSION="@VERSION@";
  const listeners=new Set(),events=[];
  let revision=0;
  function emit(){revision++;for(const f of listeners)f(revision)}
  function watch(R){
    const [,refresh]=R.useState(revision);
    R.useEffect(()=>{listeners.add(refresh);refresh(revision);return ()=>listeners.delete(refresh)},[]);
  }
  const labels={api:"接口",image:"图片",love:"纯爱",author:"作者作品",update:"更新",card:"漫画",group:"栏目",ui:"页面"};
  const reasons={offline:"网络已断开",timeout:"请求超时",access:"登录失效或访问受限",rate:"请求过于频繁",
    server:"服务器暂时不可用",format:"返回数据格式异常",render:"页面显示异常",network:"连接失败",business:"服务端未接受请求"};
  function reason(error){
    const m=String(error?.message||"");
    if(window.navigator?.onLine===false||m==="offline")return "offline";
    if(/timeout|timed out|超时/i.test(m))return "timeout";
    if(/HTTP (401|403)/.test(m))return "access";
    if(/HTTP 429/.test(m))return "rate";
    if(/HTTP 5\d\d/.test(m))return "server";
    if(/格式|无效|书目|JSON|invalid/i.test(m)||error?.name==="SyntaxError")return "format";
    if(m==="render")return "render";
    if(/^HTTP /.test(m))return "business";
    return "network";
  }
  function report(area,error){
    const code=reason(error),source=Object.hasOwn(labels,area)?labels[area]:labels.ui;
    const status=/^HTTP (\d{3})$/.exec(String(error?.message||""))?.[1];
    window.JMDoctor?.log(area,code,0,Number(status));
    const external=area==="update"||area==="image";
    const text=external&&code==="access"?(area==="update"?"更新源访问受限":"图片源访问受限"):reasons[code];
    const line=new Date().toISOString().slice(11,19)+" "+source+" · "+text+(external&&status?" ("+status+")":"");
    if(line!==events[0]){events.unshift(line);events.length=Math.min(events.length,16);emit()}
    return text;
  }
  function summary(){
    const snap=net.snapshot(),lines=snap.lines.map((r,i)=>"线路 "+(i+1)+(r.host===snap.active?"（当前）":"")+" "+
      (r.failed?"连接失败":r.ms==null?"未测":r.ms+" ms")+(r.rate==null?"":" · "+r.rate+"%"));
    return ["JMComic "+VERSION+" · UTC",...lines,imageText,...events].join("\n");
  }
  // Render JSX inside a child so errors thrown while constructing the subtree are caught as well.
  const boundaries=new WeakMap();
  function Draw({draw}){return draw()}
  function guard(R,key,draw,source,area="group"){
    if(!R.Component)return draw();
    let Boundary=boundaries.get(R);
    if(!Boundary){
      Boundary=class extends R.Component{
        constructor(p){super(p);this.state={broken:false}}
        static getDerivedStateFromError(){return {broken:true}}
        componentDidCatch(){report(this.props.area,Error("render"))}
        componentDidUpdate(prev){
          if(this.state.broken&&prev.source!==this.props.source)this.setState({broken:false})
        }
        render(){
          if(!this.state.broken)return R.createElement(Draw,{draw:this.props.draw});
          return R.createElement("button",{type:"button",className:"jm-local-retry",onClick:()=>this.setState({broken:false})},
            this.props.area==="card"?"重新显示漫画":"栏目显示失败，点此重试")
        }
      };
      boundaries.set(R,Boundary);
    }
    return R.createElement(Boundary,{key,draw,source,area});
  }

  // GitHub latest release. Never open a URL supplied directly by JSON.
  const repo="zhenglezhengl-cmd/JM-Reader",root="https://github.com/"+repo+"/releases";
  const latest="https://api.github.com/repos/"+repo+"/releases/latest";
  const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
  const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  let updateText="当前版本 "+VERSION,offer=null,checking=null,automaticAt=0,retryOnline=false;
  function newer(version,base){
    return Number(version)>Number(base);
  }
  function release(data){
    const match=typeof data?.tag_name==="string"&&/^v([1-9]\d{0,8})$/.exec(data.tag_name);
    if(!match||data.draft!==false||data.prerelease!==false)throw Error("格式");
    const version=match[0].slice(1);
    const name="JMComic-"+version+".apk",url=root+"/download/v"+version+"/"+name;
    if(!Array.isArray(data.assets)||!data.assets.some(a=>a?.name===name&&a.state==="uploaded"&&Number.isSafeInteger(a.size)&&a.size>0&&a.browser_download_url===url))
      throw Error("格式");
    return newer(version,VERSION)?{version,url}:null;
  }
  // Only accept public metadata. The APK link is reconstructed from a fixed repository.
  const raw="https://raw.githubusercontent.com/"+repo+"/main/update/jmcomic.json";
  const cdn="https://cdn.jsdelivr.net/gh/"+repo+"@main/update/jmcomic.json";
  const delayKey="jm.update.retryAfter";
  async function lookup(url,ms,parent){
    return net.timed(ms,parent,async signal=>{
      const r=await fetch(url,{credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",cache:"no-store",signal});
      // Some WebView bridges deliver headers even after cancellation.
      if(signal.aborted)throw Error("cancelled");
      if(!r.ok){
        if(url===latest&&(r.status===403||r.status===429)){
          const retry=Number(r.headers?.get?.("Retry-After"))*1000;
          const reset=Number(r.headers?.get?.("X-RateLimit-Reset"))*1000-Date.now();
          const cooldown=Math.min(86400000,Math.max(60000,retry||0,reset||0));
          save(delayKey,String(Date.now()+cooldown));
        }
        throw Error("HTTP "+r.status);
      }
      const data=await r.json();
      if(signal.aborted)throw Error("timeout");
      return release(data);
    });
  }
  async function available(signal){
    const until=Number(read(delayKey)),remaining=until-Date.now();
    const skip=remaining>0&&remaining<=86400000;
    let first=null;
    for(const url of skip?[raw,cdn]:[latest,raw,cdn]){
      if(signal.aborted||window.navigator?.onLine===false)throw Error("offline");
      try{
        const info=await lookup(url,url===latest?4300:3600,signal);
        return {info,backup:url!==latest};
      }catch(err){
        if(signal.aborted)throw Error("offline");
        first??=err;
        report("update",err);
      }
    }
    throw first||Error("offline");
  }
  function check(manual=false){
    if(checking)return checking;
    if(!manual&&window.navigator?.onLine===false)return;
    if(!manual&&!retryOnline){
      const age=Date.now()-Number(read("jm.update.checked")||0);
      if(age>=0&&age<21600000&&!read("jm.update.new"))return;
      const since=Date.now()-automaticAt;
      if(automaticAt&&since>=0&&since<300000)return;
    }
    const controller=new AbortController(),cancel=()=>controller.abort();
    window.addEventListener?.("offline",cancel);
    retryOnline=false;automaticAt=Date.now();updateText="正在检查正式版…";
    checking=available(controller.signal).then(({info,backup})=>{
      if(controller.signal.aborted)throw Error("offline");
      window.JMDoctor?.log("update",backup?"fallback":info?"available":"fresh");
      // A mirror can lag behind a release. Only GitHub Latest can withdraw an
      // offer already confirmed in this session or cache a negative for 6 h.
      if(backup&&offer&&(!info||newer(offer.version,info.version))){
        updateText="备用清单较旧，保留上次确认的 "+offer.version+" 下载链接";
      }else{
        offer=info;
        updateText=info?"可更新至 "+info.version+(backup?" · 备用清单":""):
          backup?"备用清单暂未发现新版":"已是最新正式版";
      }
      save("jm.update.checked",backup?"":String(Date.now()));
      save("jm.update.new",offer?.version||"");
    }).catch(e=>{
      retryOnline=controller.signal.aborted||window.navigator?.onLine===false;
      const why=report("update",retryOnline?Error("offline"):e);
      updateText="检查更新失败 · "+why+(retryOnline?"，恢复后自动重试":"")+
        (offer?"，保留上次链接":retryOnline?"":"，可打开发布页");
      save("jm.update.checked","");
    }).finally(()=>{
      window.removeEventListener?.("offline",cancel);
      checking=null;emit();
      // The online event may have arrived before the failed check settled.
      if(retryOnline&&window.navigator?.onLine!==false&&!window.document?.hidden)return check();
    });
    emit();return checking;
  }

  // Probe only shunts advertised in settings. Never send reader URLs or credentials.
  let imageText="图片线路 · 等待配置",job=null,config=null,apply=null,chosen="",held=false,lastTest=0;
  const now=()=>typeof performance!=="undefined"?performance.now():Date.now();
  const keys=s=>Array.isArray(s?.app_shunts)?[...new Set(s.app_shunts.map(x=>String(x?.key)).filter(k=>/^[1-9]\d{0,5}$/.test(k)))].slice(0,8):[];
  // No canvas or pixel reads: a regular image load works on CDNs without CORS.
  // Sample only fixed public placeholder paths. Never replay personal URLs.
  const samples=["/media/users/nopic-Male.gif","/media/users/nopic-Female.gif","/media/users/nopic-.gif"];
  function imageBase(value){
    if(typeof value!=="string")throw Error("无效图片线路");
    const text=value.trim();
    if(!text||/[\\\s]/.test(text))throw Error("无效图片线路");
    const u=new URL(text.startsWith("//")?"https:"+text:text.includes("://")?text:"https://"+text);
    if(u.protocol!=="https:"||!net.validHost(u.hostname)||u.port||u.username||u.password||u.search||u.hash||
       !/^\/[a-zA-Z0-9._~\/-]*$/.test(u.pathname))throw Error("无效图片线路");
    return u.origin+u.pathname.replace(/\/+$/,"");
  }
  function sample(base,path,signal){
    return new Promise((resolve,reject)=>{
      if(signal.aborted){reject(Error("cancelled"));return}
      const img=new Image(),begin=now();
      const cleanup=()=>{img.onload=img.onerror=null;signal.removeEventListener("abort",stop)};
      const stop=()=>{cleanup();img.removeAttribute?.("src");reject(Error("timeout"))};
      signal.addEventListener("abort",stop,{once:true});
      img.referrerPolicy="no-referrer";
      img.onload=()=>{cleanup();img.naturalWidth>0?resolve(Math.max(1,Math.round(now()-begin))):reject(Error("无效图片"))};
      img.onerror=()=>{cleanup();reject(Error("image"))};
      img.src=base+path+"?v="+Date.now();
    });
  }
  async function measure(origin,signal){
    const base=imageBase(origin);
    let err;
    for(const path of samples){
      if(signal.aborted)throw Error("cancelled");
      try{return await net.timed(2200,signal,s=>sample(base,path,s))}
      catch(e){err=e}
    }
    throw err;
  }
  // If placeholder files are unavailable, show actual page timings separately, never as a probe win.
  function observed(origin){
    try{
      const prefix=imageBase(origin)+"/media/";
      const loaded=new Set(Array.from(document.images).filter(i=>i.complete&&i.naturalWidth>0).map(i=>i.currentSrc||i.src));
      const durations=performance.getEntriesByType("resource").filter(x=>x.initiatorType==="img"&&
        x.name.startsWith(prefix)&&loaded.has(x.name)&&x.duration>=5&&now()-x.startTime<=120000)
        .slice(-9).map(x=>x.duration).sort((a,b)=>a-b);
      return Math.round(durations[Math.floor(durations.length/2)]||0);
    }catch{return 0}
  }
  function resetImages(){
    job?.abort();job=null;lastTest=0;chosen="";imageText="图片线路 · 等待重测";emit();
  }
  function manualImage(){
    resetImages();held=true;imageText="图片线路 · 手动选择";emit()
  }
  async function testImages(force=false){
    const cfg=config,update=apply,current=String(cfg?.app_img_shunt),s=cfg?.setting,options=keys(s);
    if(!cfg?.hostReady||!net.snapshot().ready||current==="0"||!update)return;
    if(window.navigator?.onLine===false){imageText="网络已断开，保留原线路";emit();return}
    if(!options.length&&s?.img_host&&/^[1-9]\d{0,5}$/.test(current))options.push(current);
    if(!options.length)return;
    if(force)held=false;
    if(job||held||(!force&&lastTest&&Date.now()-lastTest<600000))return;
    const group=new AbortController();job=group;lastTest=Date.now();imageText="图片线路 · 测速中";emit();
    const found=[],probes=new Map();let index=0,timeouts=0,errors=0;
    const unchanged=()=>job===group&&!group.signal.aborted;
    const runner=async()=>{
      while(index<options.length&&!group.signal.aborted){
        const key=options[index++];
        try{
          const host=key===current&&String(cfg.imgSource)===current&&s.img_host?s.img_host:
            await net.timed(3800,group.signal,signal=>net.imageOrigin(key,cfg.lang,signal));
          if(!unchanged())return;
          const base=imageBase(host);
          if(!probes.has(base))probes.set(base,net.timed(6800,group.signal,signal=>measure(base,signal)));
          const ms=await probes.get(base);
          if(unchanged())found.push({key,ms});
        }catch(e){
          if(unchanged()){
            if(reason(e)==="timeout")timeouts++;else errors++;
            report("image",e);
          }
        }
      }
    };
    await Promise.all([runner(),runner(),runner()]);
    if(job!==group)return;
    job=null;
    if(config?.host!==cfg.host||String(config?.app_img_shunt)!==current||held){
      lastTest=0;imageText="配置已变更，使用当前图片源";emit();return
    }
    const best=found.sort((a,b)=>a.ms-b.ms||Number(b.key===current)-Number(a.key===current))[0],old=found.find(v=>v.key===current);
    if(!best){
      const ms=observed(s.img_host);
      imageText=(ms?"当前页图片中位耗时 "+ms+" ms · ":"")+"测速未通过，保留原线路（超时 "+timeouts+"，失败 "+errors+"）";
      emit();return
    }
    const pick=!force&&old&&old.ms<=best.ms+40?old:best;
    window.JMDoctor?.log("image","ok",pick.ms);
    chosen=pick.key;
    imageText="图片线路 "+chosen+" · "+pick.ms+" ms（"+found.length+"/"+options.length+" 可用）";
    if(chosen!==current&&!/read/i.test(window.location?.pathname||"")){
      update(prev=>prev.host===cfg.host&&String(prev.app_img_shunt)===current&&!held?
        {...prev,express:"",app_img_shunt:pick.key}:prev);
    }
    emit();
  }
  function readerKey(entries,previous){
    const list=keys({app_shunts:entries});
    if(!held&&list.includes(chosen))return chosen;
    return list.includes(String(previous))?String(previous):list[0]||"1";
  }
  function useServices(R,g,setConfig){
    R.useEffect(()=>{
      config=g;apply=setConfig;
      
      const run=()=>{if(!window.document?.hidden){check();if(g.hostReady)testImages()}};
      let timer=setTimeout(run,1000);
      const unsubscribe=net.listen(state=>{
        if(!lastTest&&!state.busy&&state.ready&&state.phase==="已连接"){
          clearTimeout(timer);timer=setTimeout(run,1000);
        }
      });
      window.addEventListener?.("online",run);
      window.document?.addEventListener?.("visibilitychange",run);
      return ()=>{unsubscribe();clearTimeout(timer);window.removeEventListener?.("online",run);window.document?.removeEventListener?.("visibilitychange",run)};
    },[g.hostReady,g.setting,g.host,g.app_img_shunt,g.imgSource,g.lang]);
  }
  function Tools({R,compact=false,grouped=false}){
    const download=offer?.url;
    const h=R.createElement,[open,set]=R.useState(false),[copy,msg]=R.useState("");
    watch(R);
    const [busy,setBusy]=R.useState(()=>net.snapshot().busy),[direct,setDirect]=R.useState(()=>net.snapshot().direct);
    R.useEffect(()=>net.listen(s=>{setBusy(s.busy);setDirect(s.direct)}),[]);
    const link=(url,title)=>h("a",{href:url,rel:"noreferrer noopener",target:"_self"},title);
    const btn=(t,fn,disabled=false)=>h("button",{type:"button",onClick:fn,disabled},t);
    if(compact)return download?h("div",{className:"jm-tools"},link(download,updateText+" · 下载 APK")):null;
    return h("section",{className:"jm-tools","aria-label":"版本和网络诊断"},
      h("div",null,h("strong",null,"JMComic"),btn("检查更新",()=>check(true),!!checking)),
      h("p",{role:"status"},updateText),download&&link(download,"下载正式版 APK"),download&&h("p",null,"下载后请在系统中打开 APK 并确认安装。")," ",link(root+"/latest","GitHub 发布页"),
      h(grouped?"details":"section",{className:"jr-network"},
      grouped&&h("summary",null,"线路与诊断"),
      h("div",null,h("span",null,imageText),btn("图片优选",()=>testImages(true),!!job||(!keys(config?.setting).length&&!config?.setting?.img_host)||String(config?.app_img_shunt)==="0")),
      h("div",null,h("button",{type:"button","data-jm-diag":open?"open":"closed","aria-expanded":open,onClick:()=>set(!open)},open?"收起诊断":"查看网络诊断"),btn("接口重测",()=>net.retest(),busy)),
      h("div",null,h("span",null,direct||"按当前网络测试可用线路"),btn("直连优选",()=>net.direct(),busy)),
      h("button",{type:"button",className:"jd-entry",onClick:()=>window.JMDoctor.open()},"诊断中心"),
      open&&h("div",{className:"jm-diag"},h("p",null,"仅记录本次运行的错误类型，不包含账号、地址和书名。"),
        h("pre",null,summary()),btn("复制诊断",async()=>{try{await navigator.clipboard.writeText(summary());msg("已复制")}catch{msg("可长按上方文字复制")}}),
        btn("清空",()=>{events.length=0;msg("");emit()}),h("span",null,copy))));
  }
  plus.clearNetworkLog=()=>{events.length=0;emit()};
  Object.assign(plus,{guard,report,Tools,useServices,manualImage,readerKey,imageHeld:()=>held,resetImages});
})();
