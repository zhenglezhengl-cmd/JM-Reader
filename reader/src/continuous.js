// Page offsets are in CSS pixels. Keep the point at the top of the viewport
// stationary when a previous page finishes decoding or the viewport changes.
(()=>{
  "use strict";
  function layout(n,width){
    const ratios=new Float64Array(n),offsets=new Float64Array(n+1);
    function resize(w,from=0){
      width=Math.max(1,w);
      for(let i=from;i<n;i++)offsets[i+1]=offsets[i]+Math.max(1,Math.round((ratios[i]||1.48)*width));
    }
    resize(width);
    const height=i=>offsets[i+1]-offsets[i];
    function locate(y){
      let lo=0,hi=n;
      while(hi-lo>1){const k=(lo+hi)>>1;if(offsets[k]>y)hi=k;else lo=k}
      return {index:lo,f:Math.min(.999,Math.max(0,(y-offsets[lo])/height(lo)))};
    }
    function measure(i,ratio){
      if(!Number.isFinite(ratio)||ratio<=0||ratios[i]===ratio)return false;
      ratios[i]=ratio;resize(width,i);return true;
    }
    return {offsets,resize,height,locate,measure,point:(i,f)=>offsets[i]+f*height(i)};
  }
  function open({book,count,index,fraction,paint,release,focus,ahead}){
    const container=document.createElement("div");
    container.className="jf-pages";book.classList.add("jf-scroll");book.replaceChildren(container);
    let width=Math.max(1,container.clientWidth),active=true,frame=0,prev=null;
    const grid=layout(count,width),cells=new Map();
    const around=()=>grid.locate(book.scrollTop);
    const place=(cell,i)=>{
      cell.box.style.top=grid.offsets[i]+"px";
      cell.box.style.height=grid.height(i)+"px";
    };
    function position(anchor){
      container.style.height=grid.offsets[count]+"px";
      for(const [i,c] of cells)place(c,i);
      book.scrollTop=grid.point(anchor.index,anchor.f);
    }
    function resize(keep=true){
      if(!active||!container.clientWidth||container.clientWidth===width)return;
      const a=around();
      width=container.clientWidth;grid.resize(width);
      position(keep?a:{index:0,f:0});queue();
    }
    function drop(i){
      const c=cells.get(i);if(!c)return;
      cells.delete(i);release(i,c.box);c.box.remove();
    }
    function ensure(i){
      if(cells.has(i))return;
      const box=document.createElement("div"),c={box,ready:false};
      box.className="jb-page";box.dataset.index=String(i);box.dataset.state="loading";
      const status=document.createElement("p");status.textContent="正在载入第 "+(i+1)+" 页…";
      box.append(status);cells.set(i,c);place(c,i);container.append(box);
      const valid=()=>active&&cells.get(i)===c;
      const retry=()=>{if(valid()){drop(i);update()}};
      Promise.resolve(paint(i,box,valid,retry)).then(ratio=>{
        if(!valid())return;
        if(!ratio){c.failed=true;box.dataset.state="error";return}
        const anchor=around();
        if(grid.measure(i,ratio))position(anchor);
        c.ready=true;box.dataset.state="ready";update();
      }).catch(()=>{if(valid()){c.failed=true;box.dataset.state="error";status.textContent="页面加载失败"}});
    }
    function update(){
      if(!active)return;
      const a=around(),start=a.index,bottom=book.scrollTop+book.clientHeight;
      const last=Math.min(start+7,grid.locate(Math.max(0,bottom-1)).index);
      const limit=ahead(),extra=limit>0&&grid.offsets[last+1]-bottom<book.clientHeight*.85?1:0;
      const end=Math.min(count-1,last+extra);
      // No invisible network fetches with preloading disabled. Keep only a
      // previously rendered neighbor when reversing direction.
      for(const [i,c] of cells)if(i<start-1||i>end||i<start&&!c.ready)drop(i);
      const atEnd=bottom>=grid.offsets[count]-2;
      const current=atEnd&&last===count-1&&cells.get(last)?.ready?last:start;
      const offset=current===start?a.f:0;
      focus(current,offset,!!cells.get(current)?.ready,start,last,prev!==current);
      prev=current;
      for(let i=start;i<=end;i++)ensure(i);
    }
    function queue(){
      if(!active||frame)return;
      frame=requestAnimationFrame(()=>{frame=0;update()});
    }
    const observer=typeof ResizeObserver==="function"?new ResizeObserver(()=>{resize();queue()}):null;
    observer?.observe(book);
    position({index,f:fraction});update();
    return {queue,resize,refresh:update,
      retry(){for(const [i,c] of cells)if(c.failed&&c.box.dataset.offline==="yes")drop(i);update()},
      jump(i,f=0){if(!active)return;position({index:i,f});update()},
      dispose(){
        active=false;cancelAnimationFrame(frame);observer?.disconnect();
        for(const i of cells.keys())drop(i);
        container.remove();book.classList.remove("jf-scroll");
      }};
  }
  window.JMFlow={open};
})();
