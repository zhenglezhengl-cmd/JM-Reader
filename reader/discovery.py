"""Narrow edits on the post-Fix3 bundle. Check every JSX source range before replacing it."""
import hashlib,json
from release_version import VERSION
from mono import web as previous
from patch import SRC,one,span

SLOTS=json.loads((SRC/'slots.json').read_text())
def slots(k,s):
    for a,b,digest,replacement,label in SLOTS.get(k,[]):
        if hashlib.sha256(s[a:b].encode()).hexdigest()[:16]!=digest:raise ValueError((k,a,label))
        s=s[:a]+replacement+s[b:]
    return s

def main(s):
    s=one(s,'s=window.JMShelf.cache("adsList")||{},l=window.JMShelf.cache("adsContent")||{}','s={},l={}')
    s=one(s,'const f={hostReady:!1','const jmDaily=(g)=>window.JMPlus.useAuto(o,g,n(83450).Ay,n(71361).G6);const f={hostReady:!1')
    s=span(s,'(0,o.useEffect)((()=>{const{hostReady:e,host:t,setting:n,ads:o,adsContent:a', '(0,o.useEffect)((()=>{if(!g.hostReady)return;let stale=false;', 'jmDaily(g),')
    s=one(s,'      n(value)\n    }catch(err)', '''      if(value?.code===200&&t?.id!=null&&new URL(s).pathname==="/album")window.JMPlus.remember(t.id,value.data);
      n(value)
    }catch(err)''')
    return s

