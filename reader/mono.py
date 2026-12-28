"""Monochrome chrome for the pinned release. Media and native resources stay intact."""
from network_patch import web as previous,one,SRC
import re

def theme(css):
    css=css.replace('JM 阅藏','JMComic')
    # Reuse the original responsive layout. Update only the UI palette, never filter media.
    css=css[css.index('#root .jm-reading'):]
    css=re.sub(r'^#root \.text-black > [^\n]+a:nth-child\([2-5]\) > svg .*$', '',css,flags=re.M)
    css=re.sub(r'\.jm-hero:before,\.jm-hero:after\{[^}]*\}\s*\.jm-hero:after\{[^}]*\}', '',css)
    css=re.sub(r'\.jm-books\{[^}]*\}', '',css)
    css=re.sub(r'background:radial-gradient\(ellipse at 85%[^;]+;', 'background:#101010;',css)
    for code in ['#ed9146','#e8903c','#e89040','#e49952','#ba4839','#ff9980']:
        css=css.replace(code,'var(--jm-ink)')
    for a,b in {'#213934':'#101010','#223630':'#101010','#203a36':'#101010','#31564b':'#101010',
                '#ffbf70':'#fff','#ffc474':'#fff','#ffc07d':'#fff','#ffcf97':'#fff',
                '#ffdaac':'#fff','#853c15':'#111','#392612':'#111','#263b33':'#111'}.items():
        css=css.replace(a,b)
    def neutral(m):
        rgb=m[1]
        y=round(sum(int(rgb[j:j+2],16)*w for j,w in [(0,.21),(2,.72),(4,.07)]))
        return '#'+('%02x'%y)*3+m[2]
    css=re.sub(r'#([0-9a-fA-F]{6})([0-9a-fA-F]{2}|)\b',neutral,css)
    css=re.sub(r'rgba\(\d+,\d+,\d+,','rgba(12,12,12,',css)
    return css+'\n'+(SRC/'mono.css').read_text()

def web(path,data):
    raw=previous(path,data)
    if path=='assets/public/jm-theme.css':
        return theme(raw.decode()).encode()
    if path=='assets/public/static/css/main.8297eba6.css':
        s=raw.decode()
        # Keep the selectors intact, including classes whose names contain escaped hex values.
        def palette(m):
            name=m[1]
            val='var(--jm-ink)' if name.startswith('border') or name=='color' else '#161616'
            return name+':'+val+'!important'
        s,n=re.subn(r'([a-z-]+):(?:#ff7[b9]00|rgb\(255 12[13] 0/var\(--tw-[a-z-]+,1\)\))!important',palette,s)
        assert n>=20
        return s.encode()
    if path.endswith('/5169.f3744612.chunk.js'):
        raw=one(raw.decode(),'Te=sessionStorage.getItem("state"),Re=Te?JSON.parse(Te):null','Te=window.JMShelf.sessionReady(),Re=Te||null').encode()
    if path.startswith('assets/public/static/js/') and b'jm-shelf-shortcut' in raw:
        raw=one(raw.decode(),'"img",{src:"/images/new_logo.webp",alt:"logo",width:"100px",height:"20px",className:"animation-click-item"}',
                 '"span",{className:"jm-wordmark","aria-label":"JMComic 首页",children:"JMComic"}').encode()
    return raw
