// Account-independent appearance settings. Do not save server titles, artwork or links.
(()=>{
  "use strict";
  const W=window,root=W.document?.documentElement;
  const storage=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
  const choice=(k,d)=>valid(k,storage(k,null))?storage(k,d):d;
  const home="jm.home.blocks",hidden="jm.home.hidden",accent="jm.accent";
  const defaults={order:[],hide:[]},swatch="#336ecc";
  const safe=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,48}$/.test(x);
  const array=(a,n,check)=>Array.isArray(a)&&a.length<=n&&new Set(a).size===a.length&&a.every(check);
  function valid(k,v){
    if(k===hidden)return array(v,6,n=>Number.isInteger(n)&&n>=0&&n<6);
    if(k===accent)return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
    if(k===home)return !!v&&typeof v==="object"&&Object.keys(v).every(x=>["order","hide"].includes(x))&&
      array(v.order,150,safe)&&array(v.hide,150,safe);
    return false;
  }
  function store(k,v){
    if(!valid(k,v))return false;
    try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}
  }
  const hideMenu=()=>choice(hidden,[]);
  let sections=new Map();
  function blocks(items){
    const cfg=choice(home,defaults),order=new Map(cfg.order.map((x,n)=>[x,n]));
    const id=g=>String(g?.id??"");
    if(items.length){
      const found=new Map();
      for(const row of items){
        const key=id(row);
        if(safe(key)&&found.size<100)found.set(key,String(row.title||row.name||(key==="blogs"?"资讯":"栏目 "+key)).slice(0,42));
      }
      if(found.size)sections=found;
    }
    const filtered=items.filter(row=>!cfg.hide.includes(id(row)));
    if(!filtered.length&&items.length)return items.slice(0,1);
    return filtered.sort((a,b)=>(order.get(id(a))??1e6)-(order.get(id(b))??1e6));
  }
  function palette(){
    if(!root?.style?.setProperty)return;
    const color=choice(accent,swatch),rgb=color.slice(1).match(/../g).map(c=>parseInt(c,16));
    const lum=v=>v.map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
      .reduce((l,n,i)=>l+n*[.2126,.7152,.0722][i],0);
    // Preserve hue while keeping labels legible at both extremes of the color picker.
    function tint(dark){
      const v=rgb.slice();
      for(let i=0;i<30&&(dark?lum(v)<.52:lum(v)>.116);i++)
        v.forEach((n,j)=>v[j]=Math.round(n*.88+(dark?30.6:0)));
      return "rgb("+v.join(",")+")";
    }
    for(const [name,value] of Object.entries({light:tint(false),dark:tint(true),rgb:rgb.join(",")})){
      root.style.setProperty("--js-"+name,value);
    }
    root.setAttribute("data-jm-glass",String(W.JMReading.value("glass")));
    W.JMInterface?.motion();
  }
  function Colors({R}){
    const h=R.createElement,[val,set]=R.useState(()=>choice(accent,swatch)),[alert,say]=R.useState("");
    function change(value){
      set(value);
      if(!valid(accent,value))return say("请输入六位十六进制色值，例如 #336ecc");
      if(!store(accent,value))return say("无法保存颜色");
      say("");palette();
    }
    return h("div",{className:"js-colors"},h("label",null,"自定义色",
      h("input",{type:"color","aria-label":"选择自定义色",value:choice(accent,swatch),onChange:e=>change(e.target.value)}),
      h("input",{"aria-label":"自定义色值",maxLength:7,spellCheck:false,value:val,onChange:e=>change(e.target.value)})),
      h("p",null,alert||"文字颜色会随浅色和深色背景调整。"));
  }
  function visibility({h,label,off,action,disabled}){
    return h("button",{type:"button","aria-label":(off?"显示":"隐藏")+label,
      className:"js-visible","aria-pressed":!off,disabled,onClick:action},off?"显示":"隐藏");
  }
  function Blocks({R}){
    const h=R.createElement,[cfg,set]=R.useState(()=>choice(home,defaults)),[msg,say]=R.useState("");
    const order=[...new Set([...cfg.order,...sections.keys()])].filter(k=>sections.has(k));
    function save(next){
      if(!store(home,next))return say("保存失败");
      set(next);say("返回首页后生效");
    }
    function move(i,d){
      const next=order.slice();next.splice(i+d,0,next.splice(i,1)[0]);save({...cfg,order:next});
    }
    return h("details",{className:"jr-preferences js-blocks"},h("summary",null,"首页栏目"),
      h("p",null,order.length?"可调整推荐栏目的位置和显示状态，最新列表固定在末尾。":"打开一次首页后，可调整已加载的推荐栏目。"),
      h("ol",null,order.map((key,i)=>{
        const label=sections.get(key),off=cfg.hide.includes(key);
        return h("li",{key},h("span",null,label),
          h("button",{type:"button","aria-label":"上移"+label,disabled:!i,onClick:()=>move(i,-1)},"上移"),
          h("button",{type:"button","aria-label":"下移"+label,disabled:i===order.length-1,onClick:()=>move(i,1)},"下移"),
          visibility({h,label,off,disabled:!off&&order.filter(k=>!cfg.hide.includes(k)).length<2,
            action:()=>save({...cfg,hide:off?cfg.hide.filter(k=>k!==key):[...cfg.hide,key]})}));
      })),h("button",{type:"button",onClick:()=>save(defaults)},"恢复默认栏目"),msg&&h("p",{role:"status"},msg));
  }
  const icons={
    books:"M4 4h5v16H4z M12 5l4-1 4 15-4 1z",
    profile:"M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M9 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M16 10l2 2 4-5",
    filters:"M3 5h18l-7 8v5l-4 2v-7z",
    settings:"M4 6h8m4 0h4M4 12h2m4 0h10M4 18h8m4 0h4M16 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M16 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    style:"M4 4h16v16H4z M4 10h16 M10 10v10",
    shield:"M12 3l8 3v6q0 6-8 9-8-3-8-9V6z M9 11l2 2 4-4"
  };
  function heading(h,name,title){
    return h("h2",{className:"js-heading"},h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.8,
      strokeLinecap:"round",strokeLinejoin:"round",width:20,height:20,"aria-hidden":true},h("path",{d:icons[name]})),title);
  }
  W.JMStudio={palette,Colors,blocks,Blocks,heading,hideMenu,visibility,saveHidden:v=>store(hidden,v),valid};
  palette();
})();