def home(s):
    # Preserve the route selector and the explicit age confirmation. No timed ad stage.
    s=span(s,'const P=e=>{const{bannerList:t,adFreeStatus:s}=e,','d=sessionStorage.getItem("novelSearchQuery")','const P=e=>{const {t:i}=(0,l.Bd)(),')
    s=span(s,'c=(0,a.useMemo)((()=>(0,w.U_)(t,','m=[{icon:(0,C.jsx)(R.A,','')
    # Render only the six shortcuts here. The tools remain in Member and Settings.
    s=span(s,'{icon:(0,C.jsx)("img",{src:"/images/coin.png",alt:"coin",className:"w-6 h-6"})',
        'var W=s(95688)', '''{icon:(0,C.jsx)("svg",{viewBox:"0 0 24 24",width:24,height:24,fill:"currentColor","aria-hidden":true,children:(0,C.jsx)("path",{d:"M12 21 3.8 13C-2 6.7 6.3-.3 12 5.6 17.7-.3 26 6.7 20.2 13Z"})}),label:"纯爱",link:"/?jm=love"}];
      return(0,C.jsx)("nav",{className:"jm-home-shortcuts text-black dark:text-white","aria-label":"首页分类",
        children:(0,C.jsx)("div",{className:"flex justify-around p-2 my-2 shadow-lg m-auto rounded-2xl",
          children:(window.JMReading?.arrange(m)||m).map(e=>(0,C.jsxs)(r.N_,{to:e.link,state:{from:"/"},className:"flex flex-col items-center pt-2",
            children:[e.icon,(0,C.jsx)("span",{children:e.label})]},e.link))})})};''')
    s=one(s,'return(0,C.jsx)("nav",{className:"jm-home-shortcuts','if(window.JMStudio.hideMenu().length===6)return null;return(0,C.jsx)("nav",{className:"jm-home-shortcuts')
    s=one(s,'list:Ge,setting:D','list:window.JMStudio.blocks(Ge),setting:D')
    s=one(s,'className:"h-full dark:bg-bk"','className:"jm-home"')
    s=one(s,'renderText:w.S5,className:"overflow-y-visible"','renderText:w.S5,className:"jm-home-feed overflow-y-visible"')
    s=one(s,'{ref:ke,children:(0,C.jsx)(I.A,{title:"new"','{ref:ke,className:"jm-home-latest",children:(0,C.jsx)(I.A,{title:"new"')
    s=span(s,'(0,C.jsx)("div",{className:"flex justify-center items-center mx-auto mt-24 overflow-hidden",children:', '(0,C.jsx)(window.JMNet.Panel,','null,')
    s=one(s,'advance:()=>o?n(2):n()', 'advance:()=>n(2)')
    s=one(s,'bg-[#545454] absolute left-0 top-0 z-50 pb-20 overflow-y-auto','jm-connecting absolute left-0 top-0 z-50 pb-20 overflow-y-auto')
    s=span(s,'const V=e=>{var t,s,o,n,d,c,m;const{onNext:g,config:u,adsFourCoverOpen:h','var $=s(79196)', '''const Q=({onNext:next,config})=>{
      const {t}=(0,l.Bd)(),[pending,setPending]=(0,a.useState)(false),lock=(0,a.useRef)(false);
      return (0,C.jsxs)("main",{className:"jm-confirm",children:[
        (0,C.jsx)("strong",{children:"JMComic"}),
        (0,C.jsx)("h1",{children:"仅限年满 18 岁的用户访问"}),
        (0,C.jsx)("p",{children:"继续前请确认你已满 18 岁，并符合所在地的法定年龄要求。"}),
        (0,C.jsx)("button",{type:"button",disabled:pending,onClick:()=>{
          if(lock.current)return;
          lock.current=true;setPending(true);
          try{sessionStorage.setItem("state","true")}catch{}
          next(2)
        },children:t("modal.age_confirmation")}),
        (0,C.jsx)("small",{children:"JMComic · "+config.version})
      ]})
    };''')
    s=span(s,'3===le&&(0,C.jsx)(Y,{onNext:Je})','K.hostReady&&le!==2&&','4===le&&(0,C.jsx)(Q,{config:K,onNext:Je}),')
    s=span(s,'{adsPaymentList:Ke}=(0,k.G)((e=>e.member))','[Pe,We]=(0,a.useState)(!1);','Be=false,De=false,')
    s=span(s,'(0,a.useEffect)((()=>{var e,t;if(!K.hostReady)return;null!==(e=Ke.plans)','(0,a.useEffect)((()=>{localStorage.setItem("trackList"','')
    s=one(s,'C=s(44414);const L=e=>{const{t:t,listName:s,list:i,','C=s(44414),jmAPI=()=>({client:s(83450).Ay,path:s(71361).G6});const L=e=>{const{t:t,listName:s,list:i,')
    s=one(s,'{items:fe}=(0,w.g9)(null===(e=ge[0])','jmParams=new URLSearchParams($.search),jmAuthor=jmParams.get("jm")==="author"?(jmParams.get("name")||"").trim().slice(0,120):"",jmLove=!!jmAuthor||jmParams.get("jm")==="love",jmRows=window.JMPlus.useSections(a,ge),{items:fe}=(0,w.g9)(null===(e=jmRows[0])')
    # The network loader uses the original list. Both UI consumers share the filtered rows.
    s=span(s,'const Fe=(null===ge',',Te=window.JMShelf.sessionReady()', '''const jmTrack=Array.isArray(ge)?ge.find(row=>String(row?.id)==="26")?.content:null,
      Fe=Array.isArray(jmTrack)?jmTrack.filter(row=>row?.id!=null).map(row=>row.id):[]''')
    s=span(s,'const Ge=(0,a.useMemo)',';(0,a.useEffect)', '''const Ge=(0,a.useMemo)(()=>{
      const articles=Array.isArray(ve.list)?ve.list.filter(Boolean):[];
      if(!articles.length&&!ve.type)return jmRows;
      const blog={id:"blogs",type:"blogs",title:Z((0,N.Sn)(Ce)),content:articles};
      const pos=jmRows.findIndex(group=>group.type==="library");
      return pos<0?[...jmRows,blog]:[...jmRows.slice(0,pos),blog,...jmRows.slice(pos)];
    },[jmRows,ve.list,ve.type,Ce,Z])''')
    s=one(s,'(0,C.jsx)(r.N_,{to:"/comic/detail?id=".concat(null===(t=i[0])','i?.[0]&&(0,C.jsx)(r.N_,{to:"/comic/detail?id=".concat(null===(t=i[0])')
    s=one(s,'sessionStorage.setItem("fromPage",$.pathname)','sessionStorage.setItem("fromPage",$.pathname+(jmLove?$.search:""))')
    s=span(s,'children:[U&&(null===(T=U.app_home_top)','(null===ge||void 0===ge?void 0:ge.length)>0&&(0,C.jsxs)(C.Fragment,{children:[(0,C.jsx)(L,','children:[(0,C.jsx)(P,{}),')
    s=one(s,'(0,C.jsx)(O.A,{currentPage:"main"}),\n      jmMainFailed','''(0,C.jsx)(O.A,{currentPage:"main"}),
      jmLove?(0,C.jsx)(window.JMPlus.Love,{R:a,Link:r.N_,author:jmAuthor,api:jmAPI(),back:(0,C.jsx)(r.N_,{to:"/",replace:true,onClick:window.JMBack.link,children:"‹ 返回"}),
        render:items=>(0,C.jsx)(I.A,{title:"search",t:Z,listName:"searchList",link:true,list:items,logined:J,setting:D,comicTags:true,comicMark:true,comicCheck:false,editFolder:Se,setEditFolder:Ae,setDialogOpen:re,dialogOpen:ne,showSnackbar:ae,defaultCoverImg:G})},jmAuthor?"author:"+jmAuthor:"love"):null,
      !jmLove&&jmMainFailed''')
    s=one(s,'}),(0,C.jsxs)(n.u,{completeDelay:1e3,refreshing:pe','}),!jmLove&&(0,C.jsxs)(n.u,{completeDelay:1e3,refreshing:pe')
    s=one(s,'(0,C.jsx)(ie,{setting:D,randomItem:fe})','null')
    s=one(s,'to:e.link,className:"animation-click-item flex flex-col items-center relative "', 'to:e.link,onClick:ev=>{if(e.link==="/"&&location.pathname==="/"&&!location.search){ev.preventDefault();window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}},className:"animation-click-item flex flex-col items-center relative "')
    s=one(s,'K.hostReady&&le!==2&&','K.hostReady&&!jmLove&&le!==2&&')
    return s

