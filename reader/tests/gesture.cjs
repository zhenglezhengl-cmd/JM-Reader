// Drive the actual app edge listener with a deterministic touch stream.
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const src=fs.readFileSync(path.join(process.argv[2],"jm-shelf.js"),"utf8").split("// Edge navigation")[1].split("// Local chapter store.")[0];
const main=fs.readFileSync(path.join(process.argv[2],"static/js/main.e24b45fb.js"),"utf8");
assert(main.includes("if(disposed||window.JMBack.perform())return;")&&main.includes("if(disposed)r.remove()"));
const event={},layers=new Map();let time=1700,pops=0,taps=0,prevented=0,occupied=false;
const el=(type="button")=>({type,isConnected:true,closest:()=>null,getClientRects:()=>[{}],click(){taps++},matches:s=>s.split(",").includes(type)});
const ctx={Date:{now:()=>time},document:{addEventListener:(k,f)=>event[k]=f,querySelectorAll:s=>layers.has(s)?[layers.get(s)]:[],
  body:{append(){}},createElement:()=>({setAttribute(){},classList:{toggle(){}},style:{setProperty(){}},remove(){}})},
  innerWidth:380,innerHeight:800,history:{state:{idx:1},back(){pops++}},JMBooks:{occupied:()=>occupied,back(){occupied=false;return true}}};
ctx.window=ctx;vm.runInNewContext(src.slice(src.indexOf("(()=>{")),ctx);
const pass=s=>console.log("PASS 边缘返回 / "+s);
const link=".jm-love-head a",panel='.jm-tabs button[aria-expanded="true"]';
function touch(type,x,y=180,num=1,blocked=false){
  const t={clientX:x,clientY:y,identifier:1};
  event["touch"+type]({target:{closest:()=>blocked},cancelable:true,preventDefault(){prevented++},
    touches:type==="end"?[]:Array(num).fill(t),changedTouches:[t]});
}
const swipe=(x=376,end=279,dy=0)=>{touch("start",x);touch("move",end,180+dy);touch("end",end,180+dy)};
swipe();assert(!ctx.JMBack.perform());assert.equal(prevented,0);pass("普通首页不占用手势");
layers.set(link,el("a"));
swipe(305,100);swipe(376,320,115);swipe(358,377);assert.equal(prevented,0);assert.equal(pops,0);pass("非边缘、竖滑、反向均不拦截");
touch("start",376,180,1,true);touch("move",220);touch("end",220);
touch("start",376);touch("move",299,180,2);touch("end",240);
ctx.visualViewport={scale:1.5};swipe();ctx.visualViewport.scale=1;
assert.equal(prevented,0);assert.equal(pops,0);pass("表单、双指、缩放时放行");
swipe(376,348);touch("start",376);touch("move",250);touch("cancel");touch("end",250);
touch("start",376);touch("move",250);touch("end",360);
touch("start",376);time+=1300;touch("move",230);touch("end",220);
assert.equal(pops,0);pass("短滑、取消、回拉或超时均留在当前层");
touch("start",376);touch("move",260);layers.set(link,el("a"));touch("end",260);assert.equal(pops,0);pass("滑动途中页面被替换不误退");
layers.set(panel,el());swipe();assert.equal(taps,1);assert.equal(pops,0);
ctx.JMBack.perform();assert.equal(taps,1);time+=500;pass("优先收起管理面板并去除重复系统回调");
layers.delete(panel);swipe();assert.equal(pops,1);time+=500;pass("子页沿历史后退一层");
ctx.history.state.idx=0;swipe();assert.equal(pops,1);assert.equal(taps,2);time+=500;pass("冷启动直达子页通过应用内链接回首页");
layers.set(".jb-bar",el("div"));occupied=true;swipe();assert(!occupied);assert.equal(taps,2);time+=500;pass("离线浮层优先于底层栏目");
layers.set('[role="dialog"],[role="alertdialog"],[aria-modal="true"],dialog[open],.MuiModal-root',el("section"));
swipe();assert.equal(taps,2);assert.equal(pops,1);pass("其他弹窗存在时不穿透操作");
