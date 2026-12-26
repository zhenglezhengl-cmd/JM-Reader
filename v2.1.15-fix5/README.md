**JMComic 2.1.15 Fix5 正式版** · 基于 JMComic3 的非官方 Android 改版

[直接下载 APK（5.36 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.15-fix5/JMComic-Fix5.apk) · [备用 ZIP（4.49 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.15-fix5/JMComic-Fix5.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/blob/main/v2.1.15-fix5/SHA256SUMS.txt)

**Fix4 用户请安装 Fix5。** 如果选线后出现「畫面載入失敗」并提示 `window.JMPlus.sections is not a function`，无需清除数据或反复切换线路。Fix5 修复了首页收到书目时的渲染错误。

## 修复内容

- 修复选线成功后首页显示错误页的问题。Fix4 在收到非空书目后调用了未导出的函数。首页现在直接使用已经筛选好的列表。
- 跳过缺失的分组、空条目和无效的追踪记录。漫画全部被屏蔽时仍可继续浏览最新列表。
- 保留去广告、NTR 和 AI 独立屏蔽、可选自动签到、纯爱爱心榜及原有的选线逻辑。此次修复针对首页显示，实际线路可用性仍取决于网络与服务器。

## 安装

**请保留旧版。** Fix4 的临时签名密钥未保留。Fix5 使用独立签名和包名 `app.local.jmreader.mono5`，可以与 Fix4 并存，无法覆盖安装。首次打开需重新登录。本机下载、阅读进度、置顶和设置不会自动迁移。两个版本的桌面名称都是 JMComic，可以在应用信息里核对版本号 `2.1.15-fix5`。

可直接安装 APK。备用 ZIP 解压后包含同一份 APK。维护补丁及 GitHub 提供的 Source code 压缩包供开发使用。

## 验证范围

上版入口测试只传入了空列表，漏掉了收到数据后的渲染。现在已用 Fix4 发布包复现原错误，并在 Fix5 上通过同样的测试。新增检查覆盖从空列表加载书目、全部屏蔽后刷新、缺损分组及打包脚本接口。

使用模拟数据完成 144 项离线检查，并验证 APK v1、v2 签名及文件对齐。尚未在 Android 真机上验证联网、登录和页面显示。

APK SHA-256 为 `da30ee3d9057b698fcc25b28ca2dc05eab4897a98f4bdc60f56207540a04d3f3`。

[维护补丁和测试记录](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.15-fix5/JMComic-Fix5-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues)

原应用为 JMComic3。基于 [Tom6814 及贡献者维护的 JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 的 NoGamesMovies 版本。上游 MIT 许可证署名 Copyright (c) 2026 Silver whale，原文见附件 `UPSTREAM-LICENSE.txt`。
