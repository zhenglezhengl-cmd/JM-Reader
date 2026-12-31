// Fold the visible rectangle only. No full-resolution copy of a long page.
// The crease is the perpendicular bisector between the grabbed edge and its
// reflected position. A clipped cylinder and a drop shadow shade the fold.
(()=>{
  "use strict";
  function capture(book){
    const rect=book.getBoundingClientRect(),w=Math.round(rect.width),h=Math.round(rect.height);
    if(w<8||h<8)return;
    const factor=Math.min(1.5,window.devicePixelRatio||1,Math.sqrt(1050000/(w*h)));
    const src=document.createElement("canvas");
    src.width=Math.round(w*factor);src.height=Math.round(h*factor);
    const ctx=src.getContext("2d",{alpha:false});if(!ctx)return;
    ctx.scale(factor,factor);ctx.fillStyle="#080808";ctx.fillRect(0,0,w,h);
    let drawn=false;
    for(const cell of book.querySelectorAll(".jb-page")){
      const item=cell.querySelector("canvas")||cell.querySelector("img");
      if(!item)continue;
      const box=item.getBoundingClientRect();
      if(box.width&&box.height){ctx.drawImage(item,box.left-rect.left,box.top-rect.top,box.width,box.height);drawn=true}
    }
    if(!drawn)return;
    return {src,w,h,factor};
  }
  function open(root,book,dir){
    let snapshot;try{snapshot=capture(book)}catch{return}
    if(!snapshot)return;
    const {src,w,h,factor}=snapshot,canvas=document.createElement("canvas"),b=book.getBoundingClientRect();
    canvas.width=src.width;canvas.height=src.height;canvas.className="js-curl";
    Object.assign(canvas.style,{top:b.top+"px",left:b.left+"px",width:w+"px",height:h+"px",filter:book.style.filter});
    const g=canvas.getContext("2d");if(!g)return;
    canvas.setAttribute("aria-hidden","true");root.append(canvas);
    let progress=0,slope=0,frame=0,dead=false,finishing=false,anchor=h/2;
    function draw(){
      if(dead)return;
      g.setTransform(factor,0,0,factor,0,0);g.clearRect(0,0,w,h);
      if(dir<0){g.translate(w,0);g.scale(-1,1)}
      function front(){
        g.save();
        if(dir<0){g.translate(w,0);g.scale(-1,1)}
        g.drawImage(src,0,0,w,h);g.restore();
      }
      const x=w*(1-progress),angle=slope*Math.sin(Math.PI*progress);
      const pivot=x+Math.tan(angle)*anchor,end=pivot-Math.tan(angle)*h;
      const radius=Math.min(32,w*.08,w*progress*.54,w*(1-progress));
      if(!finishing){
        const sheet=g.createLinearGradient(0,0,w,h);
        sheet.addColorStop(0,"#ced6e0");sheet.addColorStop(1,"#f3f4f6");
        g.fillStyle=sheet;g.fillRect(0,0,w,h);
      }
      g.save();g.beginPath();g.moveTo(0,0);g.lineTo(pivot,0);g.lineTo(end,h);g.lineTo(0,h);g.closePath();g.clip();
      front();g.restore();
      if(radius<.4)return;
      const depth=w-x;
      g.save();
      g.translate(x,anchor);g.rotate(angle);
      const shadow=g.createLinearGradient(-radius*1.5,0,radius*1.5,0);
      shadow.addColorStop(0,"#0000");shadow.addColorStop(.48,"#03060c72");shadow.addColorStop(1,"#0000");
      g.fillStyle=shadow;g.fillRect(-radius*1.5,-2*h,3*radius,4*h);
      g.save();g.beginPath();g.rect(-2*w,-2*h,2*w,4*h);g.clip();
      g.scale(-1,1);g.rotate(-angle);g.translate(-x,-anchor);
      g.shadowColor="#040b2077";g.shadowBlur=radius;g.shadowOffsetX=-radius*.35*dir;
      g.fillStyle="#eef0f5";g.fillRect(0,0,w,h);
      g.shadowBlur=0;g.shadowOffsetX=0;g.globalAlpha=.2;front();g.restore();
      // Draw the curved edge in narrow strips. Strip widths follow a circular arc.
      const r=Math.min(radius,depth),height=4*h,strips=Math.max(5,Math.ceil(r/2));
      for(let i=0;i<strips;i++){
        // Project equal lengths of paper onto the narrowing visible arc.
        const a=i*Math.PI/(2*strips),b=(i+1)*Math.PI/(2*strips);
        const from=r*(Math.sin(a)-1),to=r*(Math.sin(b)-1),scale=(to-from)/(r*(b-a));
        g.save();g.beginPath();g.rect(from,-height/2,to-from+.25,height);g.clip();
        g.translate(from,0);g.scale(-scale,1);g.translate(-r*(1-a),0);
        g.rotate(-angle);g.translate(-x,-anchor);
        g.fillStyle="#eef0f5";g.fillRect(0,0,w,h);
        g.globalAlpha=.21;front();g.restore();
        g.fillStyle="rgba(21,28,50,"+(.03+.29*Math.sin(a)**2)+")";
        g.fillRect(from,-height/2,to-from+.25,height);
      }
      const sheen=g.createLinearGradient(-radius*1.45,0,0,0);
      sheen.addColorStop(0,"#fff0");sheen.addColorStop(.67,"#ffffff97");sheen.addColorStop(1,"#fff2");
      g.fillStyle=sheen;g.fillRect(-radius*1.45,-2*h,radius*1.45,4*h);
      g.restore();
    }
    function stop(){
      if(dead)return;
      dead=true;cancelAnimationFrame(frame);canvas.remove();
      src.width=canvas.width=0;src.height=canvas.height=0;
    }
    function drag(distance,y,offset){
      if(finishing||dead)return;
      progress=Math.min(.83,Math.max(.002,distance/(2*w)));
      anchor=Math.max(0,Math.min(h,y-b.top));
      slope=Math.max(-.28,Math.min(.28,(anchor/h-.5)*.44+offset/(w+1)*.45));
      cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
    }
    function release(commit){
      if(dead||finishing)return;
      cancelAnimationFrame(frame);
      const start=progress,t=performance.now(),ms=commit?Math.max(135,310*(1-start)):160;
      finishing=commit;
      function animate(now){
        const u=Math.min(1,Math.max(0,(now-t)/ms));
        progress=start+((commit?1:0)-start)*(1-(1-u)**2);
        if(u===1){stop();return}
        draw();frame=requestAnimationFrame(animate);
      }
      draw();frame=requestAnimationFrame(animate);
    }
    return {dir,drag,release,stop,get done(){return dead},get committed(){return finishing}};
  }
  window.JMCurl={open};
})();
