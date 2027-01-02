// Run shipped resources without an account, DOM renderer or network.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const base=process.argv[2],read=file=>fs.readFileSync(path.join(base,file),'utf8');
const src=read('jm-shelf.js'),dir='static/js/',names=fs.readdirSync(path.join(base,dir));
const moduleText=id=>read(dir+names.find(n=>n.startsWith(id+'.')&&n.endsWith('.js')));
const pass=t=>console.log("PASS 界面 / "+t);
const rows=new Map(),storage={getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,String(v))};
function boot(localStorage=storage){
 const attrs={},media={matches:false,addEventListener:(type,f)=>{if(type==='change')media.change=f}};
 const ctx={localStorage,Blob,AbortController,URL,console,setTimeout,clearTimeout,matchMedia:()=>media,
   document:{documentElement:{setAttribute:(k,v)=>attrs[k]=v}}};
 ctx.window=ctx;vm.runInNewContext(src,ctx);
 return {api:ctx.JMInterface,attrs,media};
}
assert.equal(boot().api.language(),'1');assert.equal(rows.get('lang'),'CN');
rows.clear();rows.set('langCode','0');rows.set('lang','TW');rows.set('search','網路測速｜小說');
const {api,attrs,media}=boot();
assert.equal(api.language(),'1');assert.equal(attrs.lang,'zh-CN');assert.equal(rows.get('langCode'),'1');
assert.equal(rows.get('search'),'網路測速｜小說');
pass('新装和旧版首次进入均为简体，保留用户输入');
api.select('0');assert.equal(attrs.lang,'zh-TW');assert.equal(rows.get('lang'),'TW');
assert.equal(boot().api.language(),'0');api.select('1');assert.equal(boot().api.language(),'1');
assert.equal(boot({getItem(){throw Error("disabled")}}).api.language(),'1');
assert.ok(moduleText('8346').includes("window.JMInterface.select(t),o.changeLanguage(k)"));
pass('切回繁体并重启后记住选择，存储不可用时可以启动');
const main=moduleText('main'),i=main.indexOf('const z={"zh-TW"'),j=main.indexOf(';v.Ay.use(D)',i);
assert.ok(i>0&&j>i&&main.includes('resources:window.JMInterface.catalog(z)'));
const z=vm.runInNewContext(main.slice(i,j)+';z',{}),tw=z['zh-TW'].translation,copy=JSON.stringify(tw);
const cn=api.catalog(z)['zh-CN'].translation;
function flat(o,p='',out={}){
 for(const [k,v] of Object.entries(o)){
  const name=p+'.'+k;
  if(v&&typeof v==='object')flat(v,name,out);else if(typeof v==='string')out[name]=v;
 }
 return out;
}
const c=flat(cn),t=flat(tw);
for(const k of Object.keys(t))assert.ok(k in c,k);
assert.equal(Object.keys(c).length,948);
assert.equal(copy,JSON.stringify(tw));assert.equal(cn.info.email,'邮箱');
assert.equal(cn.novel.Ongoing,'连载中');assert.equal(cn.nav.home,'首页');assert.equal(cn.nav.member,'个人中心');
assert.equal(cn.banner.hot_ranking,'热门榜');assert.equal(cn.member_card.experience,'经验值');
assert.doesNotMatch(JSON.stringify(cn),/紳夜食堂|經驗值|兌换充能|性別|处裡|语系|載入/);
const saved=JSON.stringify(cn);assert.equal(JSON.stringify(api.catalog(z)['zh-CN'].translation),saved);
pass('948 条简体词条覆盖原繁体键，繁体资源不变');
assert.match(moduleText('3045'),/\["小電影","小电影"\].includes\(ke.selected\)/);
assert.match(moduleText('9825'),/"\\u804a\\u5929\\u898f\\u7bc4"===e.type/);
assert.ok(moduleText('8346').includes('value:"Single",children:"单身"'));
pass('保留资料字段和服务端类型，搜索筛选兼容繁简');
for(const k of ['3419','6887','7890','5988','9827','9630','7299','1488','1821','3888'])
 assert.match(moduleText(k),/ ji-(dock|panel|field|page|strip)"/,k);
pass('十个页面模块应用玻璃外观');
assert.equal(attrs['data-jm-motion'],'full');media.matches=true;media.change();
assert.equal(attrs['data-jm-motion'],'reduce');assert.equal(api.reduced(),true);
media.matches=false;media.change();assert.equal(api.reduced(),false);
rows.set('jm.reading.motion','1');api.motion();assert.equal(attrs['data-jm-motion'],'reduce');
assert.equal(boot().api.reduced(),true);rows.set('jm.reading.motion','2');api.motion();assert.equal(api.reduced(),false);
pass('跟随系统即时调整，手动减少动效跨重启生效');
