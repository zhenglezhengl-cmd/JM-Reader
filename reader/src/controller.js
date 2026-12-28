  // Parse cache keys without modifying malformed records or valid login data.
  function cache(key) {
    const raw=safeRead(key,null);
    if(["memberInfo","memberAccount"].includes(key))return raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:null;
    if(key==="hostServer")return Array.isArray(raw)?raw.filter(Array.isArray):[];
    if(key==="jwttoken")return typeof raw==="string"?raw:null;
    if(key==="read"||key==="novelRead") {
      const result=Object.create(null);
      if(raw&&typeof raw==="object"&&!Array.isArray(raw)) {
        for(const [k,v] of Object.entries(raw))if(Array.isArray(v))result[k]=v;
      }
      return result;
    }
    if(key==="adsList"||key==="adsContent")return raw&&typeof raw==="object"?raw:{};
    return Array.isArray(raw)?raw:[];
  }
  function saveHistory(key,value){
    // Some readers write their initial state at mount. Preserve an unreadable
    // original until the user really reads another chapter.
    try{
      const old=localStorage.getItem(key);
      let existing;
      if(old!==null){
        let raw=null;
        try{raw=JSON.parse(old)}catch{}
        if(!raw||typeof raw!=="object"||Array.isArray(raw)||Object.values(raw).some(v=>!Array.isArray(v))){
          if(JSON.stringify(cache(key))===JSON.stringify(value))return false;
          const backup="jm.reader.recovery."+key;
          const previous=localStorage.getItem(backup);
          if(previous!==null&&previous!==old)return false;
          if(previous===null)localStorage.setItem(backup,old);
        }else existing=raw;
      }
      // These readers only append chapter IDs. A still-mounted reader can
      // carry an older snapshot after another reader has saved a chapter.
      if(!value||typeof value!=="object"||Array.isArray(value))return false;
      const merged=existing?Object.assign(Object.create(null),existing):cache(key);
      for(const [book,chapters] of Object.entries(value)){
        if(!Array.isArray(chapters))return false;
        const previous=merged[book]||[];
        if(previous.length===chapters.length&&previous.every((item,i)=>item===chapters[i]))continue;
        merged[book]=previous.length?[...new Set([...previous,...chapters])]:chapters;
      }
      if(old===JSON.stringify(merged))return true;
      return safeSave(key,merged);
    }catch{return false}
  }
  function rememberPage(key,page) {
    try {
      if(page===1)sessionStorage.removeItem(key);
      else sessionStorage.setItem(key,String(page));
    }catch{}
  }
  const validId=v=> (Number.isSafeInteger(v)||typeof v==="string"&&v.length>0&&!/[\s,\x00-\x1f]/.test(v));
  function foldersOf(input) {
    const out=[],seen=new Set();
    if(Array.isArray(input))for(const f of input){
      if(!f||!validId(f.FID)||typeof f.name!=="string"||!f.name.trim()||seen.has(String(f.FID)))continue;
      seen.add(String(f.FID));out.push(f);
    }
    return out;
  }
  function cleanBooks(list){
    const out=[],seen=new Set();
    if(Array.isArray(list))for(const b of list){
      if(!b||!validId(b.id)||seen.has(id(b)))continue;
      const name=[b.name,b.title].find(v=>typeof v==="string"&&v.trim())||"#"+id(b);
      const author=Array.isArray(b.author)?b.author.filter(x=>typeof x==="string").join("、"):
        typeof b.author==="string"?b.author:"";
      const category=typeof b.category==="string"?{title:b.category}:
        typeof b.category?.title==="string"?b.category:null;
      out.push({...b,name,author,category});seen.add(id(b));
    }
    return out;
  }
  // The original thunks also serve detail pages. Only stage calls made by this shelf.
  const pendingPages=new WeakMap();
  function receive(query,data,commit){
    const pending=pendingPages.get(query);
    if(!Array.isArray(data?.list))return;
    if(pending)pending.result=data;
    else commit({...data,folder_list:foldersOf(data.folder_list)});
  }
  function useController(R,props){
    const {kind,user,data,edit,setEdit,dialog,page,setPage,load,commit,loading,notify,
      move,remove,clear,scrollTop,paged,loggedIn}=props;
    const pageKey=kind==="novel"?"novelFavoriteLoadMore":"favoriteLoadMore";
    const owner=String(user?.uid??"");
    const folder=String(edit.folder_id??""), order=edit.o||"mr";
    const current={folder_id:folder,folder_name:edit.folder_name||"",o:order};
    const stamp=data.jmSource;
    const matches=stamp&&stamp.owner===owner&&stamp.paged===paged&&stamp.folder_id===folder&&stamp.o===order;
    const [pending,setPending]=R.useState(false);
    const [failure,setFailure]=R.useState(null);
    const [target,setTarget]=R.useState(null);
    const guard=R.useRef(null);
    const alive=R.useRef(false);
    const update=patch=>setEdit(prev=>({...prev,...patch}));
    const reset={edit:false,alert:false,aid:"",type:"",message:"",confirm:false};
    const busy=!!(pending||props.busy);
    const allowedFolders=foldersOf(data.folder_list).filter(f=>String(f.FID)!==folder);

    async function go(nextPage,append=false,next=current,refresh=false,initial=false) {
      if(!loggedIn||guard.current||(!initial&&(busy||edit.edit)))return;
      const number=Math.max(1,Math.trunc(Number(nextPage))||1);
      if(append&&(!matches||number!==page+1))return;
      const token={reading:true};guard.current=token;
      const query={page:number,folder_id:next.folder_id,o:next.o};
      pendingPages.set(query,token);
      setFailure(null);setPending(true);
      loading(true,append,refresh);
      try{
        await load(query);
        if(!alive.current||guard.current!==token)return;
        const payload=token.result;
        if(!payload)throw Error("missing list");
        const received=cleanBooks(payload.list);
        if(payload.list.length&&!received.length)throw Error("invalid list");
        const list=append?cleanBooks([...data.list,...received]):received;
        if(append&&received.length&&list.length===data.list.length)throw Error("duplicate page");
        const primary=kind==="novel"?payload.count:payload.total;
        const secondary=kind==="novel"?payload.total:payload.count;
        let total=Number(primary);
        if(!Number.isSafeInteger(total)||total<list.length||
           (total===payload.list.length&&Number(secondary)>total&&Number.isSafeInteger(Number(secondary)))){
          total=Math.max(list.length,Number.isSafeInteger(Number(secondary))?Number(secondary):0);
        }
        // A deletion on another device may invalidate the last numbered page.
        if(number>1&&!received.length&&!append){
          guard.current=null;
          return go(1,false,next,true,true);
        }
        if(append&&!received.length)total=list.length;
        const folder_list=foldersOf(payload.folder_list??data.folder_list);
        const source={owner,paged,folder_id:next.folder_id,o:next.o,page:number};
        commit({...payload,list,total,count:kind==="novel"?total:payload.count,folder_list,jmSource:source});
        setPage(number);rememberPage(pageKey,number);
        update({...reset,...next});
        if(!append)scrollTop?.();
      }catch{
        if(alive.current&&guard.current===token){
          loading(false,false,false);
          setFailure({number,append,next,refresh,message:next.folder_name||"全部收藏"});
        }
      }finally{
        pendingPages.delete(query);
        if(guard.current===token){guard.current=null;setPending(false)}
      }
    }
    R.useEffect(()=>{
      alive.current=true;
      if(loggedIn){
        if(matches&&data.list?.length){setPage(stamp.page);rememberPage(pageKey,stamp.page)}
        else go(1,false,current,false,true);
      }
      return ()=>{
        alive.current=false;
        if(guard.current?.reading)loading(false,false,false);
        guard.current=null;
      };
    },[owner,loggedIn,paged]);
    const retry=()=>failure&&go(failure.number,failure.append,failure.next,failure.refresh);
    function closeMove(){
      setTarget(null);
      dialog(prev=>({...prev,folder:false}));
    }
    function cancelConfirmation(){
      update(edit.edit?{alert:false,message:"",type:""}:reset);
    }
    async function mutate(operation) {
      if(!loggedIn||busy||guard.current||!matches)return;
      const ids=String(edit.aid??"").split(",").filter(Boolean);
      const keys=new Set(data.list.map(id));
      if(!ids.length||!ids.every(key=>keys.has(key))||new Set(ids).size!==ids.length){
        notify?.("收藏列表已变化，请重新选择","error");return;
      }
      const moving=operation==="move";
      const dest=allowedFolders.find(v=>String(v.FID)===String(target?.folder_id));
      if(moving&&!dest){
        notify?.(allowedFolders.length?"请先选择目标文件夹":"请先新建其他文件夹","info");return;
      }
      const token={};guard.current=token;setPending(true);
      closeMove();update({alert:false});
      let res;
      try{
        res=moving?await move({folder_id:dest.FID,folder_name:dest.name,type:"move"},ids.join(",")):
          await remove(ids.join(","));
      }catch{}
      if(!alive.current||guard.current!==token)return;
      guard.current=null;setPending(false);
      if(res?.status!=="ok"){
        notify?.(typeof res?.msg==="string"&&res.msg||"未能确认操作结果，请刷新收藏核对","error");
        if(!res?.status){
          update(reset);clear();await go(1,false,current,true,true);
        }
        return;
      }
      if(!moving&&res.type==="remove"){
        const dropped=new Set(ids);
        const prune=name=>safeSave(name,cache(name).filter(x=>!dropped.has(String(x))));
        if(kind==="novel")prune("novelMarkItems");
        else {
          prune("addedMarks");
          const removed=cache("removedMarks"), prior=new Set(removed.map(String));
          safeSave("removedMarks",removed.concat(data.list.filter(b=>dropped.has(id(b))&&!prior.has(id(b))).map(b=>b.id)));
        }
      }
      if(!moving&&res.type!=="remove")notify?.("收藏状态发生变化，已请求刷新，请核对结果","info");
      else notify?.(typeof res.msg==="string"&&res.msg||(moving?"已移动":"已取消收藏"),"success");
      update(reset);clear();
      await go(1,false,current,true,true);
    }
    // Destination is a draft. It never changes the active source filter.
    const moveProps={
      folderList:allowedFolders,
      editFolder:{...edit,folder_id:target?.folder_id??"",folder_name:target?.folder_name??""},
      setEditFolder:setTarget,setDialogOpen:closeMove,handleEditFolder:()=>mutate("move")
    };
    const alertProps={setEdit:cancelConfirmation,handleAction:()=>mutate("remove")};
    return {busy,failure,retry,go,moveProps,alertProps,matches,pending};
  }
