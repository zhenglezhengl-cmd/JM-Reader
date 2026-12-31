// Edge navigation shares one resolver with Android Back. Never add synthetic history entries.
(()=>{
  "use strict";
  const W=window,D=W.document;
  if(W.JMBack)return;
  const entry=()=>[W.history?.state?.key,W.location?.pathname,W.location?.search,W.location?.hash].join("|");
  const origins=new Map();
  function remember(a){
    const love=a.closest(".jm-love"),author=a.closest(".jm-manager");
    if(!love&&!author)return;
    const id=entry();
    origins.delete(id);
    origins.set(id,{tab:author?"follow":"",page:Number(love?.dataset.page)||1,y:W.scrollY||0,
      top:author?.querySelector("ul")?.scrollTop||0});
    if(origins.size>20)origins.delete(origins.keys().next().value);
  }
  function restore(root,afterSearch){
    const id=entry(),v=origins.get(id);
    if(!root||!v||(!afterSearch&&root.closest(".jm-love")))return;
    origins.delete(id);
    W.requestAnimationFrame(()=>{
      if(!root.isConnected||entry()!==id)return;
      const list=root.querySelector(".jm-manager ul");
      if(list)list.scrollTop=v.top;
      W.scrollTo(0,v.y);
    });
  }
  const active=sel=>Array.from(D?.querySelectorAll?.(sel)||[]).find(el=>
    !el.closest('[hidden],[aria-hidden="true"],[inert]')&&el.getClientRects().length);
  const canPop=()=>Number(W.history?.state?.idx)>0;
  function target(){
    const doctor=active(".jd-close");if(doctor)return doctor;
    if(W.JMBooks?.occupied())return active(".jb-bar")||active(".jb");
    if(active('[role="dialog"],[role="alertdialog"],[aria-modal="true"],dialog[open],.MuiModal-root'))return null;
    return active('.jm-tools [data-jm-diag="open"]')||active('.jr-network[open],.jr-preferences[open]')||active('.jm-authors details[open]')||
      active('.jm-tabs button[aria-expanded="true"]')||active('.jm-batch [data-jm-cancel]')||
      active(".jm-love-head a")||(canPop()&&active('.jm-controls,.jm-enter'))||null;
  }
  let touch=null,indicator=null,until=0,ghost=0;
  function cancel(){
    touch=null;indicator?.remove();indicator=null;
  }
  function perform(){
    if(Date.now()<until)return true;
    const el=target();
    if(!el&&!W.JMBooks?.occupied())return false;
    cancel();
    if(el?.matches(".jd-close")){el.click();return true}
    if(W.JMBooks?.occupied()){W.JMDoctor?.log("back","overlay");return W.JMBooks.back()}
    W.JMDoctor?.log("back",el.matches("button,details")?"panel":canPop()?"history":"home");
    if(el.matches("details"))el.open=false;
    else if(el.matches("button"))el.click();
    else if(canPop())W.history.back();
    else el.click(); // cold deep link: let the router replace it with Home
    return true;
  }
  function link(e){
    if(canPop()||target()?.matches("button,details")){e.preventDefault();perform()}
  }
  W.JMBack={perform,link,restore,origin:()=>origins.get(entry())};
  if(!D?.addEventListener)return;
  const listen=(kind,fn,passive=true)=>D.addEventListener(kind,fn,{capture:true,passive});
  listen("click",e=>{
    if(e.isTrusted&&e.detail&&Date.now()<ghost){
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    const a=e.target?.closest?.("a");
    if(a&&!a.closest(".jm-love-head")&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0)remember(a);
  },false);
  listen("touchstart",e=>{
    cancel();ghost=0;
    const t=e.touches[0],width=W.innerWidth;
    if(e.target.closest?.(".jr-zoom,.jr-original")||e.touches.length!==1||!width||Date.now()<until||W.visualViewport?.scale>1.01||
      t.clientX<width-Math.min(36,Math.max(26,width*.08))||t.clientX>width||
      e.target.closest?.('input,textarea,select,[contenteditable],[role="slider"],.jm-scroller,.swiper,.swiper-container,video'))return;
    const el=target();
    if(el)touch={id:t.identifier,x:t.clientX,y:t.clientY,el,entry:entry(),start:Date.now(),width,
      limit:Math.min(84,Math.max(52,width*.16)),locked:false};
  });
  function measure(e,end){
    const s=touch;
    if(!s)return;
    const t=(end?e.changedTouches:e.touches)[0];
    if(!t||s.id!==t.identifier||e.touches.length!==(end?0:1)||s.width!==W.innerWidth||
       Date.now()-s.start>1200||!s.el.isConnected)return cancel();
    const dx=s.x-t.clientX,dy=Math.abs(t.clientY-s.y);
    if(dx< -6||dy>Math.max(10,dx*.65))return cancel();
    if(!end&&dx>=10&&dx>1.55*dy)s.locked=true;
    if(!s.locked)return;
    if(e.cancelable)e.preventDefault();
    const ready=dx>=s.limit&&dx>1.55*dy;
    if(end){
      cancel();
      if(ready&&entry()===s.entry&&target()===s.el){
        if(perform()){W.JMDoctor?.log("back","edge");ghost=Date.now()+420;until=Date.now()+290}
      }
      return;
    }
    if(!indicator){
      indicator=D.createElement("span");indicator.className="jm-edge";indicator.textContent="‹";
      indicator.setAttribute("aria-hidden","true");
      (D.fullscreenElement||D.body).append(indicator);
    }
    indicator.classList.toggle("jm-edge-ready",ready);
    indicator.style.top=Math.min(W.innerHeight-28,Math.max(28,s.y))+"px";
    indicator.style.setProperty("--jm-edge",Math.min(1,Math.max(0,dx/s.limit)));
  }
  listen("touchmove",e=>measure(e,false),false);
  listen("touchend",e=>measure(e,true),false);
  listen("touchcancel",cancel);
  listen("visibilitychange",cancel);
  W.addEventListener?.("popstate",cancel);
  W.addEventListener?.("pagehide",cancel);
})();
