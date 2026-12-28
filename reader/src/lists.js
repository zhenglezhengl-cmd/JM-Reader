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
  function restored(){
    const raw=read(listKey,{}),result={};
    for(const k of kinds){
      const m=result[k]=new Map();
      if(Array.isArray(raw?.[k]))for(const value of raw[k].slice(0,500)){
        const name=tidy(k,value);if(name)m.set(normalize(name),name);
      }
    }
    return result;
  }
  let lists=restored();
  function edit(kind,text,remove=false){
    if(!kinds.includes(kind))return "类型无效";
    const name=tidy(kind,text),id=normalize(name);
    if(!name)return kind==="id"?"请输入有效的数字编号":"请输入 1 到 120 个字符";
    const m=new Map(lists[kind]);
    if(remove)m.delete(id);
    else{
      if(m.has(id))return "已在名单中";
      if(m.size>=500)return "此类名单已满，请先移除部分条目";
      m.set(id,name);
    }
    const next={...lists,[kind]:m};
    if(!save(listKey,Object.fromEntries(kinds.map(k=>[k,[...next[k].values()]]))))return "保存失败，请检查本机存储";
    lists=next;notify();return "";
  }
  const contains=(k,v)=>lists[k].has(keyOf(k,v));
  const countBlocked=()=>kinds.slice(1).reduce((n,k)=>n+lists[k].size,0);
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
      [input,set]=R.useState(""),[message,say]=R.useState("");
    useChange(R);
    const root=R.useRef(null);
    R.useEffect(()=>{if(tab)window.JMBack?.restore(root.current,false)},[]);
    const following=tab==="follow",type=following?"follow":kind;
    function change(k){set("");say("");select(k===tab?"":k)}
    const toggle=(id,title,count)=>h("button",{type:"button","aria-expanded":tab===id,onClick:()=>change(id)},title+" · "+count);
    function submit(e){
      e.preventDefault();
      const err=edit(type,input);
      say(err||"已保存到本机");if(!err)set("");
    }
    const rows=(following?["follow"]:kinds.slice(1)).flatMap(k=>[...lists[k].values()].reverse().map(name=>[k,name]));
    return h("section",{className:"jm-lists",ref:root},
      h("div",{className:"jm-tabs"},toggle("follow","关注作者",lists.follow.size),toggle("block","黑名单",countBlocked())),
      !!tab&&h("div",{className:"jm-manager"},
        h("p",null,following?"点作者名查看作品，从右边缘左滑收起。关注仅保存在本机。":"标题按关键词匹配，作者、标签和编号按整项匹配。只隐藏作品，不会取消收藏。"),
        h("form",{onSubmit:submit},
          !following&&h("select",{"aria-label":"屏蔽类型",value:type,onChange:e=>{pick(e.target.value);say("");set("")}},
            ["title","author","tag","id"].map(k=>h("option",{key:k,value:k},captions[k]))),
          h("input",{value:input,maxLength:120,"aria-label":captions[type],placeholder:following?"输入作者名":"输入"+captions[type],
            autoComplete:"off",onChange:e=>{set(e.target.value);say("")}}),
          h("button",{type:"submit"},following?"关注":"添加")),
        message&&h("p",{role:"status"},message),
        !rows.length?h("p",null,following?"还没有关注作者，可在漫画详情页添加。":"尚未添加屏蔽规则。"):
        h("ul",null,rows.map(([k,name])=>h("li",{key:k+":"+name},
          following?h(Link||"a",Link?{to:authorPath(name),className:"jm-person-name"}:{href:authorPath(name),className:"jm-person-name"},name):
            h("span",{className:"jm-rule"},h("small",null,captions[k]),name),
          following&&contains("author",name)&&h("small",null,"已屏蔽"),
          h("button",{type:"button","aria-label":(following?"取消关注 ":"移除 ")+name,
            onClick:()=>say(edit(k,name,true)||"已移除")},following?"取消关注":"移除"))))));
  }
