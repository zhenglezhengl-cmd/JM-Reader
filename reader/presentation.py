"""Build-time interface strings and classes for the pinned web bundle."""
from patch import SRC, one, span
import json

# Exact static UI labels only. Leave keys, request values, translated catalogs
# and runtime strings (titles, comments, tags and search terms) untouched.
LABELS={
    "小說":"小说", "搜尋結果":"搜索结果", "最多點閱":"浏览最多", "最多章節":"章节最多",
    "最多愛心":"点赞最多", "時間 今天":"今天", "時間 這週":"本周", "時間 本月":"本月",
    "連載中":"连载中", "完結":"完结", "創作者":"创作者",
    "極小":"极小", "現有":"现有", "可使用音量鍵＋翻頁":"可使用音量键翻页",
    "已經簽到過了":"今天已签到", "補簽成功":"补签成功", "數據包更新":"资源更新",
    "目前最新版本為v":"当前最新版本为 v", "本次更新內容":"本次更新内容",
    "無法更新？請點選下方 apk 載點":"更新失败时可点击下方 APK 下载链接",
    "更新資料遺失，正在自動重新下載…":"更新文件丢失，正在重新下载…",
    "下載點1":"下载链接 1", "下載點2":"下载链接 2", "已儲存":"已保存", "網路測速":"网络测速",
    "測速中...":"测速中…","資料獲取失敗":"获取数据失败", "獲取資料失敗":"获取数据失败",
    "請求失敗":"请求失败","數據獲取失敗":"获取数据失败", "獲取分類失敗":"获取分类失败",
    "分類載入失敗":"分类加载失败", "載入資料失敗":"数据加载失败", "資料格式錯誤":"数据格式错误",
    "更新失敗":"更新失败","錯誤":"错误","發生錯誤":"发生错误",
    "即將跳轉回首頁":"即将返回首页","無法獲取":"无法获取", "嘗試重新獲取":"重试",
    "用戶名":"用户名","暱稱":"昵称","帳戶信息":"账号信息","密碼":"密码","重新輸入密碼":"重新输入密码",
    "個人信息":"个人信息","關於我":"关于我","國家":"国家","職業":"职业","學校":"学校",
    "狀態":"状态","關係":"关系","網站":"网站","興趣":"兴趣","單身":"单身","非單身":"非单身",
    "建立時間":"创建时间","隨機信息":"随机信息","訂單編號":"订单编号","金額":"金额","購買":"购买",
    "最喜歡":"最喜欢","最討厭":"最讨厌","開放":"开放",
    "確定花費『":"确定花费「","』JCoin 購買『":"」JCoin 购买「","』嗎？":"」吗？",
    "分享这篇漫畫！":"分享这篇漫画！","(現有 ":"(现有 ","個人":"个人","我的Erogenic區":"我的敏感区",
    "最喜歡的理想性伴侶":"理想伴侣","收藏性類別":"收藏类别","這裡的":"这里的",
}

# Opt in by pinned component class rather than restyling every light or dark
# background. Keep the reader, media, payments and author posts independent.
SURFACES={
 "3419":{"sticky top-0 z-50 bg-white dark:bg-bk":"ji-dock","w-full top-safe bg-defaultBg flex items-center p-3 my-2  dark:bg-nbk":"ji-panel"},
 "6887":{"h-full dark:bg-bbk pb-40":"ji-page","relative w-[95%] bg-white rounded p-2 my-1.5 dark:bg-bbk":"ji-panel",
         "flex justify-between items-center bg-defaultBg py-1 px-2 mt-4 dark:bg-bbk":"ji-strip",
         "h-10 bg-white rounded-md flex items-center border-2 m-2 px-2 dark:bg-nbk":"ji-field"},
 "7890":{"p-3 w-full dark:text-tgy  dark:bg-bk":"ji-clear","bg-white p-3 mt-4 dark:bg-nbk dark:text-tgy":"ji-panel",
         "h-full dark:text-tgy dark:bg-bk":"ji-page","grid grid-cols-3 sticky bg-defaultBg overflow-hidden dark:bg-bk z-30":"ji-dock"},
 "5988":{"h-full text-gy pb-40 dark:text-tgy dark:bg-bbk pb-40":"ji-page","bg-white text-base p-5 mx-4 dark:bg-bbk":"ji-panel"},
 "9827":{"sticky top-safe left-0 right-0 bg-defaultBg z-50 dark:bg-nbk":"ji-dock","bg-white mt-2 dark:bg-nbk":"ji-panel",
         "bg-white mt-2 p-2 dark:bg-nbk":"ji-panel","bg-white mt-4 p-2 dark:bg-nbk":"ji-panel"},
 "9630":{"h-full dark:bg-bk":"ji-page","bg-white flex justify-center text-bbk mx-3 py-4 dark:text-tgy dark:bg-bbk":"ji-panel"},
 "7299":{"bg-white relative my-2 mx-1 dark:bg-nbk":"ji-panel","h-full dark:bg-bk":"ji-page"},
 "1488":{"h-full dark:bg-bk":"ji-page","bg-white m-4 p-2 rounded dark:bg-nbk":"ji-panel",
         "sticky top-safe left-0 right-0 bg-defaultBg z-50 dark:bg-nbk":"ji-dock"},
 "1821":{"h-full dark:bg-bk":"ji-page","bg-defaultBg py-1 dark:bg-nbk":"ji-strip"},
 "3888":{"min-h-screen dark:bg-bk pb-10":"ji-page","bg-white text-bbk dark:bg-bbk dark:text-tgy m-3 p-4":"ji-panel"},
}
def translated(s):
    for old,new in LABELS.items():
        for token in set([json.dumps(old,ensure_ascii=False),json.dumps(old)]):
            if token in s:s=s.replace(token,json.dumps(new,ensure_ascii=False))
    return s

