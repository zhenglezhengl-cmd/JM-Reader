(() => {
  "use strict";
  const shapes = {
    search:"M19.8 19.8l-4.2-4.2M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0",
    close:"M6 6l12 12M6 18L18 6",
    grid:"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    list:"M4 5h3v4H4zM4 15h3v4H4zM11 7h9M11 17h9",
    sort:"M4 6h10M4 12h7M4 18h4M18 5v14m-3-3 3 3 3-3",
    folder:"M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zM3 10h18",
    plus:"M12 5v14M5 12h14", back:"M8 5l-6 7 6 7M2 12h19",
    mark:"M6 20V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v15l-6-4z",
    reload:"M20 11a8 8 0 1 0-1.8 6M20 5v6h-6",
    batch:"M7 5h12v12H7zM4 8v12h12M10 11l2 2 4-4",
    check:"M5 12l5 5L19 7", chevron:"M8 5l7 7-7 7"
  };
  const norm = s => String(s ?? "").normalize("NFKC").trim().toLowerCase();
  const id = book => String(book.id);
  const safeRead = (key, fallback) => {try{return JSON.parse(localStorage.getItem(key)) ?? fallback;}catch{return fallback;}};
  const safeSave = (key, data) => {try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{return false;}};
  // Keep searches only for this history entry and account. Never persist search text.
  const searches=new Map();
  function useFilters(R,account,kind){
    const entry=window.history?.state?.key;
    const key=entry&&account!=null&&account!==""?JSON.stringify([String(account),kind,entry]):null;
    const defaults={query:"",mode:"all",alpha:false};
    const [current,set]=R.useState(()=>({key,value:searches.get(key)||defaults}));
    const prefs=current.key===key?current.value:searches.get(key)||defaults;
    R.useEffect(()=>{
      if(!key)return;
      searches.delete(key);
      if(prefs.query||prefs.mode!=="all"||prefs.alpha)searches.set(key,prefs);
      if(searches.size>12)searches.delete(searches.keys().next().value);
    },[key,prefs]);
    return [prefs,patch=>set(prev=>({key,value:{...(prev.key===key?prev.value:prefs),...patch}}))];
  }
  /* INCLUDE CONTROLLER */
  const organize = (books, q, mode, reading, stars, titleOrder) => {
    const tokens=norm(q).split(/\s+/).filter(Boolean);
    const seen = new Set();
    const out = [];
    for(const book of books) {
      if(!book || book.id == null || seen.has(id(book))) continue;
      const key = id(book);
      seen.add(key);
      const opened = !!reading[key]?.length;
      if((mode==="started"&&!opened)||(mode==="fresh"&&opened)||(mode==="saved"&&!stars.has(key)))continue;
      if(tokens.length) {
        const line=norm([book.name,book.title,book.author,book.category?.title,key].join(" "));
        if(!tokens.every(word=>line.includes(word)))continue;
      }
      out.push(book);
    }
    const compare = titleOrder ? new Intl.Collator("zh-Hans",{numeric:true,sensitivity:"base"}).compare : null;
    return out.sort((a,b)=>Number(stars.has(id(b)))-Number(stars.has(id(a))) || (compare?compare(a.name||"",b.name||""):0));
  };
  const icon = (h, name, size=19, fill=false) => h("svg",{width:size,height:size,viewBox:"0 0 24 24",stroke:"currentColor",strokeWidth:1.8,fill:fill?"currentColor":"none",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":true},h("path",{d:shapes[name]}));
  function use(R, props) {
    const {kind, data, edit, setEdit, dialog, user, navigate, notify, cap, paged}=props;
    const h=R.createElement, novel=kind==="novel";
    const controller=useController(R,props);
    const {busy,failure,retry,go}=controller;
    const items = controller.matches && Array.isArray(data.list)?data.list:[];
    const folderList = controller.matches?foldersOf(data.folder_list):[];
    const account = user?.uid;
    const key=account!=null&&String(account)!==""?"jm.reader.stars.1."+kind+"."+account:"";
    const [prefs,state]=useFilters(R,account,kind);
    const [layout,setLayout] = R.useState(()=>safeRead("jm.reader.layout","list")==="grid"?"grid":"list");
    const [saved,setSaved] = R.useState(()=>{const v=key?safeRead(key,[]):[];return {key,stars:new Set(Array.isArray(v)?v.map(String):[])};});
    const stars=R.useMemo(()=>{if(saved.key===key)return saved.stars;const v=key?safeRead(key,[]):[];return new Set(Array.isArray(v)?v.map(String):[]);},[saved,key]);
    const readKey=novel?"novelRead":"read";
    const [read,setRead]=R.useState(()=>cache(readKey));
    R.useEffect(()=>{
      if(edit.edit)return;
      const sync=e=>{
        if(e?.key&&e.key!==readKey)return;
        if(typeof document!=="undefined"&&document.hidden)return;
        setRead(cache(readKey));
      };
      const events=["focus","pageshow","storage"];
      for(const name of events)window.addEventListener?.(name,sync);
      window.document?.addEventListener?.("visibilitychange",sync);
      return ()=>{
        for(const name of events)window.removeEventListener?.(name,sync);
        window.document?.removeEventListener?.("visibilitychange",sync);
      };
    },[readKey,account,edit.edit]);
    const shown=window.JMPlus.useGrid(R,items,novel);
    const books = R.useMemo(()=>organize(shown,prefs.query,prefs.mode,read,stars,prefs.alpha),[shown,prefs,read,stars]);
    const total = controller.matches?Number(data.total)||items.length:0;
    const folder=String(edit.folder_id??"");
    const isEditing=!!edit.edit;
    const checked = new Set(String(edit.aid||"").split(",").filter(Boolean));
    const chosen = books.map(id).filter(v=>checked.has(v));
    const scroll=R.useRef(null);
    R.useEffect(()=>{
      const row=scroll.current, chip=row?.querySelector('[aria-pressed="true"]');
      if(chip&&row)row.scrollLeft=chip.offsetLeft-(row.clientWidth-chip.offsetWidth)/2;
    }, [folder,folderList.length,isEditing]);
    const more=!!(norm(prefs.query)||prefs.mode!=="all");
    const update=v=>setEdit(old=>({...old,...v}));
    const pick=(f,order=edit.o||"mr",refresh=false)=>{
      if(busy||isEditing)return;
      const fid=String(f.FID??"");
      const name=String(f.name||"");
      if(!refresh && fid===folder && order===edit.o)return;
      go(1,false,{folder_id:fid,folder_name:name,o:order},true);
    };
    const changeSort=e=>{
      const value=e.currentTarget.value;
      state({alpha:value==="name"});
      if(value!=="name"&&value!==edit.o)pick({FID:folder,name:edit.folder_name},value);
    };
    const reset=()=>state({query:"",mode:"all"});
    const switchLayout=()=>{const next=layout==="grid"?"list":"grid";setLayout(next);if(!safeSave("jm.reader.layout",next))notify?.("布局暂时无法保存","info");};
    const toggle = (e,book)=>{
      e.preventDefault();e.stopPropagation();
      const next=new Set(stars), name=id(book);
      if(next.has(name))next.delete(name);else next.add(name);
      setSaved({key,stars:next});
      if(!key||!safeSave(key,[...next]))notify?.("本次置顶仅在当前页面有效","info");
    };
    const pin=book=>isEditing?null:h("button",{className:"jm-pin",type:"button","aria-pressed":stars.has(id(book)),"aria-label":(stars.has(id(book))?"取消置顶 ":"置顶 ")+(book.name||book.id),onClick:e=>toggle(e,book)},icon(h,"mark",17,stars.has(id(book))));
    const btn=(cls,label,name,fn,extra={})=>h("button",{className:cls,type:"button","aria-label":label,title:label,onClick:fn,...extra},icon(h,name));
    const navFolders=add=>navigate("/member?page="+(novel?"novel_folders":"folders"),{state:{jmNewFolder:!!add}});
    const chips=[{FID:"",name:"全部收藏"},...folderList.filter(f=>f&&f.FID!=null&&f.name)];
    if(folder&&!chips.some(v=>String(v.FID)===folder))chips.push({FID:folder,name:edit.folder_name||"当前文件夹"});
    const hero=h("div",{className:"jm-hero"},
      h("div",{className:"jm-heading"},
        h("div",{className:"jm-kicker"},"JMComic"),
        h("div",{className:"jm-count"},h("b",null,total),h("span",null,novel?"本小说":"部漫画"),!!cap&&h("span",{className:"jm-limit"},"上限 "+cap)),
        h("div",{className:"jm-caption"}, folder?edit.folder_name:"我的收藏夹",h("span",null,folderList.length+" 个文件夹"))),
      h("svg",{className:"jm-bookplate",viewBox:"0 0 122 84",fill:"none",stroke:"currentColor",strokeWidth:1.6,strokeLinejoin:"round","aria-hidden":true},
        h("path",{d:"M3 63L48 78L117 48V29L73 15L3 44Q-1 54 3 63ZM3 44L48 59L117 29M48 59V78M53 63L112 37M53 68L112 42M12 53L35 61"}),
        h("path",{d:"M9 35L44 47L99 24V13L65 3L9 24Z M9 24L44 36L99 13M44 36V47M20 21L52 31M71 25V40L75 35L81 36V21",fill:"#101010"})),
      btn("jm-refresh"+(busy?" is-busy":""),"刷新收藏","reload",()=>pick({FID:folder,name:edit.folder_name},edit.o||"mr",true),{disabled:busy})
    );
    const folders=h("div",{className:"jm-folders"},
      h("div",{className:"jm-scroller",ref:scroll},chips.map(f=>h("button",{type:"button",key:String(f.FID),"aria-pressed":folder===String(f.FID),onClick:()=>pick(f),disabled:busy},String(f.FID)!==""?icon(h,"folder",16):null,h("span",{title:f.name},f.name)))),
      btn("jm-plus","新建文件夹","plus",()=>navFolders(true),{disabled:busy}),
      h("button",{type:"button",className:"jm-manage",onClick:()=>navFolders(false),disabled:busy},"管理"));
    const search=h("div",{className:"jm-findrow"},
      h("div",{className:"jm-search"},icon(h,"search",20),
        h("input",{type:"search","aria-label":"搜索已加载的收藏",autoComplete:"off",enterKeyHint:"search",placeholder:"搜标题、作者或编号",value:prefs.query,onChange:e=>state({query:e.currentTarget.value}),onKeyDown:e=>{if(e.key==="Enter"&&!e.nativeEvent?.isComposing)e.currentTarget.blur();}}),
        prefs.query&&btn("jm-x","清空搜索","close",()=>state({query:""}))),
      btn("jm-icon",layout==="grid"?"切换列表":"切换网格",layout==="grid"?"list":"grid",switchLayout),
      btn("jm-icon","批量管理","batch",()=>update({edit:true,aid:"",type:""}),{disabled:busy||!books.length}));
    const filters=h("div",{className:"jm-filters"},
      h("div",{className:"jm-modes"},[["all","全部"],["fresh","未读"],["started","读过"],["saved","置顶"]].map(([v,t])=>h("button",{key:v,"aria-pressed":prefs.mode===v,type:"button",onClick:()=>state({mode:v})},t))),
      h("label",{className:"jm-order"},icon(h,"sort",16),h("select",{disabled:busy,"aria-label":"收藏排序",value:prefs.alpha?"name":edit.o||"mr",onChange:changeSort},
        h("option",{value:"mr"},"收藏时间"),h("option",{value:"mp"},"更新时间"),h("option",{value:"name"},"标题顺序"))));
    const batch=h("div",{className:"jm-batch"},
      h("div",null,h("strong",null,"已选 "+chosen.length+" / "+books.length),
        h("button",{type:"button",disabled:busy,onClick:()=>update({aid:chosen.length===books.length?"":books.map(id).join(",")})},chosen.length===books.length?"清空选择":"全选结果"),
        h("button",{type:"button","data-jm-cancel":"",disabled:busy,onClick:()=>update({edit:false,aid:"",type:""})},"取消")),
      h("div",{className:"jm-actions"},
        h("button",{type:"button",disabled:!chosen.length||busy,onClick:()=>{if(!chosen.length)return;update({aid:chosen.join(","),type:"move"});dialog(old=>({...old,folder:true}));}},icon(h,"folder",17),"移动到文件夹"),
        !!folder&&h("button",{type:"button",disabled:!chosen.length||busy,onClick:()=>update({type:"del_comic",aid:chosen.join(","),alert:true,message:"确认取消这 "+chosen.length+" 项收藏？"})},"取消收藏")));
    const info=(more||shown.length<items.length)&&!isEditing&&items.length>0?h("div",{className:"jm-summary","aria-live":"polite"},
      h("span",null,(paged?"本页 ":"已加载 ")+items.length+" 项，显示 "+books.length+" 项"+(shown.length<items.length?"，屏蔽 "+(items.length-shown.length)+" 项":"")),
      more&&h("button",{type:"button",onClick:reset},"清除筛选")):null;
    const empty=!busy&&items.length>0&&!books.length?h("div",{className:"jm-empty"},icon(h,prefs.mode==="saved"?"mark":"search",26),
      h("strong",null,prefs.mode==="saved"&&!prefs.query?"还没有置顶的作品":"未找到匹配的收藏"),
      h("p",null,!shown.length?"可在个人中心调整 NTR 和 AI 屏蔽设置。":prefs.mode==="saved"?"点封面上的书签，可在本机置顶作品。":items.length<total?"换个关键词，或继续翻页查找。":"试试更短的关键词或其他阅读状态。")):null;
    const toolbar=h("section",{className:"jm-controls","aria-label":"收藏管理"},
      isEditing?batch:h(R.Fragment,null,hero,folders,search,filters),
      failure&&h("div",{className:"jm-summary jm-error",role:"alert"},
        h("span",null,"「"+failure.message+"」第 "+failure.number+" 页加载失败"+(items.length?"，仍显示上次结果":"")),
        h("button",{type:"button",disabled:busy,onClick:retry},"重试")),info,empty);
    return {...controller,pin,books,toolbar,wrapper:"jm-shelf jm-"+layout+(isEditing?" jm-editing":""),editing:isEditing};
  }
  function useFolders(R,folders,open) {
    const h=R.createElement;
    const [query,setQuery]=R.useState("");
    folders=foldersOf(folders);
    const filtered=folders.filter(x=>x&&norm(x.name).includes(norm(query)));
    const search=folders.length?h(R.Fragment,null,
      h("div",{className:"jm-search"},icon(h,"search"),h("input",{type:"search","aria-label":"搜索文件夹",placeholder:"搜索文件夹名称",autoComplete:"off",value:query,onChange:e=>setQuery(e.currentTarget.value)}),
        query&&h("button",{type:"button",className:"jm-x","aria-label":"清空文件夹搜索",onClick:()=>setQuery("")},icon(h,"close"))),
      !filtered.length&&h("p",{className:"jm-no-folder",role:"status"},"没有匹配的文件夹")):null;
    const button=(f,busy)=>h("button",{type:"button",className:"jm-enter","aria-label":"打开 "+f.name,disabled:!!busy,onClick:()=>open(f)},icon(h,"folder"),h("span",null,f.name),icon(h,"chevron",15));
    return {filtered,open,button,search,reset:()=>setQuery("")};
  }
  function sessionReady(){
    try{return sessionStorage.getItem("state")==="true"}catch{return false}
  }
  window.JMShelf={sessionReady,use,useFolders,cache,receive,rememberPage,foldersOf,saveHistory};
})();

