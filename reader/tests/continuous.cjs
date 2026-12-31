const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const src=fs.readFileSync(path.join(process.argv[2],"jm-shelf.js"),"utf8");
const store=new Map(),localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
const ctx={localStorage,Blob,AbortController,URL,console,setTimeout,clearTimeout};ctx.window=ctx;
vm.runInNewContext(src.replace('window.JMFlow={open}','window.JMFlow={open,layout}'),ctx);
const pass=label=>console.log("PASS Continuous: "+label);
const grid=ctx.JMFlow.layout(4000,360);
for(let i=0;i<4000;i+=17)grid.measure(i,1+(i%16)/2);
for(const w of [320,810,390]){
 grid.resize(w);
 for(let i=0;i<4000;i++){
   const {index,f}=grid.locate(grid.point(i,.4123));
   assert.equal(index,i);assert(Math.abs(f-.4123)<.0001);
 }
}
pass("4000 variable page heights, direct seeks and rotation preserve relative offsets");
const old=grid.locate(grid.point(901,.27));grid.measure(898,7.8);
assert(Math.abs(grid.locate(grid.point(old.index,old.f)).f-.27)<.001);
assert.equal(grid.locate(0).index,0);assert.equal(grid.locate(Infinity).index,3999);
assert.equal(grid.measure(2,Infinity),false);
pass("a late measurement above the viewport preserves the anchor");
let uid="42";ctx.JMBooks.backupOwner=()=>uid;
const {visit,matches}=ctx.JMRecent,read=()=>JSON.parse(localStorage.getItem("jm.timeline.1."+uid));
const book=(a,c=a)=>({a:String(a),c:String(c),key:uid+"/"+a+"/"+c,title:"作品 "+a,label:"章节 "+c,token:"private-token",url:"https://images.example.org"});
const stale=book(42,43);
for(let i=1;i<=86;i++)visit(book(i),0,9);
assert.equal(read().rows.length,80);assert.equal(read().rows[79].a,"7");
assert(!JSON.stringify(read()).includes("private-token"));assert(!JSON.stringify(read()).includes("images.example"));
pass("bounded local metadata only, no tokens or image addresses");
visit(stale,3,9);assert.equal(read().rows[0].page,3);assert(matches("42","42","43"));
assert(!matches("42","42","42"));assert.equal(read().rows.length,80);
pass("the most recent chapter moves its title to the top without duplicates");
uid="43";assert.equal(visit(stale,2,3),false);assert(!matches("42","42","43"));assert.equal(read(),null);
uid="guest";visit(book(11),2,9);assert.equal(read().rows.length,1);
uid="pending";assert.equal(visit(book(22),2,9),false);
pass("guest, user change and pending account isolation");
uid="43";store.set("jm.timeline.1.43",'{"paused":true,"rows":[]}');visit(book(2),0,1);assert.equal(read().rows.length,0);
store.set("jm.timeline.1.43","bad");assert.equal(visit(book(2),0,1),false);assert.equal(store.get("jm.timeline.1.43"),"bad");
pass("recording pause and preservation of damaged records");
uid="42";
const open=[],R={useRef:()=>({current:null}),useEffect:f=>f()};
const jump=(id,purchased)=>ctx.JMWatch.useTarget(R,{state:{jmRecent:"42/43"}},to=>open.push(to),"42","43",
  {id,name:"作品",purchased,series:[{id:43,sort:4}]});
jump(21,1);jump(42,0);assert(!open.length);jump(42,1);
assert.deepEqual(open,["/comic/detail/read?id=42&readId=43&episode=0&subEpisode=4"]);
pass("timeline opens only the matching chapter after permission checks");