def extra(k,s):
    if k=='main':return main(s)
    if k=='5169':return home(s)
    if k=='6728':
        s=one(s,'listName:k,logined:y,list:A,title:w','listName:k,logined:y,list:jmInput,title:w')
        s=one(s,'variant:B}=e,R=(0,m.Zp)()', 'variant:B}=e,A=window.JMPlus.useGrid(c,jmInput,!!e.jmShelf),R=(0,m.Zp)()')
        s=one(s,'children:[Array.isArray(A)&&A.length>0&&(null===A','children:[!!jmInput?.length&&!A.length&&(0,_.jsx)("p",{className:"jm-filtered",role:"status",children:"当前结果已被屏蔽，请翻页或调整筛选。"}),Array.isArray(A)&&A.length>0&&(null===A')
    if k=='8346':
        s=one(s,'var n,a,l=s(89379),i=s(9950),o=s(67818),r=s(27375)', 'var n,a,l=s(89379),i=s(9950),o=s(67818),r=s(27375),jmLink=r.N_')
        s=span(s,'Array.isArray(_[3].sponsor)','Array.isArray(_[4].contact)','')
        s=one(s,'!c&&(0,K.jsx)("div",{className:"px-4 pt-4",children:(0,K.jsx)(Y.Zp,','(0,K.jsx)(window.JMPlus.Settings,{R:i,Link:jmLink}),!c&&(0,K.jsx)("div",{className:"px-4 pt-4",children:(0,K.jsx)(Y.Zp,')
        s=span(s,',L=null===g||void 0===g||null===(t=g.link)', ';return(0,K.jsx)(K.Fragment','')
        s=span(s,'Array.isArray(y)&&y.map(((e,t)=>(0,K.jsxs)("li",','Array.isArray(_[2].setting)','')
        s=span(s,';const n=await h((0,wt.pC)({lang:s,ipcountry:s,v:c.ad_cache_version}', '},showSnackbar:u,setConfig:m','')
        s=one(s,'children:["v","2.1.15"]','children:["v","'+VERSION+'"]')
        s=one(s,'children:[(0,K.jsx)("ul",{className:"pt-1 text-base"', 'children:[(0,K.jsx)(window.JMPlus.Settings,{R:i,Link:jmLink,filters:true}),(0,K.jsx)("ul",{className:"pt-1 text-base"')
    if k in ('9827','9630'):
        import re
        s,n=re.subn(r'\(0,\w\.jsx\)\("div",\{className:"fixed bottom-14 left-0 right-0",children:\(0,\w\.jsx\)\(\w\.A,\{adKey:"app_forum_new_theme_bottom"\}\)\}\)', 'null',s)
        assert n==1
    if k=='2914':
        # Virtual slides, scroll progress and slider/volume-key targets must share one index.
        s=span(s,'(0,D.jsx)(p.qr,{virtualIndex:0,children:', 'ne.map(((e,t)=>(0,D.jsx)(p.qr,','')
        s=span(s,',(0,D.jsx)(p.qr,{virtualIndex:ne.length+1', ']})})}),_.series','')
        for old,new in [('virtualIndex:t+1','virtualIndex:t'),('je=ne.length+3','je=ne.length'),('Ae(e.startIndex+2)','Ae(Math.min(ne.length,e.startIndex+1))'),('Math.min(e-2,ne.length-1)','Math.min(e-1,ne.length-1)'),('g.slideTo(a+1)','g.slideTo(a)'),('_e=300,Ce=','_e=2,Ce=')]:
            s=one(s,old,new)
        s=one(s,'const t=Math.max(e,0),n=Math.round((_e-t)/_e*2);Ae(ne.length+1+n)','if(ne.length)Ae(ne.length)')
    if k=='7890':
        s=span(s,',Ce=Z&&(null===Z',';const Te=(e,t)=>','')
        s=span(s,',He=e=>{const t=e.split("?")[1];return t?"/pay?"',';return(0,j.jsxs)(j.Fragment','')
        s=span(s,'!Ce&&Me.length>0&&Me.map','(0,j.jsxs)("div",{className:"flex flex-wrap items-center text-gy','')
    if k=='6193':
        s=one(s,'className:"text-center text-sm",ref:ae,children:[K("novel.advertisement_prompt")," ",">","w<"]','className:"jm-end-marker",ref:ae,children:[]')
    if k=='3239':
        s=one(s,'const J=(null===(e=H.record)','const jmBusy=window.JMPlus.useManual(i,L?.uid,()=>{if(w&&L)C((0,o.Ln)(L.uid))}),J=(null===(e=H.record)')
        s=one(s,'onClick:()=>O&&(async()=>{const e=await C((0,o.di)','disabled:jmBusy,onClick:()=>!jmBusy&&O&&(async()=>{const e=await C((0,o.di)')
        s=one(s,'disabled:!ee,onClick:()=>{ee&&(se?T(!0):E((0,a.A)((0,a.A)({},B),{},{watchAds:!0})))},','disabled:!ee||!se,onClick:()=>{if(ee&&se)T(!0)},')
        s=one(s,'(0,v.jsxs)("div",{className:"grid grid-cols-2 gap-3 mt-2",children:[w?', '(0,v.jsx)(window.JMPlus.Settings,{R:i,Link:c.N_,signOnly:true}),(0,v.jsxs)("div",{className:"grid grid-cols-2 gap-3 mt-2",children:[w?')
    return s

