"""Narrow adapters for JM Reader 2.1.15, applied after the Fix1 patch."""
from pathlib import Path
import re
from patch import web as previous,one,span,SRC

def network_main(s):
    # Use the original app's directory URL and normal fallback parser unmodified.
    start=s.index('71361:(e,t,n)=>{')
    end=s.index('},83450:(e,t,n)=>{',start)
    orig=s[start:end]
    url=re.search(r'l=async\(\)=>\{const e=\[("https://[^"]+")\]',orig)[1]
    backup=re.search(r'try\{const e=await\(0,a.af\)\(("[^"]+")\);s\(e\)',orig)[1]
    replacement=orig[:orig.index(',s=e=>{const{items:t}')]+''',l=()=>window.JMNet.start({
      store:r.A,paths:o.A,directoryURL:'''+url+''',
      parse:value=>(0,a.af)(value),backup:()=>(0,a.af)('''+backup+'''),
      probeHeaders:()=>({Tokenparam:n(83450).vU,Token:n(83450).Sh}),
      decode:(...args)=>(0,n(83450).BZ)(...args)
    })'''
    s=s[:start]+replacement+s[end:]
    s=one(s,'apiUrl:localStorage.getItem("apiUrl")||"",hostServer:window.JMShelf.cache("hostServer")','apiUrl:"",hostServer:[]')
    s=one(s,'o=localStorage.getItem("apiUrl")||"",a=','o="",a=')
    s=one(s,'!g.logined&&_&&Object.keys(_).length>0&&w()}),[g.logined,_]','g.hostReady&&!g.logined&&_&&Object.keys(_).length>0&&w()}),[g.hostReady,g.logined,_]')
    s=span(s,'(0,i.useEffect)((()=>{(async()=>await(0,g.ke)())()', '(0,i.useEffect)((()=>{if(e.hostReady){(0,rt.rS)',
           '(0,i.useEffect)(()=>window.JMNet.connect(t,g.ke),[]),')
    # The winning line and the settings state must match even on late replies.
    s=one(s,'if(!g.hostReady)return;(async()=>{try{const{setting:', 'if(!g.hostReady)return;let stale=false;(async()=>{try{const{setting:')
    s=one(s,'app_img_shunt:n,lang:o})).unwrap(),null!==(e=i)', 'app_img_shunt:n,lang:o})).unwrap();if(stale)return;null!==(e=i)')
    s=one(s,'catch(t){console.error("setting error",t)', 'catch(t){if(stale)return;console.error("setting error",t)')
    s=one(s,'})()}),[g.hostReady,g.app_img_shunt,g.lang]', '})();return ()=>{stale=true}}),[g.hostReady,g.host,g.app_img_shunt,g.lang]')
    # Preserve existing GET query construction, login headers, decoding and business callbacks.
    start=s.index('fetchGet:async function(e){',s.index('83450:(e,t,n)=>{'))
    end=s.index(',fetchPost:async function(e)',start)
    get=s[start:end]
    options=get.split('S(s,"GET",fetch(s,',1)[1].split('))}catch(l)')[0]
    get=get[:get.index(';let c;try{c=await S')]+''';
      const value=await window.JMNet.get(s,OPTIONS,w,arguments[5]?.signal);
      n(value)
    }catch(err){
      const error=err instanceof Error?err:new Error(String(err));
      if(typeof r==="function")r(error);
      throw error
    }}'''.replace('OPTIONS',options)
    s=s[:start]+get+s[end:]
    # Bound remaining image/POST reads without replaying them, including non-2xx failures.
    s=span(s,',S=(e,t,n)=>{let r;return Promise.race([n,new Promise(', ',k={fetchImage:async function(e)', '')
    s=one(s,'S(i,"GET",fetch(i,{credentials:', 'window.JMNet.once(i,{credentials:')
    s=one(s,'?void 0:t.s):""}}));if(!o.ok)', '?void 0:t.s):""}},"blob",20000);if(!o.ok)')
    if s.count('S(e,"POST",fetch(e,{method:')!=2:raise ValueError("unexpected POST count")
    s=s.replace('S(e,"POST",fetch(e,{method:', 'window.JMNet.once(e,{method:')
    for old,new in [('body:o}));if(!i.ok','body:o});if(!i.ok'),('body:JSON.stringify(t)}));if(!i.ok','body:JSON.stringify(t)});if(!i.ok')]:
        s=one(s,old,new)
    bad=r'const t=A("POST",e);r("".concat(i.status,"\n").concat(t)),h(e,"".concat(i.status,"\n").concat(t))'
    if s.count(bad)!=2:raise ValueError('unexpected POST status handlers')
    s=s.replace(bad,'throw new Error("HTTP "+i.status)')
    # Avoid opening the old diagnostic overlay for timed-out writes.
    s=s.replace('throw t.includes("timeout")&&h(e,t),new Error(t)','throw new Error(t)')
    # Existing detailed speed test: keep its speed/image counters but validate HTTP, cap time and clean timers.
    s=one(s,'const e=performance.now(),t=await fetch(s,{cache:"no-store",credentials:"include",referrerPolicy:"no-referrer",signal:a.signal,headers:l()}),n=performance.now(),r=i?t.clone():null,d=await t.arrayBuffer(),f=performance.now()',
      '''const e=performance.now(),{n,r,d}=await window.JMNet.timed(6500,null,async signal=>{
         const t=await fetch(s,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal,headers:{Tokenparam:o.vU,Token:o.Sh}});
         if(!t.ok)throw Error("speed test HTTP");
         const n=performance.now(),r=t.clone(),d=await t.arrayBuffer();
         return {n,r,d}
      }),f=performance.now()''')
    s=one(s,'let m=null;if(i&&r)try{var c;let t=null;if(await(0,o.BZ)(r,(e=>{t=null===e||void 0===e?void 0:e.data}),s),null!==(c=t)&&void 0!==c&&c.img_host)',
          '''let m=null,received;await(0,o.BZ)(r,e=>{received=e},s);
          if(!window.JMNet.checkSettings(received))throw Error("speed test invalid");
          if(i&&r)try{var c;let t=received.data;if(null!==(c=t)&&void 0!==c&&c.img_host)''')
    # A failed home request previously left the loading overlay mounted permanently.
    s=one(s,'200===e.code&&n((0,i.U)(e))','''if(e.code!==200||!Array.isArray(e.data))throw Error("首页数据无效");n((0,i.U)(e))''')
    s=one(s,'200===e.code&&n((0,i.ao)(e))','''if(e.code!==200||!Array.isArray(e.data)&&!Array.isArray(e.data?.list))throw Error("列表数据无效");n((0,i.ao)(e))''')
    s=one(s,'RESET_MAIN_STATE:()=>a},extraReducers:e=>{}}),{LOAD_MAIN_LIST:',
      '''RESET_MAIN_STATE:()=>a},extraReducers:e=>{
          e.addCase("main/fetch/pending",(v,a)=>{v.jmMainRequest=a.meta.requestId;v.jmMainError=false})
           .addCase("main/fetch/rejected",(v,a)=>{
             if(a.meta.requestId!==v.jmMainRequest)return;
             v.isLoading=false;v.isRefreshing=false;v.isLoadMore=false;v.jmMainError=true;
           })
           .addCase("latest/fetch/pending",(v,a)=>{v.jmLatestRequest=a.meta.requestId;v.jmLatestError=false})
           .addCase("latest/fetch/rejected",(v,a)=>{
             if(a.meta.requestId!==v.jmLatestRequest)return;
             v.isLastLoading=false;v.isLastLoadMore=false;v.isLastLoadMoreLoading=false;v.isRefreshing=false;v.jmLatestError=true;
           })
      }}),{LOAD_MAIN_LIST:''')
    return s

