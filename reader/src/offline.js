// Local chapter store. No server URLs, request headers or account tokens are persisted.
(()=>{
  "use strict";
  const W=window,MB=1048576,day=86400000,net=W.JMNet;
  const clean=x=>String(x??"").replace(/[\x00-\x1f]/g," ").trim().slice(0,160);
  const id=x=>/^\d{1,16}$/.test(String(x))?String(x):"";
  const allowed=x=>x===undefined||x===""||x===true||x===1||x==="1";
  const blocked=x=>!allowed(x?.purchased)||x?.can_download===false||String(x?.can_download)==="0"||x?.locked===true;
  const stop=()=>{throw Error("stopped")};
  function check(signal){if(signal?.aborted)stop()}
  function keyOf(a,c){return a+"/"+c}
  function chapters(book,album){
    const a=id(album||book?.id);
    if(!a||!book||blocked(book)||book.id!=null&&id(book.id)!==a)return [];
    const series=Array.isArray(book.series)&&book.series.length?book.series:[book];
    const seen=new Set(),out=[];
    for(const [i,row] of series.entries()){
      const c=id(row?.id??(row===book?a:null));
      if(!c||seen.has(c)||blocked(row))continue;
      seen.add(c);
      const sort=Number(row.sort)||i+1,title=clean(book.name||book.title)||"作品 "+a;
      const label=row===book?"单篇":"第 "+sort+" 话"+(row.name?" · "+clean(row.name):"");
      out.push({a,c,title,label,sort,key:keyOf(a,c)});
    }
    return out.sort((x,y)=>x.sort-y.sort);
  }
  function origin(v){
    try{
      const u=new URL(String(v).startsWith("//")?"https:"+v:v);
      if(u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&net.validHost(u.hostname))return u;
    }catch{}
    return null;
  }
  function manifest(t,raw){
    if(!raw||blocked(raw)||raw.id!=null&&id(raw.id)!==t.c)throw Error("access");
    if(!Array.isArray(raw.images)||!raw.images.length)throw Error("empty");
    const pages=raw.images.map((x,i)=>{
      const src=typeof x==="string"?x:x?.image;
      const u=origin(src);
      if(!u||!u.pathname.split("/").pop())throw Error("address");
      const file=u.pathname.split("/").pop(),page=clean(x?.page??i+1);
      return {url:u.href,file,page,render:file.match(/^(.+)\.webp$/i)?.[1]||page};
    });
    return {pages,scramble:clean(raw.scramble_id)};
  }
  function compatible(task,m){
    return task.scramble===m.scramble&&task.files?.length===m.pages.length&&
      task.names?.length===m.pages.length&&m.pages.every((x,i)=>x.file===task.files[i]&&x.render===task.names[i]);
  }
  function dbOpen(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open("jm-offline-v1",1);
      req.onupgradeneeded=()=>{
        const db=req.result;
        for(const n of ["tasks","pages","temp","index"])db.createObjectStore(n);
      };
      let blocked=false;
      req.onerror=req.onblocked=()=>{blocked=true;reject(Error("storage"))};
      req.onsuccess=()=>{
        const connection=req.result;
        if(blocked){connection.close();return}
        const invalidate=()=>{dbPromise=null;connection.onclose=null};
        connection.onversionchange=()=>{invalidate();connection.close()};
        connection.onclose=invalidate;
        resolve(connection);
      };
    });
  }
  function transaction(db,names,write,op){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(names,write?"readwrite":"readonly");
      let result;
      tx.oncomplete=()=>resolve(result?.result);
      tx.onabort=()=>reject(tx.error||Error("storage"));
      try{result=op(...names.map(n=>tx.objectStore(n)))}catch(e){tx.abort();reject(e)}
    });
  }
  const range=k=>IDBKeyRange.bound(k+"/",k+"/\uffff");
  const get=(db,n,k)=>transaction(db,[n],false,s=>s.get(k));
  // Values and primary keys must be from the same IndexedDB snapshot. An
  // inconsistent row must never replace a different chapter in memory.
  const all=(db,n)=>transaction(db,[n],false,s=>{
    const keys=s.getAllKeys(),rows=s.getAll();
    return {get result(){return rows.result.map((value,i)=>[keys.result[i],value])}};
  });
  const put=(db,t)=>transaction(db,["tasks"],true,s=>s.put(t,t.key));
  const fmt=n=>n>0?(n<MB?Math.ceil(n/1024)+" KB":(n/MB).toFixed(1)+" MB"):"0 MB";
  const status={queue:"等待中",run:"下载中",pause:"已暂停",done:"已完成",error:"未完成"};
  const outOfSpace=e=>e?.name==="QuotaExceededError";
  function explain(e){
    return outOfSpace(e)?"空间不足，请释放存储空间后继续":
      ({offline:"网络断开，联网后可继续",access:"请检查登录和章节阅读权限",empty:"未获取到可读图片",address:"图片地址不可用",
       storage:"离线存储不可用，请检查可用空间",change:"章节内容已变更，请删除旧任务后重新下载",
       limited:"图片请求过于频繁，稍后重试",large:"单张图片过大",timeout:"请求超时",decode:"图片损坏，请重新下载",route:"暂时没有可用的备用图片线路",
       busy:"请等网络连接完成后再试",missing:"本地缺页，请在下载管理中修复"}[e?.message]||"读取失败，请检查线路或可用空间后重试");
  }
  const configInt=(name,values,defaultValue)=>{try{const n=Number(localStorage.getItem(name)??defaultValue);return values.includes(n)?n:defaultValue}catch{return defaultValue}};
  let cfg={},client,path,render,owner=null,dbPromise,serial=Promise.resolve(),running=null,current=null,epoch=0;
  let mainReader=null;
  let tasks=new Map(),tmp=new Map(),cacheSize=configInt("jm.temp.mb",[0,64,128,256,512],128);
  // Recheck interrupted downloads once on first resume, not on every reconnect.
  const recovered=new Set();
  let age=configInt("jm.temp.days",[1,3,7,14,30],7),gen=0;
  const db=()=>dbPromise??=dbOpen().catch(e=>{dbPromise=null;throw e});
  function locked(fn){
    const next=serial.then(fn);serial=next.catch(()=>{});return next;
  }
  function bind(g,c,p,paint){
    cfg=g;client=c;path=p;render=paint;
    const next=g.logined?(id(g.memberInfo?.uid)||"pending"):"guest";
    if(owner===next)return;
    if(owner!==null){gen++;running?.abort();if(layer?.jmOwner&&returnTo)returnTo();else dismiss()}
    owner=next;epoch++;tasks=new Map();tmp=new Map();current=null;recovered.clear();W.JMRecent?.notify();
    loaded=null;cacheReady=false;
    if(W.indexedDB)load().catch(()=>{});
  }
  const natural=n=>Number.isSafeInteger(n)&&n>=0;
  function validTask(t){
    if(!t||typeof t.a!=="string"||typeof t.c!=="string"||!id(t.a)||!id(t.c)||
       t.key!==owner+"/"+keyOf(t.a,t.c)||typeof t.title!=="string"||typeof t.label!=="string"||
       !Number.isFinite(t.sort)||!natural(t.created)||!natural(t.bytes)||!natural(t.done)||
       !natural(t.count)||t.done>t.count||!Object.prototype.hasOwnProperty.call(status,t.state))return false;
    if(!t.count)return t.state!=="done";
    return (t.state!=="done"||t.done===t.count)&&[t.files,t.names].every(a=>
      Array.isArray(a)&&a.length===t.count&&a.every(v=>typeof v==="string"));
  }
  let loaded=null,skipped=0,cacheReady=false;
  function load(){
    if(loaded)return loaded;
    const token=epoch;
    return loaded=locked(async()=>{
      const d=await db(),list=await all(d,"tasks");
      const cache=await all(d,"index").catch(e=>{W.JMDoctor?.failure("storage",e);return null});
      if(epoch!==token)stop();
      // Ignore invalid records in memory only. Never remove downloads on a failed read.
      const owned=list.filter(([key])=>typeof key==="string"&&key.startsWith(owner+"/"));
      const shelf=new Map(owned.filter(([key,t])=>key===t?.key&&validTask(t)));
      skipped=owned.length-shelf.size;
      if(skipped)W.JMDoctor?.log("shelf","format");
      let writeError;
      for(const t of shelf.values()){
        if(epoch!==token)stop();
        if(["run","queue"].includes(t.state)){
          // A process kill can land between the last page commit and 'done'.
          // Only that narrow case needs a scan before offering offline reading.
          let interrupted=false;
          if(intact(t)){
            try{
              const result=await inspectPages(d,t,t.count,true);
              t.done=result.done;t.bytes=result.bytes;
            }catch{
              // One unreadable file must not lock the whole library on startup.
              interrupted=true;
            }
            if(epoch!==token)stop();
          }
          t.state=!interrupted&&intact(t)?"done":"pause";
          t.error=interrupted?"校验中断，点继续重试":t.state==="done"?"":"已保留进度，点继续";
          // Replaying the same interrupted record on the next boot is safe.
          // A failed status write must not hide chapters we can still read.
          if(!writeError)try{await put(d,t)}catch(e){
            writeError=e;W.JMDoctor?.failure("shelf",e);
          }
          if(t.state==="pause"&&outOfSpace(writeError))t.error=explain(writeError);
        }
      }
      if(epoch!==token)stop();
      // Do not expose stale queued jobs to kick() while recovering this account.
      tasks=shelf;W.JMRecent?.notify();
      for(const t of tasks.values())if(t.count&&t.state!=="done")recovered.add(t.key);
      cacheReady=!!cache;
      tmp=new Map((cache||[]).filter(([key,x])=>typeof key==="string"&&key===x?.key&&natural(x.bytes)&&natural(x.at)));
      try{await prune(d)}catch(e){W.JMDoctor?.failure("shelf",e)}
    }).catch(e=>{if(epoch===token)loaded=null;throw e});
  }
  const total=items=>[...items.values()].reduce((n,t)=>n+t.bytes,0);
  async function prune(d,clear=false,need=0){
    if(clear){
      // Missing or corrupt index rows must not leave untracked image blobs behind.
      await transaction(d,["index","temp"],true,(index,images)=>{index.clear();images.clear()});
      tmp.clear();cacheReady=true;return;
    }
    let size=total(tmp)+need;
    const gone=[];
    for(const x of [...tmp.values()].sort((a,b)=>a.at-b.at)){
      if(Date.now()-x.at>age*day||size>cacheSize*MB){gone.push(x.key);size-=x.bytes}
    }
    if(gone.length){
      await transaction(d,["index","temp"],true,(a,b)=>{for(const k of gone){a.delete(k);b.delete(k)}});
      for(const k of gone)tmp.delete(k);
    }
  }
  async function cached(k){
    if(!cacheSize)return;
    return locked(async()=>{
      const meta=tmp.get(k);if(!meta)return;
      const d=await db(),b=await get(d,"temp",k);
      if(!b||Date.now()-meta.at>age*day){await deleteCacheEntry(d,k);return}
      meta.at=Date.now();await transaction(d,["index"],true,s=>s.put(meta,k));return b;
    });
  }
  // Run under locked() so an eviction cannot split a cache write.
  async function deleteCacheEntry(d,k){
    await transaction(d,["index","temp"],true,(a,b)=>{a.delete(k);b.delete(k)});
    tmp.delete(k);
  }
  function discardCached(k){
    const entry=tmp.get(k);
    if(!entry)return;
    return locked(async()=>{
      if(tmp.get(k)===entry)await deleteCacheEntry(await db(),k);
    }).catch(()=>{});
  }
  async function remember(k,blob,version){
    return locked(async()=>{
      if(version!==gen||!cacheReady||!cacheSize||blob.size>cacheSize*MB||tmp.has(k))return;
      const d=await db(),x={key:k,bytes:blob.size,at:Date.now()};
      await prune(d,false,x.bytes);
      if(version!==gen)return;
      await transaction(d,["index","temp"],true,(a,b)=>{a.put(x,k);b.put(blob,k)});
      tmp.set(k,x);
    });
  }
  async function fetchChapter(t,signal){
    check(signal);
    if(W.navigator?.onLine===false)throw Error("offline");
    if(!cfg.hostReady||!path||!client)throw Error("busy");
    // Keep the queue responsive even when an older client ignores cancellation.
    return net.timed(18000,signal,async request=>{
      let data;
      await client.fetchGet(path("API_COMIC_READ"),{id:t.c,express:cfg.express||""},
        r=>{if(r?.code===200)data=r.data},()=>{},0,{signal:request});
      check(request);
      return manifest(t,data);
    });
  }
  // Only process URLs supplied by the reader. The native fallback is limited to official image paths.
  async function bytes(url,signal){
    const u=origin(url);if(!u)throw Error("address");
    // Bound headers, body and the native fallback together. Aborting a fetch
    // signal alone cannot settle an outstanding Capacitor bridge promise.
    return net.timed(15000,signal,async request=>{
      let r;
      try{r=await fetch(url,{signal:request,credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",cache:"no-store"})}
      catch(e){
        check(request);
        const cap=W.Capacitor;
        if(!cap?.isNativePlatform?.()||!cap?.nativePromise||!/^\/media\/(photos|albums)\//.test(u.pathname))throw e;
        const res=await cap.nativePromise("CapacitorHttp","get",{url:u.href,disableRedirects:true,
          responseType:"arraybuffer",connectTimeout:6500,readTimeout:14000});
        check(request);
        if([401,403,429].includes(res?.status))throw Error(res.status===429?"limited":"access");
        if(res?.status!==200||typeof res.data!=="string")throw Error("image");
        if(res.data.length>32*MB)throw Error("large");
        const raw=atob(res.data),buf=new Uint8Array(raw.length);
        for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i);
        return new Blob([buf],{type:"application/octet-stream"});
      }
      check(request);
      if([401,403,429].includes(r.status)){r.body?.cancel?.()?.catch(()=>{});throw Error(r.status===429?"limited":"access")}
      if(r.status!==200){r.body?.cancel?.()?.catch(()=>{});throw Error("image")}
      if(Number(r.headers.get("Content-Length"))>24*MB)throw Error("large");
      return await r.blob();
    });
  }
  async function validated(blob,signal,keep){
    check(signal);
    if(!blob?.size||typeof blob.slice!=="function")throw Error("decode");
    if(blob.size>24*MB)throw Error("large");
    const b=new Uint8Array(await blob.slice(0,16).arrayBuffer()),tag=String.fromCharCode(...b);
    const type=tag.startsWith("RIFF")&&tag.slice(8,12)==="WEBP"?"webp":b[0]===255&&b[1]===216?"jpeg":
      tag.startsWith("GIF8")?"gif":b[0]===137&&tag.slice(1,4)==="PNG"?"png":/ftypavi[fs]/.test(tag)?"avif":"";
    if(!type)throw Error("decode");
    let kept=false;
    const img=new Image(),file=blob.slice(0,blob.size,"image/"+type),url=URL.createObjectURL(file);
    try{
      img.src=url;await net.timed(15000,signal,()=>img.decode());
      if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>64000000)throw Error("decode");
      check(signal);kept=!!keep?.(img,url);return file;
    }finally{if(!kept){img.removeAttribute("src");URL.revokeObjectURL(url)}}
  }
  const corrupt=e=>e?.message==="decode"||e?.message==="large"||e?.name==="EncodingError";
  async function inspectPages(d,t,count,verify,signal){
    const token=epoch,found=new Set(await transaction(d,["pages"],false,p=>p.getAllKeys(range(t.key))));
    // In this session each page and its byte counter were committed together.
    // On a quick reconnect compare keys, without reopening every large blob.
    if(!verify&&found.size===t.done&&Number.isSafeInteger(t.bytes)&&t.bytes>=0){
      let matched=0;
      for(let i=0;i<count&&matched<found.size;i++)if(found.has(t.key+"/"+i))matched++;
      if(matched===found.size)return {found,bad:[],done:matched,bytes:t.bytes};
    }
    const bad=[];
    let done=0,bytes=0;
    for(let i=0;i<count;i++){
      if(token!==epoch)stop();
      check(signal);
      const k=t.key+"/"+i;
      if(!found.has(k))continue;
      const blob=await get(d,"pages",k);
      try{await validated(blob,signal)}catch(e){
        check(signal);
        if(!corrupt(e))throw e;
        bad.push(i);found.delete(k);continue;
      }
      done++;bytes+=blob.size;
    }
    return {found,bad,done,bytes};
  }
  function cacheKey(t,m,i){return [t.key,m.scramble,i,m.pages[i].file].join("/")}
  function waitRetry(ms,signal){
    return new Promise(resolve=>{
      const timer=setTimeout(finish,ms);
      function finish(){clearTimeout(timer);signal.removeEventListener("abort",finish);resolve()}
      signal.addEventListener("abort",finish,{once:true});
    });
  }
  async function pageBlob(t,m,i,signal,temporary=false,tries=3,keep){
    const k=cacheKey(t,m,i),v=gen;
    check(signal);
    // Only use a completed download from the same account and the same
    // chapter manifest. A missing or damaged page can still load online.
    if(temporary){
      if(loaded&&!tasks.size)await loaded.catch(()=>{});
      check(signal);
      const local=tasks.get(t.key);
      if(local?.state==="done"&&local.key===pageKey(t.a,t.c)&&compatible(local,m)){
        try{
          const file=await get(await db(),"pages",local.key+"/"+i);
          check(signal);
          if(file)return await validated(file,signal,keep);
        }catch(e){check(signal);W.JMDoctor?.failure("book",e)}
      }
    }
    const hit=await cached(k).catch(()=>null);check(signal);
    if(hit){
      // A corrupt temporary image must not trap the reader in a retry loop.
      try{return await validated(hit,signal,keep)}catch(e){
        check(signal);if(!corrupt(e))throw e;
        await discardCached(k);
      }
    }
    for(let attempt=0;attempt<tries;attempt++){
      check(signal);if(W.navigator?.onLine===false)throw Error("offline");
      try{
        const b=await validated(await bytes(m.pages[i].url,signal),signal,keep);
        check(signal);if(temporary){
          const write=remember(k,b,v).catch(()=>{});
          if(!keep)await write;
        }
        return b;
      }catch(e){
        check(signal);
        if(attempt+1>=tries||["address","large","access","limited"].includes(e.message))throw e;
        await waitRetry(350*(attempt+1),signal);
      }
    }
  }
  async function add(list){
    const token=epoch;
    await load();
    const count=await locked(async()=>{
      if(token!==epoch||owner==="pending")throw Error("busy");
      const d=await db(),fresh=new Map();
      for(const row of list){
        const key=owner+"/"+keyOf(row.a,row.c);
        if(!tasks.has(key))fresh.set(key,{...row,key,state:"queue",bytes:0,done:0,count:0,created:Date.now(),error:""});
      }
      if(fresh.size)await transaction(d,["tasks"],true,s=>{for(const t of fresh.values())s.add(t,t.key)});
      if(token===epoch)for(const [k,t] of fresh)tasks.set(k,t);
      return fresh.size;
    });
    if(count)W.JMDoctor?.log("download","queue");
    kick();return count;
  }
  const intact=t=>!!t?.count&&t.done===t.count&&t.files?.length===t.count&&t.names?.length===t.count;
  const readableTask=t=>intact(t)&&!recovered.has(t.key);
  let quotaRevision=0;
  // A full store cannot reliably persist another status change. The on-disk
  // run/queue records are rechecked and paused by load() on the next start.
  function holdDownloads(stoppedKey,e){
    const full=outOfSpace(e);
    if(full)quotaRevision++;
    for(const [key,t] of tasks){
      if(key!==stoppedKey&&!(full&&t.state==="queue"))continue;
      if(t.state!=="queue"&&t.state!=="run")continue;
      if(current===key)running?.abort();
      const done=readableTask(t);
      tasks.set(key,{...t,state:done?"done":"pause",error:done?"":explain(e)});
    }
    refresh();
  }
  async function modify(key,action){
    const token=epoch,revision=quotaRevision;
    const stopping=["pause","remove","repair","offline"].includes(action);
    if(current===key&&stopping)running?.abort();
    await locked(async()=>{
      const t=tasks.get(key);
      if(!t||token!==epoch)return;
      if(action==="resume"&&revision!==quotaRevision)return;
      const d=await db();
      if(action==="remove"){
        await transaction(d,["tasks","pages"],true,(s,p)=>{s.delete(key);p.delete(range(key))});
        if(token===epoch){tasks.delete(key);recovered.delete(key);forget(key)}
      }else{
        if(t.state==="done"&&action!=="repair")return;
        if(["pause","offline"].includes(action)&&!["run","queue"].includes(t.state))return;
        if(action==="resume"&&["run","queue"].includes(t.state))return;
        const paused=action==="pause";
        const next={...t,state:paused?(readableTask(t)?"done":"pause"):"queue",
          error:action==="offline"?"联网后自动继续":""};
        await put(d,next);if(token===epoch){tasks.set(key,next);W.JMDoctor?.log("download",action)}
      }
    }).catch(e=>{
      if(token===epoch)holdDownloads(stopping?key:null,e);
      throw e;
    });
    refresh();kick();
  }
  function kick(){
    if(running||W.navigator?.onLine===false||!cfg.hostReady)return;
    const t=[...tasks.values()].find(x=>x.state==="queue");if(!t)return;
    const job=new AbortController(),token=epoch;
    running=job;current=t.key;
    const save=async(patch,blob,index,removeBad=false)=>locked(async()=>{
      check(job.signal);
      const d=await db(),prev=tasks.get(t.key);if(!prev||token!==epoch)stop();
      const next={...prev,...patch};
      if(blob){next.done++;next.bytes+=blob.size}
      await transaction(d,["tasks","pages"],true,(s,p)=>{
        if(removeBad)for(const n of removeBad)p.delete(t.key+"/"+n);
        if(blob)p.put(blob,t.key+"/"+index);
        s.put(next,next.key);
      });
      if(token===epoch){
        tasks.set(next.key,next);
        // The reader only needs chapter availability, not each downloaded page.
        if(screen!=="read"||next.state!==prev.state)refresh();
      }
    });
    (async()=>{
      await save({state:"run",error:""});
      const m=await fetchChapter(t,job.signal),count=m.pages.length;
      if(t.done&&!compatible(t,m))throw Error("change");
      const d=await db();
      const verify=recovered.has(t.key)||intact(t);
      const {found,bad,done,bytes}=await inspectPages(d,t,count,verify,job.signal);
      await save({count,done,bytes,files:m.pages.map(p=>p.file),names:m.pages.map(p=>p.render),scramble:m.scramble},null,0,bad);
      if(token===epoch)recovered.delete(t.key);
      for(let i=0;i<count;i++){
        check(job.signal);
        if(found.has(t.key+"/"+i))continue;
        const blob=await pageBlob(t,m,i,job.signal);
        try{await save({},blob,i)}
        catch(e){
          if(!outOfSpace(e)||!tmp.size)throw e;
          try{await locked(()=>{check(job.signal);return prune(d,true)})}catch{throw e}
          await save({},blob,i);
        }
      }
      await save({state:"done"});W.JMDoctor?.log("download","done");
    })().catch(async e=>{
      if(job.signal.aborted||token!==epoch)return;
      W.JMDoctor?.failure("download",e);
      const complete=readableTask(tasks.get(t.key));
      const patch=complete?{state:"done",error:"修复未完成 · "+explain(e)}:
        !outOfSpace(e)&&W.navigator?.onLine===false?{state:"queue",error:"联网后自动继续"}:{state:"error",error:explain(e)};
      try{await save(patch)}catch(writeError){
        if(job.signal.aborted||token!==epoch||!tasks.has(t.key))return;
        if(outOfSpace(writeError))e=writeError;
        tasks.set(t.key,{...tasks.get(t.key),...patch});refresh();
      }
      if(token===epoch&&!job.signal.aborted&&outOfSpace(e))holdDownloads(null,e);
    }).finally(()=>{
      if(running===job){running=null;current=null;kick()}
    });
  }
  function resumeNetwork(){kick();refresh()}
  W.addEventListener?.("online",resumeNetwork);
  W.addEventListener?.("offline",()=>{if(current)modify(current,"offline").catch(()=>{});refresh()});
  function readPos(k){
    try{
      const pos=JSON.parse(localStorage.getItem("jm.pos."+k));
      if(!Number.isSafeInteger(pos?.p)||pos.p<0)return {};
      return {p:pos.p,f:Number.isFinite(pos.f)?Math.max(0,Math.min(.999,pos.f)):0};
    }catch{return {}}
  }
  function savePos(k,p,f){
    if(!Number.isFinite(p)||p<0)return false;
    try{localStorage.setItem("jm.pos."+k,JSON.stringify({p:Math.floor(p),f:Math.min(.999,Math.max(0,f||0))}));return true}catch{return false}
  }
  const lastKey=()=>"jm.last.offline."+owner;
  function lastRead(){try{return localStorage.getItem(lastKey())}catch{return null}}
  function forget(k){
    try{
      localStorage.removeItem("jm.pos."+k);
      if(lastRead()===k)localStorage.removeItem(lastKey());
    }catch{}
  }
  let readerControls=null,layer,screen="",dispose,redraw,oldOverflow="",returnTo=null,previousFocus,viewId=0,shelfTop=0;
  const el=(type,label,cls)=>{const e=document.createElement(type);if(cls)e.className=cls;if(label!=null)e.textContent=label;return e};
  function wrap(cls,...children){const box=el("div",null,cls);box.append(...children.filter(Boolean));return box}
  function btn(title,fn,cls=""){
    const b=el("button",title,cls);b.type="button";
    b.onclick=async e=>{e.preventDefault();e.stopPropagation();if(b.disabled)return;
      const id=viewId;
      b.disabled=true;try{await fn(e)}catch(err){if(viewId===id&&err?.message!=="stopped"){W.JMDoctor?.failure(screen==="read"?"read":"shelf",err);note(explain(err))}}
      finally{if(b.isConnected)b.disabled=!!b.atBoundary}};
    return b;
  }
  function note(text){
    const target=layer?.querySelector(".jb-note");
    if(target){target.textContent=text;target.hidden=false}
  }
  function exitFull(){
    if(document.fullscreenElement===layer)document.exitFullscreen?.().catch(()=>{});
  }
  function clear(){
    viewId++;
    if(layer&&screen==="list")shelfTop=layer.scrollTop;
    dispose?.();dispose=null;redraw=null;returnTo=null;
    if(layer){layer.jmOwner=null;layer.replaceChildren();layer.className="jb";layer.scrollTop=0}
  }
  function dismiss(){
    if(!layer)return false;
    clear();exitFull();layer.remove();layer=null;screen="";shelfTop=0;shelfQuery="";shelfMode="all";
    document.body.style.overflow=oldOverflow;previousFocus?.focus?.({preventScroll:true});return true;
  }
  function back(){if(!layer)return false;if(readerControls?.back())return true;if(returnTo)returnTo();else dismiss();return true}
  function view(name,title,prev){
    if(!layer){
      layer=el("section",null,"jb");layer.setAttribute("role","dialog");layer.setAttribute("aria-modal","true");
      previousFocus=document.activeElement;oldOverflow=document.body.style.overflow;document.body.style.overflow="hidden";
      document.body.append(layer);
    }
    clear();screen=name;returnTo=prev;layer.setAttribute("aria-label",title);
    const ret=btn(prev?"‹ 返回":"关闭",back),bar=wrap("jb-bar",ret,el("strong",title)),msg=el("p","","jb-note");
    msg.setAttribute("role","status");msg.hidden=true;layer.append(bar,msg);
    ret.focus({preventScroll:true});return bar;
  }
  W.addEventListener?.("keydown",e=>{if(e.key==="Escape"&&layer){e.preventDefault();back()}});
  function refresh(){redraw?.();if(screen!=="read")W.JMRecent?.notify()}
  async function picker(book,album,legacy){
    const rows=chapters(book,album),selected=new Set();
    const bar=view("pick","下载漫画");
    if(legacy)bar.append(btn("原站下载",()=>{dismiss();legacy()}));
    layer.append(el("h2",clean(book?.name)||"章节选择"),el("p","仅下载有权离线阅读的内容。下载会使用当前网络，卸载或清除应用数据会丢失下载。"));
    if(!rows.length){note("暂无可下载章节，请先确认章节权限。");return}
    const origin=viewId;
    note("正在检查离线书架…");
    try{await load()}catch{
      if(viewId===origin)note("无法打开离线书架，请检查设备可用空间。");
      return;
    }
    if(viewId!==origin)return;
    if(owner==="pending"){note("正在确认账号，请稍后重新打开下载页。");return}
    const available=rows.filter(row=>!tasks.has(owner+"/"+row.key));
    const existing=rows.length-available.length;
    if(existing){
      note(existing+" 话已在书架，无需重复添加。");
      layer.append(btn("查看离线书架",library));
    }else layer.querySelector(".jb-note").hidden=true;
    const area=wrap("jb-chapters"),start=btn("加入下载",async()=>{
      const count=await add(available.filter(r=>selected.has(r.c)));
      if(viewId!==origin)return;
      if(await library())note(count?"已加入 "+count+" 话，重复章节已跳过":"所选章节已在列表内");
    },"jb-primary");
    function update(){
      for(const b of area.children)if(b.dataset.c)b.setAttribute("aria-pressed",String(selected.has(b.dataset.c)));
      start.textContent="下载所选 · "+selected.size;start.disabled=!selected.size;
    }
    const choose=all=>{selected.clear();if(all)for(const r of available)selected.add(r.c);update()};
    for(const row of rows){
      const task=tasks.get(owner+"/"+row.key);
      if(task){
        const saved=el("button",row.label);
        saved.append(el("span",status[task.state]));
        saved.disabled=true;area.append(saved);continue;
      }
      const b=btn(row.label,()=>{if(selected.has(row.c))selected.delete(row.c);else selected.add(row.c);update()});
      b.dataset.c=row.c;area.append(b);
    }
    if(available.length)layer.append(wrap("jb-row jb-pick",btn("全选",()=>choose(true)),btn("清空",()=>choose(false)),start));
    layer.append(area);
    if(available.length===1)selected.add(available[0].c);
    update();
  }
  function openFromStart(){
    let accepted=false;try{accepted=sessionStorage.getItem("state")==="true"}catch{}
    if(accepted)return library();
    view("gate","离线书架");
    layer.append(el("h2","仅限年满 18 岁的用户访问"),el("p","请确认你已满 18 岁，并符合所在地的法定年龄要求。"),
      btn("我已符合年龄要求，进入书架",()=>library(),"jb-primary"));
  }
  function confirmRemove(t){
    view("delete","删除下载",()=>library());const origin=viewId;
    layer.append(el("h2",t.title),el("p",t.label+" · "+fmt(t.bytes)+"。将删除本机该话图片和续读位置，保留线上收藏。"),
      wrap("jb-row",btn("取消",()=>library()),btn("确认删除",async()=>{await modify(t.key,"remove");if(viewId===origin)await library()},"jb-primary")));
  }
  function storage(){
    view("storage","缓存管理",()=>library());
    function select(title,values,v,unit,apply){
      const s=el("select");s.setAttribute("aria-label",title);
      for(const n of values){const opt=el("option",n?n+unit:"关闭");opt.value=String(n);opt.selected=v===n;s.append(opt)}
      s.onchange=()=>apply(Number(s.value)).catch(e=>note(explain(e)));
      return wrap("jb-row",el("strong",title),s);
    }
    const show=el("p");
    async function update(){
      gen++;await locked(async()=>prune(await db()));
      show.textContent=(cacheReady?"本机临时缓存 "+fmt(total(tmp)):"暂时无法统计临时缓存")+" · 当前书架下载 "+fmt(total(tasks));
    }
    layer.append(show,el("p","控制增强阅读的图片缓存。过期图片在启动或写入时清理，不会自动删除已下载漫画。"),
      select("缓存上限",[0,64,128,256,512],cacheSize," MB",n=>{localStorage.setItem("jm.temp.mb",n);cacheSize=n;return update()}),
      select("未使用期限",[1,3,7,14,30],age," 天",n=>{localStorage.setItem("jm.temp.days",n);age=n;return update()}),
      btn("清空临时缓存",async()=>{gen++;await locked(async()=>prune(await db(),true));await update();if(show.isConnected)note("已清空临时缓存")}));
    return update();
  }
  let shelfQuery="",shelfMode="all";
  const normalize=s=>s.normalize("NFKC").trim().toLowerCase();
  function progressPage(task){
    const pos=readPos(task.key);
    return pos.p!=null&&pos.p<task.count?pos.p+1:0;
  }
  function matchesMode(mode,task,page){
    const done=task.state==="done";
    if(mode==="started")return done&&page>0;
    if(mode==="unread")return done&&page===0;
    return mode==="all"||(mode==="ready")===done;
  }
  async function library(){
    W.JMDoctor?.log("shelf","open");
    const bar=view("list","离线书架");
    const summary=el("p","正在打开本机书架…"),list=wrap("jb-tasks");
    layer.append(summary,list);
    try{await load()}catch{
      W.JMDoctor?.log("storage","storage");
      if(list.isConnected){
        summary.textContent="无法打开本地存储，请检查设备可用空间。";
        layer.append(btn("重试",library));
      }
      return;
    }
    if(!list.isConnected)return;
    bar.append(btn("缓存管理",storage));
    const search=el("input");
    search.type="search";search.placeholder="搜书名、章节或编号";search.value=shelfQuery;
    search.setAttribute("aria-label","搜索离线书架");
    const mode=el("select");
    mode.setAttribute("aria-label","下载状态");
    for(const [value,text] of [["all","全部"],["ready","可阅读"],["started","有进度"],["unread","未读"],["pending","未完成"]]){
      const option=el("option",text);option.value=value;mode.append(option);
    }
    mode.value=shelfMode;
    const filters=wrap("jb-filter",search,mode);
    function filter(){
      shelfQuery=search.value;shelfMode=mode.value;refresh();
    }
    search.oninput=mode.onchange=filter;
    const reset=btn("清除筛选",()=>{search.value="";mode.value="all";filter()});
    const result=el("span");result.setAttribute("role","status");
    const feedback=wrap("jb-row jb-results",result,reset);
    const recent=wrap("jb-resume"),last=tasks.get(lastRead());
    const pos=last&&readPos(last.key);
    if(pos?.p!=null&&pos.p<last.count){
      const open=btn("继续阅读",()=>{
        const task=tasks.get(last.key);
        if(task?.state==="done")reader(task,null,null,library);
      },"jb-primary");
      const chapter=last.label.split(" · ")[0];
      recent.append(wrap("",el("strong",last.title),el("p",chapter+" · 第 "+(pos.p+1)+" 页")),open);
    }
    const pausable=t=>t.state==="run"||t.state==="queue";
    const resumable=t=>t.state==="pause"||t.state==="error";
    let visible=[],batching=false;
    async function batch(action){
      if(batching)return;
      const token=epoch,revision=quotaRevision,keys=visible.filter(action==="pause"?pausable:resumable).map(t=>t.key);
      if(action==="pause")keys.reverse();
      batching=true;refresh();
      try{
        for(const k of keys){
          if(token!==epoch||revision!==quotaRevision)break;
          await modify(k,action);
        }
      }finally{batching=false;if(list.isConnected)refresh()}
    }
    const pause=btn("全部暂停",()=>batch("pause")),resume=btn("继续未完成",()=>batch("resume"));
    const actions=wrap("jb-row",pause,resume);
    list.before(recent,filters,feedback,actions);
    const rows=new Map(),keywords=new Map();
    // Keep chapters together in reading order even after IndexedDB sorts IDs as strings.
    const newest=new Map(),positions=new Map();
    // A queued chapter has no final page count until the download finishes.
    function pageOf(task){
      if(task.state!=="done")return 0;
      if(!positions.has(task.key))positions.set(task.key,progressPage(task));
      return positions.get(task.key);
    }
    for(const t of tasks.values()){
      newest.set(t.a,Math.max(newest.get(t.a)||0,t.created));
      keywords.set(t.key,normalize([t.title,t.label,t.a,t.c].join(" ")));
    }
    const order=[...tasks.values()].sort((x,y)=>newest.get(y.a)-newest.get(x.a)||
      x.a.localeCompare(y.a)||x.sort-y.sort).map(t=>t.key);
    redraw=()=>{
      const words=normalize(shelfQuery).split(/\s+/).filter(Boolean);
      const filtered=words.length>0||shelfMode!=="all";
      visible=order.map(k=>tasks.get(k)).filter(t=>t&&
        matchesMode(shelfMode,t,pageOf(t))&&
        words.every(word=>keywords.get(t.key).includes(word)));
      const shown=new Set(visible.map(t=>t.key));
      const completed=[...tasks.values()].filter(t=>t.state==="done").length;
      summary.textContent=tasks.size?completed+" / "+tasks.size+" 话已完成 · "+fmt(total(tasks))+
        (W.navigator?.onLine===false?" · 离线":!cfg.hostReady?" · 等待联网":completed<tasks.size?" · 下载时请保持应用在前台":""):"暂无下载。打开漫画详情，点「下载」选择章节。";
      if(skipped)summary.textContent+=" · 已跳过 "+skipped+" 条异常记录，原文件已保留";
      filters.hidden=!tasks.size;
      feedback.hidden=!filtered||!tasks.size;
      result.textContent=visible.length?"找到 "+visible.length+" 话":"没有符合条件的章节";
      recent.hidden=filtered||!recent.childElementCount||tasks.get(last?.key)?.state!=="done";
      pause.hidden=!visible.some(pausable);resume.hidden=!visible.some(resumable);
      pause.disabled=resume.disabled=batching;
      pause.textContent=filtered?"暂停筛选结果":"全部暂停";
      resume.textContent=filtered?"继续筛选结果":"继续未完成";
      actions.hidden=pause.hidden&&resume.hidden;
      for(const k of order){
        const t=tasks.get(k);
        let node=rows.get(k);
        if(!node){
          node=wrap("jb-task");rows.set(k,node);list.append(node);
        }
        node.hidden=!shown.has(k);
        if(node.hidden)continue;
        const state=t.state,complete=state==="done",stamp=[state,t.error,t.done,t.count,t.bytes].join(":");
        if(node.dataset.stamp===stamp)continue;
        node.dataset.stamp=stamp;
        const page=pageOf(t);
        const progress=complete?(page?" · 读到第 "+page+" 页":" · 未读"):"";
        const description=status[state]+" · "+t.done+"/"+(t.count||"–")+" 页 · "+fmt(t.bytes)+progress+(t.error?" · "+t.error:"");
        // Preserve the touched button and focus as individual pages arrive.
        if(node.dataset.state===state&&state==="run"){
          const p=node.querySelector("progress");p.max=t.count||1;p.value=t.done;
          p.nextElementSibling.textContent=description;continue;
        }
        node.dataset.state=state;
        const p=el("progress");p.max=t.count||1;p.value=t.done;p.hidden=complete;
        p.setAttribute("aria-label",t.title+" "+t.label+" 下载进度");
        const main=complete?btn("离线阅读",()=>reader(t,null,null,library),"jb-primary"):
          ["queue","run"].includes(state)?btn("暂停",()=>modify(t.key,"pause")):
          btn(state==="error"?"重试":"继续",()=>modify(t.key,"resume"),"jb-primary");
        node.replaceChildren(el("strong",t.title),el("p",t.label),p,el("p",description),
          wrap("jb-row",main,complete&&btn("修复缺页",()=>modify(t.key,"repair")),btn("删除",()=>confirmRemove(t))));
      }
    };
    redraw();layer.scrollTop=shelfTop;kick();return true;
  }
  function modes(w,h,dual){return dual&&(w>=760||w>h)?2:1}
  function preloads(){
    const n=W.navigator?.connection,choice=W.JMReading.value("preload");
    if(W.navigator?.onLine===false||n?.saveData||/2g/.test(n?.effectiveType||"")||choice===1)return 0;
    if(choice>1)return choice-1;
    if(n?.rtt>=1200||n?.downlink>0&&n.downlink<.5)return 0;
    return n?.type==="cellular"||n?.effectiveType==="3g"||n?.rtt>=450||n?.downlink>0&&n.downlink<1.5?1:2;
  }
  function pageKey(album,chapter){return owner+"/"+keyOf(id(album),id(chapter))}
  async function nextOrigin(m,signal){
    const ids=cfg.setting?.app_shunts;
    if(!Array.isArray(ids))throw Error("route");
    const old=origin(m.pages[0].url);
    for(const key of [...new Set(ids.map(x=>String(x?.key)))].slice(0,6)){
      check(signal);if(!/^[1-9]\d{0,5}$/.test(key))continue;
      try{
        const host=await net.timed(3800,signal,s=>net.imageOrigin(key,cfg.lang,s));
        const url=origin(String(host).includes("://")||String(host).startsWith("//")?host:"https://"+host);
        if(!url||url.origin===old.origin)continue;
        const pages=m.pages.map(p=>{
          const u=origin(p.url);
          if(!u||u.origin!==old.origin||!u.pathname.startsWith("/media/")||u.search)return p;
          return {...p,url:url.origin+u.pathname};
        });
        if(pages.some((p,i)=>p.url!==m.pages[i].url))return {...m,pages};
      }catch{}
    }
    throw Error("route");
  }
  // Derive neighbors before filtering by availability. A later download is not
  // necessarily the next chapter. Keep manual selection available for gaps.
  function offlineChapters(current,entries){
    const rows=Array.from(entries).filter(x=>x.a===current.a)
      .sort((a,b)=>a.sort-b.sort||a.c.localeCompare(b.c));
    const index=rows.findIndex(x=>x.key===current.key);
    function neighbor(step){
      const candidate=index<0?null:rows[index+step];
      if(!candidate)return {};
      const expected=current.sort+step;
      if(!Number.isSafeInteger(expected)||candidate.sort!==expected||
          rows[index-step]?.sort===current.sort||rows[index+2*step]?.sort===expected){
        const missing=Number.isSafeInteger(expected)&&(candidate.sort-expected)*step>0;
        return {hint:missing?"第 "+expected+" 话未下载":"章节编号不连续，请从目录选话"};
      }
      if(candidate.state!=="done")return {hint:"第 "+expected+" 话"+(status[candidate.state]||"未就绪")};
      return {task:candidate};
    }
    return {rows,before:neighbor(-1),after:neighbor(1)};
  }
  function reader(t,m,series,prev,route){
    const offline=!m,count=offline?t.count:m.pages.length;
    if(!count)return note("暂无图片");
    W.JMDoctor?.log(offline?"book":"read","open");
    const bar=view("read",t.label,prev),book=wrap("jb-book"),foot=wrap("jb-foot"),pos=readPos(t.key);
    layer.classList.add("jb-reader");
    const root=layer;
    let p=Math.min(count-1,Math.max(0,Number(pos.p)||0)),dual=configInt("jm.dual",[0,1],1),hidden=false,readable=false;
    root.jmOwner=route?.tag;
    let stream=W.JMReading.value("turn")===3,flow=null,firstVisible=p,lastVisible=p;
    const inView=i=>stream?i>=firstVisible&&i<=lastVisible:i>=p&&i<p+span;
    let span=stream?1:modes(innerWidth,innerHeight,dual),seq=0,nextData=null,restore=pos.f||0;
    const ctl=new AbortController(),signal=ctl.signal,pool=new Map();
    const idx=series?.findIndex(x=>x.c===t.c)??-1;
    let next=idx<0?null:series[idx+1],prior=idx>0?series[idx-1]:null;
    let beforeHint="",afterHint="";
    // Keep a bounded working set of compressed pages, never a chapter of decoded images.
    let alternate=null,alternateUntil=0;
    function dropPage(i){
      const entry=pool.get(i);
      if(!entry)return;
      pool.delete(i);entry.ctl.abort();
      if(entry.ready){entry.ready.img.removeAttribute("src");URL.revokeObjectURL(entry.ready.url);entry.ready=null}
    }
    function purge(){
      for(const i of pool.keys())dropPage(i);
      alternate?.ctl.abort();alternate=null;
    }
    function trim(){
      if(stream)return; // The scroll window owns page lifetimes.
      const budget=(W.navigator?.deviceMemory<=3?10:24)*MB;
      let bytes=0;
      for(const i of [...pool.keys()].sort((a,b)=>Math.abs(a-p)-Math.abs(b-p))){
        const entry=pool.get(i);
        if(!entry)continue;
        const visible=i>=p&&i<p+span;
        if(!visible&&(bytes+entry.size>budget||i<p-1||i>=p+span+2||entry.pending&&i<p))dropPage(i);
        else bytes+=entry.size;
      }
    }
    function discardDistant(){
      // In-flight prefetches that have become visible are promoted, not started twice.
      for(const [i,v] of pool)if(i<p||i>=p+span){
        if(v.pending||i<p-1||i>=p+span+2)dropPage(i);
      }
      if(alternate){alternate.ctl.abort();alternate=null}
      trim();
    }
    const swap=async()=>{
      const before=m,cursor=seq,alt=await nextOrigin(m,signal);
      check(signal);
      if(cursor!==seq||m!==before)return;
      if(!alt.pages.some((v,i)=>v.url!==before.pages[i].url))throw Error("route");
      W.JMDoctor?.log("read","route");m=alt;purge();await display(p,readable?fraction():restore);
      if(!signal.aborted)note("已切换本章图片线路");
    };
    const canSwitch=(i,src)=>{
      const url=origin(src.pages[i].url);
      return W.JMReading.value("autoLine")===0&&!W.JMPlus.imageHeld()&&W.navigator?.onLine!==false&&
        Array.isArray(cfg.setting?.app_shunts)&&cfg.setting.app_shunts.length>1&&url&&!url.search&&!url.hash&&
        url.pathname.startsWith("/media/photos/")&&url.origin===origin(src.pages[0].url)?.origin;
    };
    async function fetchPage(i,entry){
      const own=entry.ctl.signal;
      if(offline)return get(await db(),"pages",t.key+"/"+i);
      // The image used to check this response can be mounted directly. Never
      // keep a detached decoded image in the compressed prefetch pool.
      const keep=(img,url)=>{
        if(!entry.requested||own.aborted||pool.get(i)!==entry)return false;
        entry.ready={img,url};return true;
      };
      const src=m,eligible=canSwitch(i,src);
      try{return await pageBlob(t,src,i,own,true,eligible?1:3,keep)}
      catch(error){
        check(own);
        if(!eligible||!canSwitch(i,src)||["offline","access","limited","address","large","stopped"].includes(error?.message))throw error;
        if(!inView(i)||document.hidden)throw error;
        if(m===src&&!alternate&&Date.now()>=alternateUntil){
          const controller=new AbortController(),work={ctl:controller,src};
          alternate=work;
          work.promise=net.timed(4600,controller.signal,s=>nextOrigin(src,s)).catch(()=>{
            if(alternate===work)alternateUntil=Date.now()+15000;
            return null;
          }).finally(()=>{if(alternate===work)alternate=null});
        }
        const dest=m!==src?m:alternate?.src===src?await alternate.promise:null;
        check(own);
        if(!canSwitch(i,src))throw error;
        if(!dest||dest.pages[i].url===src.pages[i].url)return pageBlob(t,src,i,own,true,2,keep);
        const file=await pageBlob(t,dest,i,own,true,1,keep);
        check(own);
        if(m===src&&canSwitch(i,src)){
          // Only a successfully decoded visible image can promote the fallback.
          m=dest;W.JMDoctor?.log("read","route");
        }
        return file;
      }
    }
    function getPage(i,requested=false){
      if(!pool.has(i)){
        const entry={ctl:new AbortController(),size:0,pending:true,requested};
        pool.set(i,entry);
        entry.job=fetchPage(i,entry).then(file=>{
          check(entry.ctl.signal);
          entry.pending=false;entry.size=file?.size||0;trim();
          return file;
        }).catch(e=>{if(pool.get(i)===entry)dropPage(i);throw e});
      }
      if(requested)pool.get(i).requested=true;
      return pool.get(i).job;
    }
    const fraction=()=>stream?restore:Math.max(0,book.scrollTop/Math.max(1,book.scrollHeight));
    // Never bookmark a loading placeholder, an error message or a partial spread.
    function record(){if(readable&&!signal.aborted)savePos(t.key,p,fraction())}
    function releaseBox(box){
      for(const canvas of box.querySelectorAll("canvas")){canvas.width=0;canvas.height=0}
      for(const img of box.querySelectorAll("img"))img.removeAttribute("src");
      if(box.jmImage){box.jmImage.removeAttribute("src");box.jmImage=null}
      if(box.jmUrl){URL.revokeObjectURL(box.jmUrl);box.jmUrl=null}
    }
    function free(){
      flow?.dispose();flow=null;
      for(const box of book.querySelectorAll(".jb-page"))releaseBox(box);
    }
    function toggle(){
      hidden=!hidden;root.classList.toggle("jb-immersive",hidden);
      if(!hidden)exitFull();
      else if(root.requestFullscreen)root.requestFullscreen({navigationUI:"hide"}).catch(()=>{if(!signal.aborted&&hidden)note("系统未开放全屏，已隐藏阅读工具栏")});
    }
    const showMode=btn("",()=>{dual=1-dual;try{localStorage.setItem("jm.dual",String(dual))}catch{}resize();modeLabel()});
    function modeLabel(){showMode.hidden=stream;showMode.textContent=dual?(span===2?"双页":"横屏双页"):"单页";showMode.setAttribute("aria-pressed",String(!!dual))}
    bar.append(showMode,btn("沉浸",toggle));
    const slider=el("input");slider.type="range";slider.min=1;slider.max=count;slider.setAttribute("aria-label","跳转页码");
    const marker=el("span"),lt=btn("上一页",()=>controls.turn(-1)),rt=btn("下一页",()=>controls.turn(1));
    slider.onchange=()=>jump(Number(slider.value)-1);
    const actions=wrap("jb-row",lt,marker,rt);
    if(!offline)actions.append(btn("换线",swap),btn("下载",async()=>{
      const n=await add([{key:t.key,a:t.a,c:t.c,title:t.title,label:t.label,sort:t.sort}]);
      if(!signal.aborted)note(n?"已加入离线书架":"本章已在下载列表");
    }));
    const hint=el("div",null,"jb-gap");hint.hidden=true;hint.setAttribute("role","status");
    function boundaries(){
      const first=p===0,last=p+span>=count;
      lt.textContent=first&&prior?"上一话":"上一页";lt.disabled=lt.atBoundary=first&&!prior;
      rt.textContent=last&&next?"下一话":"下一页";rt.disabled=rt.atBoundary=last&&!next;
      const message=[first&&beforeHint,last&&afterHint].filter(Boolean).join(" · ");
      if(hint.textContent!==message)hint.textContent=message;
      hint.hidden=!message;
    }
    if(offline){
      const select=el("select"),menu=el("label","目录 ▾","jb-toc");
      select.setAttribute("aria-label","切换离线章节");
      select.onchange=()=>{
        if(signal.aborted)return;
        const row=tasks.get(pageKey(t.a,select.value));
        select.value=t.c;
        if(row?.state==="done"&&row.a===t.a&&row.key!==t.key)reader(row,null,null,prev);
      };
      menu.append(select);actions.append(menu);
      let previous=[];
      redraw=()=>{
        if(signal.aborted)return;
        const {rows,before,after}=offlineChapters(t,tasks.values());
        next=after.task;prior=before.task;
        beforeHint=before.hint||"";afterHint=after.hint||"";
        boundaries();
        menu.hidden=rows.length<2;
        if(rows.length===previous.length&&rows.every((x,i)=>x.key===previous[i].key&&x.state===previous[i].state))return;
        const options=rows.map(x=>{
          const current=x.key===t.key,done=x.state==="done";
          const option=el("option",x.label+(current?" · 当前":done?"":" · "+status[x.state]));
          option.value=x.c;option.disabled=!done;option.selected=current;return option;
        });
        select.replaceChildren(...options);
        previous=rows;
      };
      redraw();
    }
    if(!offline&&series?.length>1){
      const select=el("select"),menu=el("label","目录 ▾","jb-toc");
      select.setAttribute("aria-label","切换在线章节");
      for(const row of series){
        const opt=el("option",row.label);opt.value=row.c;opt.selected=row.c===t.c;select.append(opt);
      }
      select.onchange=async()=>{
        const row=series.find(x=>x.c===select.value),revision=seq;
        select.value=t.c;
        if(!row||row.c===t.c)return;
        select.disabled=true;
        try{
          const data=await fetchChapter(row,signal);
          if(!signal.aborted&&revision===seq)reader(row,data,series,prev,route);
        }catch(e){if(!signal.aborted&&revision===seq)note(explain(e))}
        finally{select.disabled=false}
      };
      menu.append(select);actions.append(menu);
    }
    foot.append(hint,slider,actions);layer.append(book,foot);
    function cancelChapter(){nextData?.ctl.abort();nextData=null}
    function nextChapter(){
      if(!next)return null;
      if(!nextData){
        const ctl=new AbortController(),request={ctl};
        nextData=request;
        request.job=fetchChapter(next,ctl.signal).catch(e=>{if(nextData===request)nextData=null;throw e});
      }
      return nextData.job;
    }
    async function move(direction){
      const change=direction>0?p+span>=count:p===0;
      if(!change)return jump(Math.max(0,p+direction*span));
      const row=direction>0?next:prior;
      if(!row){
        if(hidden&&(direction>0?afterHint:beforeHint))toggle();
        return;
      }
      const request=seq;
      const data=offline?null:direction>0?await nextChapter():await fetchChapter(row,signal);
      if(!signal.aborted&&request===seq)reader(row,data,series,prev,route);
    }
    function resize(){
      if(stream){flow?.resize();return}
      const n=modes(innerWidth,innerHeight,dual);
      if(n!==span){span=n;display(p,readable?fraction():restore)}
      modeLabel();
    }
    // Resume only the spread that actually failed while offline. Clear the
    // retry on navigation, manual retry or dismissal. Never jump back a page.
    let pendingReconnect=false,marked=false;
    function reconnect(){
      if(offline||!pendingReconnect||document.hidden||signal.aborted||W.navigator?.onLine===false)return;
      if(flow){pendingReconnect=false;flow.retry();return}
      display(p,restore);
    }
    function jump(i){
      if(flow){seq++;flow.jump(i);return}
      return display(i);
    }
    function changeMode(){
      const next=W.JMReading.value("turn")===3;
      if(next===stream)return;
      const f=readable?fraction():restore;
      record();readable=false;free();purge();stream=next;
      span=stream?1:modes(innerWidth,innerHeight,dual);
      modeLabel();display(p,f,true);
    }
    async function display(index,offset=0,keepSheet=false){
      if(signal.aborted||!Number.isSafeInteger(index)||index<0||index>=count)return;
      pendingReconnect=false;
      const revision=++seq;
      const valid=()=>!signal.aborted&&revision===seq;
      record();
      readable=false;
      controls.reset(keepSheet);p=index;restore=offset;free();book.replaceChildren();book.scrollTop=0;
      const notice=root.querySelector(".jb-note");notice.hidden=true;
      slider.value=p+1;marker.textContent=(p+1)+(span===2&&p+1<count?"–"+(p+2):"")+" / "+count;
      boundaries();
      book.classList.toggle("jb-dual",span===2&&p+1<count);
      if(p+span<count-1)cancelChapter();
      discardDistant();
      if(stream){
        flow=W.JMFlow.open({book,count,index,fraction:offset,paint,release(i,box){dropPage(i);releaseBox(box)},
          ahead:()=>document.hidden?0:offline?1:preloads(),
          focus(i,f,ready,start,last,changed){
            if(signal.aborted)return;
            const fresh=ready&&(!readable||changed);
            firstVisible=start;lastVisible=last;
            if(changed){
              seq++;p=i;slider.value=p+1;marker.textContent=(p+1)+" / "+count;boundaries();
              if(p<count-2)cancelChapter();
            }
            restore=f;readable=ready;
            if(fresh){
              bookReady();
              if(next&&!offline&&p===count-1&&preloads()===2&&W.navigator?.connection?.type!=="cellular")nextChapter()?.catch(()=>{});
            }
          }});
        return;
      }
      const cells=Array.from({length:Math.min(span,count-p)},(_,j)=>{
        const box=wrap("jb-page",el("p","正在载入第 "+(p+j+1)+" 页…"));book.append(box);return box;
      });
      const results=await Promise.all(cells.map((box,j)=>paint(p+j,box,valid,()=>display(p,restore))));
      if(!valid())return;
      if(!results.every(Boolean)){reconnect();return}
      book.scrollTop=book.scrollHeight*offset;readable=true;bookReady();
      const n=preloads();
      if(offline||!n||!cacheSize||document.hidden)return;
      for(let i=p+span;i<Math.min(count,p+span+n);i++)getPage(i).catch(()=>{});
      if(next&&n===2&&p+span>=count-1&&W.navigator?.connection?.type!=="cellular")
        nextChapter()?.catch(()=>{});
    }
    async function paint(i,box,valid,retry){
      try{
        const blob=await getPage(i,true);if(!valid())return;
        if(!blob)throw Error("missing");
        const entry=pool.get(i),prepared=entry?.ready;
        if(entry)entry.ready=null;
        const img=prepared?.img||el("img"),url=prepared?.url||URL.createObjectURL(blob);
        box.jmImage=img;box.jmUrl=url;img.alt="第 "+(i+1)+" 页";
        if(!prepared){
          img.src=url;await net.timed(15000,entry?.ctl.signal||signal,()=>img.decode());
          if(!valid())return;
        }
        const ratio=img.naturalHeight/img.naturalWidth;
        if(!Number.isFinite(ratio)||ratio<=0)throw Error("decode");
        box.replaceChildren(img);
        if(blob.type!=="image/gif"){
          render(img,t.c,offline?t.scramble:m.scramble,offline?t.names[i]:m.pages[i].render);
          if(img.nextElementSibling?.tagName==="CANVAS"){img.style.visibility="hidden";img.nextElementSibling.style.height="auto"}
        }
        return ratio;
      }catch(e){
        if(!valid())return;
        releaseBox(box);W.JMDoctor?.failure(offline?"book":"read",e);dropPage(i);
        if(!offline&&corrupt(e))discardCached(cacheKey(t,m,i));
        const disconnected=!offline&&(e.message==="offline"||W.navigator?.onLine===false);
        if(disconnected){pendingReconnect=true;box.dataset.offline="yes"}
        const reason=offline?"本地图片缺失或损坏，请返回书架修复缺页":
          disconnected?"网络已断开，联网后自动重试":explain(e);
        box.replaceChildren(el("p",reason),btn("重试",retry));
        if(!offline)box.append(btn("切换图片线路",swap));
      }
    }
    function bookReady(){
      record();controls.idle();W.JMRecent.visit(t,p,count);
      if(!marked){
        marked=true;
        W.JMWatch.mark(t.a,t.c);
        if(route){
          const old=W.JMShelf.cache("read"),items=old[t.a]||[];
          if(!items.some(v=>String(v)===t.c))W.JMShelf.saveHistory("read",{...old,[t.a]:[...items,t.c]});
        }
      }
      if(tasks.get(t.key)?.state==="done"&&lastRead()!==t.key){
        try{localStorage.setItem(lastKey(),t.key)}catch{}
      }
    }
    const step=d=>move(d).catch(e=>{if(!signal.aborted)note(explain(e))});
    const controls=readerControls=W.JMReading.attach({root,book,bar,step,changeMode,relayout:()=>flow?.resize(false),
      nextOnPull:()=>{if(stream&&p===count-1&&next)step(1)},
      classic:route?()=>route.classic(t):null,canTurn:d=>d>0?p+span<count||!!next:p>0||!!prior,ready:()=>readable,toggle,
      visible:()=>!hidden,hide:()=>{hidden=true;root.classList.add("jb-immersive")}});
    root.classList.add("jr-active");
    const key=e=>{if(controls.busy()||e.target===slider||e.target?.tagName==="SELECT")return;if(e.key==="ArrowLeft")controls.turn(-1);if(e.key==="ArrowRight")controls.turn(1)};
    const vol=e=>!controls.busy()&&controls.turn(e.detail?.direction==="up"?-1:1);
    let timer;
    book.onscroll=()=>{flow?.queue();clearTimeout(timer);timer=setTimeout(record,180)};
    W.addEventListener("resize",resize);W.addEventListener("keydown",key);W.addEventListener("volumeKeyPressed",vol);
    const onVisibility=()=>{if(document.hidden){record();cancelChapter();if(flow)flow.refresh();else for(const i of pool.keys())if(i<p||i>=p+span)dropPage(i)}else{flow?.refresh();reconnect()}};
    if(!offline)W.addEventListener("online",reconnect);
    document.addEventListener("visibilitychange",onVisibility);
    W.addEventListener("pagehide",record);
    dispose=()=>{clearTimeout(timer);record();controls.dispose();readerControls=null;ctl.abort();cancelChapter();purge();free();exitFull();
      W.removeEventListener("online",reconnect);
      document.removeEventListener("visibilitychange",onVisibility);
      W.removeEventListener("resize",resize);W.removeEventListener("keydown",key);W.removeEventListener("volumeKeyPressed",vol);W.removeEventListener("pagehide",record)};
    modeLabel();display(p,restore);
  }
  function family(book,a){
    const rows=chapters(book,a);
    return rows.map(x=>({...x,key:pageKey(a,x.c)}));
  }
  function online(book,a,c,data,route){
    try{
      if(!id(a)||!id(c)||blocked(book)||book?.series?.some?.(x=>id(x?.id)===String(c)&&blocked(x)))throw Error("access");
      const list=family(book,a),row=list.find(x=>x.c===String(c))||{a:id(a),c:id(c),key:pageKey(a,c),title:clean(book?.name||data.name),label:clean(data.name)||"章节",sort:1};
      const m=manifest(row,data);mainReader?.record();reader(row,m,list,route?.close||null,route);return true;
    }catch(e){W.JMDoctor?.failure("read",e);view("error","增强阅读");note(explain(e))}
  }
  function useUnified(R,book,a,c,data,pages,navigate,loaded){
    const [classic,set]=R.useState(()=>W.JMReading.value("engine")===1);
    const [failed,fail]=R.useState("");
    const route=String(a)+"/"+String(c),key=pageKey(a,c);
    const eligible=!!(id(a)&&id(c)&&(book?.id==null||String(book.id)===String(a))&&!blocked(book)&&!blocked(data)&&String(data?.id)===String(c)&&
      pages.length&&Array.isArray(data?.images)&&!book?.series?.some?.(row=>String(row.id)===String(c)&&blocked(row)));
    const active=!classic&&failed!==key&&eligible&&loaded;
    const writeEngine=v=>{try{localStorage.setItem("jm.reading.engine",String(v))}catch{}};
    function openClassic(row){
      dismiss();writeEngine(1);set(true);
      if(row.c!==String(c))navigate("/comic/detail/read?id="+row.a+"&readId="+row.c+"&subEpisode="+row.sort,{replace:true});
    }
    R.useLayoutEffect(()=>{
      if(!active)return;
      const tag={};
      const close=()=>{
        dismiss();
        if(Number(W.history?.state?.idx)>0)navigate(-1);
        else navigate("/comic/detail?id="+a+"&readId="+c,{replace:true});
      };
      if(!online(book,a,c,data,{tag,close,classic:openClassic})){
        if(layer&&screen==="error")dismiss();
        fail(key);return;
      }
      return ()=>{if(layer?.jmOwner===tag)dismiss()};
    },[active,route,key]);
    return {active,open(){
      if(!eligible||failed===key){online(book,a,c,data);return}
      mainReader?.record();writeEngine(0);set(false);
    }};
  }
  // A legacy list may skip hundreds of positions in one jump. Release detached
  // speculative image requests, and never start one behind the shared reader.
  function warm(items,range,amount){
    if(!amount||layer||document.hidden)return;
    const pending=[],start=range.endIndex+1;
    const run=()=>{
      if(layer||document.hidden)return;
      for(let i=start;i<Math.min(items.length,start+Math.min(2,amount));i++){
        const src=items[i]?.image;
        if(!origin(src))continue;
        const img=new Image();img.fetchPriority="low";img.decoding="async";
        pending.push(img);img.src=src;
      }
    };
    const timer=setTimeout(run,180);
    return ()=>{clearTimeout(timer);for(const img of pending)if(!img.complete)img.removeAttribute("src")};
  }
  const retries=new WeakMap();
  function retry(img,src){
    if(!img?.isConnected||!src)return;
    if(img.getAttribute("src")!==src)return;
    let state=retries.get(img);
    if(state?.src!==src){state={src,count:0};retries.set(img,state)}
    const attempt=state.count;
    if(attempt>=2){W.JMPlus.report("image",Error("image"));return}
    state.count++;
    setTimeout(()=>{if(retries.get(img)===state&&img.isConnected&&!img.naturalWidth&&img.getAttribute("src")===src)img.src=src},500*(attempt+1));
  }
  // Restore once the actual chapter has arrived, not on the empty loading render.
  function usePosition(R,album,chapter,data,pages,vertical,list,slider,_page,setPage,book){
    R.useEffect(()=>{
      if(!id(album)||!id(chapter)||!pages.length||String(data?.id)!==String(chapter))return;
      const key=pageKey(album,chapter),pos=readPos(key),index=Math.max(0,Math.min(pages.length-1,Number(pos.p)||0));
      const session=epoch,match='[data-jm-chapter="'+chapter+'"]';
      const at=n=>document.querySelector(match+'[data-jm-index="'+n+'"]');
      const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<pages.length;
      const ready=node=>node?.dataset.jmChapter===String(chapter)&&node.dataset.jmReady==="1";
      let active=false,frame,timer,tries=0,settle,followInput=true,lastPage=pos.p,visited=-1;
      const recent=n=>{
        if(!valid(n)||visited===n)return;
        visited=n;
        const row=chapters(book,album).find(x=>x.c===String(chapter));
        W.JMRecent.visit({a:album,c:chapter,key,title:row?.title||book?.name||data?.name,label:row?.label||data?.name},n,pages.length);
      };
      const record=()=>{
        if(!active||layer||!followInput||session!==epoch)return;
        if(!vertical){
          const s=slider.current?.swiper,n=s?.activeIndex;
          // Opening the same page horizontally must not erase its vertical offset.
          if(!s||s.destroyed||s.initialized===false||!valid(n)||n===lastPage||!ready(at(n)))return;
          if(savePos(key,n,0)){lastPage=n;recent(n)}
          return
        }
        const bar=Math.min(76,innerHeight*.18);
        for(const node of document.querySelectorAll(match+"[data-jm-index]")){
          const n=Number(node.dataset.jmIndex);
          if(!ready(node)||!valid(n)||String(n)!==node.dataset.jmIndex)continue;
          const r=node.getBoundingClientRect();
          if(r.top<=bar&&r.bottom>bar&&r.height){
            savePos(key,n,Math.max(0,-r.top/r.height));recent(n);break
          }
        }
      };
      const later=()=>{clearTimeout(timer);timer=setTimeout(record,220)};
      const interact=()=>{if(layer)return;followInput=true;active=true;clearTimeout(settle)};
      const limit=100;
      const restore=()=>{
        if(active||layer||!followInput||session!==epoch||++tries>limit)return;
        if(!vertical){
          const s=slider.current?.swiper;
          if(s&&!s.destroyed&&s.initialized!==false&&typeof s.slideTo==="function"){
            if(s.activeIndex!==index)s.slideTo(index,0);
            if(s.activeIndex===index){setPage(index+1);active=true;return}
          }
        }else if(list.current){
          const node=at(index);
          if(!node||tries===1){
            if(tries%10===1)list.current.scrollToIndex({index,align:"start",behavior:"auto"});
          }else{
            const r=node.getBoundingClientRect();
            if(r.height>0&&ready(node)){
              window.scrollBy(0,r.top+r.height*(pos.f||0));setPage(index+1);
              settle=setTimeout(interact,250);return
            }
          }
        }
        frame=requestAnimationFrame(restore);
      };
      // Stop polling after the initial layout. A slow image may finish much later.
      mainReader={
        interact,
        record:()=>{record();followInput=false;clearTimeout(settle)},
        ready:(c,n)=>{
          if(layer||!followInput||session!==epoch||String(c)!==String(chapter))return;
          if(n===index){recent(n);W.JMWatch.mark(album,chapter)}if(active){later();return}
          if(tries>limit&&(!vertical||n===index)){tries=1;frame=requestAnimationFrame(restore)}
        }
      };
      if(index||pos.f)frame=requestAnimationFrame(restore);else active=true;
      W.addEventListener("scroll",later,{passive:true});W.addEventListener("pagehide",record);
      const inputs=["touchmove","wheel"];
      for(const type of inputs)W.addEventListener(type,interact,{passive:true});
      const app=()=>{if(document.hidden)record()};
      document.addEventListener("visibilitychange",app);
      const watchTurn=setInterval(()=>{if(!vertical)record()},600);
      return ()=>{
        record();mainReader=null;clearTimeout(timer);clearTimeout(settle);clearInterval(watchTurn);cancelAnimationFrame(frame);
        W.removeEventListener("scroll",later);W.removeEventListener("pagehide",record);
        for(const type of inputs)W.removeEventListener(type,interact);
        document.removeEventListener("visibilitychange",app);
      };
    },[album,chapter,data?.id,pages.length,vertical]);
  }
  function available(a,c){return tasks.get(pageKey(a,c))?.state==="done"}
  function resume(id,a,c){
    if(id!==owner||!available(a,c)||layer)return false;
    const task=tasks.get(pageKey(a,c));
    reader(task,null,null,dismiss);return true;
  }
  W.JMBooks={usePosition,available,resume,useUnified,chapters,warm,pageReady:(c,n)=>mainReader?.ready(c,n),positionInput:()=>mainReader?.interact(),
    bind,kick,back,picker,library,openFromStart,online,preloads,retry,
    checkStorage:async()=>transaction(await db(),["tasks","pages"],false,(t,p)=>{t.count();return p.count()}),
    backupOwner:()=>owner,occupied:()=>!!layer,savePos,readPos,pageKey};
})();
