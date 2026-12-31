# JMComic · 版本 6

[下载 Android APK](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v6/JMComic-6.apk)　·　[备用 ZIP](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v6/JMComic-6.zip)　·　[校验文件](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v6/SHA256SUMS.txt)

已安装 JMComic 1 至 5 的用户可直接覆盖安装，**请勿卸载或清除数据**。2.2.2 和 2.2.3 预览版属于另一套应用，本机数据不会自动迁移。

- 在「个人中心 → 设置 → 应用锁」开启安卓系统验证，默认关闭。开启后限制截图，切回应用需验证。系统锁屏密码由手机管理。应用锁保护界面，不加密文件。
- 在「备份与恢复」导出本机偏好、关注与屏蔽名单、当前身份的置顶和漫画页码。明文 JSON 包含账号编号或访客标记，请妥善保管。文件不含登录凭据、应用锁和下载图片。
- 恢复时先预览再确认。仅支持相同账号或访客身份，设置覆盖同名项目，名单与置顶合并，已有页码保留本机记录。
- 离线启动时等待联网再选线。切换账号、切换网络时丢弃旧结果。自动预加载会在弱网下降低请求量。
- 修复快速轻点后拖动误翻页的问题。升级清理旧网页缓存，保留手动下载。

## 怎么更新

在应用内点「检查更新」，下载新版 APK 后按系统提示确认安装。这个系列使用固定包名 `app.local.jmreader.glass` 和固定发布签名。以后使用递增的整数版本号。请勿先卸载应用。

APK SHA-256 为 `1c1a1efbba9c1df70bba74789f11b9b312814d3c6ea8dfe52e3b2f73c27a36cb`。

发布证书 SHA-256 为 `55c2cecb49badaf50f05a61a17db6d9b83ec04a2ac78765c7a6b4790a15a183a`。

已用 Android SDK 核对包名、显示名称、版本、签名与对齐。通过 337 项离线检查和 Chromium 模拟测试。安卓 11 模拟器验证了签名包从 5 覆盖升级到 6，另用相同原生模块和本地测试页面验证系统锁屏流程。未使用实体手机、真实账号或运营商网络。

[维护补丁和测试](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v6/JMComic-6-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues)

仅限成年人使用。原应用为 JMComic3。基于 Tom6814 和贡献者维护的 [JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15)。原 MIT 许可证署名 Copyright (c) 2026 Silver whale，见附件 UPSTREAM-LICENSE.txt。