def home(s):
    # Preserve the existing splash placement and next-step logic.
    s=span(s,'const X=e=>{const{config:t,setConfig:s,adFreeStatus:o,onNext:n}=e', ';var H=s(86835),q=s(18808),Z=s(82261)',
           '''const X=e=>{
            const {config:t,adFreeStatus:o,onNext:n}=e;
            return (0,C.jsxs)("div",{className:"w-full h-full bg-[#545454] absolute left-0 top-0 z-50 pb-20 overflow-y-auto",children:[
              (0,C.jsx)("div",{className:"flex justify-center items-center mx-auto mt-24 overflow-hidden",children:
                o?(0,C.jsx)("div",{className:"h-[150px]"}):t.hostReady&&(0,C.jsx)("div",{className:"h-[250px]",children:(0,C.jsx)(D.A,{adKey:"app_route"})})}),
              (0,C.jsx)(window.JMNet.Panel,{R:a,config:t,advance:()=>o?n(2):n()})
            ]})
           }''')
    s=one(s,'2===le&&(0,C.jsx)(X,{config:K','(2===le||6===le&&!K.hostReady)&&(0,C.jsx)(X,{config:K')
    s=one(s,'var e,t;null!==(e=Ke.plans)','var e,t;if(!K.hostReady)return;null!==(e=Ke.plans)')
    s=one(s,'ee((0,m.Wv)({}))}),[]),','ee((0,m.Wv)({}))}),[K.hostReady]),')
    s=one(s,'!(le>=3)||null!==ge','!K.hostReady||!(le>=3)||null!==ge')
    s=one(s,'Ue(!1,!1,1e3,0)}),[ee,null===ge','Ue(!1,!1,0,0)}),[K.hostReady,ee,null===ge')
    s=one(s,'if(le>=3&&ve.type!==Ie)','if(K.hostReady&&le>=3&&ve.type!==Ie)')
    s=one(s,'[ee,le,Ie,ve.type]','[K.hostReady,ee,le,Ie,ve.type]')
    s=one(s,'{mainList:ge,latestList:ue,isLoading:he','{jmMainError:jmMainFailed,jmLatestError:jmLatestFailed,mainList:ge,latestList:ue,isLoading:he')
    s=one(s,'(0===le||he||Oe||xe&&','K.hostReady&&le!==2&&(0===le||he||Oe||xe&&')
    s=one(s,'(0===le&&Re||6===le)&&(0,C.jsxs)(C.Fragment','K.hostReady&&(0===le&&Re||6===le)&&(0,C.jsxs)(C.Fragment')
    s=one(s,'(0,C.jsx)(O.A,{currentPage:"main"}),(0,C.jsxs)(n.u,',
      '''(0,C.jsx)(O.A,{currentPage:"main"}),
      jmMainFailed&&!he&&(0,C.jsxs)("section",{className:"jm-lines",role:"alert",children:[
        (0,C.jsx)("strong",{children:"首页加载失败"}),
        (0,C.jsx)("p",{children:"可重新选择网络线路，再加载首页。"}),
        (0,C.jsx)(window.JMNet.Panel,{R:a,compact:true}),
        (0,C.jsx)("button",{className:"jm-lines-retry",type:"button",onClick:()=>Ue(false,true,0,0),children:"重新加载首页"})
      ]}),(0,C.jsxs)(n.u,''')
    s=one(s,'Pe||"click"!==q?!Pe&&(0,C.jsx)("button",{ref:_e,',
      '''jmLatestFailed&&!xe?(0,C.jsx)("button",{type:"button",className:"w-full p-4 mb-32 text-og",
        onClick:()=>{ee((0,_._r)({isLastLoading:true,isLastLoadMore:"click"!==q&&be>0}));ee((0,c.or)(be))},
        children:"本页未加载，请点击重试"}):Pe||"click"!==q?!Pe&&(0,C.jsx)("button",{ref:_e,''')
    return s

def web(path,data):
    raw=previous(path,data)
    if path=='assets/public/jm-shelf.js':
        return raw+b'\n'+(SRC/'network.js').read_bytes()+b'\n'+(SRC/'routes.js').read_bytes()
    if path=='assets/public/jm-theme.css':return raw+(SRC/'routes.css').read_bytes()
    if path.endswith('/main.e24b45fb.js'):return network_main(raw.decode()).encode()
    if path.endswith('/5169.f3744612.chunk.js'):return home(raw.decode()).encode()
    if path.endswith('/8346.6f22d6d6.chunk.js'):
        s=raw.decode()
        anchor='children:[(0,K.jsxs)("section",{className:"rounded-2xl bg-white p-4 dark:bg-nbk",children:[(0,K.jsxs)("p",{className:"flex items-center gap-1.5 text-sm text-stone-400",children:[(0,K.jsx)(Rt.A'
        s=one(s,anchor,anchor.replace('children:[(0,K.jsxs)("section"', 'children:[(0,K.jsx)(window.JMNet.Panel,{R:i,compact:true}),(0,K.jsxs)("section"'))
        return s.encode()
    return raw
