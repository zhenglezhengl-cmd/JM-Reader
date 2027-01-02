"""Version-pinned edits. Input must be the original 2.1.15 APK."""
from pathlib import Path
import re

SRC=Path(__file__).resolve().parent/'src'

def one(s,a,b):
    if s.count(a)!=1:raise ValueError(f'expected one match for {a[:90]!r}, got {s.count(a)}')
    return s.replace(a,b)

def span(s,start,end,new):
    if s.count(start)!=1:raise ValueError(f'ambiguous {start[:65]}')
    p=s.index(start)
    q=s.index(end,p)
    return s[:p]+new+s[q:]

def main(s):
    s=one(s,'await s.Ay.fetchGet(t,e,(e=>{200===e.code&&n((0,l.h)(e.data))})',
          'const query=e;await s.Ay.fetchGet(t,e,(e=>{200===e.code&&window.JMShelf.receive(query,e.data,x=>n((0,l.h)(x)))})')
    s=one(s,'return await o.Ay.fetchGet(r,e,(e=>{200===e.code&&(t=e,n((0,i.B6)(e.data)))})',
          'const query=e;return await o.Ay.fetchGet(r,e,(e=>{200===e.code&&(t=e,window.JMShelf.receive(query,e.data,x=>n((0,i.B6)(x))))})')
    for key in ['favoriteList','novelFavoritesList']:
        i=s.index('const{'+key+':n,isLoadMore:o}')
        j=s.index('isRefreshing:!1})}',i)
        old=s[i:j]
        new=one(old,'c.list=o?[...n.list,...a]:a','c.jmSource=t.payload.jmSource||null,c.list=!c.jmSource&&o?[...n.list,...a]:a')
        s=s[:i]+new+s[j:]
    s=one(s,'const e=localStorage.getItem("memberAccount");return e?JSON.parse(e):null','return window.JMShelf.cache("memberAccount")')
    s=one(s,'const e=localStorage.getItem("memberAccount");b(e?JSON.parse(e):null)','b(window.JMShelf.cache("memberAccount"))')
    s=one(s,'n=null!==localStorage.getItem("jwttoken")','n=!!window.JMShelf.cache("jwttoken")')
    return s

def member(s):
    # Keep existing components, dialogs, store and transport. Page state is committed after a valid response.
    for key in ['favoriteLoadMore','novelFavoriteLoadMore']:
        s=one(s,'Number(sessionStorage.getItem("'+key+'"))||1','1')
    s=span(s,'P=D<R&&R>1,W=function(){','(0,i.useEffect)((()=>{const{folder_id:e,folder_name:t,o:s}=O;',
           'P=D<R&&R>1;')
    s=span(s,'W=B<P&&P>1,V=function(){','(0,i.useEffect)((()=>{const{folder_id:e,folder_name:t,o:s}=z;',
           'W=B<P&&P>1;')
    s=one(s,'setPage:B,load:W,user:e.memberInfo','''setPage:B,loggedIn:x,scrollTop:f,
        load:q=>u((0,m.an)(q)).unwrap(),commit:p=>u((0,M.h)(p)),
        loading:(isLoading,isLoadMore,isRefreshing)=>u((0,M.VW)({isLoading,isLoadMore,isRefreshing})),
        clear:()=>u((0,M.a9)("favoriteList")),
        move:async(p,aid)=>(await u((0,m.Je)({...p,aid})).unwrap())?.data,
        remove:async aid=>(await u((0,m.df)(aid)).unwrap())?.data,user:e.memberInfo''')
    s=one(s,'setPage:R,load:V,user:e.memberInfo','''setPage:R,loggedIn:m,scrollTop:h,
        load:q=>g((0,mt.EK)(q)).unwrap(),commit:p=>g((0,xt.B6)(p)),
        loading:(isLoading,isLoadMore,isRefreshing)=>g((0,xt.rX)({isLoading,isLoadMore,isRefreshing})),
        clear:()=>g((0,xt.kX)("novelFavoritesList")),
        move:(p,nid)=>g((0,mt.iC)({...p,nid})).unwrap(),
        remove:nid=>g((0,mt.vA)({nid})).unwrap(),user:e.memberInfo''')
    for page,limit,busy,data,button in [('D','R','N','y','P'),('B','P','j','v','W')]:
        key=f'pageLimit:{limit},page:{page},onChange:e=>'
        p=s.index(key,s.index('const jm=window.JMShelf.use(i,{kind:"'+('comic' if page=='D' else 'novel')+'"'))
        q=s.index('className:"w-11/12 rounded-sm',p)
        s=s[:p]+key+f'jm.go(Math.min(Math.max(e,1),{limit})),loading:jm.busy}}):{button}?(0,K.jsx)("button",{{disabled:jm.busy,onClick:()=>jm.go({page}+1,true),'+s[q:]
        s=one(s,'!jm.editing&&(null===(a='+data+'.list)','!jm.editing&&jm.matches&&(null===(a='+data+'.list)')
        start='!'+busy+'&&!(null!==(n='+data+'.list)&&void 0!==n&&n.length)&&(0,K.jsx)(Y.sl'
        s=one(s,start,'!jm.failure&&jm.matches&&'+start)
    s=one(s,'handleEditFolder:H,tagsList:[]}),z.alert','handleEditFolder:H,tagsList:[],...jm.moveProps}),z.alert')
    s=one(s,'handleDelWatchComic:async()=>{"del_watch_history"===z.type&&z.aid},showSnackbar:x','handleDelWatchComic:async()=>{"del_watch_history"===z.type&&z.aid},showSnackbar:x,...jm.alertProps')
    for component in ['Ke','bt']:
        a=f'(0,K.jsx)({component},(0,l.A)({{}},je))'
        s=one(s,a,a[:-1]+',String(je.memberInfo?.uid??""))')
    s=one(s,'},e.id+s)}))}),(0,K.jsxs)(A.A,{anchorEl:u.anchor','},String(e.id))}))}),(0,K.jsxs)(A.A,{anchorEl:u.anchor')
    # Folder changes must leave the editor and input intact on a failed response.
    s=one(s,'k=N.folder_list||[],w=d?p:u,jmFolders','k=window.JMShelf.foldersOf(N.folder_list),w=d?p:u,jmFolders')
    s=one(s,'i&&a(i,"ok"!==n?"error":"success"),f(null),A()}catch(n){console.error(n)}finally{y(!1)}',
          '''if(n!=="ok"){a(typeof i==="string"&&i||"文件夹操作未成功，请核对后再试","error");return}
          if(typeof i==="string"&&i)a(i,"success");f(null);jmFolders.reset();A()
          }catch(n){a("未能确认文件夹操作结果，请刷新核对","error")}finally{y(!1)}''')
    s=one(s,'sessionStorage.removeItem(d?"novelFavoriteLoadMore":"favoriteLoadMore")','window.JMShelf.rememberPage(d?"novelFavoriteLoadMore":"favoriteLoadMore",1)')
    s=one(s,'folder_id:t.folder_id||"",folder_name:t.folder_name||"",o:t.o||"mr"','folder_id:t.folder_id??"",folder_name:t.folder_name||"",o:t.o||"mr"')
    return s

