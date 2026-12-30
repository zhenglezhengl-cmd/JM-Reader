const {instance}=require('./harness.cjs');
// Initial render schedules a fetch on a second timer. Under load one fixed
// sleep can expire before that fetch completes, even for a local fixture.
async function ready(h,count=20){
  const deadline=Date.now()+3000;
  do{
    await h.wait(5);
    if(h.cards()?.list?.length===count &&
       (count!==20 || !h.find('comic.load_more').disabled))return;
  }while(Date.now()<deadline);
  throw Error('Timed out waiting for '+count+' fixture books, got '+h.cards()?.list?.length);
}
(async()=>{for(const k of ['comic','novel']){
  const h=instance(k);
  await ready(h);h.net.fail=true;h.click('comic.load_more');await ready(h);h.net.fail=false;h.click('comic.load_more');await ready(h,40);
  console.log(k,'第 2 页请求失败后重试，请求的页码',h.calls.map(x=>x[1].page));
  h.click('短篇');await ready(h);h.click('批量管理');h.click('全选结果');h.click('移动到文件夹');
  let d=h.dialog('move');
  d.setEditFolder({...d.editFolder,folder_id:'22',folder_name:'长篇'});
  d=h.dialog('move');
  d.setDialogOpen({...d.dialogOpen,folder:false});
  console.log(k,'取消后页面的文件夹',h.cards().editFolder.folder_name,'最近一次实际加载的文件夹',h.calls.at(-1)[1].folder_id);
  const u=instance(k);u.localStorage.setItem(k==='comic'?'read':'novelRead','{');
  await ready(u);
  try{u.detail()}catch(e){console.log(k,'损坏记录触发',e.name)}
  const w=instance(k);await ready(w);w.click('批量管理');w.click('全选结果');w.click('移动到文件夹');
  await w.dialog('move').handleEditFolder('move');console.log(k,'未选目标时提示',w.notes,'实际提交数',w.calls.filter(x=>x[0]==='POST').length);
}})().catch(e=>{console.error(e.stack.slice(-1000));process.exitCode=1});