def web(path,data):
    raw=previous(path,data)
    if path=='assets/public/jm-shelf.js':return raw+b'\n' +one((SRC/'features.js').read_text(),'/* INCLUDE LISTS */',(SRC/'lists.js').read_text()).encode()+b'\n'+(SRC/'reliability.js').read_bytes().replace(b'@VERSION@', VERSION.encode())
    if path=='assets/public/jm-theme.css':return raw+b'\n'+(SRC/'features.css').read_bytes()
    if not path.startswith('assets/public/static/js/') or not path.endswith('.js'):return raw
    k=path.split('/')[-1].split('.')[0]
    return reliable(k,extra(k,slots(k,raw.decode()))).encode()

def reliable(k,s):
    if k=='main':
        s=one(s,'jmDaily(g),','jmDaily(g),window.JMPlus.useServices(o,g,m),')
    if k=='5169':
        s=one(s,'i.map((e=>{var s,i,a;return(0,C.jsxs)("div",{className:"bg-white dark:bg-nbk','i.map(((e,jmIndex)=>window.JMPlus.guard(a,String(e.id??jmIndex),()=>{var s,i,a;return(0,C.jsxs)("div",{className:"jm-home-section')
        s=one(s,'},e.id)}))),"mainList"===s','},e.id)},e)))),"mainList"===s')
        s=one(s,'children:e.content.map((s=>{var i;return(0,C.jsxs)(b.qr,{className:"p-2",children:[','children:e.content.map(((s,jmPos)=>{var i;return(0,C.jsxs)(b.qr,{className:"p-2",children:window.JMPlus.guard(jmReact,jmPos,()=>[')
        s=one(s,'children:"blogs"===e.type?s.date:s.author})]},s.id)','children:"blogs"===e.type?s.date:s.author})],s,"card")},s.id)')
        s=one(s,'jmAPI=()=>({client:', 'jmReact=a,jmAPI=()=>({client:')
    if k=='6728':
        s=one(s,'children:e.map(((e,d)=>{var n,c;return(0,_.jsxs)("div",','children:e.map(((e,d)=>window.JMPlus.guard(c,e?.id??d,()=>{var n,c;return(0,_.jsxs)("div",')
        s=one(s,'},e.id)}))},t)))),ce]', '},e.id)},e,"card")))},t)))),ce]')
        s=one(s,'A.map((t=>{var o;const r=E.edit', 'A.map(((t,jmIndex)=>window.JMPlus.guard(c,t?.id??jmIndex,()=>{var o;const r=E.edit')
        s=one(s,'},t.id)}))}),(0,_.jsxs)(d.A,{anchorEl:K.anchor','},t.id)},t,"card")))}),(0,_.jsxs)(d.A,{anchorEl:K.anchor')
    if k=='7890':
        s=span(s,'(null===(h=ee.author)','(null===(x=ee.actors)', '(0,j.jsx)(window.JMPlus.AuthorActions,{R:n,Link:d.N_,book:ee}),')
        s=one(s,'he=(0,M.rc)(),pe=(0,z.j)()', 'jmRelated=window.JMPlus.useGrid(n,ee.related_list,false),he=(0,M.rc)(),pe=(0,z.j)()')
        s=one(s,'(null===(X=ee.related_list)','(null===(X=jmRelated)')
        s=one(s,'(null===(q=ee.related_list)','(null===(q=jmRelated)')
    if k=='2914':
        s=one(s,'const t=String(e[Math.floor(Math.random()*e.length)].key);','const t=window.JMPlus.readerKey(e,sessionStorage.getItem("imageSource"));')
        s=one(s,'if(null!==e&&void 0!==e&&e.length||t.showdone){if(null!==e', 'if(t.imgSource||null!==e&&void 0!==e&&e.length||t.showdone){if(null!==e')
        s=one(s,'l.app_shunts,t.showdone,n]);const $e=', 'l.app_shunts,t.showdone,t.imgSource,n]);const $e=')
        s=one(s,'(0,D.jsx)("img",{ref:d,src:n,alt:String(t)', '(0,D.jsx)("img",{ref:d,src:n,onError:()=>window.JMPlus.report("image",Error("image")),alt:String(t)')
    if k=='9297':
        s=one(s,'ke=e=>{ce("0"===e?', 'ke=e=>{window.JMPlus.manualImage();ce("0"===e?')
    return s

