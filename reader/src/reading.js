// Shared options for the enhanced and offline reader. Defaults preserve artwork.
(()=>{
  "use strict";
  const W=window,D=W.document;
  const choices={
    turn:["翻页方式",["左右滑动","上下滑动","仿真翻页","连续滚动"]],
    dim:["阅读亮度",["100%","85%","70%","55%","40%"]],
    night:["夜间护眼",["关闭","暖色","低亮暖色"]],
    hide:["自动隐藏工具栏",["关闭","5 秒","10 秒"]],
    preload:["预加载",["自动","关闭","前方 1 页","前方 2 页"]],
    tone:["主题色",["海蓝","松绿","紫藤","自定义"]],
    motion:["界面动效",["跟随系统","减少动效"]],
    glass:["玻璃效果",["标准","轻透","降低透明度"]],
    engine:["默认阅读器",["统一阅读","经典阅读"]],
    autoLine:["图片自动换线",["开启","关闭"]]
  };
  function value(k){
    try{
      const n=Number(localStorage.getItem("jm.reading."+k));
      if(Number.isInteger(n)&&n>=0&&n<choices[k][1].length)return n;
    }catch{}
    return 0;
  }
  function tone(){D?.documentElement?.setAttribute?.("data-jm-tone",String(value("tone")));W.JMStudio?.palette()}
  tone();
  function write(k,n){
    try{localStorage.setItem("jm.reading."+k,String(n));if(k==="tone"||k==="glass"||k==="motion")tone();return true}catch{return false}
  }
  function fields(box,change,theme){
    for(const [key,[title,items]] of Object.entries(choices)){
      if(!theme&&["tone","glass","engine","motion"].includes(key))continue;
      const row=D.createElement("label"),select=D.createElement("select");
      select.setAttribute("aria-label",title);
      for(const [i,label] of items.entries()){
        const opt=D.createElement("option");opt.value=i;opt.textContent=label;select.append(opt);
      }
      select.value=String(value(key));
      select.onchange=()=>{
        const saved=write(key,Number(select.value));
        if(!saved)select.value=String(value(key));
        change(saved,key);
      };
      row.append(title,select);box.append(row);
    }
  }
  const help="双击放大或还原，双指缩放，长按查看原图。轻点中央可显示工具栏。";
  const labels=["最新","热门榜","韩漫","单本","小说","纯爱"];
  function order(){
    try{
      const data=JSON.parse(localStorage.getItem("jm.shortcuts"));
      if(Array.isArray(data)&&data.length===6&&new Set(data).size===6&&
         data.every(n=>Number.isInteger(n)&&n>=0&&n<6))return data;
    }catch{}
    return [0,1,2,3,4,5];
  }
  function HomeOrder({R}){
    const h=R.createElement,[hidden,show]=R.useState(W.JMStudio.hideMenu),[list,set]=R.useState(order),[notice,say]=R.useState("");
    function change(next){
      try{localStorage.setItem("jm.shortcuts",JSON.stringify(next));set(next);say("返回首页后生效")}
      catch{say("无法保存排序")}
    }
    return h("details",{className:"jr-preferences"},h("summary",null,"首页分类排序"),
      h("ol",null,list.map((n,i)=>h("li",{key:n},h("span",null,labels[n]),
        h("button",{type:"button",disabled:!i,"aria-label":"上移"+labels[n],onClick:()=>{
          const a=list.slice();a.splice(i,1);a.splice(i-1,0,n);change(a);
        }},"上移"),
        h("button",{type:"button",disabled:i===5,"aria-label":"下移"+labels[n],onClick:()=>{
          const a=list.slice();a.splice(i,1);a.splice(i+1,0,n);change(a);
        }},"下移"),
        W.JMStudio.visibility({h,label:labels[n],off:hidden.includes(n),action:()=>{
          const next=hidden.includes(n)?hidden.filter(k=>k!==n):[...hidden,n];
          if(!W.JMStudio.saveHidden(next))return say("保存失败");
          show(next);say("返回首页后生效");
        }})))),h("button",{type:"button",onClick:()=>{
          if(!W.JMStudio.saveHidden([]))return say("保存失败");show([]);change([0,1,2,3,4,5]);
        }},"恢复默认排序"),
      notice&&h("p",{role:"status"},notice));
  }
  function Preferences({R}){
    const h=R.createElement,ref=R.useRef(null),[notice,set]=R.useState("");
    R.useEffect(()=>{
      const box=ref.current;
      if(!box?.replaceChildren)return;
      fields(box,ok=>set(ok?"":"本机设置未保存"),true);
      return ()=>box.replaceChildren();
    },[]);
    return h("details",{className:"jr-preferences"},
      h("summary",null,"阅读与外观"),h("div",{ref,className:"jr-fields"}),
      h(W.JMStudio.Colors,{R}),h("p",null,"选择「连续滚动」可上下连读整话，滑到底后可继续上滑进入下一话。"+help),notice&&h("p",{role:"alert"},notice));
  }
  function element(tag,text,cls){
    const node=D.createElement(tag);if(cls)node.className=cls;
    if(text)node.textContent=text;return node;
  }
  function button(title,fn){
    const b=element("button",title);b.type="button";b.onclick=fn;return b;
  }
  async function encode(cell){
    const canvas=cell.querySelector("canvas");
    if(canvas)return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("export")),"image/png"));
    const url=cell.querySelector("img")?.src;
    if(!url?.startsWith("blob:"))throw Error("missing");
    const response=await fetch(url);if(!response.ok)throw Error("missing");
    return response.blob();
  }
  async function save(blob){
    const type=blob.type.split("/")[1];
    if(!["png","gif","jpeg","webp","avif"].includes(type)||!blob.size||blob.size>32*1024*1024)throw Error("size");
    const name="JMComic-"+Date.now()+"."+type;
    if(W.Capacitor?.isNativePlatform?.()){
      const data=await new Promise((ok,no)=>{
        const f=new FileReader();f.onload=()=>ok(f.result.split(",")[1]);f.onerror=no;f.readAsDataURL(blob)
      });
      const out=await W.Capacitor.nativePromise("Filesystem","writeFile",{path:name,directory:"DOCUMENTS",data,recursive:false});
      if(!out?.uri)throw Error("save");
      return "已保存至文档目录 "+name;
    }
    const a=element("a");a.href=URL.createObjectURL(blob);a.download=name;
    D.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    return "已请求下载，请在下载列表确认";
  }
  function attach({root,book,bar,step,ready,toggle,visible,hide,classic,canTurn,changeMode,relayout,nextOnPull}){
    let closed=false,sheet=null,zoom=1,gesture=null,hold,clickTimer,auto,lastTap,suppress=0;
    let curl=null;
    const canFold=d=>zoom===1&&ready()&&canTurn(d)&&value("turn")===2&&
      !W.JMInterface.reduced();
    function stopFold(){curl?.stop();curl=null}
    function fold(d){
      if(curl?.done||curl?.committed||curl?.dir!==d)stopFold();
      if(!curl&&canFold(d))curl=W.JMCurl.open(root,book,d);
      return curl;
    }
    function turn(d){
      if(canFold(d))fold(d)?.release(true);else stopFold();
      return step(d);
    }
    const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
    function light(){
      const level=[1,.85,.7,.55,.4][value("dim")],night=value("night");
      book.style.filter=level===1&&!night?"none":"brightness("+level*(night===2 ? .72 : 1)+") sepia("+(night ? .23 : 0)+")";
    }
    function idle(){
      clearTimeout(auto);
      const delay=[0,5000,10000][value("hide")];
      if(delay&&!sheet&&visible()&&!closed)auto=setTimeout(()=>{
        if(!gesture&&ready()&&!D.hidden&&!root.querySelector(".jb-note:not([hidden])"))hide();
        else idle();
      },delay);
    }
    function close(){
      if(!sheet)return false;
      for(const c of sheet.querySelectorAll("canvas")){c.width=0;c.height=0}
      sheet.remove();sheet=null;idle();return true;
    }
    function panel(title){
      clearTimeout(clickTimer);lastTap=null;
      close();clearTimeout(auto);
      sheet=element("div","","jr-scrim");
      const content=element("section","","jr-sheet"),head=element("div","","jr-head");
      content.setAttribute("role","dialog");content.setAttribute("aria-label",title);
      const done=button("完成",close);head.append(element("strong",title),done);
      content.append(head);sheet.append(content);root.append(sheet);
      sheet.onclick=e=>{if(e.target===sheet)close()};
      done.focus({preventScroll:true});return content;
    }
    function settings(){
      const box=panel("阅读设置"),options=element("div","","jr-fields"),note=element("p",help);
      fields(options,(ok,key)=>{
        note.textContent=!ok?"无法保存本机设置":value("turn")===3?"上下滚动连读，滑到底后再次上滑可进入下一话。"+help:help;
        light();if(ok&&key==="turn")changeMode?.();
      },false);
      box.append(options,note);
      if(classic){
        const legacy=button("切换经典阅读",()=>{close();classic()});
        legacy.className="jr-classic";box.append(legacy);
      }
    }
    const open=button("阅读设置",settings);open.className="jr-open";bar.append(open);
    function inspect(cell){
      if(!ready()||!cell||!book.contains(cell)||!cell.querySelector("canvas,img"))return;
      const box=panel("查看原图"),msg=element("p","可滚动查看原始尺寸，仅保存有权保存的图片。");
      const view=element("div","","jr-original"),canvas=cell.querySelector("canvas");
      if(canvas){
        const copy=element("canvas");copy.width=canvas.width;copy.height=canvas.height;
        copy.getContext("2d").drawImage(canvas,0,0);view.append(copy);
      }else view.append(cell.querySelector("img").cloneNode());
      const exportButton=button("保存图片",async()=>{
        if(exportButton.disabled)return;
        exportButton.disabled=true;
        try{msg.textContent=await save(await encode(cell))}
        catch{msg.textContent="保存失败，请检查文件大小与可用空间"}
        finally{exportButton.disabled=false}
      });
      box.append(view,msg,exportButton);
    }
    function scale(target,x,y){
      const b=book.getBoundingClientRect(),ratio=clamp(target,1,3)/zoom;
      const dx=x-b.left,dy=y-b.top,ox=book.scrollLeft+dx,oy=book.scrollTop+dy;
      zoom=clamp(target,1,3);
      book.style.setProperty("--jr-width",zoom*100+"%");
      book.classList.toggle("jr-zoom",zoom>1);
      relayout?.(zoom);book.scrollLeft=ox*ratio-dx;book.scrollTop=oy*ratio-dy;
    }
    function reset(keepSheet=false){
      if(!curl?.committed)stopFold();if(!keepSheet)close();
      clearTimeout(hold);clearTimeout(clickTimer);gesture=lastTap=null;
      zoom=1;book.style.removeProperty("--jr-width");book.classList.remove("jr-zoom");book.scrollLeft=0;
    }
    function tap(e){
      if(Date.now()<suppress||sheet||e.target.closest("button"))return;
      const x=e.clientX,y=e.clientY;
      if(lastTap&&Date.now()-lastTap.at<300&&Math.hypot(lastTap.x-x,lastTap.y-y)<46&&ready()){
        clearTimeout(clickTimer);lastTap=null;scale(zoom>1?1:2,x,y);idle();return;
      }
      clearTimeout(clickTimer);lastTap={x,y,at:Date.now()};
      clickTimer=setTimeout(()=>{
        lastTap=null;if(closed||sheet)return;
        if(zoom===1&&(x<innerWidth*.24||x>innerWidth*.76))turn(x<innerWidth*.24?-1:1);
        else toggle();
        idle();
      },250);
    }
    const distance=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    function start(e){
      clearTimeout(hold);clearTimeout(clickTimer);stopFold();idle();
      if(e.target.closest("button")||sheet){lastTap=null;return}
      if(e.touches.length>2){cancel();return}
      const a=e.touches[0];
      if(e.touches.length===2){
        stopFold();clearTimeout(clickTimer);lastTap=null;
        gesture={pinch:Math.max(1,distance(e.touches)),scale:zoom};return;
      }
      if(e.touches.length!==1||a.clientX>=innerWidth-Math.min(36,Math.max(26,innerWidth*.08)))return;
      gesture={x:a.clientX,y:a.clientY,top:book.scrollTop<2,end:book.scrollTop+book.clientHeight>=book.scrollHeight-2};
      hold=setTimeout(()=>{if(!gesture||!ready())return;gesture=null;suppress=Date.now()+700;inspect(e.target.closest(".jb-page"))},540);
    }
    function drag(e){
      if(!gesture)return;
      const [a,b]=e.touches;
      if(gesture.pinch){
        if(b){if(e.cancelable)e.preventDefault();scale(gesture.scale*distance(e.touches)/gesture.pinch,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)}
        return;
      }
      if(a&&Math.hypot(a.clientX-gesture.x,a.clientY-gesture.y)>9){
        lastTap=null;clearTimeout(hold);clearTimeout(clickTimer);
        const dx=gesture.x-a.clientX,dy=gesture.y-a.clientY,d=dx>0?1:-1;
        if(Math.abs(dx)>1.6*Math.abs(dy)&&canFold(d)){
          if(e.cancelable)e.preventDefault();
          fold(d)?.drag(Math.abs(dx),a.clientY,dy);
        }else stopFold();
      }
    }
    function end(e){
      const g=gesture;gesture=null;clearTimeout(hold);idle();
      if(!g)return;
      if(g.pinch){suppress=Date.now()+400;return}
      const a=e.changedTouches[0],dx=g.x-a.clientX,dy=g.y-a.clientY;
      if(zoom>1||Math.hypot(dx,dy)<12||e.defaultPrevented){stopFold();return}
      if(value("turn")===3){
        if(g.end&&dy>75&&Math.abs(dx)*1.6<dy&&ready()){suppress=Date.now()+450;nextOnPull?.()}
        return;
      }
      const vertical=value("turn")===1;
      if(vertical&&!(dy>0?g.end:g.top))return;
      const d=vertical?dy:dx;
      if(Math.abs(d)<52||Math.abs(d)<1.6*Math.abs(vertical?dx:dy)){curl?.release(false);return}
      suppress=Date.now()+400;clearTimeout(clickTimer);lastTap=null;turn(d>0?1:-1);
    }
    function cancel(){stopFold();clearTimeout(hold);clearTimeout(clickTimer);gesture=lastTap=null}
    function suspend(){if(D.hidden){cancel();clearTimeout(auto)}else idle()}
    D.addEventListener?.("visibilitychange",suspend);
    book.onclick=tap;book.oncontextmenu=e=>{e.preventDefault();if(!sheet)inspect(e.target.closest(".jb-page"))};
    book.addEventListener("touchstart",start,{passive:true});
    book.addEventListener("touchmove",drag,{passive:false});
    book.addEventListener("touchend",end);book.addEventListener("touchcancel",cancel);
    root.addEventListener("pointerdown",idle,true);root.addEventListener("keydown",idle,true);
    light();idle();
    return {close,reset,turn,idle,busy:()=>!!sheet,back(){
      if(close())return true;
      if(zoom>1){scale(1,innerWidth/2,innerHeight/2);return true}
      return false;
    },dispose(){
      closed=true;stopFold();reset();clearTimeout(auto);D.removeEventListener?.("visibilitychange",suspend);
      root.removeEventListener("pointerdown",idle,true);root.removeEventListener("keydown",idle,true);
    }};
  }
  W.JMReading={tone,value,Preferences,HomeOrder,arrange:items=>order().filter(n=>!W.JMStudio.hideMenu().includes(n)).map(n=>items[n]),attach};
})();
