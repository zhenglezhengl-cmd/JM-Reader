// JMComic. Only choose from the application's own HTTPS directory.
// No fetch interception, new provider, proxy or persistent request/response logs.
(()=>{
  "use strict";
  const clock=()=>typeof performance!=="undefined"?performance.now():Date.now();
  const read=(k)=>{try{return localStorage.getItem(k)}catch{return null}};
  const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  const hintKey="jm.route.last.v2";
  const listeners=new Set(), stats=new Map();
  const listen=f=>{listeners.add(f);return ()=>listeners.delete(f)};
  let env,rows=[],active="",busy=false,phase="启动中",ready=false,epoch=0;
  let network,offline=false,link=0,directMessage="",directProbe=null;
  let work=null,group=null,connected=false,recheckTimer=null,manualUntil=0,slowCount=0,lastReview=-Infinity;
  const safePaths=new Set();
  const apiReadNames=("APP_SETTING COMIC_SEARCH COMIC_HOT_TAGS COMIC_RANDOM_RECOMMEND COMIC_PROMOTE "+
    "COMIC_LATEST COMIC_PROMOTE_LIST COMIC_SER_MORE_LIST COMIC_CHAPTER COMIC_DETAIL COMIC_READ "+
    "CATEGORIES_LIST CATEGORIES_FILTER_LIST NOVEL_LIST NOVEL_DETAIL NOVEL_CHAPTERS NOVEL_SEARCH "+
    "FAVORITE_LIST NOVEL_FAVORITES TAGS_FAVORITE HISTORY_LIST WEEK WEEK__FILTER_LIST BLOGS_LIST "+
    "BLOG_INFO FORUM_LIST CREATOR_AUTHOR CREATOR_WORK CREATOR_WORK_DETAIL CREATOR_WORK_INFO "+
    "CREATOR_WORK_INFO_DETAIL NOTIFICATIONS_UNREAD NOTIFICATIONS_TRACK_LIST").split(" ");
  const rowOf=host=>rows.find(r=>r.host===host);
  const urlFor=host=>"https://"+host+"/";
  function snapshot(){
    return {active,busy,phase,ready,direct:directMessage,lines:rows.map(({host,label})=>{
      const s=stats.get(host);
      const q=quality.get(host);
      return {host,label,rate:q?Math.round(q.rate*100):null,ms:s?.ms??null,failed:!!s?.bad,testing:!!s?.checking};
    })};
  }
  function notify(){
    for(const fn of listeners){try{fn(snapshot())}catch{}}
  }
  function state(text){phase=offline?"网络已断开，恢复后自动重测":text;notify()}
  function validHost(input){
    if(typeof input!=="string"||input.length>253||!input.includes("."))return "";
    const name=input.toLowerCase();
    if(!name.split(".").every(part=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part)))return "";
    if(!/\.[a-z]{2,63}$/.test(name)||/\.(?:local|localhost|internal|lan|home|arpa)$/.test(name))return "";
    try{if(new URL(urlFor(name)).hostname!==name)return ""}catch{return ""}
    return name;
  }
  function directory(data){
    if(!Array.isArray(data?.Server))throw Error("无有效线路配置");
    const names=new Map();
    if(Array.isArray(data.jm3_Server))for(const pair of data.jm3_Server){
      if(!Array.isArray(pair))continue;
      const host=validHost(pair[0]),label=pair[1];
      if(host&&typeof label==="string"&&label.trim())names.set(host,label.trim().slice(0,30));
    }
    const result=[],seen=new Set();
    for(const value of data.Server){
      const host=validHost(value);
      if(!host||seen.has(host))continue;
      seen.add(host);
      const label=names.get(host)||"线路 "+(result.length+1);
      result.push({host,label,auto:!/^[線线]路\s*5$/.test(label)});
      if(result.length===8)break;
    }
    if(!result.length)throw Error("线路列表为空");
    return result;
  }
  // Bound connect, headers AND body consumption. The timer also settles WebViews
  // whose fetch bridge does not propagate an abort to the underlying connection.
  async function timed(ms,parent,op){
    const ctrl=new AbortController();
    let timer,stop,finished=false;
    try{
      const limit=new Promise((_,reject)=>{
        stop=()=>{
          if(finished)return;
          reject(Error(parent?.aborted?"cancelled":"timeout"));
          ctrl.abort();
        };
        if(parent?.aborted){stop();return}
        parent?.addEventListener("abort",stop,{once:true});
        timer=setTimeout(stop,Math.max(1,ms));
      });
      return await Promise.race([limit,Promise.resolve().then(()=>{
        if(ctrl.signal.aborted)throw Error("cancelled");
        return op(ctrl.signal);
      })]);
    }finally{
      finished=true;clearTimeout(timer);parent?.removeEventListener("abort",stop);
    }
  }
  function drop(res){try{res.body?.cancel()?.catch(()=>{})}catch{}}
  async function once(url,init,kind="json",ms=15000){
    return timed(ms,null,async signal=>{
      const res=await fetch(url,{...init,signal});
      const info={ok:res.ok,status:res.status};
      if(!res.ok&&![400,401].includes(res.status)){drop(res);return info}
      if(kind==="blob"){const blob=await res.blob();return {...info,blob:async()=>blob}}
      const obj=await res.json();
      return {...info,json:async()=>obj};
    });
  }
  const metric=host=>{
    if(!stats.has(host))stats.set(host,{ms:null,bad:0,until:0,checked:0,checking:false});
    return stats.get(host);
  };
  // Keep only bounded, decaying aggregates. A saved host never creates a candidate.
  const historyKey="jm.net.quality.1";
  const quality=new Map();
  let loaded=false;
  function restore(){
    if(loaded)return;loaded=true;
    // Storage is populated after module initialization by some WebViews.
    try{
      const records=JSON.parse(read(historyKey));
      if(Array.isArray(records))for(const r of records.slice(-12)){
        if(!rowOf(r?.host)||![r.ms,r.rate,r.jitter,r.when].every(Number.isFinite)||r.ms<0||r.ms>20000||
          r.rate<0||r.rate>1||r.jitter<0||r.jitter>20000||Date.now()<r.when||Date.now()-r.when>=86400000)continue;
        quality.set(r.host,{host:r.host,ms:r.ms,rate:r.rate,jitter:r.jitter,when:r.when});
      }
    }catch{}
  }
  function record(host,latency){
    const old=quality.get(host),ok=latency!=null;
    const ms=ok?Math.min(20000,latency):old?.ms??900;
    quality.delete(host);
    quality.set(host,{host,ms:old?.ms!=null?old.ms*.75+ms*.25:ms,
      jitter:old?old.jitter*.75+Math.abs(old.ms-ms)*.25:0,
      rate:old?(old.rate*.7+Number(ok)*.3):Number(ok),when:Date.now()});
    save(historyKey,JSON.stringify([...quality.values()].slice(-12)));
  }
  function score(host,full=false){
    const m=metric(host),q=quality.get(host);
    const recent=q&&Date.now()-q.when<86400000;
    const base=m.ms??(recent?q.ms:900);
    return base+1200*m.bad+(recent?Math.min(full?240:950,(1-q.rate)*900+q.jitter*.5):0);
  }
  function failed(host){
    record(host,null);
    const m=metric(host);
    m.bad=Math.min(4,m.bad+1);
    m.until=Date.now()+Math.min(120000,15000*(2**(m.bad-1)));
    m.checked=0;
    if(env&&rowOf(host))env.store.updateLineLatency(rowOf(host).label,null,null,null);
  }
  function success(host,elapsed,isProbe=false){
    const m=metric(host),ms=Math.max(1,Math.round(elapsed));
    record(host,ms);
    m.bad=0;m.until=0;m.checked=Date.now();
    if(isProbe||m.ms===null){
      m.ms=ms;
      if(rowOf(host))env.store.updateLineLatency(rowOf(host).label,ms,null,undefined);
    }
  }
  function remember(host){
    save(hintKey,JSON.stringify({host,when:Date.now()}));
  }
  function hint(){
    try{
      const item=JSON.parse(read(hintKey));
      const age=Date.now()-item.when;
      return age>=0&&age<21600000&&rowOf(item.host)?item.host:"";
    }catch{return ""}
  }
  function activate(host,verified=true){
    if(!rowOf(host))return false;
    if(active!==host){epoch++;slowCount=0;manualUntil=0;directMessage="";window.JMPlus?.resetImages?.()}
    active=host;ready=true;env.store.apiUrl=urlFor(host);
    if(verified)remember(host);
    state(verified?"已连接":"已手动选择，等待连接");
    return true;
  }
  function checkSettings(value){
    return value?.code===200&&value.data&&typeof value.data==="object"&&!Array.isArray(value.data)
      &&["img_host","main_web_host","ipcountry","app_img_shunt","ad_cache_version"].some(k=>Object.prototype.hasOwnProperty.call(value.data,k));
  }
  async function probe(row,signal){
    const m=metric(row.host);m.checking=true;notify();
    const started=clock();
    try{
      const path=new URL(env.paths.API_APP_SETTING,urlFor(row.host));
      if(path.origin!==urlFor(row.host).slice(0,-1))throw Error("invalid route");
      path.searchParams.set("lang",read("lang")||"CN");
      await timed(2500,signal,async own=>{
        const res=await fetch(path.href,{method:"GET",cache:"no-store",credentials:"omit",redirect:"error",
          referrerPolicy:"no-referrer",headers:env.probeHeaders(),signal:own});
        if(!res.ok){drop(res);throw Error("HTTP "+res.status)}
        let result;
        await env.decode(res,x=>{result=x},path.href);
        if(!checkSettings(result))throw Error("无效的线路响应");
      });
      if(signal.aborted)return false;
      success(row.host,clock()-started,true);return true;
    }catch(issue){
      if(!signal.aborted){failed(row.host);window.JMPlus?.report?.("api",issue)}
      return false;
    }finally{m.checking=false;notify()}
  }
  function rank(except="",force=false){
    const now=Date.now(),recent=hint();
    return rows.filter(x=>x.auto&&x.host!==except&&(force||metric(x.host).until<=now))
      .sort((a,b)=>{
        const weight=r=>score(r.host)-(recent===r.host?90:0);
        return weight(a)-weight(b);
      });
  }
  // One shared selection per window. A healthy cached choice gets a short head start.
  // Bound the number of probes. Cancel the remaining reads as soon as one wins.
  function race(candidates,prefer,full=false){
    if(group)return group.promise;
    const controller=new AbortController(),signal=controller.signal,waiting=new Set();
    const g={controller};group=g;
    g.promise=new Promise(resolve=>{
      let cursor=0,inFlight=0,done=false;
      const results=[];
      function finish(winner){
        if(done)return;
        done=true;for(const t of waiting)clearTimeout(t);
        controller.abort();resolve(winner);
      }
      const schedule=(fn,ms)=>{const t=setTimeout(()=>{waiting.delete(t);fn()},ms);waiting.add(t);return t};
      const best=()=>results.slice().sort((a,b)=>score(a,true)-score(b,true))[0]||"";
      function launch(){
        if(done||cursor>=candidates.length||inFlight>=4)return;
        const row=candidates[cursor++];inFlight++;
        probe(row,signal).then(ok=>{
          inFlight--;if(done)return;
          if(ok){
            results.push(row.host);
            if(!full){finish(row.host);return}
          }
          if(cursor<candidates.length)launch();
          if(!inFlight&&cursor>=candidates.length)finish(best());
        });
      }
      signal.addEventListener("abort",()=>finish(""),{once:true});
      if(!candidates.length){finish("");return}
      schedule(()=>finish(best()),full?5400:4100);
      launch();
      if(!prefer||full)launch();
      if(full){launch();launch()}
      else{
        const more=()=>{if(done||cursor>=candidates.length)return;launch();schedule(more,180)};
        schedule(more,prefer?140:180);
      }
    }).finally(()=>{if(group===g)group=null});
    return g.promise;
  }
  function begin(fn){
    if(work)return work;
    busy=true;
    work=Promise.resolve().then(fn).catch(()=>{
      state("暂时无法连接，请检查网络后重试");return "";
    }).finally(()=>{work=null;busy=false;notify()});
    notify();return work;
  }
  async function onlineDirectory(){
      const raw=await timed(2300,(network??=new AbortController()).signal,async signal=>{
        const res=await fetch(env.directoryURL,{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",signal});
        if(!res.ok||res.url&&!res.url.startsWith("https://")){drop(res);throw Error("配置请求失败")}
        const text=await res.text();
        if(!text||text.length>131072)throw Error("无效配置");
        return env.parse(text);
      });
      return directory(raw);
  }
  async function loadDirectory(){
    const stamp=link;let raw,source,result;
    try{
      result=await onlineDirectory();source="txt";
    }catch{
      if(stamp!==link||offline)return "";
      raw=await env.backup();result=directory(raw);source="backup";
    }
    if(stamp!==link||offline)return "";
    rows=result;
    save("fetchHost",source);
    env.store.hostServer=rows.map(x=>[x.host,x.label]);
    return source;
  }
  async function choose(cold=false,full=false,refresh=false){
    const startEpoch=epoch;
    if(offline)return "";
    let source="";
    if(!rows.length||cold){
      state("正在读取线路配置");
      source=await loadDirectory();
    }
    if(offline||epoch!==startEpoch)return "";
    restore();
    const last=hint(),prior=last&&(quality.get(last)?.rate??1)>=.8?last:"",initial=rank("",!refresh);
    if(!initial.length)initial.push(...rank("",true));
    if(cold&&prior&&!full&&!quality.has(prior))initial.sort((a,b)=>Number(b.host===prior)-Number(a.host===prior));
    state(full?"正在检测全部线路":"正在选择可用线路");
    let winner=await race(initial,!!prior&&cold,full);
    if(!offline&&!winner&&epoch===startEpoch){
      // Last resort: also verify Server entries excluded from the first automatic pass.
      const reserve=rows.filter(x=>!x.auto);
      if(reserve.length)winner=await race(reserve,false);
    }
    if(!offline&&!winner&&source==="txt"&&!active&&epoch===startEpoch){
      // Try the built-in list only for genuinely new alternatives.
      let backup=[];
      try{backup=directory(await env.backup()).filter(x=>!rowOf(x.host)&&x.auto)}catch{}
      if(offline||epoch!==startEpoch)return "";
      if(backup.length){
        rows=rows.concat(backup).slice(0,12);
        env.store.hostServer=rows.map(x=>[x.host,x.label]);
        winner=await race(backup.filter(x=>rowOf(x.host)),false);
      }
    }
    if(epoch!==startEpoch)return active;
    if(winner){
      const current=active?metric(active):null;
      if(refresh&&full&&current&&current.checked&&Date.now()-current.checked<60000&&
         (Date.now()<manualUntil||current.ms<=metric(winner).ms+65))winner=active;
      activate(winner);
    }else state(active&&metric(active).checked?"未找到更好的线路，保留当前连接":"未检测到可用线路，可重试或手动选择");
    return winner;
  }
  function start(options){
    if(!env){
      env=options;
      for(const name of apiReadNames){
        const p=env.paths["API_"+name];
        if(typeof p==="string"&&p&&!p.includes("?"))safePaths.add("/"+p.replace(/^\/+/,""));
      }
    }
    if(!connected&&typeof window.addEventListener==="function"){
      connected=true;
      if(window.navigator?.onLine===false){offline=true;state("")}
      // Timings and cooldowns only describe the network on which they were observed.
      function invalidate(){
        link++;epoch++;network?.abort();network=null;directMessage="";directProbe?.abort();directProbe=null;slowCount=0;lastReview=-Infinity;
        clearTimeout(recheckTimer);
        group?.controller.abort();
        stats.clear();quality.clear();loaded=true;save(historyKey,"[]");save(hintKey,"");
        window.JMPlus?.resetImages?.();
      }
      const recheck=()=>{
        if(offline)return;
        invalidate();
        const current=link,selection=epoch;
        state("网络已变化，正在重新检测");
        recheckTimer=setTimeout(()=>{
          const retry=()=>{if(current===link&&selection===epoch&&!offline&&!work&&!group)begin(()=>choose(!active,false,true))};
          if(work||group)(work||group.promise).then(retry,retry);
          else retry();
        },450);
      };
      window.addEventListener("online",()=>{offline=false;recheck()});
      window.addEventListener("offline",()=>{offline=true;invalidate();state("")});
      if(typeof navigator!=="undefined"){
        const info=navigator.connection;
        let networkType=info?.type||"",lastChange=-Infinity;
        info?.addEventListener?.("change",()=>{
          const type=info.type||"";
          if(type&&type===networkType)return;
          networkType=type;
          if(clock()-lastChange<30000&&!type)return;
          lastChange=clock();recheck();
        });
      }
    }
    return ready?Promise.resolve(active):begin(()=>choose(true));
  }
  function connect(setConfig,boot){
    const update=s=>{
      if(!s.ready)return;
      const host=urlFor(s.active);
      setConfig(old=>old.hostReady&&old.host===host?old:{...old,hostReady:true,host});
    };
    const off=listen(update);
    update(snapshot());Promise.resolve().then(boot).catch(()=>state("线路初始化失败，请重试"));
    return off;
  }
  function manual(host){
    if(offline||busy||!rowOf(host))return false;
    group?.controller.abort();epoch++;
    const chosen=activate(host,!!metric(host).checked&&!metric(host).bad);
    manualUntil=Date.now()+300000;slowCount=0;
    return chosen;
  }
  // Compare only the upstream Server list and its packaged fallback. Never add user-supplied hosts.
  function direct(){
    if(!env||offline||busy||group)return Promise.resolve("");
    manualUntil=0;
    return begin(async()=>{
      const stamp=epoch;
      directMessage="正在读取直连候选…";state(directMessage);
      const [remote,builtin]=await Promise.all([
        onlineDirectory().catch(()=>[]),
        Promise.resolve().then(()=>env.backup()).then(directory).catch(()=>[])
      ]);
      if(offline||stamp!==epoch)return "";
      const merged=new Map();
      for(const row of [...remote,...builtin])if(!merged.has(row.host))merged.set(row.host,row);
      if(!merged.size){directMessage="未取得有效线路，保留原设置";state(directMessage);return ""}
      const candidates=[...merged.values()].slice(0,12).map(r=>({...r,auto:true}));
      const previous=rowOf(active);
      rows=candidates.slice();
      if(previous&&!rows.some(x=>x.host===active))rows.push(previous);
      env.store.hostServer=rows.map(x=>[x.host,x.label]);
      directMessage="正在实测 "+candidates.length+" 条线路";state(directMessage);
      for(const r of candidates)metric(r.host).checked=0;
      const winner=await race(candidates,false,true);
      if(offline||stamp!==epoch)return "";
      // Recheck the first choice, with one more candidate on a transient failure.
      const ranked=[...candidates].filter(r=>r.host!==winner&&metric(r.host).checked&&!metric(r.host).bad)
        .sort((a,b)=>score(a.host,true)-score(b.host,true));
      let verified="";
      if(winner){
        for(const r of [rowOf(winner),ranked[0]].filter(Boolean)){
          if(offline||stamp!==epoch)return "";
          const rt=new AbortController();
          directProbe=rt;
          const ok=await probe(r,rt.signal);
          if(directProbe===rt)directProbe=null;
          if(offline||stamp!==epoch)return "";
          if(ok){verified=r.host;break}
        }
      }
      if(!verified){directMessage="未测到稳定线路，保留原设置";state(directMessage);return ""}
      activate(verified);
      const count=candidates.filter(x=>metric(x.host).checked&&!metric(x.host).bad).length;
      directMessage="已复测 · "+rowOf(verified).label+" "+metric(verified).ms+" ms（"+count+"/"+candidates.length+"）";
      state("已连接");return verified;
    });
  }
  function retest(){
    if(!env||group)return Promise.resolve("");
    directMessage="";manualUntil=0;return begin(()=>choose(!active,true));
  }
  async function alternate(from,stamp){
    if(epoch!==stamp)return active!==from?active:"";
    const options=rank(from);
    const cached=options.find(x=>Date.now()-metric(x.host).checked<30000);
    const candidate=cached?.host||await race(options,false);
    if(epoch!==stamp)return active!==from?active:"";
    return candidate!==from?candidate:"";
  }
  // A single large response is not evidence of a poor route. Check time to headers
  // on two consecutive reads before running a bounded, anonymous background comparison.
  function evaluateSlow(host,ttfb){
    if(host!==active||Date.now()<manualUntil||work||group)return;
    slowCount=ttfb>=1600?slowCount+1:0;
    if(slowCount<2||clock()-lastReview<60000||rows.length<2)return;
    lastReview=clock();slowCount=0;
    begin(()=>choose(false,true,true));
  }
  // Only allow-listed, read-only operations can be replayed once. Never rerun UI callbacks.
  async function get(url,init,decode,parent){
    const parsed=new URL(url);
    const source=parsed.hostname;
    const eligible=!!env&&parsed.origin===urlFor(source).slice(0,-1)&&!parsed.username&&!parsed.password
      &&!!rowOf(source)&&safePaths.has(parsed.pathname)&&(!init.method||init.method==="GET");
    const started=clock(),stamp=epoch,startedLink=link;
    let host=source;
    const identity=()=>{const user=window.JMShelf.cache("memberInfo");return [read("jwttoken"),user?.uid,user?.s]};
    const session=eligible?identity():[];
    const stale=()=>eligible&&(startedLink!==link||identity().some((v,i)=>v!==session[i]));
    if(eligible&&offline)throw Error("offline");
    const canRetry=eligible&&rows.some(x=>x.auto&&x.host!==source);
    for(let attempt=0;attempt<2;attempt++){
      const target=new URL(parsed.href);
      if(attempt)target.hostname=host;
      const beginAt=clock();let unauthorized=false;
      const limit=canRetry?(attempt?Math.min(6600,13000-(beginAt-started)):Math.min(6800,Math.max(4200,(metric(host).ms||450)*4+1800))):15000;
      if(limit<=0)throw Error("timeout");
      try{
        const result=await timed(limit,parent,async signal=>{
          const res=await fetch(target.href,{...init,signal,...(eligible?{redirect:"error"}:{})});
          if(signal.aborted){drop(res);throw Error("cancelled")}
          unauthorized=res.status===401;
          const ttfb=clock()-beginAt;
          if(!res.ok&&res.status!==401){
            drop(res);
            const err=Error("HTTP "+res.status);
            err.permanent=![408,500,502,503,504].includes(res.status)||!!res.headers?.get?.("Retry-After");
            throw err;
          }
          let value;
          try{await decode(res,x=>{value=x},target.href)}
          catch(e){if(res.status===401)e.permanent=true;throw e}
          if(signal.aborted)throw Error("cancelled");
          if(res.status!==401&&(!value||typeof value.code!=="number"))throw Error("无效响应");
          if(res.status===200&&eligible&&value.code===200){
            if(value.data===""||parsed.pathname==="/"+env.paths.API_APP_SETTING&&!checkSettings(value))throw Error("无效的接口数据");
          }
          if(res.status===401||value?.code!==200)window.JMPlus?.report?.("api",Error("HTTP "+(res.status===401?401:Number(value?.code))));
          return {value,status:res.status,ttfb};
        });
        if(parent?.aborted||stale())throw Error("cancelled");
        if(eligible&&result.status===200&&result.value.code===200&&epoch===stamp){
          window.JMDoctor?.log("api",result.ttfb>3000?"slow":"ok",result.ttfb);
          success(host,result.ttfb);
          if(attempt)activate(host);
          else{
            if(phase!=="已连接"&&active===host&&!busy){remember(host);state("已连接")}
            evaluateSlow(host,result.ttfb);
          }
        }
        return result.value;
      }catch(err){
        // Cancelling a download says nothing about the quality of its route.
        if(parent?.aborted||stale())throw err;
        window.JMPlus?.report?.("api",err);
        if(unauthorized||offline||startedLink!==link||err.permanent||!eligible)throw err;
        if(epoch===stamp){failed(host);if(active===host)phase="当前线路响应异常";notify()}
        if(attempt||!canRetry||clock()-started>11000)throw err;
        const dest=await alternate(host,stamp);
        if(parent?.aborted||offline||stale()||!dest||!rowOf(dest)||dest===host)throw err;
        // A login or logout during a stalled request invalidates the old credentials.
        const auth=window.JMShelf.cache("jwttoken")||"";
        const account=window.JMShelf.cache("memberInfo");
        if((init.headers?.Authorization||"")!==(auth?"Bearer "+auth:"")||
           (init.headers?.Cookie||"")!==(account?"AVS="+account.s:""))throw err;
        window.JMDoctor?.log("api","route");
        host=dest;
      }
    }
  }
  async function imageOrigin(key,lang,signal){
    if(!env||!ready||offline||!rowOf(active)||!/^\d{1,6}$/.test(key))throw Error("offline");
    const url=new URL(env.paths.API_APP_SETTING,urlFor(active));
    if(url.origin!==urlFor(active).slice(0,-1))throw Error("invalid route");
    url.searchParams.set("lang",lang||"CN");url.searchParams.set("app_img_shunt",key);url.searchParams.set("t",Math.floor(Date.now()/1000));
    const res=await fetch(url.href,{method:"GET",credentials:"omit",redirect:"error",cache:"no-store",
      referrerPolicy:"no-referrer",headers:env.probeHeaders(),signal});
    if(!res.ok){drop(res);throw Error("HTTP "+res.status)}
    let value;await env.decode(res,x=>value=x,url.href);
    if(!checkSettings(value))throw Error("无效响应");
    return value.data.img_host;
  }
  window.JMNet={direct,imageOrigin,validHost,start,connect,listen,snapshot,manual,retest,get,once,timed,checkSettings};
})();