from reader import reader
legacy_web=web
def web(path,data):
    raw=legacy_web(path,data)
    if path=='assets/public/jm-shelf.js':return raw+b'\n'+(SRC/'diagnostics.js').read_bytes().replace(b'@VERSION@', VERSION.encode())+b'\n'+(SRC/'gesture.js').read_bytes()+b'\n'+(SRC/'reading.js').read_bytes()+b'\n'+(SRC/'offline.js').read_bytes()+b'\n'+(SRC/'transfer.js').read_bytes()+b'\n'+(SRC/'studio.js').read_bytes()+b'\n'+(SRC/'watch.js').read_bytes()+b'\n'+(SRC/'curl.js').read_bytes()+b'\n'+(SRC/'continuous.js').read_bytes()+b'\n'+(SRC/'recent.js').read_bytes()
    if path=='assets/public/jm-theme.css':return raw+b'\n'+(SRC/'offline.css').read_bytes()+b'\n'+(SRC/'diagnostics.css').read_bytes()+b'\n'+(SRC/'glass.css').read_bytes()+b'\n'+(SRC/'reading.css').read_bytes()+b'\n'+(SRC/'studio.css').read_bytes()+b'\n'+(SRC/'continuous.css').read_bytes()
    if path.startswith('assets/public/static/js/') and path.endswith('.js'):
        return reader(path.split('/')[-1].split('.')[0],raw.decode()).encode()
    return raw
