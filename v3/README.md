# JMComic · 版本 3

[下载 Android APK](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v3/JMComic-3.apk)　·　[备用 ZIP](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v3/JMComic-3.zip)　·　[校验文件](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v3/SHA256SUMS.txt)

已安装 JMComic 1 或 2 的用户可直接覆盖安装，**请勿卸载或清除数据**。2.2.2 和 2.2.3 预览版属于另一套应用，本机数据不会自动迁移。

- 离线书架跳过异常任务并保留原数据。临时缓存索引损坏时仍可打开正常下载，数据库连接关闭后会在下次访问时重连。
- 修改 NTR、AI 筛选时保留另一项的最新设置。返回前台和确认批量操作时重新读取筛选，避免误操作刚被隐藏的作品。
- 自动签到提交前再次核对本机记录。另一个页面已提交时不重复发送，记录损坏时提示手动核对。
- 阅读器换图后重置重试次数，旧图片的重试不会覆盖新图。
- 保留精简首页。离线书架、下载管理、关注作者和黑名单可从个人中心打开。

## 怎么更新

在应用内点「检查更新」，下载新版 APK 后按系统提示确认安装。这个系列使用固定包名 `app.local.jmreader.glass` 和固定发布签名。以后使用递增的整数版本号。请勿先卸载应用。

APK SHA-256 为 `a7436676d781c9f7b4e68433d7cd4eccd566276de8c0be2223544ec38a1e9989`。

发布证书 SHA-256 为 `55c2cecb49badaf50f05a61a17db6d9b83ec04a2ac78765c7a6b4790a15a183a`。

已用 Android SDK 核对包名、显示名称、版本、签名与对齐。通过 316 项离线检查，在 Chromium 中使用示例数据验证了四种手机宽度的浅色与深色首页，并模拟从版本 1、2 检查更新到版本 3。未进行 Android 真机安装、覆盖升级、登录及实际下载验证。

[维护补丁和测试](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v3/JMComic-3-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues)

仅限成年人使用。原应用为 JMComic3。基于 Tom6814 和贡献者维护的 [JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15)。原 MIT 许可证署名 Copyright (c) 2026 Silver whale，见附件 UPSTREAM-LICENSE.txt。
