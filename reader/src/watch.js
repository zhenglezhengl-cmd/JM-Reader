// Opt-in, foreground only. Use the same read-only, authenticated application client
// as the shelf. Never replay a write, mark anything read on the server or save a token.
(()=>{
  "use strict";
  const W=window,D=W.document,views=new Set(),num=x=>/^\d{1,16}$/.test(String(x));
  let current=null,rev=0;
  const storage=id=>"jm.fav.changes.1."+id;
  const same=s=>!!s&&s===current&&s.valid();
  const visible=s=>same(s)&&!D?.hidden&&W.navigator?.onLine!==false;
  const read=s=>{
    const raw=localStorage.getItem(storage(s.id));
    if(raw==null)return {on:false,page:1,when:0,books:{}};
    const state=JSON.parse(raw);
    if(!state||typeof state.on!=="boolean"||!Number.isSafeInteger(state.page)||state.page<1||
      !Number.isFinite(state.when)||!state.books||typeof state.books!=="object"||Array.isArray(state.books))throw Error("state");
    for(const [k,v] of Object.entries(state.books)){
      if(!num(k)||!Array.isArray(v?.seen)||!v.seen.every(num)||!Array.isArray(v.unread)||
        v.opened!=null&&(!Array.isArray(v.opened)||!v.opened.every(num))||
        !v.unread.every(c=>num(c?.id)&&typeof c.label==="string")||typeof v.name!=="string"||!Number.isFinite(v.at))throw Error("state");
    }
    return state;
  };
  function pending(s){
    return same(s)&&s.data.on?Object.entries(s.data.books).filter(([id,b])=>b.unread.length&&!W.JMPlus.hidden({id,name:b.name}))
      .sort((a,b)=>b[1].at-a[1].at):[];
  }
  function emit(){
    const count=pending(current).length;
    D?.documentElement?.setAttribute?.("data-jm-news",count?"yes":"no");
    rev++;for(const fn of views)fn(rev);
  }
  function save(s,data){
    if(!same(s))return false;
    try{
      if(s.bad||JSON.stringify(read(s))!==JSON.stringify(s.data))throw Error();
      localStorage.setItem(storage(s.id),JSON.stringify(data));s.data=data;emit();return true;
    }catch{s.bad=true;s.status="记录不可用或已变更，请重新打开应用。";emit();return false}
  }
  function announce(s){
    if(!visible(s)||!pending(s).length||W.JMBooks.occupied()||!D?.body||W.location?.pathname?.includes("/read"))return;
    s.toast?.remove();
    const el=D.createElement("aside");el.className="js-news";el.setAttribute("role","status");
    el.textContent="收藏有新章节，可在个人中心查看";
    D.body.append(el);s.toast=el;setTimeout(()=>el.remove(),4300);
  }
  function update(old,book,now){
    if(!Array.isArray(book.series))return null;
    const rows=[],ids=new Set();
    for(const item of book.series){
      if(!num(item?.id)||ids.has(String(item.id)))return null;
      const id=String(item.id),n=Number(item.sort);
      ids.add(id);
      rows.push({id,label:(Number.isSafeInteger(n)&&n>0?"第 "+n+" 话":"章节 "+id)+
        (typeof item.name==="string"&&item.name?" · "+item.name.slice(0,60):"")});
    }
    // A missing or truncated directory cannot erase earlier notifications.
    const before=new Set(old?.seen||[]);
    if(old&&[...before].some(c=>!ids.has(c)))return null;
    // A chapter can be read after the last check but before the next listing.
    const opened=new Set(old?.opened||[]);
    const added=old?rows.filter(c=>!before.has(c.id)&&!opened.has(c.id)):[];
    return {seen:[...ids],opened:[...opened].filter(id=>!ids.has(id)),name:String(book.name||book.title||"作品 "+book.id).slice(0,100),
      unread:[...(old?.unread||[]),...added],at:added.length?now:old?.at||0};
  }
  function halt(s){
    if(s.timer!=null)clearTimeout(s.timer);s.controller?.abort();s.controller=null;s.toast?.remove();
  }
  function schedule(s,delay){
    if(s.timer!=null)clearTimeout(s.timer);
    if(!visible(s)||!s.data.on||s.bad||s.controller)return;
    s.timer=setTimeout(()=>scan(s),delay);
  }
  async function scan(s,manual=false){
    if(!visible(s)||s.bad||!s.data.on||s.controller)return;
    if(!manual&&(W.JMBooks.occupied()||W.navigator?.connection?.saveData||W.location?.pathname?.includes("/read"))){
      schedule(s,60000);return;
    }
    if(s.timer!=null)clearTimeout(s.timer);
    const ctl=new AbortController(),signal=ctl.signal,page=s.data.page;
    s.controller=ctl;s.status="正在检查收藏第 "+page+" 页…";emit();
    const alive=()=>visible(s)&&s.controller===ctl&&!signal.aborted&&s.data.on;
    const fetchInfo=async(key,args)=>{
      if(!alive())throw Error("stop");
      const url=s.api.path(key);
      if(!url?.startsWith("https://"))throw Error("url");
      let result;
      await W.JMNet.timed(16000,signal,async cancel=>{
        await s.api.client.fetchGet(url,args,r=>{result=r},()=>{},0,{signal:cancel});
      });
      if(!alive()||result?.code!==200||!result.data)throw Error("read");
      return result.data;
    };
    let fresh=false,success=0,delay=900000;
    try{
      const result=await fetchInfo("API_FAVORITE_LIST",{page,folder_id:"",o:"mp"});
      if(!Array.isArray(result.list)||result.list.some(b=>!num(b?.id)))throw Error("format");
      const ids=new Set(result.list.map(b=>String(b.id)));
      const total=Number(result.total??result.count);
      if(!ids.size&&total>0&&page===1)throw Error("format");
      if(page===1)s.favorites=new Set();
      for(const id of ids)s.favorites?.add(id);
      let skipped=0;
      for(const book of result.list){
        if(!manual&&(W.JMBooks.occupied()||W.location?.pathname?.includes("/read")))throw Error("stop");
        if(W.JMPlus.hidden(book))continue;
        // One request at a time with a gap, even on a fast network.
        if(success+skipped)await pause(signal);
        const id=String(book.id);
        const detail=await fetchInfo("API_COMIC_DETAIL",{id});
        if(String(detail.id)!==id||W.JMPlus.hidden(detail)){skipped++;continue}
        const old=s.data.books[id],row=update(old,detail,Date.now());
        if(!row){skipped++;continue}
        if(row.unread.length>(old?.unread.length||0))fresh=true;
        if(JSON.stringify(old)!==JSON.stringify(row)&&!save(s,{...s.data,books:{...s.data.books,[id]:row}}))return;
        success++;
      }
      if(!alive())return;
      const more=ids.size>0&&Number.isSafeInteger(total)&&total>page*ids.size&&s.favorites?.size!==total&&page<500;
      const books={...s.data.books};
      if(!more&&s.favorites?.size===total){
        for(const id of Object.keys(books))if(!s.favorites.has(id))delete books[id];
      }
      if(!save(s,{...s.data,when:Date.now(),page:more?page+1:1,books}))return;
      s.status="已检查 "+success+" 部"+(skipped?"，跳过 "+skipped+" 部":"")+(more?"，下次接着检查第 "+(page+1)+" 页":"");
      if(more)delay=120000;
    }catch{
      if(alive()&&!s.bad)s.status="检查中断，已保留记录。稍后可重试。";
    }finally{
      if(s.controller===ctl){
        s.controller=null;if(fresh)announce(s);emit();schedule(s,delay);
      }
    }
  }
  function pause(signal){
    return new Promise(resolve=>{
      const timer=setTimeout(end,1100);
      function end(){clearTimeout(timer);signal.removeEventListener("abort",end);resolve()}
      signal.addEventListener("abort",end,{once:true});
    });
  }
  function connect(session,valid){
    const s={id:session.id,api:session.api,valid,status:""};
    if(!num(s.id))return ()=>{};
    if(current)halt(current);
    current=s;
    try{s.data=read(s)}catch{s.data={on:false,books:{}};s.bad=true;s.status="读取收藏提醒失败，原记录未改动。"}
    const check=()=>{
      if(!visible(s)){halt(s);if(!s.bad)s.status="";emit();return}
      if(s.controller)return;
      const ms=s.data.page>1?120000:900000,age=Date.now()-s.data.when;
      schedule(s,age>=0&&age<ms?ms-age:3000);
    };
    D?.addEventListener?.("visibilitychange",check);
    W.addEventListener?.("online",check);W.addEventListener?.("offline",check);
    check();emit();
    return ()=>{
      halt(s);D?.removeEventListener?.("visibilitychange",check);
      W.removeEventListener?.("online",check);W.removeEventListener?.("offline",check);
      if(current===s){current=null;emit()}
    };
  }
  function mark(album,chapter){
    const s=current;if(!same(s)||!s.data.on)return;
    const b=s.data.books[album];if(!b)return;
    const id=String(chapter),opened=b.opened||[];
    const unread=b.unread.filter(x=>chapter!=null&&x.id!==id);
    const ahead=num(chapter)&&!b.seen.includes(id)&&!opened.includes(id);
    if(ahead||unread.length!==b.unread.length)save(s,{...s.data,books:{...s.data.books,[album]:{
      ...b,unread,opened:ahead?[...opened,id].slice(-256):opened}}});
  }
  // Land on the normal details route first so entitlement and chapter membership
  // come from the current catalogue. Only an explicit reminder or recent-title click may redirect.
  function useTarget(R,location,navigate,album,chapter,book){
    const handled=R.useRef(null);
    R.useEffect(()=>{
      const key=album+"/"+chapter;
      const fromRecent=location.state?.jmRecent===key&&W.JMRecent.matches(W.JMBooks.backupOwner(),album,chapter);
      const fromAlert=location.state?.jmUpdate===key&&same(current)&&current.data.on&&
        current.data.books[album]?.unread.some(c=>c.id===chapter);
      if(!(fromRecent||fromAlert)||handled.current===location||String(book?.id)!==album||
        book.purchased==null||W.JMPlus.hidden(book))return;
      const row=W.JMBooks.chapters(book,album).find(c=>c.c===chapter);
      if(!row)return;
      const index=book.series?.length?book.series.findIndex(c=>String(c?.id)===chapter):0;
      if(index<0)return;
      handled.current=location;
      navigate("/comic/detail/read?id="+album+"&readId="+chapter+"&episode="+Math.floor(index/10)+"&subEpisode="+row.sort,{replace:true});
    },[location,album,chapter,book,navigate]);
  }
  function Panel({R,Link}){
    const h=R.createElement,[,refresh]=R.useState(rev);
    R.useEffect(()=>{views.add(refresh);refresh(rev);return ()=>views.delete(refresh)},[]);
    const s=current;
    if(!same(s))return null;
    const rows=pending(s),count=rows.reduce((sum,[,v])=>sum+v.unread.length,0);
    const toggle=()=>{
      if(!same(s))return;
      halt(s);s.status="";
      if(save(s,{...s.data,on:!s.data.on})&&s.data.on)scan(s,true);
    };
    return h("details",{className:"jr-preferences js-watch"},
      h("summary",null,"收藏更新",h("span",null,count?count+" 话未读":s.data.on?"已开启":"未开启")),
      h("button",{type:"button",role:"switch","aria-checked":s.data.on,disabled:!!s.bad,onClick:toggle},"应用内更新提醒",h("i")),
      h("p",null,"按更新时间逐页检查漫画收藏。每部首次检查只记录目录，之后显示新增且未读的章节。仅在前台自动检查，省流量时可手动检查。"),
      s.data.on&&h("button",{type:"button",disabled:!!s.controller||s.bad,onClick:()=>scan(s,true)},s.controller?"检查中…":"立即检查"),
      h("p",{role:"status"},!visible(s)?"联网后继续检查":s.status||(!count&&s.data.on?"暂无新章节":"")),
      rows.map(([id,row])=>h("article",{key:id},
        h("strong",null,row.name),h("button",{type:"button",onClick:()=>mark(id)},"标为已读"),
        row.unread.map(c=>{
          const to="/comic/detail?id="+id+"&readId="+c.id;
          return Link?h(Link,{key:c.id,to,state:{from:W.location.pathname+W.location.search,jmUpdate:id+"/"+c.id}},c.label+" ›"):h("a",{key:c.id,href:to},c.label+" ›");
        }))));
  }
  W.JMWatch={Panel,connect,mark,useTarget};
})();
