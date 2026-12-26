**JMComic 2.1.19 正式版 · 漫画下载与离线阅读**

**[下载 APK（5.39 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.19/JMComic-2.1.19.apk)** · [备用 ZIP（4.51 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.19/JMComic-2.1.19.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/blob/main/v2.1.19/SHA256SUMS.txt)

## 在没有网络时读漫画

1. 打开漫画详情，点 **下载**，勾选章节或点 **全选**，再点 **下载所选**。原有站点入口保留在右上角的「原站下载」。
2. 从首页或个人中心打开 **离线书架 · 下载管理**。可暂停、继续、重试或删除，按已成功保存的页面续传。重复选择会跳过已有章节。图片不完整时，联网点「修复缺页」。
3. 等章节显示 **已完成**，点 **离线阅读**。没有网络时也可以从启动选线页进入「离线书架」。请使用下载时的本机账号，书架按账号区分。

下载使用当前网络，建议连接 Wi-Fi 并保持应用在前台。若应用被关闭，重新打开后点「继续未完成」。按页续传，未完成的单张图片会重新请求。只保存有权离线阅读的内容。文件保存在应用内，无法直接从相册打开。卸载、清除应用数据或系统回收存储可能造成数据丢失。

## 阅读体验

- 在线阅读时从顶栏点 **增强阅读**，也可以在这里下载当前章节。常规阅读与增强阅读记录页码和页内位置。进入阅读器后可从上次位置继续。
- 增强阅读和离线阅读支持横屏或平板双页、单页切换、页码滑杆及音量键翻页。点屏幕左右两侧翻页，中间显示或收起工具栏。沉浸模式会请求全屏，系统栏能否隐藏取决于设备的 WebView。
- 增强阅读根据网络和省流量设置预载后续图片，接近章末时可提前获取下一话目录数据。图片加载失败时自动重试，支持切换可用的图片线路。带签名参数的地址不会转发到其他域名。
- **离线书架 → 缓存管理** 可设置增强阅读临时图片的空间上限与保留天数，默认 128 MB、7 天。过期缓存会在启动或写入时清理。「清空临时缓存」不删除手动下载的章节。

## 升级与验证

2.1.16、2.1.17、2.1.18 可直接覆盖安装，无需卸载。旧版检查更新失败时可手动下载 APK。Fix5 及更早版本无法直接覆盖。包名为 `app.local.jmreader.comic`，版本号 20124，沿用原签名证书和权限。

208 项离线检查通过，其中 24 项针对下载和阅读。另有 [6 组 Chromium 测试](https://github.com/zhenglezhengl-cmd/JM-Reader/actions/runs/51940238641) 使用安装包中的脚本、真实 IndexedDB 和模拟图片，验证中断续传、离线阅读、续读、双页和清理。未在 Android 真机、真实漫画服务或大陆运营商网络上验证。仅限成年人使用。

APK SHA-256 为 `877c832b3fd8245298b676a9038cef1154a270a7ec062e60eb46e26c516e3473`。

[维护补丁与测试](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.19/JMComic-2.1.19-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) · [全部版本](https://github.com/zhenglezhengl-cmd/JM-Reader/releases)

原应用为 JMComic3。基于 [Tom6814 及贡献者维护的 JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 的 NoGamesMovies 版本。上游 MIT 许可证署名 Copyright (c) 2026 Silver whale，原文见附件 `UPSTREAM-LICENSE.txt`。
