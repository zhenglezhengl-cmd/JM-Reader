# JMComic · Android

基于 JMComic3 的非官方改版，原名 JM 阅藏。支持黑白主题、收藏管理和网络自动选线。

## [2.1.15 Fix5 · 正式版](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.15-fix5)

**[下载 Android 安装包（5.36 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.15-fix5/JMComic-Fix5.apk)**　·　[备用 ZIP（4.49 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.15-fix5/JMComic-Fix5.zip)　·　[更新说明](./v2.1.15-fix5/README.md)　·　[SHA-256](./v2.1.15-fix5/SHA256SUMS.txt)

**Fix4 用户请安装 Fix5。** 如果选线后出现「畫面載入失敗」并提示 `window.JMPlus.sections is not a function`，无需清除数据或反复切换线路。Fix5 修复了首页收到书目时的渲染错误。

| 功能 | 使用方法 |
| --- | --- |
| 清理广告 | 移除首页空白轮播、推广横幅、赞助入口、阅读器广告页等固定栏位。保留必要的年龄确认 |
| 屏蔽 NTR、AI 漫画 | 首页和个人中心各有两个独立开关，默认开启。依赖标题、分类与已知标签，未标注作品可能漏过 |
| 自动签到 | 登录后在个人中心手动开启。应用打开或回到前台时检查签到，不自动补签或领奖 |
| 纯爱爱心榜 | 点首页「纯爱」，按服务端最多爱心排序浏览，支持翻页 |

**请保留旧版。** Fix4 的临时签名密钥未保留。Fix5 使用独立签名和包名 `app.local.jmreader.mono5`，可以与 Fix4 并存，无法覆盖安装。首次打开需重新登录。本机下载、阅读进度、置顶和设置不会自动迁移。两个版本的桌面名称都是 JMComic，可以在应用信息里核对版本号 `2.1.15-fix5`。

使用模拟数据完成 144 项离线检查，并验证 APK v1、v2 签名及文件对齐。尚未在 Android 真机上验证联网、登录和页面显示。

[反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) · [维护补丁及测试记录](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.15-fix5/JMComic-Fix5-patch.zip) · [全部版本](https://github.com/zhenglezhengl-cmd/JM-Reader/releases) · [发布约定](./.github/RELEASING.md)

## 历史版本

[JMComic 2.1.15 Fix4](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.15-fix4) · 已知首页加载问题，请使用 Fix5。

[JMComic 2.1.15 Fix3 · 黑白主题、自动选线和收藏修复](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.15-fix3)

<details>
<summary>JM 阅藏 2.1.15 · 旧版下载、界面预览和使用说明</summary>

以下截图展示旧版界面。Fix3 已改用黑白主题。

**[下载 JM 阅藏 2.1.15 APK · 5.36 MiB](https://github.com/zhenglezhengl-cmd/JM-Reader/raw/refs/heads/main/v2.1.15/JM-Reader-2.1.15.apk)**　·　[SHA-256 校验值](./v2.1.15/SHA256SUMS.txt)　·　[上游项目](https://github.com/Tom6814/JMComic3-APK-NO-Ads)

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

- 点击上方的旧版下载链接，安装 `JM-Reader-2.1.15.apk`。独立包名为 `app.local.jmreader.shelf`，可与原包共存，无需卸载旧版。新版需重新登录，本地记录和设置不会自动迁移。
- 搜索、阅读状态筛选、标题排序和置顶作用于当前页或已加载的作品。阅读状态根据本机记录判断，置顶信息不跨设备同步。
- 已通过 APK 签名、文件对齐和资源一致性检查。使用模拟书目离线测试了收藏管理与不同屏幕尺寸的布局。尚未在安卓真机上验证启动、登录和在线同步。

</details>

## 原作者与来源

原应用为 **JMComic3**。本版基于 [Tom6814](https://github.com/Tom6814) 及贡献者维护的 [JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 中的 `v2.1.15-NoGamesMovies.apk` 制作。去广告及游戏、小电影板块精简来自上游。本仓库的改动集中在界面、收藏管理、阅读记录、线路选择和独立安装。

上游项目的 [MIT 许可证](https://github.com/Tom6814/JMComic3-APK-NO-Ads/blob/v2.1.15/LICENSE) 署名 **Copyright (c) 2026 Silver whale**。本仓库保留了 `UPSTREAM-LICENSE.txt` 原文。原应用与第三方组件、素材的权利归各自权利人所有。

**JMComic（原 JM 阅藏）** 的界面与收藏优化由 [zhenglezhengl-cmd](https://github.com/zhenglezhengl-cmd) 发布。

[查看上游许可证原文](./UPSTREAM-LICENSE.txt) · [核对上游安装包校验值](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/expanded_assets/v2.1.15)

| 文件 | SHA-256 |
| --- | --- |
| 上游 `v2.1.15-NoGamesMovies.apk` | `7684d89d65d97b8c3e8588eb0ad504c8ff6d3b45ae909976d4d093872447a5e3` |
| JM 阅藏 2.1.15 安装包 | `5327c8a2b6fa2c2ac0d9af9c194a4a3cec7e85f73fc0ec6388b83c6fc35ce789` |
| JMComic 2.1.15 Fix3 安装包 | `9bb0855fbbd7904df7bc8d6097eacd8c85740f0a0042e5fb3d507e473144fd20` |
| JMComic 2.1.15 Fix4 安装包 | `029844d259ed4b2901c6ef7923021e0c629c398db00f01a02f7f783821828325` |
| JMComic 2.1.15 Fix5 安装包 | `da30ee3d9057b698fcc25b28ca2dc05eab4897a98f4bdc60f56207540a04d3f3` |
