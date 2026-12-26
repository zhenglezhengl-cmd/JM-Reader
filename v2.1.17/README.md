**JMComic 2.1.17 正式版** · 作者关注与自定义黑名单

**[下载 APK（5.37 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.17/JMComic-2.1.17.apk)** · [备用 ZIP（4.50 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.17/JMComic-2.1.17.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/blob/main/v2.1.17/SHA256SUMS.txt)

## 关注作者

- 漫画详情页的作者名旁新增「＋ 关注」。合著作品可分别关注。点作者名按最新顺序查看该作者的作品，支持翻页和失败重试。
- 在首页、个人中心或设置里展开「关注作者」，可直接输入作者名、浏览名单或取消关注。作者页使用独立的作者搜索，不改变普通搜索偏好与纯爱爱心排序。

## 自定义黑名单

- 展开「黑名单」可添加、查看和移除规则。作者和标签按整项匹配，标题按关键词匹配，作品编号可输入数字或带 JM 前缀的编号。支持大小写和全半角归一化。
- 漫画详情页可屏蔽作者、标签或当前作品。已关注的作者被屏蔽后仍在关注列表中，可随时解除屏蔽。
- 适用于首页漫画分组、通用漫画列表、纯爱榜、作者页、漫画收藏和详情页相关推荐。隐藏的收藏不参与全选，不会从账号里删除。
- 两份名单仅保存在当前设备的应用数据中，不同步到服务器。作者按名称识别，同名作者可能混在一起。列表缺少作者或标签时可能漏筛，打开详情后会在本次运行中补充匹配信息。不会批量访问详情。

## 从 2.1.16 升级

**保留已安装的 2.1.16。** 打开个人中心或设置，点「检查更新」，再点「下载正式版 APK」。从系统下载列表打开 APK 并确认更新。自动检查有六小时间隔，手动检查可立即触发。若无法访问 GitHub，可使用备用 ZIP 解压安装。

包名仍为 `app.local.jmreader.comic`，沿用 2.1.16 的证书，versionCode 从 20121 增至 20122。适用于本仓库的 2.1.16 正式版。Fix5 及更早版本使用其他签名和包名，不能直接覆盖。

## 验证

通过 173 项离线检查，另用 2.1.16 APK 的原始更新脚本和模拟发布数据验证自动检测及手动更新链接。已核对包名、版本号、证书和 ZIP 内容。尚未在 Android 真机验证覆盖安装、数据保留、浏览器下载和在线作者结果。

- APK SHA-256 为 `d5282283333a12542a421ab7edbb328cac0365bf712a91230896f9b7e4a371e8`。
- 签名证书 SHA-256 为 `1b0c6b8594eb3b8fd725f1ce61d6521da41b3d1b98354569ed76d08923e5222e`。

[维护补丁和测试记录](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.17/JMComic-2.1.17-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) · [全部版本](https://github.com/zhenglezhengl-cmd/JM-Reader/releases)

原应用为 JMComic3。基于 [Tom6814 及贡献者维护的 JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 的 NoGamesMovies 版本。上游 MIT 许可证署名 Copyright (c) 2026 Silver whale，原文见附件 `UPSTREAM-LICENSE.txt`。
