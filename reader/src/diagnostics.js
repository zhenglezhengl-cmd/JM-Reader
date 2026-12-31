// Local device diagnostics. The only persistent record is an explicitly started recording.
(()=>{
  "use strict";
  const W=window,D=W.document;
  if(W.JMDoctor)return;
  const KEY="jm.diagnostics.1",MAX=80,TTL=86400000,LIMIT=900000;
  const areas={app:"应用",api:"接口",update:"检查更新",image:"图片",love:"纯爱榜",author:"作者作品",
    card:"漫画卡片",group:"栏目",ui:"页面",download:"下载",storage:"本地存储",book:"离线阅读",read:"增强阅读",
    shelf:"离线书架",back:"返回操作",js:"页面脚本",async:"异步任务",line:"网络"};
  const codes={start:"开始记录",stop:"停止记录",limit:"已满 15 分钟",ok:"成功",slow:"响应较慢",route:"换线",
    online:"网络恢复",offline:"网络断开",timeout:"请求超时",access:"访问受限",rate:"请求过于频繁",server:"服务异常",
    format:"数据格式异常",render:"渲染失败",network:"连接失败",business:"请求未通过",quota:"空间不足",storage:"存储不可用",
    empty:"没有可读图片",address:"图片地址异常",change:"章节已变更",large:"图片过大",decode:"图片损坏",
    busy:"等待连接",missing:"本地缺页",retry:"重试",resume:"继续",pause:"暂停",repair:"检查缺页",queue:"已加入队列",
    open:"打开",done:"完成",edge:"右侧手势",panel:"收起面板",history:"返回上页",home:"回到首页",overlay:"返回浮层",
    type:"类型错误",syntax:"语法错误",reference:"引用错误",range:"范围错误",exception:"未处理异常",fallback:"备用源成功",
    fresh:"已是最新版",available:"有新版本",failed:"失败",boot:"脚本加载失败",cancel:"取消"};
  const valid=(map,key)=>typeof key==="string"&&Object.prototype.hasOwnProperty.call(map,key);
  const integer=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const stamp=()=>Date.now();
  const make=()=>({at:stamp(),rows:[]});
  const live=make();
  let saved=null,recording=false,writable=true,timer,expiry,refresh=null,layer=null,showSaved=false;
  function erase(){try{localStorage.removeItem(KEY);return true}catch{return false}}
  function read(){
    try{
      const raw=localStorage.getItem(KEY);
      if(!raw)return null;
      if(raw.length>10000)throw Error();
      const v=JSON.parse(raw);
      if(!integer(v?.at,stamp())||stamp()-v.at>=TTL||!Array.isArray(v.rows)||v.rows.length>MAX||!v.rows.length)throw Error();
      const rows=v.rows.map(r=>{
        if(!Array.isArray(r)||r.length!==6)throw Error();
        const [s,a,c,ms,http,n]=r;
        if(!integer(s,900)||!valid(areas,a)||!valid(codes,c)||!integer(ms,60000)||
           !(http===0||integer(http,599)&&http>=400)||!integer(n,999)||!n)throw Error();
        return [s,a,c,ms,http,n];
      });
      return {at:v.at,rows};
    }catch{erase();return null}
  }
  function persist(){
    if(!saved)return;
    try{localStorage.setItem(KEY,JSON.stringify(saved));writable=true}
    catch{writable=false;erase()}
  }
  function expire(){
    if(!saved)return;
    const age=stamp()-saved.at;
    if(age<0||age>=TTL){
      saved=null;showSaved=recording=false;erase();clearTimeout(timer);refresh?.();return;
    }
    if(recording&&age>=LIMIT)stop("limit");
  }
  function scheduleExpiry(){
    if(!saved||!W.setTimeout)return;
    clearTimeout(expiry);expiry=setTimeout(expire,Math.max(1,saved.at+TTL-stamp()));expiry?.unref?.();
  }
  saved=read();showSaved=!!saved;scheduleExpiry();
  function append(log,area,code,ms,http){
    const seconds=Math.min(log===live?Number.MAX_SAFE_INTEGER:900,Math.max(0,Math.floor((stamp()-log.at)/1000)));
    const last=log.rows[log.rows.length-1];
    if(last&&last[0]===seconds&&last[1]===area&&last[2]===code&&last[4]===http){
      last[3]=Math.max(ms,last[3]);last[5]=Math.min(999,last[5]+1);
    }else{
      log.rows.push([seconds,area,code,ms,http,1]);if(log.rows.length>MAX)log.rows.shift();
    }
  }
  function log(area,code,ms=0,http=0){
    if(!valid(areas,area)||!valid(codes,code))return;
    expire();
    const duration=Number.isFinite(ms)?Math.max(0,Math.min(60000,Math.round(ms))):0;
    const status=integer(http,599)&&http>=400?http:0;
    if(!["ok","open","history","panel","edge","queue","overlay","home","fresh","done","start","stop","limit"].includes(code))
      append(live,area,code,duration,status);
    if(recording){
      const wasWritable=writable;
      append(saved,area,code,duration,status);persist();
      if(wasWritable!==writable)refresh?.();
    }
  }
  function failure(area,e){
    let code="failed";
    try{
      const k=e?.message;
      if(e?.name==="QuotaExceededError")code="quota";
      else if(["storage","timeout","offline","access","empty","address","change","large","decode","route","busy","missing"].includes(k))code=k;
      else if(k==="stopped"||e?.name==="AbortError")return;
    }catch{}
    log(area,code);
  }
  function exception(area,e){
    let name;
    try{name=e?.name}catch{}
    log(area,name==="TypeError"?"type":name==="SyntaxError"?"syntax":name==="ReferenceError"?"reference":
      name==="RangeError"?"range":name==="ChunkLoadError"?"boot":"exception");
  }
  function start(){
    clearTimeout(timer);saved=make();showSaved=recording=true;
    log("app","start");scheduleExpiry();
    timer=setTimeout(()=>stop("limit"),LIMIT);timer?.unref?.();refresh?.();
  }
  function stop(code="stop"){
    if(!recording)return;
    clearTimeout(timer);recording=false;
    append(saved,"app",code==="limit"?"limit":"stop",0,0);
    persist();refresh?.();
  }
  function clear(){
    clearTimeout(timer);clearTimeout(expiry);recording=showSaved=false;saved=null;live.rows.length=0;
    W.JMPlus?.clearNetworkLog?.();writable=erase();refresh?.();return writable;
  }
  const cap=()=>W.Capacitor?.isNativePlatform?.()&&typeof W.Capacitor?.nativePromise==="function";
  function current(){
    const ua=W.navigator?.userAgent||"";
    const android=/Android (\d{1,2})\b/.exec(ua)?.[1],chrome=/Chrome\/(\d{1,3})\b/.exec(ua)?.[1];
    const lines=["JMComic @VERSION@ · 本机诊断 01","当前环境 · "+(cap()?"应用":"网页")+
      (android?" · Android "+android:"")+(chrome?" · Chromium "+chrome:""),
      W.navigator?.onLine===false?"系统提示离线":"系统未提示离线"];
    const snap=W.JMNet?.snapshot?.();
    if(Array.isArray(snap?.lines)){
      lines.push("接口线路 · "+(snap.busy?"检测中":snap.ready?"已就绪":"尚未就绪"));
      snap.lines.slice(0,12).forEach((v,i)=>{
        const delay=Number.isFinite(v?.ms)?Math.round(v.ms):null;
        lines.push("  "+(i+1)+(v?.host&&v.host===snap.active?" 当前":"")+" · "+
          (v?.failed?"未连通":integer(delay,60000)?delay+" ms":"未测")+(integer(v?.rate,100)?" · "+v.rate+"%":""));
      });
    }
    return lines;
  }
  let checkText="";
  function report(){
    expire();
    const source=showSaved&&saved?saved:live;
    const events=source.rows.map(([s,a,c,ms,http,n])=>"+"+s+"s  "+areas[a]+" · "+codes[c]+
      (http?" · HTTP "+http:"")+(ms?" · "+ms+" ms":"")+(n>1?" ×"+n:""));
    return [...current(),checkText,"",source===live?"本次运行 · 异常与网络变化":recording?"正在记录 · 相对开始时间":"最近记录 · 相对开始时间",
      ...(events.length?events:["暂无事件"])].join("\n");
  }
  async function checkLocal(){
    let pref=false,store=false,timeout;
    const key=KEY+".probe";
    try{localStorage.setItem(key,"1");pref=localStorage.getItem(key)==="1";localStorage.removeItem(key)}catch{pref=false}
    try{
      await Promise.race([W.JMBooks.checkStorage(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error()),4000)})]);
      store=true;
    }catch{}finally{clearTimeout(timeout)}
    checkText="设置读写 "+(pref?"正常":"失败")+" · 书架数据库 "+(store?"可读":"未通过");
    if(!pref||!store)log("storage","storage");
    return checkText;
  }
  let serial=0;
  async function exportFile(text){
    const name="JMComic-diagnostic-"+stamp()+"-"+(++serial)+".txt";
    if(cap()){
      const result=await W.Capacitor.nativePromise("Filesystem","writeFile",{
        path:name,directory:"DOCUMENTS",encoding:"utf8",data:text,recursive:false
      });
      if(typeof result?.uri!=="string"||!result.uri)throw Error("write");
      return "已保存至 Documents（文档）/"+name;
    }
    if(W.Capacitor?.isNativePlatform?.())throw Error("bridge");
    const a=D.createElement("a"),url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
    try{a.href=url;a.download=name;D.body.append(a);a.click()}
    finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
    return "已请求下载 "+name+"，请在下载列表确认";
  }
  function open(){
    if(layer)return;
    expire();
    const el=(tag,text,cls)=>{const x=D.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x};
    const old=D.body.style.overflow,focus=D.activeElement,root=D.getElementById("root"),inert=root?.inert;
    const panel=layer=el("section","","jd-panel"),box=el("div","","jd-inner");
    panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");panel.setAttribute("aria-label","诊断中心");
    const say=el("p","","jd-status");say.setAttribute("role","status");
    const btn=(text,fn,cls="")=>{
      const b=el("button",text,cls);b.type="button";
      b.onclick=async()=>{
        if(b.disabled)return;
        b.disabled=true;
        try{await fn()}catch{say.textContent="操作失败，请重试或长按报告复制。"}
        finally{b.disabled=false}
      };
      return b;
    };
    const row=(...children)=>{const x=el("div","","jd-row");x.append(...children);return x};
    function close(){
      if(panel!==layer)return;
      layer=null;refresh=null;panel.remove();D.body.style.overflow=old;if(root)root.inert=inert;
      focus?.focus?.({preventScroll:true});
    }
    const back=btn("‹ 返回",close,"jd-close"),title=el("h2","诊断中心"),header=row(back,title);
    header.classList.add("jd-head");
    const status=el("b"),hint=el("p"),text=el("textarea");
    text.readOnly=true;text.setAttribute("aria-label","报告预览");text.spellcheck=false;
    let confirmAction="",confirmUntil=0;
    function confirmAgain(action,message){
      if(confirmAction===action&&stamp()<confirmUntil){confirmAction="";return true}
      confirmAction=action;confirmUntil=stamp()+6000;say.textContent=message;return false;
    }
    const capture=btn("",()=>{
      if(saved&&!recording&&!confirmAgain("start","原记录将被替换。请在 6 秒内再点一次「开始新记录」确认。")){
        hint.textContent="6 秒内再点一次「开始新记录」，将替换原记录。";return;
      }
      if(recording){stop();say.textContent="已停止，可以复制或导出报告。"}
      else{start();say.textContent=writable?"记录已开始，返回应用复现问题。":"存储不可用，仅本次运行有效。"}
    },"jd-primary");
    const switchLog=btn("",()=>{showSaved=!showSaved;refresh();say.textContent=""});
    const check=btn("本机自检",async()=>{say.textContent="检查本机设置和离线书架…";const info=await checkLocal();if(panel===layer){refresh();say.textContent=info}});
    const update=btn("刷新预览",()=>{refresh();say.textContent="预览已刷新"});
    const copy=btn("复制报告",async()=>{
      const value=text.value;
      try{await W.navigator.clipboard.writeText(value);say.textContent="已复制预览中的报告"}
      catch{
        if(panel!==layer)return;
        text.focus();text.select();let done=false;
        try{done=D.execCommand("copy")}catch{}
        say.textContent=done?"已复制预览中的报告":"请长按报告，选择全部后复制。";
      }
    },"jd-primary");
    const output=btn("导出 TXT",async()=>{
      try{say.textContent=await exportFile(text.value)}
      catch{say.textContent="无法写入文档目录，请点「复制报告」或长按预览复制。"}
    });
    const remove=btn("清空记录",()=>{
      if(!confirmAgain("clear","请在 6 秒内再点一次「清空记录」确认。已导出的文件不会删除。"))return;
      checkText="";say.textContent=clear()?"已清空诊断记录":"本机存储不可用，无法确认已清空";
    });
    refresh=()=>{
      const value=report();
      status.textContent=recording?"记录中 · 最长 15 分钟":saved?"有一份最近记录":"尚未开始详细记录";
      hint.textContent=recording?(writable?"可返回复现问题，重开后查看已保存的事件。":"无法写入本机，关闭应用后记录会丢失。"):
        "点开始后返回复现问题，再来这里查看。最多保留 80 条，24 小时后过期。";
      capture.textContent=recording?"停止记录":saved?"开始新记录":"开始记录";
      switchLog.hidden=!saved;switchLog.textContent=showSaved?"查看本次异常":"查看最近记录";
      if(text.value!==value){text.value=value;text.scrollTop=text.scrollHeight}
    };
    const card=el("div","","jd-card");card.append(status,hint,row(capture,check));
    const controls=row(copy,output),foot=row(switchLog,remove);
    box.append(header,card,row(el("strong","报告预览"),update),text,controls,say,foot,
      el("p","复制和导出使用上方预览。报告不含账号、书名、网址或原始报错，不自动上传。新记录会替换旧记录。导出的文档需自行删除。"));
    panel.append(box);D.body.append(panel);D.body.style.overflow="hidden";
    if(root)root.inert=true;
    refresh();back.focus({preventScroll:true});
  }
  W.JMDoctor={open,log,exception,failure};
  W.addEventListener?.("error",e=>{if(e?.error)exception("js",e.error);else if(e?.target?.tagName==="SCRIPT")log("js","boot")},true);
  W.addEventListener?.("unhandledrejection",e=>exception("async",e?.reason));
  W.addEventListener?.("online",()=>log("line","online"));
  W.addEventListener?.("offline",()=>log("line","offline"));
  W.addEventListener?.("keydown",e=>{if(layer&&e.key==="Escape"){e.preventDefault();layer.querySelector(".jd-close")?.click()}});
  D?.addEventListener?.("visibilitychange",()=>{expire();if(!D.hidden)refresh?.()});
})();