def error_labels(s):
    # Preserve the external support channel name and dynamic diagnostic values.
    for old,new in [
        ("發生錯誤","发生错误"),("請回報管理員","请反馈给管理员"),("現在時間","当前时间"),
        ("目前版本為","当前版本为"),("最新版本為","最新版本为"),
        ("若仍有問題請截圖到官方Discord群","如果问题仍然存在，请截图反馈到官方 Discord 群"),
        ("即將跳轉回首頁","即将返回首页")]:
        s=s.replace(json.dumps(old)[1:-1],new).replace(old,new)
    return s

def apply_ui(path,raw):
    if not path.startswith("assets/public/"):return raw
    name=path[len("assets/public/"):]
    if name=="jm-shelf.js":return raw+b"\n"+(SRC/"interface.js").read_bytes()
    if name=="jm-theme.css":return raw+b"\n"+(SRC/"interface.css").read_bytes()
    if name=="index.html":
        s=one(raw.decode(),'<html lang="TW">','<html lang="zh-CN">')
        return s.replace('Web site created using create-react-app','JMComic 漫画阅读器').replace('You need to enable JavaScript to run this app.','请启用 JavaScript 后重新打开应用。').encode()
    if name=="offline.html":return (SRC/"offline-page.html").read_bytes()
    if name=="service-worker.js":
        from release_version import VERSION
        s=raw.decode().replace('/offline.html?v=2.1.15','/offline.html?v='+VERSION)
        return span(s,"  return new Response(\n    '<!DOCTYPE html>",'    { status: 200,',
          '  return new Response(\n    '+json.dumps((SRC/"offline-page.html").read_text(),ensure_ascii=False)+',\n').encode()
    if not name.startswith("static/js/") or not name.endswith(".js"):return raw
    k=name.split('/')[-1].split('.')[0]
    s=raw.decode()
    if k=="main":
        i=s.index('const z={"zh-TW":{')
        j=s.index(';v.Ay.use(D)',i)
        s=error_labels(translated(s[:i]))+s[i:j]+translated(s[j:])
        s=one(s,'langCode:"0",lang:"TW"','langCode:window.JMInterface.language(),lang:window.JMInterface.language()==="1"?"CN":"TW"')
        s=one(s,'v=localStorage.getItem("langCode")','v=window.JMInterface.language()')
        s=one(s,'v?m((e=>(0,r.A)((0,r.A)({},e),{},{langCode:v,lang:"1"===v?"CN":"TW"}))):localStorage.setItem("langCode","0")',
              'm((e=>(0,r.A)((0,r.A)({},e),{},{langCode:v,lang:"1"===v?"CN":"TW"})))')
        s=one(s,'resources:z,lng:"zh-TW",fallbackLng:"zh-TW"','resources:window.JMInterface.catalog(z),lng:window.JMInterface.language()==="1"?"zh-CN":"zh-TW",fallbackLng:"zh-CN"')
        s=s.replace('localStorage.getItem("lang")||"TW"','localStorage.getItem("lang")||"CN"')
    else:s=translated(s)
    if k in ("5255","6293","913"):s=error_labels(s)
    if k=="3045":
        # Search filters can come from either language. Keep both wire values valid.
        s=one(s,json.dumps("小電影")+'===ke.selected?', '["小電影","小电影"].includes(ke.selected)?')
    if k=="8346":
        s=one(s,'o.changeLanguage(k),localStorage.setItem("langCode",t),localStorage.setItem("lang",s)','window.JMInterface.select(t),o.changeLanguage(k)')
        s=one(s,'"1"===localStorage.getItem("langCode")?"zh-CN":"zh-TW"','"1"===window.JMInterface.language()?"zh-CN":"zh-TW"')
    for classes,extra in SURFACES.get(k,{}).items():
        s=one(s,'className:"'+classes+'"','className:"'+classes+' '+extra+'"')
    return s.encode()
