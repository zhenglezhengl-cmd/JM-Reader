# JMComic 2.2.2 正式版 · 续读、离线书架与下载优化

**请保留旧版。** 本版换用新包名和签名，安装后桌面显示「JMComic 2.2」，可与 2.2.1 及更早版本、预览版共存。即使从旧版「检查更新」进入，也会独立安装。首次使用需要重新登录。旧版下载、阅读进度、关注、黑名单及偏好不会自动迁移。请勿卸载旧版或清除其数据。

[下载 Android APK](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.2/JMComic-2.2.2.apk) · [备用 ZIP](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.2/JMComic-2.2.2.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.2/SHA256SUMS.txt)

## 主要变化

- **保留阅读进度**　增强阅读或离线阅读加载失败时，保留上一次成功显示的页码和页内位置。双页模式会等两页都加载完成。
- **继续阅读**　在离线书架顶部直接回到最近阅读的已下载章节。支持按书名、章节、编号和下载状态筛选。批量暂停和继续仅作用于匹配的任务。
- **补下新章节**　下载页标出已有任务及其状态，全选会跳过这些章节。已有任务可在书架中继续或重试。
- **返回收藏**　从详情页返回漫画或小说收藏，保留搜索词、阅读状态和标题排序。搜索条件只在本次运行中按账号和页面分别保留。

## 安装与验证

包名为 `app.local.jmreader.books`，版本号为 20202。未新增权限。通过 238 项离线检查、19 组 Chromium 测试、APK 签名与对齐校验。测试使用模拟数据，尚未验证 Android 真机安装、登录和真实网络。仅限成年人使用。

APK SHA-256 为 `109c43e75075b327b030038ba6da9c7cedfe19ec51641db04e3f8a97357fad2e`。

新签名证书 SHA-256 为 `878b0d9c677bb52e0d4224007beb863e627993cee24b81101399fa67fe42864e`。

[维护补丁与测试](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.2/JMComic-2.2.2-patch.zip) · [旧版 2.2.1](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.2.1) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues)

原应用为 JMComic3。基于 [Tom6814 及贡献者维护的 JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 的 NoGamesMovies 版本。上游 MIT 许可证署名 Copyright (c) 2026 Silver whale，原文见附件 UPSTREAM-LICENSE.txt。