def card(s):
    s=one(s,'handleEditFolder:ne,tagsList:[]','handleEditFolder:ne,tagsList:[],...e.jmShelf?.moveProps')
    return one(s,'Z((0,u.gW)(1))}},showSnackbar:L','Z((0,u.gW)(1))}},showSnackbar:L,...e.jmShelf?.alertProps')

def web(path,data):
    if path=='assets/public/jm-shelf.js':
        return one((SRC/'jm-shelf.js').read_text(encoding='utf8'),'/* INCLUDE CONTROLLER */',(SRC/'controller.js').read_text(encoding='utf8')).encode()
    if path=='assets/public/jm-theme.css':
        return data+b'\n.jm-summary.jm-error{color:var(--jm-ink);background:var(--jm-wash);padding:10px 12px;border-radius:12px}.jm-error button{min-height:36px;flex-shrink:0}\n'
    if not path.startswith('assets/public/static/js/') or not path.endswith('.js'):return data
    s=data.decode()
    if path.endswith('/main.e24b45fb.js'):s=main(s)
    if path.endswith('/8346.6f22d6d6.chunk.js'):s=member(s)
    if path.endswith('/6728.a3ef89ec.chunk.js'):s=card(s)
    keys='read|novelRead|readEp|memberInfo|memberAccount|jwttoken|trackList|likedItems|blogLikedItems|novelLikeItems|novelMarkItems|removedMarks|addedMarks|adsList|adsContent|hostServer'
    s=re.sub(r'JSON\.parse\(localStorage\.getItem\("('+keys+r')"\)(?:\|\|"(?:\[\]|\{\}|null)")?\)',r'window.JMShelf.cache("\1")',s)
    s=re.sub(r'const e=localStorage.getItem\("(read|novelRead)"\);return e\?JSON.parse\(e\):\{\}',r'return window.JMShelf.cache("\1")',s)
    if path.split("/")[-1].split(".")[0] in {"2914","7890","6193","5988"}:
        s=re.sub(r'localStorage.setItem\("(read|novelRead)",JSON.stringify\((\w+)\)\)',r'window.JMShelf.saveHistory("\1",\2)',s)
    return s.encode()

def service_worker(raw):
    from release_version import VERSION
    s=one(raw.decode(),'offline-cache-v2.1.15','offline-cache-v'+VERSION)
    s=one(s,'event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)));',
          'event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(()=>{}));')
    s=one(s,'.then(() => self.clients.claim())','.catch(()=>{}).then(() => self.clients.claim())')
    s=one(s,'if (key !== CACHE_NAME) return caches.delete(key);',
          'if (["offline-cache-v1","offline-cache-v2","offline-cache-v3","offline-cache-v4","offline-cache-v5","offline-cache-v6","offline-cache-v7","offline-cache-v8","offline-cache-v2.1.15","offline-cache-v2.1.15-fix1","offline-cache-v2.1.15-fix2","offline-cache-v2.1.15-fix3","offline-cache-v2.1.15-fix4","offline-cache-v2.1.15-fix5","offline-cache-v2.1.16","offline-cache-v2.1.17","offline-cache-v2.1.18","offline-cache-v2.1.19","offline-cache-v2.2.0","offline-cache-v2.2.1","offline-cache-v2.2.2"].includes(key)) return caches.delete(key);')
    s=one(s,'const cached = await caches.match(OFFLINE_URL);',
          'const cached = await caches.match(OFFLINE_URL, {cacheName:CACHE_NAME}).catch(()=>null);')
    s=span(s,'  event.respondWith(\n    fetch(request)\n      .then((res) => {',
           '        if (cached) return cached;', '''  if (!isAppShell(request)) return;
  const network = fetch(request);
  // Keep writes alive separately. Quota or cache errors must not block a valid response.
  event.waitUntil(network.then(res => {
    if (res && res.status === 200) {
      const copy = res.clone();
      return caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
  }).catch(() => {}));
  event.respondWith(
    network.catch(async (err) => {
        const cached = await caches.match(request, {cacheName:CACHE_NAME}).catch(()=>null);
''')
    return s.encode()
