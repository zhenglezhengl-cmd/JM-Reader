"""Static checks against packed resources. No emulator or screenshots required."""
import json,re
def lum(h):
    a=int(h,16)/255
    return a/12.92 if a<=.04045 else ((a+.055)/1.055)**2.4
def luminosity(h):
    return sum(w*lum(h[i:i+2]) for i,w in [(0,.2126),(2,.7152),(4,.0722)])
def check_ui(old,z,label):
    def read(path):
        return z.read('assets/public/'+path).decode()
    manifest=json.loads(read('manifest.json'))
    assert manifest['name']==manifest['short_name']==json.loads(z.read('assets/capacitor.config.json'))['appName']==label
    assert label==('JMComic 预览' if json.loads(z.read('assets/capacitor.config.json'))['appId']=='app.local.jmreader.trial' else 'JMComic')
    assert '<title>'+label+'</title>' in read('index.html')
    print('PASS Capacitor 名称、网页标题与清单名称一致')
    headers=[z.read(p) for p in z.namelist() if p.endswith('.js') and b'jm-shelf-shortcut' in z.read(p)]
    assert len(headers)==5 and all('JMComic 首页'.encode() in h and b'jm-wordmark' in h for h in headers)
    print('PASS 五个导航模块的文字标志与无障碍标签')
    theme=read('jm-theme.css')
    assert 'lang="zh-CN"' in read('index.html')
    offline=read('offline.html')
    assert all(k in offline for k in ('lang="zh-CN"','重新加载','location.reload()','prefers-color-scheme:dark','prefers-reduced-transparency'))
    assert '重新加载' in read('service-worker.js')
    print('PASS 离线入口和缓存不可用时的回退均可重试，默认简体中文')
    assert all(k in theme for k in ('.ji-dock','.ji-panel','.ji-field','[data-jm-motion=full]','[data-jm-motion=reduce]','prefers-reduced-motion:no-preference','prefers-contrast:more'))
    print('PASS 玻璃工具栏、搜索框、减少动效及高对比度规则存在')
    assert theme.count('{')==theme.count('}') and 'grayscale(' not in theme
    assert all(rule in theme for rule in ("backdrop-filter:","-webkit-backdrop-filter:","prefers-reduced-transparency","jm-content-prefs"))
    assert all(z.read(n)==old.read(n) for n in z.namelist() if n.endswith(('.png','.webp','.jpg','.jpeg','.gif','.avif')))
    print('PASS 玻璃主题未更改图片资源或对内容做灰度处理')
    for name,root in [('浅色',':root{'),('深色',':root.dark,.dark{')]:
        # A later :root block may declare only timing tokens.
        rules=';'.join(part.split('}',1)[0] for part in theme.split(root)[1:])
        colors=dict(re.findall(r'--jm-(\w+):#([a-f0-9]+)',rules))
        ratios=[]
        for text in ['ink','sub']:
            for bg in ['paper','panel','wash']:
                a,b=sorted((luminosity(colors[text]),luminosity(colors[bg])))
                ratios.append((b+.05)/(a+.05))
        assert min(ratios)>=4.5
        print('PASS',name,'正文及辅助文字与基础背景的最低对比度',round(min(ratios),2))
    assert '.jm-filters{flex-wrap:wrap' in theme and '.jm-batch>div{flex-wrap:wrap' in theme
    assert '.jm-modes button,.jm-order select{height:44px}' in theme and '@media(max-width:315px)' in theme
    print('PASS 小屏换行、排序和筛选触控高度规则存在')
