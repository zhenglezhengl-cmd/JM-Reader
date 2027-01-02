const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const file=fs.readFileSync(path.join(process.argv[2],"jm-shelf.js"),"utf8");
let uid="12",fail="";
const rows=new Map,localStorage={get length(){return rows.size},key:i=>[...rows.keys()][i],getItem:k=>rows.get(k)??null,
  setItem(k,v){if(k===fail)throw Error("quota");rows.set(k,String(v))},removeItem:k=>rows.delete(k)};
const win={localStorage,Blob,AbortController,URL,console};win.window=win;
assert(file.includes('W.JMData={Transfer,DeviceLock}'));
vm.runInNewContext(file.replace('W.JMData={Transfer,DeviceLock}','W.JMData={Transfer,DeviceLock,exportData,commit,preview}'),win);
win.JMBooks.backupOwner=()=>uid;
const {exportData,commit,preview}=win.JMData;
const put=(k,v)=>rows.set(k,JSON.stringify(v)),get=k=>JSON.parse(rows.get(k));
const pos="jm.pos.12/45/4",pin="jm.reader.stars.1.comic.12",list="jm.lists.v1",tone="jm.reading.tone";
put(tone,2);put(pos,{p:2,f:.25});put(pin,["8","42"]);put(list,{follow:["A"],title:["月光"]});
for(const key of ["jwttoken","memberInfo","jm.privacy.state","jm.pos.13/1/1","jm.reader.stars.1.novel.13","jm.update.new","jm.daily.auto.12","read","jm.last.offline.12"])put(key,"excluded");
const saved=exportData(),pass=m=>console.log("PASS 备份 / "+m);
assert(!saved.includes("excluded"));assert.equal(Object.keys(JSON.parse(saved).records).length,4);
pass("白名单排除凭据、其他账号、诊断与应用锁");
rows.clear();let plan=preview(saved);assert.equal(rows.size,0);
commit(plan);assert.equal(get(pos).f,.25);assert.equal(get(tone),2);assert.equal(preview(saved).writes.length,0);
pass("预览不修改记录，恢复后重复导入不重复写入");
put(tone,0);put(list,{follow:["a","B"],id:["823"]});put(pos,{p:7,f:.01});put(pin,["9","42"]);
commit(preview(saved));assert.deepEqual(get(list),{follow:["a","B"],id:["823"],title:["月光"]});
assert.deepEqual(get(pin),["9","42","8"]);assert.equal(get(pos).p,7);assert.equal(get(tone),2);
pass("同名作者去重，合并置顶，保留本机页码");
const data=JSON.parse(saved),snapshot=[...rows];
for(const [key,value] of [["__proto__",{}],["constructor","x"],["jwttoken","x"],["jm.pos.13/45/4",{p:0,f:0}],
 [tone,-1],[tone,99],["jm.shortcuts",[0,0,2,3,4,5]],[pos,{p:3,f:1}],[pos,{p:3,f:0,token:"bad"}],
 [list,{follow:Array(501).fill("hi")}],[list,{author:[null]}],[list,{follow:["A","a"]}],[pin,["hi"]]]){
 assert.throws(()=>preview(JSON.stringify({...data,records:{...data.records,[key]:value}})));
}
for(const s of ["{","[]","{}",JSON.stringify({...data,format:"future"})," ".repeat(2097153)])assert.throws(()=>preview(s));
assert.deepEqual([...rows],snapshot);pass("拒绝跨账号路径、非法字段、超长和损坏文件");
rows.clear();plan=preview(saved);uid="13";assert.throws(()=>preview(saved),/account/);
assert.throws(()=>commit(plan),/account/);assert.equal(rows.size,0);uid="pending";assert.throws(exportData,/account/);
pass("恢复前再次校验账号，拒绝身份切换");
uid="12";put(list,{follow:["other"]});assert.throws(()=>commit(plan),/changed/);
assert.equal(rows.size,1);assert.deepEqual(get(list),{follow:["other"]});pass("预览后本机记录被修改时停止写入");
put(tone,0);plan=preview(saved);fail=list;const before=[...rows];assert.throws(()=>commit(plan),/quota/);
assert.deepEqual([...rows],before);fail="";pass("剩余空间不足时撤销前序写入");
put(list,{follow:[7]});assert.throws(()=>preview(saved));assert.throws(exportData);assert.deepEqual(get(list),{follow:[7]});
pass("本机损坏记录不被覆盖或静默丢弃");
uid="guest";rows.clear();put("jm.pos.guest/1/2",{p:0,f:0});put(pos,{p:1,f:0});
const guest=exportData();assert(!guest.includes(pos));uid="12";assert.throws(()=>preview(guest));pass("访客记录隔离");

uid="12";rows.clear();const motion="jm.reading.motion";put(motion,1);
const prefs=exportData();rows.clear();commit(preview(prefs));assert.equal(get(motion),1);
put(motion,2);assert.throws(exportData);pass("减少动效设置可备份和恢复，非法选项不可导出");
