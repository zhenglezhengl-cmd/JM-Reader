<p align="center"><img src="./docs/images/jmcomic.png" width="100%" alt="JMComic · Android"></p>

<p align="center">简体中文　·　<a href="./README.zh-Hant.md">繁體中文</a>　·　<a href="./README.en.md">English</a></p>

<h1 align="center">JMComic · Android</h1>

<p align="center">关注喜欢的作者，隐藏不想看的作品。<br>基于 JMComic3 的非官方安卓漫画阅读器，原名 JM 阅藏。仅限成年人使用。</p>

JMComic 9 沿用版本 1 至 8 的包名与签名，直接覆盖安装即可。请勿先卸载或清除数据。

<p align="center">
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9.apk"><img src="./docs/images/download-0.svg" width="288" alt="下载 Android APK · 9"></a>
</p>

<p align="center"><a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9.apk"><b>APK · 5.44 MiB</b></a>　·　<a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9.zip">备用 ZIP</a>　·　<a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v9">9 正式版</a>　·　<a href="./v9/SHA256SUMS.txt">校验值</a></p>

<p align="center">
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/latest"><img src="https://img.shields.io/github/v/release/zhenglezhengl-cmd/JM-Reader?style=flat&amp;label=Release&amp;labelColor=363636&amp;color=131313" alt="Release"></a>
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases"><img src="https://img.shields.io/github/downloads/zhenglezhengl-cmd/JM-Reader/total?style=flat&amp;label=Assets&amp;labelColor=363636&amp;color=131313" alt="Assets"></a>
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/stargazers"><img src="https://img.shields.io/github/stars/zhenglezhengl-cmd/JM-Reader?style=flat&amp;label=Stars&amp;labelColor=363636&amp;color=131313" alt="Stars"></a>
</p>

## 版本 9 · 简体中文与界面优化

- 首次打开版本 9 时，界面默认使用简体中文。旧版保存的默认值和手动选择无法区分，偏好繁体的用户请在设置里切回一次。之后会记住选择。书名、作者、评论和搜索词保留原文。部分自定义工具和离线提示仍为简体。
- 搜索框、详情卡片、工具栏和阅读设置使用统一的玻璃样式。模糊效果集中在工具栏等小面积控件上，漫画图片保持原样。
- 在「设置 → 阅读与外观 → 界面动效」选择「跟随系统」或「减少动效」。减少动效时会关闭新增的过渡动画、仿真翻页效果和返回页首的平滑滚动。
- 离线提示页适配浅色与深色模式。网络恢复后点「重新加载」即可重试。

## 连续滚动与最近阅读

- 打开漫画，点「阅读设置 → 翻页方式 → 连续滚动」，在线和离线均可上下连读。滑到本话末尾后可以再次上滑，或点「下一话」。原有翻页方式保留。
- 优先显示屏幕内的图片。在线请求得到的当前页可复用校验时已解码的图片。跳页时取消过期请求、释放旧画布，尽量保持当前阅读位置。
- 打开「个人中心 → 最近阅读」，按天浏览最近读过的漫画，或按书名、章节和编号搜索。点击记录可续读，已下载的章节优先从本机打开。
- 列表保留最近 80 部漫画，每部显示最后读到的章节。账号与访客分开保存，仅留在本机。可以暂停记录、移除单部或清空列表，页码和下载仍保留。

## 收藏更新与统一阅读

登录后可在「个人中心 → 收藏更新」开启应用内提醒。每部作品首次检查只记录目录。后续检查会列出新增未读章节，可逐话打开或按作品标为已读。只在前台联网时自动检查，阅读中或省流量时暂停。关闭应用后没有系统推送。

在线和离线默认共用一套翻页、缩放、亮度和目录控件。可在「阅读设置 → 翻页方式」选仿真翻页，或切回经典连续滚动。跳页时取消过期图片请求并释放旧画布。在线图片失败时，可自动尝试备用图片线路，手动选线优先。

个人中心按用途分组。设置里可以隐藏首页快捷分类、调整推荐栏目的位置和显示状态，选择自定义颜色或降低玻璃透明度。

## 应用锁、备份和弱网恢复

在「个人中心 → 设置」打开应用锁，切回前台时使用系统锁屏验证。开启后限制截图。

在「备份与恢复」导出本机偏好、关注与屏蔽名单、当前身份的置顶及漫画页码。明文文件含账号编号，请妥善保管。导入时可先预览，已有进度优先保留本机记录。下载图片和登录凭据不随备份迁移。

