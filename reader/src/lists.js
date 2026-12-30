  // Device-local preferences. Persist before updating any open view.
  const listKey="jm.lists.v1",kinds=["follow","author","tag","title","id"];
  const captions={follow:"关注作者",author:"作者",tag:"标签",title:"标题关键词",id:"作品编号"};
  const clean=v=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\ufeff]/g,"").trim().replace(/\s+/g," "):"";
  function tidy(kind,v){
    let s=clean(v);
    if(kind==="tag")s=s.replace(/^[#＃]+/,"").trim();
    if(kind==="id"){
      s=normalize(s).replace(/^jm\s*/,"");
      if(!/^\d{1,20}$/.test(s))return "";
    }
    if(!s||s.length>120)return "";
    try{encodeURIComponent(s)}catch{return ""}
    return s;
  }
  const keyOf=(kind,v)=>normalize(tidy(kind,v));
  const names=(input,kind="author")=>{
    const out=new Map();
    function take(v,depth){
      if(depth>4||out.size>=120)return;
      if(Array.isArray(v)){for(const item of v)take(item,depth+1);return}
      const raw=typeof v==="object"?v?.name??v?.title??v?.label??v?.tag??v?.author:v;
      if(typeof raw!=="string")return;
      // A named array entry is already atomic, even when the pen name contains a comma.
      const parts=depth===0?raw.split(/[,，、;；|\n]+/):[raw];
      for(const part of parts){
        const s=tidy(kind,part);
        if(s)out.set(normalize(s),s);
      }
    }
    take(input,0);return [...out.values()];
  };
  // A missing key means an empty list. A failed read must never authorize a write.
  const emptyLists=()=>Object.fromEntries(kinds.map(k=>[k,new Map()]));
  function readLists(previous){
    let source,record;
    try{
      source=localStorage.getItem(listKey);
      if(previous&&!previous.unavailable&&source===previous.source)return previous;
      record=source===null?{}:JSON.parse(source);
      if(!record||typeof record!=="object"||Array.isArray(record))throw Error();
    }catch{
      if(previous?.unavailable)return previous;
      return {unavailable:true,maps:previous?.maps||emptyLists()};
    }
    const maps=emptyLists(),damaged=new Set();
    for(const k of kinds){
      if(!Object.prototype.hasOwnProperty.call(record,k))continue;
      const values=record[k],m=maps[k];
      if(!Array.isArray(values)){damaged.add(k);continue}
      for(const value of values.slice(0,500)){
        const name=tidy(k,value);if(name)m.set(normalize(name),name);
      }
      // Preserve unrecognized, duplicate and over-limit entries on disk.
      if(m.size!==values.length)damaged.add(k);
    }
    return {source,record,maps,damaged};
  }
  let snapshot=readLists();
  function refreshLists(){
    const next=readLists(snapshot);
    if(next!==snapshot){snapshot=next;notify()}
  }
  window.addEventListener?.("storage",e=>{if(e.key==null||e.key===listKey)refreshLists()});
  window.addEventListener?.("pageshow",refreshLists);
  window.document?.addEventListener?.("visibilitychange",()=>{if(!document.hidden)refreshLists()});
  function edit(kind,text,remove=false){
    if(!kinds.includes(kind))return "类型无效";
    const name=tidy(kind,text),id=normalize(name);
    if(!name)return kind==="id"?"请输入有效的数字编号":"请输入 1 到 120 个字符";
    // Re-read even if no storage event arrived while this view was suspended.
    refreshLists();
    if(snapshot.unavailable)return "保存失败，无法读取本机名单，原记录未改动";
    if(snapshot.damaged.has(kind))return "保存失败，此类名单格式异常，原记录未改动";
    const m=new Map(snapshot.maps[kind]);
    if(remove){if(!m.delete(id))return "此项已移除"}
    else{
      if(m.has(id))return "已在名单中";
      if(m.size>=500)return "此类名单已满，请先移除部分条目";
      m.set(id,name);
    }
    const record={...snapshot.record,[kind]:[...m.values()]};
    let source;
    try{source=JSON.stringify(record);localStorage.setItem(listKey,source)}
    catch{return "保存失败，请检查本机存储"}
    snapshot={...snapshot,source,record,maps:{...snapshot.maps,[kind]:m}};
    notify();return "";
  }
  const contains=(k,v)=>snapshot.maps[k].has(keyOf(k,v));
  const countBlocked=()=>kinds.slice(1).reduce((n,k)=>n+snapshot.maps[k].size,0);
  const authorPath=name=>"/?jm=author&name="+encodeURIComponent(name);
  function metadata(b){
    return {
      authors:[...names(b.author),...names(b.authors),...names(b.author_name)].map(normalize),
      tags:[b.tags,b.tag,b.tag_list,b.category,b.category_sub,b.categories,b.labels,b.keywords]
        .flatMap(v=>names(v,"tag")).map(normalize),
      titles:[b.name,b.title].map(v=>normalize(clean(v))).filter(Boolean)
    };
  }
  function excluded(m){
    if(!m)return false;
    const lists=snapshot.maps;
    if(m.authors.some(a=>lists.author.has(a))||m.tags.some(t=>lists.tag.has(t)))return true;
    for(const word of lists.title.keys())if(m.titles.some(t=>t.includes(word)))return true;
    return false;
  }
  function blocked(book,cache){
    if(!book||!countBlocked())return false;
    if(book.id!=null&&contains("id",String(book.id)))return true;
    return excluded(cache?.meta)||excluded(metadata(book));
  }
  function AuthorActions({R,book,Link}){
    useChange(R);
    const h=R.createElement,[error,say]=R.useState("");
    const authors=names(book?.author).length?names(book.author):names(book?.authors);
    const tags=names(book?.tags,"tag"),id=tidy("id",String(book?.id??""));
    const action=(kind,name,yes,no)=>{
      const on=contains(kind,name);
      return h("button",{type:"button","aria-label":(on?yes:no)+" "+name,"aria-pressed":on,
        onClick:()=>say(edit(kind,name,on))},on?yes:no);
    };
    if(!authors.length&&!tags.length&&!id)return null;
    return h("section",{className:"jm-authors"},
      authors.length>0&&h("strong",null,"作者"),
      authors.map(name=>h("div",{key:name,className:"jm-person"},
        h(Link||"a",Link?{to:authorPath(name),className:"jm-person-name"}:{href:authorPath(name),className:"jm-person-name"},name),
        action("follow",name,"已关注","＋ 关注"),action("author",name,"解除屏蔽","屏蔽"))),
      (tags.length>0||id)&&h("details",null,h("summary",null,"屏蔽标签或作品"),
        h("div",{className:"jm-quick"},id&&action("id",id,"解除本作屏蔽","屏蔽本作"),
          tags.map(t=>h("span",{key:t},action("tag",t,"解除 #"+t,"#"+t))))),
      error&&h("p",{role:"alert"},error));
  }
  function Lists({R,Link}){
    const h=R.createElement,[tab,select]=R.useState(()=>window.JMBack?.origin()?.tab||""),[kind,pick]=R.useState("title"),
      [input,set]=R.useState(""),[feedback,setFeedback]=R.useState(null);
    useChange(R);
    const say=text=>setFeedback(text?{text,snapshot}:null);
    const message=feedback?.snapshot===snapshot?feedback.text:"";
    const root=R.useRef(null);
    R.useEffect(()=>{if(tab)window.JMBack?.restore(root.current,false)},[]);
    const following=tab==="follow",type=following?"follow":kind;
    function change(k){if(k!==tab)refreshLists();set("");say("");select(k===tab?"":k)}
    const toggle=(id,title,count)=>h("button",{type:"button","aria-expanded":tab===id,onClick:()=>change(id)},title+" · "+count);
    function submit(e){
      e.preventDefault();
      const err=edit(type,input);
      say(err||"已保存到本机");if(!err)set("");
    }
    const lists=snapshot.maps,shown=following?["follow"]:kinds.slice(1);
    const damaged=shown.filter(k=>snapshot.damaged?.has(k)).map(k=>captions[k]);
    const warning=snapshot.unavailable?"本机名单暂时无法读取，已保留原记录。":
      damaged.length?"以下分类格式异常，暂时只读："+damaged.join("、"):"";
    const rows=shown.flatMap(k=>[...lists[k].values()].reverse().map(name=>[k,name]));
    return h("section",{className:"jm-lists",ref:root},
      h("div",{className:"jm-tabs"},toggle("follow","关注作者",snapshot.unavailable?"—":lists.follow.size),toggle("block","黑名单",snapshot.unavailable?"—":countBlocked())),
      !!tab&&h("div",{className:"jm-manager"},
        h("p",null,following?"点作者名查看作品，从右边缘左滑收起。关注仅保存在本机，各账号共用。":"本机各账号共用。标题按关键词匹配，作者、标签和编号按整项匹配。只隐藏作品，不会取消收藏。"),
        warning&&h("div",{role:"alert"},
          h("p",null,warning),
          h("button",{type:"button",onClick:()=>{refreshLists();say("")}},"重新读取名单")),
        h("form",{onSubmit:submit},
          !following&&h("select",{"aria-label":"屏蔽类型",value:type,onChange:e=>{pick(e.target.value);say("");set("")}},
            ["title","author","tag","id"].map(k=>h("option",{key:k,value:k},captions[k]))),
          h("input",{value:input,maxLength:120,"aria-label":captions[type],placeholder:following?"输入作者名":"输入"+captions[type],
            autoComplete:"off",onChange:e=>{set(e.target.value);say("")}}),
          h("button",{type:"submit",disabled:snapshot.damaged?.has(type)},following?"关注":"添加")),
        message&&h("p",{role:"status"},message),
        !rows.length?!warning&&h("p",null,following?"还没有关注作者，可在漫画详情页添加。":"尚未添加屏蔽规则。"):
        h("ul",null,rows.map(([k,name])=>h("li",{key:k+":"+name},
          following?h(Link||"a",Link?{to:authorPath(name),className:"jm-person-name"}:{href:authorPath(name),className:"jm-person-name"},name):
            h("span",{className:"jm-rule"},h("small",null,captions[k]),name),
          following&&contains("author",name)&&h("small",null,"已屏蔽"),
          h("button",{type:"button",disabled:snapshot.damaged?.has(k),"aria-label":(following?"取消关注 ":"移除 ")+name,
            onClick:()=>say(edit(k,name,true)||"已移除")},following?"取消关注":"移除"))))));
  }
