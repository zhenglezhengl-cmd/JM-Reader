// Never translate rendered content. Only configure the interface and i18n resources.
// Prior builds saved "0" even on first use, indistinguishable from a manual choice.
(()=>{
  "use strict";
  const W=window,D=W.document,root=D?.documentElement,key="jm.ui.language";
  let memory;
  function select(code){
    const v=code==="0"?"0":"1";
    memory=v;
    root?.setAttribute?.("lang",v==="1"?"zh-CN":"zh-TW");
    try{
      if(localStorage.getItem("langCode")!==v)localStorage.setItem("langCode",v);
      const lang=v==="1"?"CN":"TW";
      if(localStorage.getItem("lang")!==lang)localStorage.setItem("lang",lang);
      if(localStorage.getItem(key)!==v)localStorage.setItem(key,v);
    }catch{}
    return v;
  }
  function language(){
    if(memory!==undefined)return memory;
    let saved;
    try{saved=localStorage.getItem(key)}catch{}
    return select(saved);
  }
  function catalog(z){
    const cn=z["zh-CN"].translation;
    cn.info.email="邮箱";
    cn.novel.Ongoing="连载中";
    // Keep the original keys, interpolation fields and array ordering.
    const replace=[["紳夜食堂","绅夜食堂"],["經驗值","经验值"],["兌换充能","兑换充能"],["性別","性别"],
      ["处裡","处理"],["登入","登录"],["登出","退出登录"],["语系","语言"],["载入","加载"],["点选","点击"]];
    function clean(obj){
      for(const k of Object.keys(obj)){
        const v=obj[k];
        if(typeof v==="string"){
          let s=v;for(const [a,b] of replace)if(s.includes(a))s=s.split(a).join(b);
          if(s!==v)obj[k]=s;
        }else if(v&&typeof v==="object")clean(v);
      }
    }
    clean(cn);
    return z;
  }
  const system=W.matchMedia?.("(prefers-reduced-motion: reduce)");
  const reduced=()=>!!system?.matches||W.JMReading.value("motion")===1;
  function motion(){
    root?.setAttribute?.("data-jm-motion",reduced()?"reduce":"full");
  }
  system?.addEventListener?.("change",motion);
  W.addEventListener?.("storage",e=>{if(!e.key||e.key==="jm.reading.motion")motion()});
  W.JMInterface={language,select,catalog,motion,reduced};
  motion();
})();