切换网络或账号时丢弃旧结果。自动预加载会根据网络状况减少请求，拖动阅读页时取消待执行的轻点。

## 首页与阅读体验

首页不再浮着遮挡封面的按钮，点底部首页回顶。在个人中心的设置里可调整分类顺序和主题色。统一阅读与离线阅读新增缩放、滑动翻页、亮度和夜间模式。长按可查看原图并保存有权保存的图片。

离线书架显示每话读到的页码，可按「有进度」「未读」筛选。统一阅读优先使用匹配的下载，断网后重连会自动重试当前页。清空临时缓存也会清理丢失索引的临时图片。

异常下载记录不再影响其他章节。跨页面同步筛选，批量操作前复查可见作品。签到前复核本机记录，阅读器换图后重新计算重试次数。

六个分类下方直接显示书目，分类卡片背后的灰黑色块已移除。请从个人中心打开离线书架、下载管理、关注作者和黑名单。

导航栏、离线书架和阅读工具栏支持浅色与深色玻璃效果。NTR 和 AI 开关已移到「个人中心 → 设置 → 内容筛选」。

## 继续阅读与离线书架

统一阅读和离线阅读遇到加载失败时，保留上次读到的页码和页内位置。打开离线书架，点「继续阅读」即可回到最近读过的已下载章节。

按书名、章节、编号或下载状态筛选后，批量暂停和继续只影响筛选结果。下载页的「全选」会跳过已有任务。从详情返回收藏时，会保留当前页面的搜索、筛选和标题排序。

[查看构建与验证说明](./reader/README.md)

## 手机诊断中心

在个人中心或启动选线页打开「诊断中心」，点「开始记录」，返回应用复现问题，再点「停止记录」。可预览、复制或导出 TXT 到手机文档目录。应用重开后可查看最近记录。每次最多 15 分钟，保留最近 80 条，24 小时后过期。诊断报告不会自动上传。

## 从右边缘左滑返回

在纯爱榜里展开「关注作者」，点进某位作者，再从屏幕右边缘向左滑，就能回到刚才的榜单页和关注列表。再次左滑可收起列表。黑名单、网络诊断、收藏批量管理和离线书架也支持逐层返回。

断网时下载保留进度，应用保持运行并恢复联网后自动继续。手动暂停的任务不会自动恢复。

## 下载漫画，断网也能读

在漫画详情点 **下载 → 勾选章节 → 下载所选**。到个人中心打开 **离线书架**，查看进度、暂停、续传、修复缺页或阅读已完成的章节。断网启动时可在选线页进入书架。

下载时请保持应用在前台，关闭后可按页续传。仅下载有权离线阅读的内容。下载保存在应用内，按账号区分。卸载或清除数据会丢失本机下载。

**统一阅读** 默认开启，可自动续读、按网络情况预加载、切换图片线路、沉浸阅读或横屏双页。临时缓存默认上限 128 MB，7 天未使用自动清理。清理缓存不会移除手动下载。

## 让书架更合心意

在作品详情点 **＋ 关注**，下次从关注名单点作者名，就能查看最新作品。想暂时隐藏未完结的作品，可以在 **黑名单 → 标题关键词** 添加「未完结」。移除规则即可恢复显示，原收藏会保留。

[![浅色关注名单与深色黑名单界面示意](./docs/images/preferences.png)](./docs/images/preferences.png)

*2.1.18 界面示意，使用虚构数据。关注和黑名单保存在本机。*

| 想做什么 | 到哪里操作 |
| --- | --- |
| 整理收藏 | 点首页书签，在列表与网格之间切换，按作者或标题搜索已加载的作品，常看的可以置顶。 |
| 筛选内容 | 在「个人中心 → 设置 → 内容筛选」分别屏蔽 NTR、AI。黑名单也支持按作者、标签、作品编号精确匹配。信息不全时可能漏筛。 |
| 看纯爱排行 | 点首页「纯爱」，按爱心数从高到低浏览。 |
| 自动签到 | 登录后在个人中心开启，打开应用或回到前台时触发。 |
| 减少干扰 | 玻璃界面已移除首页广告栏、赞助入口和阅读器广告页，保留年龄确认。 |

## 安装与更新

