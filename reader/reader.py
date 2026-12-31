from patch import one,span
def reader(k,s):
    if k=='main':
        s=one(s,'const jmDaily=(g)=>window.JMPlus.useAuto(o,g,n(83450).Ay,n(71361).G6);','''const jmDaily=(g)=>{
          window.JMPlus.useAuto(o,g,n(83450).Ay,n(71361).G6);
          o.useEffect(()=>{window.JMBooks.bind(g,n(83450).Ay,n(71361).G6,n(63751).wR);window.JMBooks.kick()},[g])
        };''')
        s=one(s,'addListener("backButton",(()=>{"/"!==n.pathname','addListener("backButton",(()=>{if(window.JMBack.perform())return;if("/"===n.pathname&&/^[?]jm=(?:author|love)(?:&|$)/.test(n.search)){window.history.state?.idx>0?t(-1):t("/",{replace:true});return}"/"!==n.pathname')
        s=one(s,'let r;return(async()=>{r=await l.q.addListener("backButton",','let r,disposed=false;return(async()=>{r=await l.q.addListener("backButton",')
        s=one(s,'if(window.JMBack.perform())return;', 'if(disposed||window.JMBack.perform())return;')
        s=one(s,'}))})(),()=>{r&&r.remove()}}),[n,t])','}));if(disposed)r.remove()})(),()=>{disposed=true;r&&r.remove()}}),[n,t])')
        s=one(s,'console.error("[ErrorBoundary]",e,t.componentStack)','window.JMDoctor?.exception("ui",e)')
        s=one(s,'console.error("React Router caught the following error during render",e,t)','window.JMDoctor?.exception("ui",e)')
        s=one(s,'(0,K.jsx)("p",{className:"text-xs",style:{opacity:.4,maxWidth:"100%",wordBreak:"break-word"},children:e.message})','(0,K.jsx)("button",{type:"button",onClick:()=>window.JMDoctor.open(),style:{padding:"12px",textDecoration:"underline"},children:"诊断中心"})')
    if k=='7890':
        s=one(s,'(0,n.useEffect)((()=>{M&&L?', 'window.JMWatch.useTarget(n,_,S,M,L,de);(0,n.useEffect)((()=>{M&&L?')
        s=one(s,'(0,j.jsx)(y,{className:"text-2xl"}),(0,j.jsx)("span",{className:"text-center",onClick:()=>{var e;(null===(e=ee.series)','''(0,j.jsx)(y,{className:"text-2xl"}),(0,j.jsx)("span",{className:"text-center",children:W("detail.download")})],onClick:()=>window.JMBooks.picker(ee,K,()=>{var e;(null===(e=ee.series)''')
        s=one(s,'xe("/comic/detail/download?id=".concat(K))},children:W("detail.download")})]})','xe("/comic/detail/download?id=".concat(K))})})')
    if k=='2914':
        s=one(s,'(0,D.jsx)(o.A,{sx:{fontSize:26,stroke:"white",strokeWidth:1},onClick:()=>me(!0)})','''(0,D.jsx)("button",{type:"button",className:"jb-plus",disabled:!ne.length,onClick:()=>window.JMBooks.online(X,re,ae,$),children:"增强阅读"}),(0,D.jsx)(o.A,{sx:{fontSize:26,stroke:"white",strokeWidth:1},onClick:()=>me(!0)})''')
        s=one(s,'}(ne,Re,12,Oe)','}(ne,Re,window.JMBooks.preloads()*2,Oe)')
        s=one(s,'const i=Math.max(0,t.startIndex-n),r=Math.min(e.length-1,t.endIndex+n);','if(!n)return;const i=Math.max(0,t.startIndex-1),r=Math.min(e.length-1,t.endIndex+n);')
        s=one(s,'function t(t){const n=Date.now();if(n-e<150)return','function t(t){if(window.JMBooks.occupied())return;const n=Date.now();if(n-e<150)return')
        s=one(s,'onError:()=>window.JMPlus.report("image",Error("image")),alt:String(t)','onError:event=>window.JMBooks.retry(event.currentTarget,n),alt:String(t)')
        s=one(s,'(u),e())return;if(!r&&!h)','(u),e())return;if(!u.naturalWidth){u.onload=()=>{if(!e())y(e).catch(()=>{})};return}if(!r&&!h)')
        s=one(s,'return(0,D.jsx)(te,{page:t.page,image:t.image','return(0,D.jsx)(te,{index:e,page:t.page,image:t.image')
        s=one(s,'children:(0,D.jsx)(te,{page:e.page,image:e.image','children:(0,D.jsx)(te,{index:t,page:e.page,image:e.image')
        # A new image in the same vertical slot must not inherit the old canvas or ready flag.
        s=one(s,'onRenderStateChange:Ue},t.page)','onRenderStateChange:Ue},t.image)')
        # The virtual item exists before the image (or reconstructed canvas) can be read.
        s=one(s,'const b="".concat(1/(null!==h','(0,u.useEffect)((()=>{if(p&&o)window.JMBooks.pageReady(s,e.index)}),[p,o,s,e.index]);const b="".concat(1/(null!==h')
        s=one(s,'className:"w-full relative mt-[-2px]",style:{paddingTop:b','"data-jm-index":e.index,"data-jm-chapter":s,"data-jm-ready":p&&o?"1":"0",className:"w-full relative mt-[-2px]",style:{paddingTop:b')
        s=one(s,'const et=(0,u.useCallback)', 'window.JMBooks.usePosition(u,re,ae,$,ne,E,Ce,Ne,ke,Ae),0;const et=(0,u.useCallback)')
        s=one(s,'window.JMBooks.usePosition(u,re,ae,$,ne,E,Ce,Ne,ke,Ae),0;', '''const jmUI=window.JMBooks.useUnified(u,X,re,ae,$,ne,e,$e);
        window.JMBooks.usePosition(u,re,ae,$,jmUI.active?[]:ne,E,Ce,Ne,ke,Ae,X);''')
        s=one(s,'return(0,D.jsxs)(D.Fragment,{children:[(ee||Ke)', 'if(jmUI.active)return null;return(0,D.jsxs)(D.Fragment,{children:[(ee||Ke)')
        s=one(s,'onClick:()=>window.JMBooks.online(X,re,ae,$),children:"增强阅读"','onClick:jmUI.open,children:"统一阅读"')
        s=span(s,'if(!n)return;const i=Math.max(0,t.startIndex-1)', '}),[t,e,n,s])}(ne,Re,window.JMBooks.preloads()*2,Oe)', 'return window.JMBooks.warm(e,t,n)')
        s=one(s,'increaseViewportBy:{top:1200,bottom:1200}','increaseViewportBy:{top:180,bottom:420}')
        s=one(s,'ref:d,src:n,onError:event=>window.JMBooks.retry','ref:d,src:n,decoding:"async",fetchPriority:o?"high":"low",onError:event=>window.JMBooks.retry')
        s=one(s,'if(0===ne.length)return;if(e<=1)','if(0===ne.length)return;window.JMBooks.positionInput();if(e<=1)')
    return s
