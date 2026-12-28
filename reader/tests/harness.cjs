'use strict';
// Load production modules from the tested APK. No network, device or real user data.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const base=process.argv[2];
const storage=()=>{
  const map=new Map();
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
};
function instance(kind='comic',paged=false) {
  const localStorage=storage(), sessionStorage=storage(),calls=[],notes=[];
  const ctx=vm.createContext({console,localStorage,sessionStorage,AbortController,URL,URLSearchParams,TextEncoder,TextDecoder,queueMicrotask,
    setTimeout:(fn,t)=>setTimeout(fn,Math.min(t,5)),clearTimeout,location:{pathname:'/member',search:'',origin:'http://localhost'},navigator:{userAgent:'offline'}});
  ctx.self=ctx.window=ctx;
  const jsdir=path.join(base,'static/js');
  const from=k=>fs.readFileSync(path.join(jsdir,fs.readdirSync(jsdir).find(f=>f.startsWith(k+'.')&&f.endsWith('.js'))),'utf8');
  const run=(d)=>vm.runInContext(d,ctx,{timeout:3000});
  run(fs.readFileSync(path.join(base,'jm-shelf.js'),'utf8'));
  const main=from('main'), end=main.indexOf(',(()=>{"use strict";"function"!==typeof Object.hasOwn');
  if(end<0)throw Error('unrecognized bundle');
  run(main.slice(0,end)+';window.req=n})();');
  const req=ctx.req;
  for(const k of ['5169','6728','8346']){
    run(from(k).replace('MEMBER_LAST_PAGE_KEY:()=>ws,default:()=>Cs','MEMBER_LAST_PAGE_KEY:()=>ws,default:()=>Cs,comic:()=>Ke,novel:()=>bt,folders:()=>us'));
  }
  let slots=[],idx=0,queued=[],dirty=true,tree,view=kind,user=7;
  const same=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
  const state=init=>{
    const pos=idx++;
    if(!(pos in slots))slots[pos]=typeof init==='function'?init():init;
    const saved=slots;
    return [slots[pos],value=>{
      if(saved!==slots)return;
      const next=typeof value==='function'?value(saved[pos]):value;
      if(!Object.is(next,saved[pos]))dirty=true;
      saved[pos]=next;
    }];
  };
  const effect=(fn,deps)=>{
    const pos=idx++,prev=slots[pos];
    if(!same(prev?.deps,deps))queued.push(()=>{prev?.cleanup?.();slots[pos]={deps,cleanup:fn()};});
  };
  const React={createElement:(type,props,...children)=>({type,props:{...props,children}}),useState:state,
    useMemo:(f,deps)=>{const i=idx++;if(!same(slots[i]?.deps,deps))slots[i]={value:f(),deps};return slots[i].value},
    useEffect:effect,useLayoutEffect:effect,useRef:value=>state(()=>({current:value}))[0],Fragment:'fragment',forwardRef:x=>x};
  const override=(id,value)=>req.m[id]=m=>m.exports=value;
  const folders=[{FID:21,name:'短篇'},{FID:'22',name:'长篇'}];
  const books=(page=1)=>Array.from({length:20},(_,i)=>({id:i+1+(page-1)*20,name:'测试书'+(i+1+(page-1)*20),author:'作者'+i%3,category:{title:i%2?'旅行':'科普'}}));
  const net={delay:1,folders,books};
  const api={
    async fetchGet(path,q,ok,fail){
      calls.push(['GET',{...q}]);const opt={...net};await sleep(opt.delay);
      if(opt.reject)throw Error('offline');
      if(opt.fail)return fail('timeout');
      const list=opt.malformed?null:(opt.list??books(q.page));
      return ok({code:200,data:{list,folder_list:opt.folders,total:opt.total??60,count:opt.count??60}});
    },
    async fetchPost(path,q,ok,fail){
      calls.push(['POST',{...q}]);const opt={...net};await sleep(opt.delay);
      if(opt.reject)throw Error('offline');
      if(opt.fail)return fail('timeout');
      return ok({code:200,data:{status:opt.refuse?'error':'ok',type:q.type||'remove',msg:opt.refuse?'被拒绝':'完成'}});
    }
  };
  override(83450,{Ay:api});override(71361,{G6:x=>x});override(77075,{});
  const store=req(26242).U1({reducer:{member:req(54931).Ay,novel:req(56531).Ay}});
  store.subscribe(()=>dirty=true);
  const marker=tag=>({tag});
  const jsx=(type,props,key)=>({type,props,key});
  const mocks={9950:React,44414:{jsx,jsxs:jsx,Fragment:'fragment'},27375:{N_:'link',Zp:()=>()=>{},zy:()=>ctx.location},
    59963:{H:()=>({config:{paginationMode:paged?'click':'infinite'}})},81941:{j:()=>store.dispatch,G:f=>f(store.getState())},
    18808:{bs:()=>()=>{}},67818:{Bd:()=>({t:k=>k})},88283:{i7:()=>''},92599:{Ay:()=>()=>''},57528:{A:x=>x},
    52457:{Fc:'alert'},35685:{A:'move'},54555:{},94544:{A:'pager'},63464:{A:'dialog'},10226:{A:'btn'},
    97591:{A:'menu'},69474:{A:'menuitem'},25333:{A:'close'},76470:{x:{folder_id:'',folder_name:'',o:'mr',aid:'',type:'move',edit:false}}};
  const raw={};
  function get(id){
    if(id in mocks)return mocks[id];
    if([89379,88811,54931,63843,56531].includes(id))return req(id);
    if(id===59491)return {A:'comicCards'};
    if(!raw[id])raw[id]=new Proxy(()=>{},{get:(t,k)=>k==='A'?marker(id):()=>({})});
    return raw[id];
  }
  get.r=req.r;get.d=req.d;get.n=req.n;
  function factory(id){const t={};req.m[id]({},t,get);return t}
  const views=factory(98346), comicCard=factory(59491).A;
  const props=()=>({kind:kind==='novel'?'novel':'comic',t:k=>k,logined:true,memberInfo:{uid:user},setting:{},showSnackbar:(...a)=>notes.push(a),goto:()=>{}});
  function render(){
    let count=0;
    while(dirty){
      if(++count>16)throw Error('render loop');
      dirty=false; idx=0;queued=[];
      tree=views[view](props());
      for(const fn of queued)fn();
    }
    return tree;
  }
  function walk(v,out=[]){
    if(!v||typeof v!=='object')return out;
    if(Array.isArray(v)){v.forEach(c=>walk(c,out));return out}
    if(v.props){out.push(v);walk(v.props.children,out)}
    return out;
  }
  function all(){return walk(render())}
  function label(v){return [v.props.children].flat(4).filter(x=>typeof x==='string').join('')}
  function find(name){
    const el=all().find(x=>x.props['aria-label']===name||(label(x)===name||walk(x.props.children).some(y=>label(y)===name))&&x.props.onClick);
    if(!el)throw Error('missing '+name+' in '+all().map(x=>x.props['aria-label']||label(x)).filter(Boolean).join(','));
    return el.props;
  }
  const click=name=>{const b=find(name);if(!b.disabled)b.onClick({preventDefault(){},stopPropagation(){}});render()};
  const cards=()=>all().find(x=>x.props.jmShelf)?.props;
  function detail(){
    const c=cards(), saved=slots,savedIdx=idx;slots=[];idx=0;
    try{return walk((kind==='comic'?comicCard:all().find(x=>x.props.jmShelf).type)(c))}
    finally{slots=saved;idx=savedIdx}
  }
  const dialog=type=>[...all(),...(kind==='comic'&&view!=='folders'?detail():[])].find(x=>x.type===type)?.props;
  const wait=async(ms=22)=>{render();await sleep(ms);render();};
  const unmount=()=>{slots.forEach(x=>x?.cleanup?.());slots=[];tree=null;dirty=true};
  return {calls,notes,net,localStorage,sessionStorage,store,render,all,cards,detail,dialog,find,click,wait,unmount,ctx,
    changeUser:id=>{user=id;dirty=true;render()},switchView:v=>{unmount();view=v;render()}};
}
module.exports={instance,sleep};
if(require.main===module)(async()=>{for(const k of ['comic','novel']){
  const h=instance(k); await h.wait();console.log(k,h.calls,h.cards()?.list?.length,h.detail().length);
}})().catch(e=>{console.error(e.stack.slice(-900));process.exitCode=1});
