// A local, per-account list of recently opened titles. No image URLs, tokens,
// chapter contents or search queries are stored or included in backups.
(()=>{
  "use strict";
  const W=window,listeners=new Set(),limit=80;
  const owner=()=>W.JMBooks.backupOwner();
  const numeric=v=>typeof v==="string"&&/^\d{1,16}$/.test(v);
  const valid=id=>id==="guest"||numeric(id);
  const key=id=>"jm.timeline.1."+id;
  const title=v=>String(v||"").replace(/[\u0000-\u001f]/g," ").trim().slice(0,120);
  const notify=()=>{for(const fn of listeners)fn(n=>n+1)};
  function read(id){
    if(!valid(id))return null;
    try{
      const raw=localStorage.getItem(key(id));
      if(raw==null)return {paused:false,rows:[]};
      const x=JSON.parse(raw);
      if(typeof x?.paused!=="boolean"||!Array.isArray(x.rows)||x.rows.length>limit||
        new Set(x.rows.map(v=>v.a)).size!==x.rows.length||!x.rows.every(v=>
        numeric(v.a)&&numeric(v.c)&&typeof v.title==="string"&&v.title.length<=120&&
        typeof v.label==="string"&&v.label.length<=120&&Number.isSafeInteger(v.at)&&v.at>0&&v.at<8640000000000000&&
        Number.isSafeInteger(v.count)&&v.count>0&&Number.isSafeInteger(v.page)&&v.page>=0&&v.page<v.count))return null;
      return x;
    }catch{return null}
  }
  function change(id,fn){
    if(!valid(id)||owner()!==id)return false;
    const x=read(id);if(!x)return false;
    if(!fn(x))return true;
    try{localStorage.setItem(key(id),JSON.stringify(x))}catch{return false}
    notify();return true;
  }
  function visit(t,page,count){
    const id=owner(),a=String(t.a),c=String(t.c);
    if(!valid(id)||!numeric(a)||!numeric(c)||t.key!==id+"/"+a+"/"+c||
      !Number.isSafeInteger(count)||!Number.isSafeInteger(page)||page<0||page>=count)return false;
    return change(id,x=>{
      if(x.paused)return false;
      const row={a,c,title:title(t.title)||"作品 "+a,label:title(t.label)||"章节 "+c,page,count,at:Date.now()};
      x.rows=[row,...x.rows.filter(v=>v.a!==a)].slice(0,limit);return true;
    });
  }
  const visible=v=>!W.JMPlus.hidden({id:v.a,name:v.title});
  function matches(id,a,c){
    if(owner()!==id)return false;
    return !!read(id)?.rows.some(v=>v.a===a&&v.c===c&&visible(v));
  }
  function group(ts){
    const date=new Date(ts),today=new Date(),day=n=>new Date(today.getFullYear(),today.getMonth(),today.getDate()-n).toDateString();
    return date.toDateString()===day(0)?"今天":date.toDateString()===day(1)?"昨天":
      date.getFullYear()+" 年 "+(date.getMonth()+1)+" 月 "+date.getDate()+" 日";
  }
  function Panel({R,Link}){
    const h=R.createElement,[,refresh]=R.useState(0),[q,search]=R.useState(""),[ask,confirm]=R.useState(null),
      [message,say]=R.useState(""),[expanded,expand]=R.useState(false),id=owner();
    R.useEffect(()=>{
      const changed=e=>{if(e.key==null||e.key===key(id))refresh(n=>n+1)};
      listeners.add(refresh);W.addEventListener?.("storage",changed);
      return ()=>{listeners.delete(refresh);W.removeEventListener?.("storage",changed)};
    },[id]);
    R.useEffect(()=>{search("");confirm(null);say("")},[id]);
    if(!valid(id))return null;
    const data=read(id);
    if(!data)return h("p",{role:"alert"},"最近阅读暂时无法读取，已保留原记录。");
    const rows=data.rows.filter(visible),normalize=s=>s.normalize("NFKC").toLowerCase(),query=normalize(q.trim());
    const groups=new Map();
    if(expanded)for(const row of rows){
      if(query&&!normalize(row.title+" "+row.label+" "+row.a+" "+row.c).includes(query))continue;
      const day=group(row.at);if(!groups.has(day))groups.set(day,[]);groups.get(day).push(row);
    }
    function save(fn){say(change(id,fn)?"":"无法保存，请重新打开后再试");confirm(null)}
    function item(v){
      const to="/comic/detail?id="+v.a+"&readId="+v.c,has=W.JMBooks.available(v.a,v.c);
      const children=[h("strong",{key:"title"},v.title),h("span",{key:"pos"},
        new Date(v.at).toTimeString().slice(0,5)+" · "+v.label+" · 第 "+(v.page+1)+" / "+v.count+" 页"+(has?" · 已下载":"")),
        h("i",{key:"progress","aria-hidden":true,style:{"--jrh-progress":(v.page+1)*100/v.count+"%"}})];
      const props={className:"jrh-row","aria-label":"继续阅读 "+v.title};
      return h("article",{key:v.a},
        has?h("button",{...props,type:"button",onClick:()=>{
          if(!matches(id,v.a,v.c)||!W.JMBooks.resume(id,v.a,v.c))say("下载状态已变化，请重新打开最近阅读。");
        }},...children):Link?h(Link,{...props,to,state:{from:W.location.pathname+W.location.search,jmRecent:v.a+"/"+v.c},
          onClick:e=>{if(!matches(id,v.a,v.c)||W.navigator?.onLine===false){e.preventDefault();say("暂时无法打开，请检查网络与记录。")}}},...children):
          h("a",{...props,href:to},...children),
        h("button",{type:"button",className:"jrh-remove","aria-label":"移除 "+v.title,onClick:()=>save(x=>{
          x.rows=x.rows.filter(r=>r.a!==v.a||r.at!==v.at);return true;
        })},"移除"));
    }
    return h("details",{className:"jr-preferences jr-recent",onToggle:e=>{
      expand(e.currentTarget.open);if(!e.currentTarget.open){search("");confirm(null);say("")}
    }},h("summary",null,"最近阅读",h("span",null,data.paused?"已暂停":rows.length+" 部")),
      h("div",{className:"jrh-controls"},
        h("button",{type:"button",role:"switch","aria-checked":!data.paused,onClick:()=>save(x=>{x.paused=!data.paused;return true})},"记录最近阅读",h("i")),
        data.rows.length>0&&h("button",{type:"button",onClick:()=>confirm(JSON.stringify(data.rows))},"清空列表")),
      h("p",null,"仅在本机保留最近 80 部漫画。暂停或清空此列表不影响页码、下载和原有阅读记录。"),
      ask&&h("div",{className:"jrh-confirm"},h("button",{type:"button",onClick:()=>confirm(null)},"取消"),
        h("button",{type:"button",onClick:()=>{
          if(ask!==JSON.stringify(read(id)?.rows)){confirm(null);say("列表有变化，请重新确认。");return}
          save(x=>{x.rows=[];return true});search("");
        }},"确认清空最近阅读")),
      rows.length>0&&h("input",{type:"search",value:q,maxLength:100,className:"jrh-search",placeholder:"搜索书名、章节或编号","aria-label":"搜索最近阅读",onChange:e=>search(e.target.value)}),
      message&&h("p",{role:"status"},message),
      expanded&&!groups.size&&h("p",null,query?"没有匹配的阅读记录":"暂无最近阅读"),
      [...groups].map(([day,items])=>h("section",{key:day},h("h3",null,day),items.map(item))));
  }
  W.JMRecent={visit,Panel,matches,notify};
})();
