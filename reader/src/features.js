/* JMComic. Use the app's own search and daily endpoints. */
(()=>{
  "use strict";
  const cfgKey="jm.discovery.v1", observers=new Set(), tags=new Map();
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const save=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}};
  function readObject(key){
    try{
      const raw=localStorage.getItem(key);
      if(raw==null)return {};
      const row=JSON.parse(raw);
      return row&&typeof row==="object"&&!Array.isArray(row)?row:null;
    }catch{return null}
  }
  function readOptions(){
    const v=readObject(cfgKey);
    return v&&["ntr","ai"].every(k=>!(k in v)||typeof v[k]==="boolean")?v:null;
  }
  const prefs=readOptions()||{};
  const options={ntr:prefs.ntr!==false,ai:prefs.ai!==false};
  const normalize=x=>String(x??"").normalize("NFKC").toLowerCase().replace(/[\u200b-\u200d\ufeff]/g,"");
  function field(v){
    if(Array.isArray(v))return v.map(field).join(" ");
    if(v&&typeof v==="object")return [v.title,v.name,v.tag,v.label].filter(x=>typeof x==="string").join(" ");
    return typeof v==="string"?v:"";
  }
  function flags(book){
    if(!book||typeof book!=="object")return 0;
    const s=normalize([book.name,book.title,book.tags,book.tag,book.tag_list,book.category,book.category_sub,book.categories,book.labels,book.keywords].map(field).join(" "));
    const ntr=/(?:^|[^a-z])n[ ._-]*t[ ._-]*r(?:$|[^a-z])|牛头人|牛頭人|寝取|寢取|寝とら|寝トラ|ネトラレ|netorare|绿帽|綠帽/.test(s.replace(/(?:无|無|非|不含|没有|沒有|no)\s*(?:ntr|牛[头頭]人|寝取|寢取)/g,""));
    const ai=book.is_ai===true||book.is_ai===1||book.is_ai==="1"||/(?:^|[^a-z])a[._-]?i(?:$|[^a-z]|art\b|generated\b|cg\b)|人工智[能慧]|機器繪圖|机器绘图|stable[ _-]?diffusion|novelai|midjourney/.test(s.replace(/(?:非|无|無|不用|不含|未使用|no)\s*ai/g,""));
    return Number(ntr)+2*Number(ai);
  }
  /* INCLUDE LISTS */
  function remember(id,b){
    if(!id||!b||typeof b!=="object"||Array.isArray(b)||b.id!=null&&String(b.id)!==String(id))return;
    const key=String(id),value={mask:flags(b),meta:metadata(b)};
    if(!value.mask&&!Array.isArray(b.tags)&&!value.meta.authors.length&&!value.meta.titles.length)return;
    if(JSON.stringify(tags.get(key))===JSON.stringify(value))return;
    if(tags.size>=1600)tags.delete(tags.keys().next().value);
    tags.set(key,value);notify();
  }
  function hidden(book){
    const mask=Number(options.ntr)+2*Number(options.ai);
    const cached=tags.get(String(book?.id));
    return blocked(book,cached)||!!(mask&&(mask&(flags(book)|(cached?.mask||0))));
  }
  const visible=list=>Array.isArray(list)?list.filter(b=>b&&!hidden(b)):[];
  // Storage notifications from a second page may still be queued at confirmation.
  function visibleSelection(list){
    refreshLists();refreshOptions();
    return visible(list);
  }
  function sections(list){
    if(!Array.isArray(list))return [];
    return list.flatMap(group=>{
      if(!group||!Array.isArray(group.content))return [];
      if(["novels","blogs","library"].includes(group.type))return [{...group,content:group.content.filter(Boolean)}];
      if(flags(group)&(Number(options.ntr)+2*Number(options.ai)))return [];
      const content=visible(group.content);
      return content.length?[{...group,content}]:[];
    });
  }
  let revision=0;
  function notify(){revision++;for(const fn of observers)fn(revision)}
  function useChange(R){
    const [version,set]=R.useState(revision);
    R.useEffect(()=>{observers.add(set);set(revision);return ()=>observers.delete(set)},[]);
    return version;
  }
  function useGrid(R,list,skip){
    const version=useChange(R);
    return R.useMemo(()=>skip?list:visible(list),[version,list,skip]);
  }
  function useSections(R,list){
    const version=useChange(R);
    return R.useMemo(()=>sections(list),[list,version]);
  }
  function refreshOptions(){
    const latest=readOptions();if(!latest)return;
    const ntr=latest.ntr!==false,ai=latest.ai!==false;
    if(ntr===options.ntr&&ai===options.ai)return;
    Object.assign(options,{ntr,ai});notify();
  }
  window.addEventListener?.("storage",e=>{if(e.key==null||e.key===cfgKey)refreshOptions()});
  window.addEventListener?.("pageshow",refreshOptions);
  window.document?.addEventListener?.("visibilitychange",()=>{if(!document.hidden)refreshOptions()});
  function toggle(name){
    if(!["ntr","ai"].includes(name))return false;
    const latest=readOptions();if(!latest)return false;
    // Toggle what the user saw, preserving the other switch and any unknown fields.
    const next={...latest,ntr:latest.ntr!==false,ai:latest.ai!==false,[name]:!options[name]};
    if(!save(cfgKey,next))return false;
    Object.assign(options,{ai:next.ai,ntr:next.ntr});notify();return true;
  }
  async function request(api,key,args,write=false){
    let result;
    const url=api.path(key);
    if(!url||!url.startsWith("https://"))throw Error("未连接");
    await (write?api.client.fetchPost:api.client.fetchGet).call(api.client,url,args,r=>{result=r},()=>{});
    if(result?.code!=null&&result.code!==200)throw Error("HTTP "+Number(result.code));
    if(result?.code!==200||!result.data||typeof result.data!=="object")throw Error("响应无效");
    return result.data;
  }
  async function search(api,page,author=""){
    const data=await request(api,"API_COMIC_SEARCH",author?{search_query:author,search_type:"author",o:"",page}:{search_query:"純愛",search_type:"tag",o:"tf",page});
    const rows=Array.isArray(data.content)?data.content:data.list;
    if(!Array.isArray(rows))throw Error("书目格式异常");
    const ids=new Set(),list=rows.filter(b=>{
      if(!b||!/^\d+$/.test(String(b.id))||ids.has(String(b.id)))return false;
      ids.add(String(b.id));return true;
    });
    if(!list.length&&rows.length)throw Error("缺少书目编号");
    const total=Number(data.total);
    const positive=v=>Number.isSafeInteger(+v)&&+v>0?+v:0;
    const limit=positive(data.per_page)||positive(data.page_size)||positive(data.limit)||80;
    const pages=positive(data.total_pages)||positive(data.last_page);
    const more=[true,1,"1"].includes(data.has_more)?true:[false,0,"0"].includes(data.has_more)?false:
      pages?page<pages:positive(total)?page*limit<total:rows.length>=limit;
    return {page,list,more:!!list.length&&more};
  }
  function Love({R,api,render,back,author="",Link}){
    const h=R.createElement;
    const [view,set]=R.useState({page:0,list:[],more:false});
    const [pending,wait]=R.useState(1),[error,fail]=R.useState(0);
    const active=R.useRef(0),top=R.useRef(null),items=useGrid(R,view.list,false);
    function load(page){
      const gen=++active.current;
      fail(0);wait(page);
      search(api,page,author).then(data=>{
        if(active.current!==gen)return;
        window.JMDoctor?.log(author?"author":"love","ok");
        set(data);wait(0);
      },err=>{if(active.current===gen){wait(0);fail({page,message:window.JMPlus.report(author?"author":"love",err)})}});
    }
    R.useEffect(()=>{
      if(!view.page)return;
      if(window.JMBack?.origin())window.JMBack.restore(top.current,true);
      else top.current?.scrollIntoView?.({block:"start"});
    },[view]);
    R.useEffect(()=>{load(window.JMBack?.origin()?.page||1);return ()=>{active.current++}},[author]);
    const btn=(title,action,disabled=false)=>h("button",{type:"button",onClick:action,disabled:disabled||!!pending},title);
    return h("section",{className:"jm-love",ref:top,"data-page":view.page,"aria-label":author?"作者作品":"纯爱漫画"},
      h("div",{className:"jm-love-head"},back,h("h2",null,author||"纯爱漫画"),h("span",null,author?"最新作品":"♥ 爱心最多")),
      h("p",{className:"jm-back-tip"},"从屏幕右边缘向左滑，返回上一层"),
      author&&h(AuthorActions,{R,book:{author:[author]},Link}),
      h(Settings,{R,compact:true,Link}),
      !!pending&&h("p",{role:"status"},"正在加载第 "+pending+" 页…"),
      !!error&&h("div",{role:"alert"},"第 "+error.page+" 页加载失败 · "+error.message+" ",btn("重试",()=>load(error.page))),
      !!view.page&&!items.length&&!pending&&h("p",{role:"status"},view.list.length?"本页作品均已屏蔽，可调整筛选或翻页。":author?"没有找到该作者的作品。":"没有找到纯爱作品。"),
      !!items.length&&window.JMPlus.guard(R,"love",()=>render(items),items,"love"),
      !!view.page&&h("nav",{"aria-label":author?"作者作品翻页":"纯爱榜翻页"},btn("上一页",()=>load(view.page-1),view.page<=1),h("span",null,"第 "+view.page+" 页"),btn("下一页",()=>load(view.page+1),!view.more)));
  }
  // Automatic check-in is opt-in per local account. Never pass a makeup date.
  const auto=id=>"jm.daily.auto."+id,last=id=>"jm.daily.last."+id;
  const dateKey=()=>{const n=new Date();return [n.getFullYear(),n.getMonth()+1,n.getDate()].join("-")};
  const uid=()=>String(window.JMShelf.cache("memberInfo")?.uid??"");
  const token=()=>window.JMShelf.cache("jwttoken");
  const running=new Map(),messages=new Map(),autoChecked=new Map();
  let session=null;
  const same=(s)=>s&&s===session&&uid()===s.id&&token()===s.token;
  const enabled=id=>!!id&&read(auto(id),false)===true;
  function report(id,msg){messages.set(id,msg);notify()}
  function configure(id,on){
    if(!id||!same(session)||session.id!==id)return false;
    if(!save(auto(id),!!on))return false;
    report(id,on?"等待检查":"自动签到已关闭");
    if(on)runDaily();
    return true;
  }
  function dayRecord(data){
    const today=new Date().getDate();
    if(!Array.isArray(data?.record))return null;
    const match=data.record.flat(1).filter(row=>row&&Number(row.date)===today);
    if(match.length!==1)return null;
    const v=match[0].signed;
    return [true,1,"1"].includes(v)?true:[false,0,"0",null].includes(v)?false:null;
  }
  function dailyStatus(id){
    const r=readObject(last(id));
    if(!r||!Object.keys(r).length)return r;
    return typeof r.day==="string"&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(r.day)&&typeof r.done==="boolean"?r:null;
  }
  function runDaily(){
    const s=session;
    if(!same(s)||!enabled(s.id)||window.document?.hidden||window.navigator?.onLine===false)return;
    const {id,api}=s,day=dateKey();
    if(running.has(id))return running.get(id);
    const current=()=>same(s)&&enabled(id)&&dateKey()===day;
    const say=msg=>{if(current())report(id,msg)};
    const record=dailyStatus(id);
    if(!record){say("无法读取签到记录，请手动核对");return}
    if(record.day===day&&record.done){say("今日已签到");return}
    if(autoChecked.get(id)===day)return;
    const work=Promise.resolve().then(async()=>{
      if(!current())return;
      say("正在查询今日签到状态…");
      const data=await request(api,"API_DAILY",{user_id:id});
      if(!current())return;
      const signed=dayRecord(data);
      if(signed===null)throw Error("日期无效");
      if(!signed){
        // Another page can finish a check-in while the calendar is loading.
        const latest=dailyStatus(id);
        if(!latest){say("无法读取签到记录，请手动核对");return}
        if(latest.day===day||record.day===day){
          say(latest.done?"今日已签到":"今天已尝试，请到签到页核对");autoChecked.set(id,day);return
        }
        const daily=data.daily_id;
        if(!/^\d+$/.test(String(daily))||!Number(daily))throw Error("无签到编号");
        if(window.document?.hidden||window.navigator?.onLine===false)return;
        if(!save(last(id),{day,done:false})){say("存储不可用，请手动签到");return}
        autoChecked.set(id,day);
        say("正在签到…");
        const result=await request(api,"API_DAILY_CHECK",{user_id:id,daily_id:daily},true);
        if(!current())return;
        if(result.status!=="ok"&&!/已[经經]?[簽签]到|[簽签]到成功/.test(String(result.msg||""))||/失[败敗]|未成功|無法|无法/.test(String(result.msg||""))){
          const checked=await request(api,"API_DAILY",{user_id:id});
          if(!current()||dayRecord(checked)!==true)throw Error("未确认");
        }
      }
      if(!current())return;
      save(last(id),{day,done:true});autoChecked.set(id,day);say("今日已签到");
      if(window.dispatchEvent&&typeof CustomEvent!=="undefined")window.dispatchEvent(new CustomEvent("jm:daily",{detail:id}));
    }).catch(()=>say("签到未确认，请到签到页核对")).finally(()=>{if(running.get(id)===work)running.delete(id);notify()});
    running.set(id,work);return work;
  }
  function useAuto(R,config,client,path){
    const id=String(config.memberInfo?.uid??""),auth=token();
    R.useEffect(()=>{
      if(!config.hostReady||!config.logined||!id||uid()!==id||!token())return;
      const s={id,token:token(),api:{client,path}};session=s;
      const unwatch=window.JMWatch.connect(s,()=>same(s));
      const check=()=>{if(same(s))runDaily()};
      const events=["online","pageshow","focus"];
      for(const name of events)window.addEventListener?.(name,check);
      window.document?.addEventListener?.("visibilitychange",check);
      check();notify();
      return ()=>{
        if(session===s)session=null;unwatch();notify();
        for(const name of events)window.removeEventListener?.(name,check);
        window.document?.removeEventListener?.("visibilitychange",check);
      };
    },[config.hostReady,config.logined,id,auth]);
  }
  function useManual(R,id,refresh){
    useChange(R);
    R.useEffect(()=>{
      const update=e=>{if(String(id)===e.detail)refresh()};
      window.addEventListener?.("jm:daily",update);
      return ()=>window.removeEventListener?.("jm:daily",update);
    },[id]);
    return running.has(String(id));
  }
  function Settings({R,signOnly=false,compact=false,filters=false,Link}){
    const [serial,redraw]=R.useState(0);
    function refresh(){refreshOptions();refreshLists();window.JMReading.tone();redraw(n=>n+1)}
    const h=R.createElement,[notice,setNotice]=R.useState("");
    useChange(R);
    const id=same(session)?session.id:"",heading=(kind,title)=>window.JMStudio.heading(h,kind,title);
    const item=(name,on,change,off=false)=>h("button",{type:"button",role:"switch","aria-checked":on,disabled:off,
      onClick:()=>setNotice(change()?"":"设置未保存，请检查本地存储")},name,h("i",{"aria-hidden":true}));
    return h("section",{className:"jm-choices"+(compact?" jm-compact":filters?" js-settings":" js-profile"),"aria-label":filters?"阅读设置":"阅读工具"},
      filters&&!compact&&h("section",{className:"jm-content-prefs","aria-label":"内容筛选"},
        heading("filters","内容筛选"),
        item("屏蔽 NTR",options.ntr,()=>toggle("ntr")),
        item("屏蔽 AI",options.ai,()=>toggle("ai")),
        h("p",null,"按标题、分类和已知标签筛选。未标注的作品仍可能出现。")),
      !compact&&h("div",{className:"jr-sign"},item("自动签到",enabled(id),()=>configure(id,!enabled(id)),!id)),
      !compact&&h("p",{role:"status"},!id?"登录后可开启自动签到":enabled(id)?messages.get(id)||"打开应用时自动签到":"仅在打开应用或回到前台时签到"),
      notice&&h("p",{role:"alert"},notice),
      signOnly?null:h(R.Fragment,null,
      !compact&&h("section",{className:"jr-shelf"},
        heading("books","我的书架"),
        h("button",{type:"button",className:"jb-entry",onClick:()=>window.JMBooks.library()},"离线书架 · 下载管理"),
        !filters&&Link&&h(Link,{to:"/member?page=settings",className:"jr-link"},"阅读、外观与隐私设置")),
      !compact&&h(window.JMRecent.Panel,{R,Link}),
      !compact&&h(window.JMWatch.Panel,{R,Link}),
      !compact&&heading("profile","关注与屏蔽"),h(Lists,{R,Link}),
      !compact&&filters&&heading("style","阅读与首页"),
      !compact&&filters&&h(window.JMReading.Preferences,{R,key:"appearance"+serial}),
      !compact&&filters&&h(window.JMReading.HomeOrder,{R,key:"order"+serial}),
      !compact&&filters&&h(window.JMStudio.Blocks,{R,key:"blocks"+serial}),
      !compact&&filters&&heading("shield","隐私与数据"),
      !compact&&filters&&h(window.JMData.DeviceLock,{R}),
      !compact&&filters&&h(window.JMData.Transfer,{R,refresh}),
      !compact&&heading("settings","版本与高级设置"),
      h(window.JMPlus.Tools,{R,compact,grouped:!compact})));
  }
  window.JMPlus={AuthorActions,Lists,useAuto,useManual,Settings,Love,hidden,useGrid,useSections,remember,visible,visibleSelection,useChange};
})();
