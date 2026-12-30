// Run the original GET retry path and 2.2.3 with the same virtual link.
// Only the final diagnostic pop-up in the original build is suppressed.
const fs=require('fs'),path=require('path');
const extract=fs.readFileSync(path.join(__dirname,'network.cjs'),'utf8').split('let count=0;')[0];
const original=extract.replace("  run(main);",`  const pos=main.indexOf('const h=(e,t)=>{if(f)return;',main.indexOf('83450:(e,t,n)=>{'));
  const next=main.indexOf(';var p=n(91142)',pos);
  if(pos<0||next<0)throw Error("baseline changed");
  main=main.slice(0,pos)+'const h=()=>{}'+main.slice(next);
  run(main);`);
const assert=require('node:assert/strict');
function create(script,dir){
  const factory=new Function('require','process',script+';return simulate');
  return factory(require,{argv:['','',dir]})();
}
(async()=>{
  const legacy=create(original,process.argv[2]),fixed=create(extract,process.argv[3]);
  const a='a.example.org';legacy.store.apiUrl='https://'+a+'/';
  await fixed.boot();assert.equal(fixed.net.snapshot().active,a);
  for(const [title,env,expected] of [['2.1.15',legacy,60000],['2.2.3',fixed,4287]]){
    env.behaviour.read=({host})=>host===a?{hang:true,ignore:true}:{ms:75};
    env.behaviour.probe=()=>({ms:12});
    let completed=false;
    const t=env.now();
    try{await env.wait(env.request(undefined,()=>{completed=true}))}catch(e){if(env===fixed)throw e;assert.match(e.message,/timeout/)}
    const dt=env.now()-t;
    assert.equal(dt,expected);assert.equal(completed,env===fixed);
    console.log(title,'virtual_ms='+dt,'read_attempts='+env.subset('read').length,'success='+completed);
  }
})().catch(e=>{console.error(e.stack.slice(-650));process.exitCode=1});