- **首次安装**　下载上方 APK，或解压备用 ZIP 后打开其中的 APK。请核对版本和 [SHA-256](./v9/SHA256SUMS.txt)。
- **从旧版或预览版安装**　从版本 1 起使用新包名和新签名，可与旧版共存。请勿卸载旧版或清除数据。下载、阅读进度、关注、黑名单和偏好保留在旧版内。
- **后续版本**　在个人中心点「检查更新」，或查看 [最新正式版](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/latest)。上方 Assets 统计所有版本的附件下载次数，包含 ZIP 和补丁。

## 加载慢时怎么选线路

在个人中心点 **直连优选**，等候复测完成，再点 **图片优选**。想测试不使用加速器的效果，请先关闭加速器。应用只测试现有线路，未新增大陆服务器。没有可用候选时会保留原线路。

版本 9 已通过 362 项离线检查和 Chromium 模拟测试，尚未完成 Android 真机和中国大陆运营商网络实测。[更新说明](./v9/README.md) · [维护补丁与测试记录](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9-patch.zip) · [发布约定](./.github/RELEASING.md)

## 参与反馈

如果它让你更容易找到想读的作品，欢迎点 **Star**。遇到问题请在 [Issues](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) 附上应用版本、Android 版本、网络类型和复现步骤。请先遮住账号、头像和阅读记录。

<details>
<summary>历史版本与旧版截图</summary>

JMComic 2.2.0 · 右侧手势返回与稳定性优化。

JMComic 2.1.19 · 漫画下载与离线阅读。

JMComic 2.1.18 · 更新检查、图片测速与直连优选。

JMComic 2.1.17 · 关注作者与自定义黑名单。

JMComic 2.1.16 · 启用固定签名、更新检查、网络诊断与图片优选，修复纯爱榜。

JMComic 2.1.15 Fix5 · 已知纯爱栏目加载异常，请使用 2.1.16。

JMComic 2.1.15 Fix4 · 已知首页加载问题，请使用 Fix5。

JMComic 2.1.15 Fix3 · 黑白主题、自动选线和收藏修复

<details>
<summary>JM 阅藏 2.1.15 · 界面预览和使用说明</summary>

以下截图展示旧版界面。Fix3 已改用黑白主题。

## 收藏夹预览

| 浅色列表 | 深色网格 |
| --- | --- |
| <img src="./sample-list.png" alt="浅色模式下的漫画收藏列表" width="310"> | <img src="./sample-dark.png" alt="深色模式下的封面网格" width="310"> |

预览使用虚构书目和示意封面。[查看平板布局](./sample-tablet.png)

## 2.1.15 改动

- **更快找到收藏**。首页顶栏新增书签入口。漫画和小说都能按标题、作者、分类或编号搜索已加载的作品，也能按未读、读过或置顶状态筛选。
- **更方便整理文件夹**。点加号直接新建。管理页支持按名称搜索、点按进入。批量模式显示已选数量，支持全选当前结果、清空选择和移动到其他文件夹。
- **列表和网格随时切换**。列表适合看标题和作者，网格适合按封面找书。应用会记住布局偏好。点封面上的书签可在本机置顶，漫画和小说分别记录。
- **改进排版**。重新调整首页、分类、搜索页、底栏和收藏卡片的间距、字号与按钮大小，适配浅色、深色、小屏手机和平板。
- **修复分页问题**。切换收藏文件夹或更改收藏时间、更新时间排序时回到第一页，避免沿用旧页码后显示空列表。

## 安装与使用

- 旧版本已停止提供下载。旧版独立包名为 `app.local.jmreader.shelf`，可与原包共存，无需卸载旧版。新版需重新登录，本地记录和设置不会自动迁移。
- 搜索、阅读状态筛选、标题排序和置顶作用于当前页或已加载的作品。阅读状态根据本机记录判断，置顶信息不跨设备同步。
- 已通过 APK 签名、文件对齐和资源一致性检查。使用模拟书目离线测试了收藏管理与不同屏幕尺寸的布局。尚未在安卓真机上验证启动、登录和在线同步。

</details>

</details>

## 原作者与来源

