**JMComic 2.1.15 Fix4 正式版** · 基于 JMComic3 的非官方 Android 改版

[直接下载 APK（5.36 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.15-fix4/JMComic-Fix4.apk) · [备用 ZIP（4.49 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.15-fix4/JMComic-Fix4.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/blob/main/v2.1.15-fix4/SHA256SUMS.txt)

## 四项更新

### 1. 清理广告和赞助入口

- 移除首页顶部空白轮播、分页圆点、每周横幅、赞助金币和悬浮咖啡杯。保留手动签到日历和每周栏目入口。
- 清理开屏、分类、搜索、漫画详情、阅读器、小说、论坛、个人中心和设置页中已定位的广告栏位及占位容器，停止启动和切换语言时加载广告列表。保留年龄确认和正常订单功能。
- 修正横向阅读时的首尾空白页和页数偏移。滑块、纵向进度和音量键翻页按实际图片页数计算。服务端正文内嵌的推广图不在本次清理范围内。

### 2. 分别屏蔽 NTR 和 AI 漫画

首页快捷栏下方、个人中心和设置里都有两个独立开关，默认均开启。开关会保存在本机。可随时关闭以恢复显示，不会删除或取消任何收藏。

按作品标题、分类、返回的标签及本次运行中已读取的详情标签筛选。支持简繁体和全角关键词。未标注、使用别名或误标的作品可能漏过或被误筛。筛选作用于漫画列表，不会识别图片内容，也不会额外批量访问作品详情。

### 3. 自动签到

登录后在 **个人中心 → 自动签到** 开启，签到页也能设置。默认关闭，按设备和账号分别保存。

- 开启、启动应用、回到前台或恢复联网时，查询当天是否已签到。未签到时自动提交一次普通签到。
- 按手机日期防止重复提交。若提交后网络中断，需在签到页核对结果，当天不会自动重复提交。
- 应用完全关闭时不会在后台唤醒。不自动补签、不消费点数、不自动领取额外奖励。需要观看广告才能使用的补签入口已停用。

### 4. 纯爱漫画按爱心排名

从首页第六个快捷入口 **纯爱** 进入。使用原应用的「純愛」标签搜索，按服务器「最多爱心」排序（`tf`），支持翻页、失败重试和独立屏蔽。不会更改普通搜索的排序偏好。

## 安装须知

**请保留旧版和本地数据。** Fix3 使用的临时签名密钥未保留。Fix4 使用新的独立签名和包名 `app.local.jmreader.mono4`，可与 Fix3 并存，无法直接覆盖升级。首次使用需重新登录。下载、阅读进度、置顶和设置不会自动迁移，同一账号的在线收藏操作仍可能同步。

直接安装 APK，或解压备用 ZIP 后安装其中的同一份 APK。维护补丁和 GitHub 自动生成的 Source code 压缩包供开发使用。

## 测试与来源

- 通过 140 项离线检查，包括 42 项网络及接口接入、22 项新功能、62 项收藏和阅读记录、8 项离线缓存、6 项界面资源检查。另验证了 APK v1、v2 签名和文件对齐，未增加 Android 权限。
- 使用模拟数据，未对真实账号执行签到。Android 真机上的布局、登录、实际签到和服务器实时排名仍需验证。
- APK SHA-256 为 `029844d259ed4b2901c6ef7923021e0c629c398db00f01a02f7f783821828325`。

[维护补丁和测试记录](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.15-fix4/JMComic-Fix4-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) · [Fix3 正式版](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.15-fix3)

原应用为 JMComic3。基于 [Tom6814 及贡献者维护的 JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 的 NoGamesMovies 版本。上游 MIT 许可证署名 Copyright (c) 2026 Silver whale，原文见附件 `UPSTREAM-LICENSE.txt`。
