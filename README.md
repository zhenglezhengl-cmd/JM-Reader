# JM 阅藏 · Android

**JM（禁漫天堂）｜全新 UI 设计与收藏夹增强版**

基于 JMComic3 2.1.15 的非官方界面改版。用列表读书名，用网格找封面，常看的作品可在本机置顶。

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

- 点击本页顶部的下载链接，安装 `JM-Reader-2.1.15.apk`。独立包名为 `app.local.jmreader.shelf`，可与原包共存，无需卸载旧版。新版需重新登录，本地记录和设置不会自动迁移。
- 搜索、阅读状态筛选、标题排序和置顶作用于当前页或已加载的作品。阅读状态根据本机记录判断，置顶信息不跨设备同步。
- 已通过 APK 签名、文件对齐和资源一致性检查。使用模拟书目离线测试了收藏管理与不同屏幕尺寸的布局。尚未在安卓真机上验证启动、登录和在线同步。

## 原作者与来源

原应用为 **JMComic3**。本版基于 [Tom6814](https://github.com/Tom6814) 及贡献者维护的 [JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 中的 `v2.1.15-NoGamesMovies.apk` 制作。去广告及游戏、小电影板块精简来自上游。本次改动集中在界面、收藏管理和独立安装。

上游项目的 [MIT 许可证](https://github.com/Tom6814/JMComic3-APK-NO-Ads/blob/v2.1.15/LICENSE) 署名 **Copyright (c) 2026 Silver whale**。本仓库保留了 `UPSTREAM-LICENSE.txt` 原文。原应用与第三方组件、素材的权利归各自权利人所有。

**JM 阅藏** 的界面与收藏优化由 [zhenglezhengl-cmd](https://github.com/zhenglezhengl-cmd) 发布。

[查看上游许可证原文](./UPSTREAM-LICENSE.txt) · [核对上游安装包校验值](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/expanded_assets/v2.1.15)

| 文件 | SHA-256 |
| --- | --- |
| 上游 `v2.1.15-NoGamesMovies.apk` | `7684d89d65d97b8c3e8588eb0ad504c8ff6d3b45ae909976d4d093872447a5e3` |
| JM 阅藏 2.1.15 安装包 | `5327c8a2b6fa2c2ac0d9af9c194a4a3cec7e85f73fc0ec6388b83c6fc35ce789` |
