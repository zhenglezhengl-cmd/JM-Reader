'use strict';
const {instance,sleep}=require('./harness.cjs');
const assert=require('node:assert/strict');
let passed=0;
async function test(label,fn){
  try{await fn();passed++;console.log("PASS",label)}
  catch(error){console.error("FAIL",label,error.stack.slice(-850));process.exitCode=1}
}
const open=async(k,paged=false)=>{const h=instance(k,paged);await h.wait();return h};
const choose=(h,name='长篇')=>{
  const d=h.dialog('move'),f=d.folderList.find(f=>f.name===name);
  d.setEditFolder({...d.editFolder,folder_name:f.name,folder_id:f.FID});
  return h.dialog('move');
};
const batch=(h)=>{h.click('批量管理');h.click('全选结果')};
const begin=async(k)=>{
  const h=await open(k);h.click('短篇');await h.wait();
  batch(h);h.click('移动到文件夹');return h;
};
const confirmRemoval=async k=>{
  const h=await open(k);h.click('短篇');await h.wait();
  batch(h);h.click('取消收藏');return h;
};
const posts=h=>h.calls.filter(x=>x[0]==='POST');
const change=(h,name,value)=>{h.find(name).onChange({currentTarget:{value}});h.render()};
const last=h=>h.calls.at(-1)[1];
const selected=h=>h.cards().editFolder.aid;
const pinButton=(h,id)=>h.cards().jmShelf.pin(h.cards().list.find(book=>book.id===id)).props;
const tapPin=button=>button.onClick({preventDefault(){},stopPropagation(){}});
const pin=(h,id)=>{tapPin(pinButton(h,id));h.render()};
async function suite(k) {
 const run=(name,fn)=>test(k+' / '+name,fn);
 const pageKey=k==='comic'?'favoriteLoadMore':'novelFavoriteLoadMore';
 const readKey=k==='comic'?'read':'novelRead';
 const pins='jm.reader.stars.1.'+k+'.7';
 const filterKey=k+'FavoriteFilter';
 const field=k==='comic'?'aid':'nid';
 await run('返回详情来源页时恢复搜索、筛选和标题排序',async()=>{
   const h=instance(k);
   h.ctx.history={state:{key:'shelf'}};
   await h.wait();
   change(h,'搜索已加载的收藏','测试书17');change(h,'收藏排序','name');h.click('未读');
   h.unmount();await h.wait();
   assert.equal(h.find('搜索已加载的收藏').value,'测试书17');
   assert.equal(h.find('收藏排序').value,'name');assert.equal(h.find('未读')['aria-pressed'],true);
   assert.deepEqual(Array.from(h.cards().list,b=>b.id),[17]);assert.equal(h.calls.length,1);
   h.click('清除筛选');h.unmount();await h.wait();
   assert.equal(h.find('搜索已加载的收藏').value,'');assert.equal(h.cards().list.length,20);
 });
 await run('收藏搜索不跨账号或新页面',async()=>{
   const h=instance(k);h.ctx.history={state:{key:'shelf'}};await h.wait();
   change(h,'搜索已加载的收藏','测试书17');
   h.unmount();h.changeUser(8);await h.wait();
   assert.equal(h.find('搜索已加载的收藏').value,'');
   h.unmount();h.ctx.history.state.key='new';h.changeUser(7);await h.wait();
   assert.equal(h.find('搜索已加载的收藏').value,'');
 });
 await run('旧页码与空缓存',async()=>{
   const h=instance(k);h.sessionStorage.setItem(pageKey,'-8');await h.wait();
   assert.equal(last(h).page,1);assert.equal(h.cards().list.length,20);
   assert.equal(h.sessionStorage.getItem(pageKey),null);assert.equal(h.detail().length>0,true);
 });
 await run('翻页失败后重试同一页',async()=>{
   const h=await open(k);h.net.fail=true;h.click('comic.load_more');await h.wait();
   assert.equal(h.cards().list.length,20);assert.equal(h.sessionStorage.getItem(pageKey),null);
   h.net.fail=false;h.click('重试');await h.wait();
   assert.deepEqual(h.calls.map(x=>x[1].page),[1,2,2]);assert.equal(h.cards().list.length,40);assert.equal(h.sessionStorage.getItem(pageKey),'2');
 });
 await run('分页模式下切换排序及文件夹',async()=>{
   const h=await open(k,true);
   const pager=()=>h.all().find(x=>x.props.pageLimit).props;
   pager().onChange(2);await h.wait();assert.equal(h.cards().list[0].id,21);
   h.net.reject=true;pager().onChange(3);await h.wait();assert.equal(pager().page,2);
   h.net.reject=false;change(h,'收藏排序','mp');await h.wait();
   assert.equal(last(h).o,'mp');assert.equal(pager().page,1);
   pager().onChange(2);await h.wait();h.click('短篇');await h.wait();
   assert.equal(pager().page,1);assert.equal(last(h).folder_id,'21');assert.equal(last(h).o,'mp');
 });
 await run('空末页自动回到第一页',async()=>{
   const h=await open(k,true);h.net.list=[];
   h.all().find(x=>x.props.pageLimit).props.onChange(3);
   // Two asynchronous fetches. Yield to both even if CI stalls the event loop.
   const deadline=Date.now()+1200;
   do { await h.wait(8) } while(Date.now()<deadline&&(h.calls.length<3||h.cards().list.length));
   assert.deepEqual(h.calls.map(x=>x[1].page),[1,3,1]);assert.equal(h.cards().list.length,0);
 });
 await run('刷新失败保留旧结果',async()=>{
   const h=await open(k);h.net.malformed=true;h.click('短篇');await h.wait();
   assert.equal(h.cards().list.length,20);assert.equal(h.cards().editFolder.folder_id,'');assert.ok(h.find('重试'));
   h.net.malformed=false;h.click('重试');await h.wait();assert.equal(h.cards().editFolder.folder_id,'21');
 });
 await run('切换页面后丢弃迟到数据',async()=>{
   const h=instance(k);h.net.delay=45;h.render();h.unmount();h.net.delay=1;h.net.list=[{id:999,name:'新书'}];
   await h.wait(65);assert.equal(h.cards().list[0].id,999);assert.equal(h.calls.length,2);
 });
 await run('重复点击加载更多只请求一次',async()=>{
   const h=await open(k);const b=h.find('comic.load_more');b.onClick();b.onClick();await h.wait();
   assert.equal(h.calls.length,2);assert.equal(h.cards().list.length,40);
   h.unmount();await h.wait();assert.equal(h.calls.length,2);assert.equal(h.cards().list.length,40);
 });
 await run('取消移动保留原文件夹及勾选',async()=>{
   const h=await begin(k);const d=choose(h);d.setDialogOpen({...d.dialogOpen,folder:false});
   assert.equal(h.cards().editFolder.folder_id,'21');assert.equal(selected(h).split(',').length,20);
   assert.equal(JSON.parse(h.sessionStorage.getItem(filterKey)).folder_name,'短篇');assert.equal(posts(h).length,0);
 });
 await run('无目标时不提交也不报成功',async()=>{
   const h=await begin(k);const d=h.dialog('move');assert.equal(d.folderList.length,1);
   d.setDialogOpen({...d.dialogOpen,folder:false});await d.handleEditFolder('move');await h.wait();
   assert.equal(posts(h).length,0);assert.equal(h.notes.at(-1)[1],'info');
 });
 await run('切换目标并连续确认，成功后刷新原文件夹',async()=>{
   const h=await begin(k);const d=choose(h);d.setDialogOpen({...d.dialogOpen,folder:false});
   await Promise.all([d.handleEditFolder('move'),d.handleEditFolder('move')]);await h.wait();
   assert.equal(posts(h).length,1);assert.equal(posts(h)[0][1].folder_id,'22');
   assert.equal(posts(h)[0][1][field].split(',').length,20);assert.equal(last(h).folder_id,'21');
   assert.equal(h.cards().editFolder.edit,false);assert.equal(h.notes.at(-1)[1],'success');
 });
 await run('拒绝移动保留勾选',async()=>{
   const h=await begin(k);const d=choose(h);h.net.refuse=true;await d.handleEditFolder('move');await h.wait();
   assert.equal(h.cards().editFolder.folder_id,'21');assert.equal(selected(h).split(',').length,20);assert.equal(h.notes.at(-1)[1],'error');
 });
 await run('取消删除后保留选择，确认防止重复请求',async()=>{
   const h=await open(k);h.click('短篇');await h.wait();batch(h);h.click('取消收藏');
   h.dialog('alert').setEdit({edit:false,alert:false,aid:''});assert.equal(selected(h).split(',').length,20);
   h.click('取消收藏');const d=h.dialog('alert');await Promise.all([d.handleAction('mark',selected(h)),d.handleAction('mark',selected(h))]);await h.wait();
   assert.equal(posts(h).length,1);assert.equal(last(h).folder_id,'21');assert.equal(h.cards().editFolder.edit,false);
 });
 await run('换账号后旧的取消收藏确认失效，不能操作同编号的作品',async()=>{
   const h=await confirmRemoval(k),old=h.dialog('alert');
   h.changeUser(8);await h.wait();await old.handleAction('mark',old.edit.aid);
   assert.equal(posts(h).length,0);assert.equal(h.cards().list.length,20);
 });
 await run('本机登录账号已改变但旧页面仍在显示时不发送收藏请求',async()=>{
   const h=await confirmRemoval(k),d=h.dialog('alert');
   h.localStorage.setItem('memberInfo',JSON.stringify({uid:8}));
   await d.handleAction('mark',d.edit.aid);
   assert.equal(posts(h).length,0);assert.ok(!h.dialog('alert'));assert.equal(selected(h),'');
   assert.match(h.notes.at(-1)[0],/账号/);
 });
 await run('被替换的目标选择器不能再关闭新弹窗或修改新目标',async()=>{
   const h=await begin(k),old=h.dialog('move'),next=choose(h);
   old.setDialogOpen({...old.dialogOpen,folder:false});
   old.setEditFolder({...old.editFolder,folder_id:'21',folder_name:'短篇'});
   assert.equal(h.dialog('move')?.editFolder.folder_id,'22');assert.equal(posts(h).length,0);
   await next.handleEditFolder('move');assert.equal(posts(h).length,1);
 });
 await run('退出页面后旧的移动确认不能发起写入',async()=>{
   const h=await begin(k),old=choose(h);h.unmount();
   await old.handleEditFolder('move');assert.equal(posts(h).length,0);
 });
 await run('关闭确认后旧回调不能误删，重新确认只提交一次',async()=>{
   const h=await confirmRemoval(k),old=h.dialog('alert');
   old.setEdit({...old.edit,edit:false,alert:false,aid:''});h.render();
   await old.handleAction('mark',old.edit.aid);assert.equal(posts(h).length,0);
   h.click('取消收藏');const current=h.dialog('alert');
   await current.handleAction('mark',current.edit.aid);await h.wait();
   await current.handleAction('mark',current.edit.aid);assert.equal(posts(h).length,1);
 });
 await run('更换目标文件夹后旧确认不能移动到前一个目标',async()=>{
   const h=instance(k);h.net.folders.push({FID:'23',name:'新目录'});await h.wait();
   h.click('短篇');await h.wait();batch(h);h.click('移动到文件夹');
   const old=choose(h),current=choose(h,'新目录');
   await old.handleEditFolder('move');assert.equal(posts(h).length,0);
   current.setDialogOpen({...current.dialogOpen,folder:false});
   await current.handleEditFolder('move');assert.equal(posts(h).length,1);
   assert.equal(posts(h)[0][1].folder_id,'23');
 });
 if(k==='comic'){
   await run('确认时重新读取本机黑名单，即使存储变化事件尚未送达也不提交',async()=>{
     const h=await confirmRemoval(k),d=h.dialog('alert');
     h.localStorage.setItem('jm.lists.v1',JSON.stringify({id:['4','6']}));
     await d.handleAction('mark',d.edit.aid);
     assert.equal(posts(h).length,0);assert.ok(!h.dialog('alert'));
     assert.equal(h.cards().list.length,18);assert.equal(selected(h).split(',').length,18);
     assert.ok(!selected(h).split(',').some(x=>x==='4'||x==='6'));
   });
   await run('选中项全部隐藏后退出批量模式，清空勾选和目标目录',async()=>{
     const h=await begin(k),old=choose(h);
     h.localStorage.setItem('jm.lists.v1',JSON.stringify({title:['测试书']}));
     await old.handleEditFolder('move');
     assert.equal(posts(h).length,0);assert.ok(!h.dialog('move'));
     assert.equal(h.cards().editFolder.edit,false);assert.equal(selected(h),'');
     assert.equal(h.cards().list.length,0);
   });
   await run('弹出取消收藏后部分作品被屏蔽，中止整批，重新确认只提交可见项',async()=>{
     const h=await confirmRemoval(k),before=h.dialog('alert');
     h.ctx.JMPlus.remember(3,{id:3,tags:['NTR']});
     const confirm=h.dialog('alert')||before;
     await confirm.handleAction('mark',confirm.edit.aid);
     assert.equal(posts(h).length,0);assert.ok(!h.dialog('alert'));
     const left=Array.from(h.cards().list,b=>String(b.id));
     assert.equal(left.length,19);assert.ok(!left.includes('3'));assert.equal(selected(h),left.join(','));
     h.click('取消收藏');const d=h.dialog('alert');assert.match(d.edit.message,/19/);
     await d.handleAction('mark',d.edit.aid);assert.equal(posts(h).length,1);
     assert.equal(posts(h)[0][1].aid,left.join(','));
   });
   await run('刚屏蔽作品且界面尚未重绘时，确认移动也不能提交过期勾选',async()=>{
     const h=await begin(k),d=choose(h);
     h.ctx.JMPlus.remember(5,{id:5,tags:['AI']});
     d.setDialogOpen({...d.dialogOpen,folder:false});await d.handleEditFolder('move');
     assert.equal(posts(h).length,0);assert.ok(!h.dialog('move'));
     assert.ok(!selected(h).split(',').includes('5'));assert.equal(selected(h).split(',').length,19);
     h.click('移动到文件夹');const next=choose(h);
     await next.handleEditFolder('move');assert.equal(posts(h).length,1);
     assert.ok(!posts(h)[0][1].aid.split(',').includes('5'));
   });
 }
 await run('网络中断不自动重复写入',async()=>{
   const h=await begin(k);const d=choose(h);h.net.reject=true;await d.handleEditFolder('move');await h.wait();
   assert.equal(posts(h).length,1);assert.equal(h.notes.at(-1)[1],'error');
   h.net.reject=false;h.click('重试');await h.wait();assert.equal(posts(h).length,1);
 });
 await run('损坏 JSON 与异常类型不导致渲染失败',async()=>{
   const h=instance(k);for(const key of [readKey,'memberInfo','likedItems','novelLikeItems','novelMarkItems','removedMarks','addedMarks','jm.reader.layout'])h.localStorage.setItem(key,'{');
   h.sessionStorage.setItem(filterKey,'{}');await h.wait();assert.ok(h.detail().length);h.click('读过');assert.equal(h.cards().list.length,0);
   assert.equal(h.localStorage.getItem(readKey),'{');
   h.localStorage.setItem(readKey,'null');assert.ok(h.detail().length);
 });
 await run('去重、异常书目和文件夹、标题数字排序',async()=>{
   const h=instance(k);h.net.list=[null,{id:2,title:'B10',author:['甲','乙']},{id:'2'},{id:1,title:'B2'},{id:''},{id:undefined},{id:'1,3'}];
   h.net.folders=[...h.net.folders,{},null,{FID:'21',name:'短篇'}];await h.wait();
   change(h,'收藏排序','name');assert.equal(h.cards().list.map(b=>b.name).join('/'),'B2/B10');
   change(h,'搜索已加载的收藏','乙');assert.equal(h.cards().list[0].id,2);assert.equal(h.calls.length,1);
 });
 await run('组合搜索、阅读筛选与全选范围',async()=>{
   const h=instance(k);h.localStorage.setItem(readKey,'{"1":[1],"2":[2]}');await h.wait();
   h.click('读过');assert.equal(h.cards().list.length,2);h.click('未读');assert.equal(h.cards().list.length,18);
   h.click('全部');change(h,'搜索已加载的收藏','测试书１ 旅行 作者０');batch(h);
   assert.equal(selected(h),'10,16');h.click('清空选择');assert.equal(selected(h),'');
 });
 await run('置顶按账号隔离、布局持久化',async()=>{
   const h=await open(k);let c=h.cards();c.jmShelf.pin(c.list[2]).props.onClick({preventDefault(){},stopPropagation(){}});
   assert.equal(h.cards().list[0].id,3);h.click('切换网格');h.unmount();await h.wait();
   assert.ok(h.find('切换列表'));h.click('置顶');assert.equal(h.cards().list.length,1);
   h.changeUser(9);await h.wait();assert.equal(h.cards().list.length,0);assert.equal(h.calls.length,2);
 });
 await run('旧收藏页只变更所点作品，不覆盖其他页的置顶或恢复已取消项',async()=>{
   const h=instance(k);h.localStorage.setItem(pins,'["1","2"]');await h.wait();
   h.localStorage.setItem(pins,'["2","4"]');pin(h,3);
   assert.deepEqual(JSON.parse(h.localStorage.getItem(pins)),['2','4','3']);
   h.localStorage.setItem(pins,'["3","5"]');pin(h,2);
   assert.deepEqual(JSON.parse(h.localStorage.getItem(pins)),['3','5']);
   h.click('置顶');assert.deepEqual(Array.from(h.cards().list,b=>b.id),[3,5]);
   assert.equal(h.calls.length,1);
 });
 await run('无法读取置顶时不写空快照，恢复读取后再编辑',async()=>{
   const h=instance(k),get=h.localStorage.getItem;
   h.localStorage.setItem(pins,'["7"]');
   h.localStorage.getItem=key=>{if(key===pins)throw Error('denied');return get(key)};
   await h.wait();pin(h,2);
   assert.equal(get(pins),'["7"]');assert.ok(!pinButton(h,2)['aria-pressed']);
   h.localStorage.getItem=get;h.click('重新读取置顶');
   assert.ok(pinButton(h,7)['aria-pressed']);pin(h,2);
   assert.deepEqual(JSON.parse(get(pins)),['7','2']);
 });
 await run('置顶格式错误时保留原文，不能用不完整的列表覆盖',async()=>{
   const h=instance(k);h.localStorage.setItem(pins,'[null,"5"]');await h.wait();
   assert.ok(pinButton(h,5)['aria-pressed']);
   for(const bad of ['{','null','{}','[null,"5"]','[3,"1,2"]']){
     h.localStorage.setItem(pins,bad);pin(h,4);
     assert.equal(h.localStorage.getItem(pins),bad);assert.ok(pinButton(h,5)['aria-pressed']);
   }
   h.localStorage.setItem(pins,'[1,2]');h.click('重新读取置顶');pin(h,3);
   assert.deepEqual(JSON.parse(h.localStorage.getItem(pins)),['1','2','3']);
 });
 await run('空间不足时保留临时增删，重试保存时合并其他页面的新置顶',async()=>{
   const h=instance(k),write=h.localStorage.setItem;
   write(pins,'["1","3"]');await h.wait();
   h.localStorage.setItem=(key,v)=>{if(key===pins)throw Error('full');write(key,v)};
   pin(h,1);pin(h,2);assert.ok(!pinButton(h,1)['aria-pressed']);assert.ok(pinButton(h,2)['aria-pressed']);
   assert.equal(h.localStorage.getItem(pins),'["1","3"]');
   write(pins,'["1","4"]');h.localStorage.setItem=write;h.click('重试保存置顶');
   assert.deepEqual(JSON.parse(h.localStorage.getItem(pins)),['4','2']);
   h.unmount();await h.wait();h.click('置顶');assert.deepEqual(Array.from(h.cards().list,b=>b.id),[2,4]);
   assert.equal(posts(h).length,0);
 });
 await run('换账号后旧按钮失效，切回时重读本机置顶',async()=>{
   const h=await open(k);pin(h,1);const old=pinButton(h,2);
   h.changeUser(9);await h.wait();tapPin(old);h.render();
   assert.equal(h.localStorage.getItem(pins),'["1"]');
   assert.ok(!pinButton(h,1)['aria-pressed']);assert.ok(!pinButton(h,2)['aria-pressed']);
   h.localStorage.setItem(pins,'["6"]');h.changeUser(7);await h.wait();
   tapPin(old);assert.equal(h.localStorage.getItem(pins),'["6"]');
   assert.ok(pinButton(h,6)['aria-pressed']);assert.ok(!pinButton(h,1)['aria-pressed']);
 });
 await run('未保存的置顶只属于本页，切换账号或卸载后重试按钮不能再写',async()=>{
   const h=await open(k),write=h.localStorage.setItem;
   h.localStorage.setItem=()=>{throw Error('full')};pin(h,4);const retry=h.find('重试保存置顶');
   h.localStorage.setItem=write;h.changeUser(9);await h.wait();retry.onClick();
   assert.ok(!pinButton(h,4)['aria-pressed']);assert.equal(h.localStorage.getItem(pins),null);
   pin(h,6);const stale=pinButton(h,4);h.unmount();tapPin(stale);
   assert.deepEqual(JSON.parse(h.localStorage.getItem(pins.slice(0,-1)+'9')),['6']);
   assert.equal(h.localStorage.getItem(pins),null);
 });
 await run('置顶筛选返回前台时同步，批量勾选时不跳行，退出批量后刷新',async()=>{
   const h=instance(k),events=new Map();
   h.ctx.addEventListener=(name,fn)=>events.set(name,fn);
   h.ctx.removeEventListener=(name,fn)=>{if(events.get(name)===fn)events.delete(name)};
   await h.wait();h.click('置顶');
   h.localStorage.setItem(pins,'["8"]');events.get('pageshow')?.();
   assert.deepEqual(Array.from(h.cards().list,b=>b.id),[8]);batch(h);
   h.localStorage.setItem(pins,'["9"]');events.get('storage')?.({key:pins});
   assert.equal(selected(h),'8');assert.deepEqual(Array.from(h.cards().list,b=>b.id),[8]);
   h.click('取消');assert.deepEqual(Array.from(h.cards().list,b=>b.id),[9]);
   h.localStorage.removeItem(pins);events.get('storage')?.({key:null});
   assert.equal(h.cards().list.length,0);assert.equal(h.calls.length,1);h.unmount();assert.equal(events.size,0);
 });
 await run('首次加载失败可手动恢复',async()=>{
   const h=instance(k);h.net.fail=true;await h.wait();assert.equal(h.cards().list.length,0);
   h.net.fail=false;h.click('重试');await h.wait();assert.equal(h.cards().list.length,20);
 });
 await run('文件夹重命名失败保留输入和对话框',async()=>{
   const h=await open(k);h.switchView('folders');h.click('member.rename');
   const input=()=>h.all().find(x=>x.type==='input'&&x.props.type!=='search').props;
   input().onChange({target:{value:'保留名字'}});h.net.refuse=true;h.click('member.confirm');await h.wait();
   assert.equal(input().value,'保留名字');assert.equal(h.notes.at(-1)[1],'error');assert.equal(h.calls.length,2);
   assert.ok(h.all().find(x=>x.props.open===true));
 });
 await run('损坏历史在新增进度时留存原文',async()=>{
   const h=instance(k);const api=h.ctx.JMShelf;
   h.localStorage.setItem(readKey,'{bad');assert.equal(api.saveHistory(readKey,{}),false);assert.equal(h.localStorage.getItem(readKey),'{bad');
   assert.equal(api.saveHistory(readKey,{7:[1]}),true);assert.equal(h.localStorage.getItem('jm.reader.recovery.'+readKey),'{bad');
   assert.equal(api.cache(readKey)[7][0],1);h.localStorage.setItem=()=>{throw Error('quota')};
   assert.equal(api.saveHistory(readKey,{7:[1,2]}),false);
 });
 await run('缓存空间不足时置顶和布局仍能使用',async()=>{
   const h=await open(k);h.localStorage.setItem=()=>{throw Error('quota')};
   h.click('切换网格');const c=h.cards();c.jmShelf.pin(c.list[5]).props.onClick({preventDefault(){},stopPropagation(){}});
   assert.equal(h.cards().list[0].id,6);assert.equal(h.notes.length,2);assert.ok(h.find('切换列表'));
 });
 await run('相邻倒序编号不产生重复卡片键',async()=>{
   const h=instance(k);h.net.list=[{id:2,name:'甲'},{id:1,name:'乙'}];await h.wait();
   const keys=h.detail().filter(v=>v.props?.className?.includes('border-2 bg-white p-3')).map(x=>String(x.key));
   assert.equal(keys.length,2);assert.equal(new Set(keys).size,2);
 });
 await run('文件夹保存成功后清空筛选',async()=>{
   const h=await open(k);h.switchView('folders');change(h,'搜索文件夹','短篇');h.click('member.rename');
   const input=h.all().find(x=>x.type==='input'&&x.props.type!=='search').props;
   input.onChange({target:{value:'合辑'}});h.click('member.confirm');await h.wait();
   assert.equal(posts(h).length,1);assert.equal(h.find('搜索文件夹').value,'');assert.equal(last(h).page,1);
 });
 await run('服务端同时返回本页条数和总数时仍能翻页',async()=>{
   const h=instance(k);h.net.count=20;h.net.total=60;await h.wait();
   h.click('comic.load_more');await h.wait();assert.equal(h.cards().list.length,40);
 });
 await run('整页重复不跳页，允许重试',async()=>{
   const h=await open(k);h.net.list=h.net.books(1);h.click('comic.load_more');await h.wait();
   assert.equal(h.sessionStorage.getItem(pageKey),null);h.net.list=undefined;
   h.click('重试');await h.wait();assert.equal(last(h).page,2);assert.equal(h.cards().list.length,40);
 });
 await run('阅读记录为空时不会误标已读',async()=>{
   const h=instance(k);h.localStorage.setItem(readKey,'{"1":[],"2":[3]}');await h.wait();
   h.click('读过');assert.deepEqual(Array.from(h.cards().list,b=>b.id),[2]);
 });
 await run('返回页面同步阅读状态，卸载时释放监听',async()=>{
   const h=instance(k),events=new Map();
   h.ctx.addEventListener=(name,fn)=>events.set(name,fn);
   h.ctx.removeEventListener=(name,fn)=>{if(events.get(name)===fn)events.delete(name)};
   await h.wait();h.click('读过');h.localStorage.setItem(readKey,'{"2":[3]}');
   events.get('focus')?.();assert.equal(h.cards().list.length,1);
   h.unmount();assert.equal(events.size,0);
 });
 await run('含空格的重复编号只保留一个，非法数字不参与批量管理',async()=>{
   const h=instance(k);h.net.list=[{id:3},{id:' 3 '},{id:Infinity},{id:'a\nb'}];await h.wait();
   batch(h);assert.equal(selected(h),'3');
 });
 await run('刷新失败后不把原文件夹书目算作新目录结果',async()=>{
   const h=await open(k);h.net.fail=true;h.click('长篇');await h.wait();
   assert.ok(h.all().some(x=>x.props.role==='alert'&&JSON.stringify(x.props.children).includes('长篇')));
 });
 await run('保存旧阅读快照时保留其他页面新增的进度',async()=>{
   const h=instance(k);const api=h.ctx.JMShelf;
   h.localStorage.setItem(readKey,'{"1":[1,2],"3":[8]}');
   assert.equal(api.saveHistory(readKey,{"1":[1,4],"2":[2]}),true);
   assert.deepEqual(JSON.parse(h.localStorage.getItem(readKey)),{"1":[1,2,4],"2":[2],"3":[8]});
 });
 await run('启动状态损坏时仍走正常确认流程',async()=>{
   const h=instance(k),check=h.ctx.JMShelf.sessionReady;
   for(const raw of ['false','null','{','{}','[]','"true"']){h.sessionStorage.setItem('state',raw);assert.equal(check(),false)}
   h.sessionStorage.setItem('state','true');assert.equal(check(),true);
   h.sessionStorage.getItem=()=>{throw Error('denied')};assert.equal(check(),false);
 });
}
(async()=>{await suite('comic');await suite('novel');console.log('Passed',passed)})();
