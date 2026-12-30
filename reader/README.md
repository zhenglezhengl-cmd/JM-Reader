# JMComic 2.2.2 正式版

从仓库的 2.2.1 维护补丁 提取构建脚本、源码及测试。沿用 [上游许可](UPSTREAM-LICENSE.txt) 和[原作者署名](../README.md#原作者与来源)。仅限成年人使用。

## 阅读与下载

| 离线书架 | 选择章节 |
| --- | --- |
| <img src="./docs/shelf.png" alt="书架中的继续阅读、搜索和下载状态筛选" width="300"> | <img src="./docs/chapters.png" alt="已下载的两话不会重复勾选" width="300"> |

截图使用虚构书目和合成图片。

- **继续阅读**　从离线书架顶部打开上次读过的已下载章节。增强阅读和离线阅读会等图片显示成功再更新进度。加载失败或双页只加载了一半时，保留上一次有效位置。
- **查找下载**　可搜索书名、章节、作品或章节编号，也可以按「可阅读」「未完成」筛选。空格分隔的关键词需要同时匹配。筛选后的批量暂停和继续只作用于匹配项。阅读、管理缓存或取消删除后返回，保留筛选条件。关闭书架或切换账号后清空。
- **补下新章节**　选择章节时显示已有任务的状态。「全选」只选未添加的章节。暂时中断的任务可以从「查看离线书架」继续。
- **返回收藏**　从作品详情返回原来的漫画或小说收藏页，保留搜索词、阅读状态筛选和标题排序。搜索条件只在本次运行的内存中保留，按账号、类别和浏览历史条目区分，最多保存 12 组。

最近章节按账号保存在本机。删除该章节时也会清除续读入口。未改变下载数据库结构、原生代码或 Android 权限。

## 构建与验证

在本目录运行，使用 Python 3.12 和 Node.js 22 或更高版本。构建仍需最初的基准 APK。请在包含完整提交历史的 Git 仓库中，从固定提交提取到临时目录。构建脚本会核对基准 APK 的 SHA-256。

```sh
base="$(mktemp -d)/JM-Reader-2.1.15.apk"
git show 6eb723472df480a6c4d5796933cb2120e543f7f3:v2.1.15/JM-Reader-2.1.15.apk > "$base"
python3 build.py "$base" preview.apk --preview
python3 tests/check.py "$base" preview.apk
```

`--preview` 使用独立包名 `app.local.jmreader.trial` 和桌面名称「JMComic 预览」。安装前需签名。可与正式版共存，登录、下载和阅读进度分开保存。请保留正式版及其数据。省略该参数会生成正式包名 `app.local.jmreader.books` 的未签名构建，桌面显示「JMComic 2.2」。从此版本起使用新证书，不能覆盖 2.2.1 及更早版。升级时请保留旧应用，本机数据不会自动迁移。版本号为 20202。

Chromium 回归使用安装包内的脚本、模拟数据和浏览器的 IndexedDB。运行前安装 playwright-core 1.54.2，并指定本机 Chromium 可执行文件。

```sh
npm install --ignore-scripts --no-save --no-package-lock playwright-core@1.54.2
work=$(mktemp -d)
python3 -m zipfile -e preview.apk "$work"
CHROME="$(command -v google-chrome)" node tests/browser.cjs "$work/assets/public"
```

本次正式包通过 238 项离线检查、19 组 Chromium 测试和签名、对齐校验。另用模拟更新清单验证 2.2.1 的自动和手动检查更新。尚未在 Android 真机上验证安装、登录、真实网络和后台恢复。
