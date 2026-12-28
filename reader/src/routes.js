(()=>{
  "use strict";
  const net=window.JMNet;
  net.Panel=function RoutePanel({R,compact=false,config,advance}){
    const h=R.createElement;
    const [view,setView]=R.useState(net.snapshot);
    const [hold,setHold]=R.useState(false);
    const moved=R.useRef(false);
    R.useEffect(()=>{const off=net.listen(setView);setView(net.snapshot());return off},[]);
    R.useEffect(()=>{
      if(compact||hold||!view.ready||!config?.hostReady||view.busy||moved.current)return;
      moved.current=true;advance?.();
    },[compact,hold,view.ready,view.busy,config?.hostReady]);
    const current=view.lines.find(r=>r.host===view.active);
    const result=row=>row.testing?"检测中":row.failed?"未测通":row.ms===null?"未检测":row.ms+" ms";
    const button=(txt,fn,attrs={})=>h("button",{type:"button",onClick:fn,...attrs},txt);
    return h("section",{className:"jm-lines"+(compact?" jm-lines-inline":""),"aria-label":"网络线路"},
      h("div",{className:"jm-lines-title"},h("strong",null,compact?"网络线路":"JMComic"),
        !compact&&(view.busy||hold)&&button(hold?"自动进入":"手动选线",()=>setHold(!hold),{className:"jm-lines-mode"})),
      h("div",{className:"jm-lines-status",role:"status"},view.phase,current?" · "+current.label:""),
      h("div",{className:"jm-lines-list"},view.lines.map(row=>{
        const on=row.host===view.active;
        return h("button",{type:"button",key:row.host,disabled:view.busy,"aria-pressed":on,
          onClick:()=>{if(net.manual(row.host))setHold(false)}},
          h("span",null,row.label,on?" · 当前":""),h("span",{className:row.failed?"jm-lines-failed":""},result(row),row.rate==null?"":" · "+row.rate+"%"));
      })),
      h("div",{className:"jm-lines-actions"},
        button(view.busy?"检测中…":view.ready?"重新测速并优选":"重新连接",()=>{setHold(false);net.retest()},{className:"jm-lines-retry",disabled:view.busy}),
        button("直连优选",()=>{setHold(true);net.direct()},{disabled:view.busy}),
        !compact&&hold&&view.ready&&button("使用当前线路",()=>setHold(false))),
      button("离线书架",()=>{setHold(true);window.JMBooks.openFromStart()}),
      !compact&&button("诊断中心",()=>{setHold(true);window.JMDoctor.open()}),
      view.direct&&h("p",{role:"status"},view.direct),
      !view.ready&&!view.busy&&h("details",null,h("summary",null,"版本和诊断"),h(window.JMPlus.Tools,{R})),
      h("p",null,"直连优选按当前网络实测，不改变系统代理。请关闭加速器后测试。")
    );
  };
})();
