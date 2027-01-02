// Only the explicit records here can cross the device boundary. No general storage import.
(()=>{
  "use strict";
  const W=window,MAX=2*1024*1024;
  const kinds=["follow","author","tag","title","id"];
  const numeric=v=>typeof v==="string"&&/^\d{1,20}$/.test(v);
  const plain=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
  const only=(obj,allowed)=>plain(obj)&&Object.keys(obj).every(k=>allowed.includes(k));
  function expect(ok){if(!ok)throw Error("invalid")}
  const owner=()=>W.JMBooks.backupOwner();
  const lists="jm.lists.v1",filters="jm.discovery.v1";
  const options=new Map(Object.entries({
    "jm.reading.turn":4,"jm.reading.dim":5,"jm.reading.night":3,"jm.reading.hide":3,
    "jm.reading.preload":4,"jm.reading.tone":4,"jm.reading.glass":3,"jm.reading.motion":2,"jm.reading.autoLine":2,"jm.reading.engine":2,"jm.dual":2
  }));
  function category(key,uid){
    if(options.has(key)||["jm.shortcuts","jm.reader.layout","jm.home.blocks","jm.home.hidden","jm.accent",filters].includes(key))return "设置";
    if(key===lists)return "名单";
    if(uid!=="guest"&&["comic","novel"].some(k=>key==="jm.reader.stars.1."+k+"."+uid))return "置顶";
    const prefix="jm.pos."+uid+"/";
    if(key.startsWith(prefix)&&/^\d{1,16}\/\d{1,16}$/.test(key.slice(prefix.length)))return "进度";
    return "";
  }
  const norm=x=>x.normalize("NFKC").toLowerCase().replace(/[\u200b-\u200d\ufeff]/g,"");
  function check(key,value,uid){
    const type=category(key,uid);
    expect(type);
    if(options.has(key))expect(Number.isInteger(value)&&value>=0&&value<options.get(key));
    else if(["jm.home.blocks","jm.home.hidden","jm.accent"].includes(key))expect(W.JMStudio.valid(key,value));
    else if(key==="jm.shortcuts")expect(Array.isArray(value)&&value.length===6&&new Set(value).size===6&&
      value.every(i=>Number.isInteger(i)&&i>=0&&i<6));
    else if(key==="jm.reader.layout")expect(value==="list"||value==="grid");
    else if(key===filters)expect(only(value,["ai","ntr"])&&Object.values(value).every(v=>typeof v==="boolean"));
    else if(key===lists){
      expect(only(value,kinds));
      for(const [name,rows] of Object.entries(value)){
        expect(Array.isArray(rows)&&rows.length<=500);
        for(const item of rows){
          expect(typeof item==="string"&&item.trim()===item&&item.length>0&&item.length<=120&&!/[\x00-\x1f\x7f\u200b-\u200f\ufeff]/.test(item));
          encodeURIComponent(item);
          if(name==="id")expect(numeric(item));
        }
        expect(new Set(rows.map(norm)).size===rows.length);
      }
    }else if(type==="置顶")expect(Array.isArray(value)&&value.length<=10000&&value.every(numeric));
    else expect(only(value,["p","f"])&&Number.isSafeInteger(value.p)&&value.p>=0&&value.p<1000000&&
      Number.isFinite(value.f)&&value.f>=0&&value.f<1);
    return type;
  }
  function account(){
    const uid=owner();
    if(uid!=="guest"&&!numeric(uid))throw Error("account");
    return uid;
  }
  function exportData(){
    const uid=account(),records={};
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(!key||!category(key,uid))continue;
      const v=JSON.parse(localStorage.getItem(key));
      check(key,v,uid);records[key]=v;
    }
    if(!Object.keys(records).length)throw Error("empty");
    const data=JSON.stringify({format:"JMComic/1",uid,records});
    expect(new Blob([data]).size<=MAX);
    return data;
  }
  function preview(input){
    expect(typeof input==="string"&&input.length<=MAX);
    const data=JSON.parse(input),uid=account();
    expect(only(data,["format","uid","records"])&&data.format==="JMComic/1"&&plain(data.records));
    if(data.uid!==uid)throw Error("account");
    const rows=Object.entries(data.records);
    expect(rows.length&&rows.length<=20000);
    const writes=[],counts=new Map();
    let kept=0;
    for(const [key,value] of rows){
      const kind=check(key,value,uid),raw=localStorage.getItem(key);
      let v=value;
      if(raw!==null){
        const old=JSON.parse(raw);
        check(key,old,uid);
        if(kind==="进度"){kept++;continue}
        if(key===lists){
          v={...old};
          for(const [name,items] of Object.entries(value)){
            const set=new Map();
            for(const item of [...(old[name]||[]),...items])if(!set.has(norm(item)))set.set(norm(item),item);
            v[name]=[...set.values()];
          }
        }else if(kind==="置顶")v=[...new Set([...old,...value])];
        else if(key===filters)v={...old,...value};
        check(key,v,uid);
      }
      const next=JSON.stringify(v);
      if(raw===next)continue;
      writes.push({key,raw,next});
      counts.set(kind,(counts.get(kind)||0)+1);
    }
    const label=[...counts].map(([name,n])=>name+" "+n+" 项").join(" · ");
    return {uid,writes,label:(label||"没有需要写入的数据")+(kept?"，保留本机进度 "+kept+" 条":"")};
  }
  function commit(plan){
    if(account()!==plan.uid)throw Error("account");
    if(plan.writes.some(row=>localStorage.getItem(row.key)!==row.raw))throw Error("changed");
    const done=[];
    try{
      for(const row of plan.writes){
        if(localStorage.getItem(row.key)!==row.raw)throw Error("changed");
        localStorage.setItem(row.key,row.next);done.push(row);
      }
    }catch{
      let ok=true;
      for(const {key,raw,next} of done.reverse())try{
        if(localStorage.getItem(key)!==next){ok=false;continue}
        if(raw===null)localStorage.removeItem(key);else localStorage.setItem(key,raw);
      }catch{ok=false}
      throw Error(ok?"quota":"rollback");
    }
  }
  async function save(text){
    const name="JMComic-backup-"+Date.now()+".json";
    if(W.Capacitor?.isNativePlatform?.()){
      const file=await W.Capacitor.nativePromise("Filesystem","writeFile",{directory:"DOCUMENTS",path:name,data:text,encoding:"utf8",recursive:false});
      if(!file?.uri)throw Error("write");
      return "已保存到文档目录 "+name;
    }
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));
    a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    return "已请求下载，请在下载列表确认";
  }
  function Transfer({R,refresh}){
    const h=R.createElement,[message,say]=R.useState(""),[plan,set]=R.useState(null),[busy,wait]=R.useState(false);
    async function action(fn){
      if(busy)return;
      wait(true);set(null);say("");
      try{await fn()}catch(e){
        say(({account:"请确认本机已切换到备份时使用的账号或访客身份。",empty:"当前没有可导出的记录。",
          changed:"本机数据刚刚改变，请重新选择备份。",quota:"恢复未完成，已撤回本次写入。请检查存储空间。",
          rollback:"恢复中断，部分记录可能已经变更，请核对本机记录。",write:"文件保存失败，请检查文档目录和可用空间。"
        })[e?.message]||"无法处理，请检查文件格式、记录内容和存储权限。");
      }finally{wait(false)}
    }
    const button=(label,fn)=>h("button",{type:"button",disabled:busy,onClick:fn},label);
    return h("details",{className:"jr-preferences jt-transfer"},h("summary",null,"备份与恢复"),
      h("p",null,"明文 JSON 包含账号编号或访客标记、阅读偏好、关注与屏蔽名单、当前身份的置顶和漫画页码。请妥善保管，不要公开分享。"),
      h("p",null,"不含密码、登录凭据、下载图片和应用锁。仅支持相同账号或访客身份恢复，文件上限 2 MB。"),
      button("导出本机备份",()=>action(async()=>say(await save(exportData())))),
      h("label",{className:"jt-file"},"选择备份文件",h("input",{type:"file",accept:".json,application/json",disabled:busy,onChange:e=>{
        const file=e.target.files?.[0];e.target.value="";
        if(file)action(async()=>{expect(file.size<=MAX);set(preview(await file.text()))});
      }})),
      plan&&h("div",{className:"jt-preview"},h("strong",null,"恢复预览"),h("p",null,plan.label),
        plan.writes.length>0&&h("p",null,"同名设置将被覆盖。名单和置顶合并，已有页码优先保留本机记录。"),
        plan.writes.length>0&&button("确认恢复",()=>action(async()=>{
          commit(plan);say("已恢复，重新打开书架后查看进度和置顶。");refresh();
        })),button("取消",()=>set(null))),
      message&&h("p",{role:"status"},message));
  }
  function DeviceLock({R}){
    const h=R.createElement,[state,set]=R.useState(""),[msg,say]=R.useState("");
    const pref=(name,opts)=>W.Capacitor.nativePromise("Preferences",name,opts);
    R.useEffect(()=>{
      let live=true;
      async function read(){
        try{const {value}=await pref("get",{key:"jm.privacy.state"});if(live)set(value||"")}
        catch{if(live)set("")}
      }
      const later=()=>{if(!document.hidden)read()};
      read();W.addEventListener("focus",later);document.addEventListener("visibilitychange",later);
      return ()=>{live=false;W.removeEventListener("focus",later);document.removeEventListener("visibilitychange",later)};
    },[]);
    const on=state==="on";
    async function request(value){
      say("");
      try{await pref("set",{key:"jm.privacy.request",value})}catch{say("无法调用系统验证")}
    }
    return h("details",{className:"jr-preferences jt-lock"},h("summary",null,"应用锁",h("span",null,on?"已开启":"未开启")),
      h("p",null,"开启后，打开应用或从后台返回时需要系统锁屏验证，并限制截图。锁定仅保护界面，不加密本机文件或备份。"),
      state==="setup"?h("p",null,"请先在手机系统设置中设置锁屏密码。"):
      !["on","off"].includes(state)?h("p",null,"当前环境无法使用系统验证。"):
      h("button",{type:"button",onClick:()=>request(on?"disable":"enable")},on?"关闭应用锁":"开启应用锁"),
      on&&h("button",{type:"button",onClick:()=>request("lock")},"立即锁定"),
      msg&&h("p",{role:"status"},msg));
  }
  W.JMData={Transfer,DeviceLock};
})();