原应用为 **JMComic3**。本版基于 [Tom6814](https://github.com/Tom6814) 及贡献者维护的 [JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 中的 `v2.1.15-NoGamesMovies.apk` 制作。去广告及游戏、小电影板块精简来自上游。本仓库的改动集中在界面、收藏管理、阅读记录、线路选择和独立安装。

上游项目的 [MIT 许可证](https://github.com/Tom6814/JMComic3-APK-NO-Ads/blob/v2.1.15/LICENSE) 署名 **Copyright (c) 2026 Silver whale**。本仓库保留了 `UPSTREAM-LICENSE.txt` 原文。原应用与第三方组件、素材的权利归各自权利人所有。

**JMComic（原 JM 阅藏）** 的界面与收藏优化由 [zhenglezhengl-cmd](https://github.com/zhenglezhengl-cmd) 发布。

[查看上游许可证原文](./UPSTREAM-LICENSE.txt) · [核对上游安装包校验值](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/expanded_assets/v2.1.15)

<details>
<summary>安装包和签名证书 SHA-256</summary>

| 文件 | SHA-256 |
| --- | --- |
| 上游 `v2.1.15-NoGamesMovies.apk` | `7684d89d65d97b8c3e8588eb0ad504c8ff6d3b45ae909976d4d093872447a5e3` |
| JM 阅藏 2.1.15 安装包 | `5327c8a2b6fa2c2ac0d9af9c194a4a3cec7e85f73fc0ec6388b83c6fc35ce789` |
| JMComic 2.1.15 Fix3 安装包 | `9bb0855fbbd7904df7bc8d6097eacd8c85740f0a0042e5fb3d507e473144fd20` |
| JMComic 2.1.15 Fix4 安装包 | `029844d259ed4b2901c6ef7923021e0c629c398db00f01a02f7f783821828325` |
| JMComic 2.1.15 Fix5 安装包 | `da30ee3d9057b698fcc25b28ca2dc05eab4897a98f4bdc60f56207540a04d3f3` |
| JMComic 2.1.16 安装包 | `1eed7d292faf480b2c36b4ef1e0994f5a58f347018d95ca642cbadf7582386bd` |
| 2.1.16 固定签名证书 | `1b0c6b8594eb3b8fd725f1ce61d6521da41b3d1b98354569ed76d08923e5222e` |
| JMComic 2.1.17 安装包 | `d5282283333a12542a421ab7edbb328cac0365bf712a91230896f9b7e4a371e8` |
| JMComic 2.1.18 安装包 | `3eb25c64fe4864c995badbeff16015c94d9eb626d7237b4cfc9bf11abce2f365` |
| JMComic 2.1.19 安装包 | `877c832b3fd8245298b676a9038cef1154a270a7ec062e60eb46e26c516e3473` |
| JMComic 2.2.0 安装包 | `f3cda4af722b28e892fd81d86113168e08ebf4c8ed7a59e9322eadbe54fd0ee8` |
| JMComic 2.2.1 安装包 | `63bfab0bd2aa004e5e022bf913b3d7e7d29aebc41d74e26375c1648a8795461e` |
| JMComic 2.2.2 安装包 | `109c43e75075b327b030038ba6da9c7cedfe19ec51641db04e3f8a97357fad2e` |
| 2.2.2 签名证书 | `878b0d9c677bb52e0d4224007beb863e627993cee24b81101399fa67fe42864e` |
| JMComic 1 安装包 | `a70637eae283854dd98236ba879d174a6c95891ff1f8fc7f1e8fd2430bde991f` |
| JMComic 2 安装包 | `d7303e6f05ea74da0f6bc1538a21880069e2fe9a785378bc08ebcf811fbdb5be` |
| JMComic 3 安装包 | `a7436676d781c9f7b4e68433d7cd4eccd566276de8c0be2223544ec38a1e9989` |
| JMComic 4 安装包 | `d8981451c36c604d5ed9eca9bdfbfeb2dba77cef2c7b68a2b7aedfd4015a0b8c` |
| JMComic 5 安装包 | `701163339ae6b8429c327047b4953a5a94073520fe7ab26a832ab1403ae43e2c` |
| JMComic 6 安装包 | `1c1a1efbba9c1df70bba74789f11b9b312814d3c6ea8dfe52e3b2f73c27a36cb` |
| JMComic 7 安装包 | `87dfa4b6d736acdabf8f8d8b48723924c700e3cb99dac18bf1f7447dcda7c683` |
| JMComic 8 安装包 | `922717a228e68d63a319451c6e3e2275392857dd347c442d208713d2c58e8681` |
| JMComic 9 安装包 | `40a3a665a409fd889fbe71c2f1a473b332a73c52ab0c796cc8e8caef352187a8` |
| JMComic 1 至 9 签名证书 | `55c2cecb49badaf50f05a61a17db6d9b83ec04a2ac78765c7a6b4790a15a183a` |

</details>
