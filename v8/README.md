# JMComic · 版本 8

[下载 Android APK](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v8/JMComic-8.apk)　·　[备用 ZIP](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v8/JMComic-8.zip)　·　[校验文件](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v8/SHA256SUMS.txt)

已安装 JMComic 1 至 7 的用户可直接覆盖安装，**请勿卸载或清除数据**。2.2.2 和 2.2.3 预览版属于另一套应用，本机数据不会自动迁移。

## 版本 8 的变化

- 在「阅读设置 → 翻页方式」选择「连续滚动」。在线和离线均可上下连读，支持拖动页码条、调整缩放及恢复页内位置。滑到底部后再次上滑或点「下一话」可以继续。
- 复用当前页校验时解码的图片，减少重复解码。快速跳页时取消过期请求并释放旧画布。启用省流量或关闭预加载时，仅按可见区域请求在线图片。
- 在「个人中心 → 最近阅读」按天浏览，支持按书名、章节、编号搜索。点击记录可续读，已下载的章节优先在本机打开。
- 列表从本版开始记录，按账号或访客分开保存最近 80 部漫画。仅保存在本机，不随备份迁移。可暂停记录、移除单部或清空列表。清空列表不会删除下载、页码或原有阅读记录。

## 怎么更新

在应用内点「检查更新」，下载新版 APK 后按系统提示确认安装。这个系列使用固定包名 `app.local.jmreader.glass` 和固定发布签名。以后使用递增的整数版本号。请勿先卸载应用。

APK SHA-256 为 `922717a228e68d63a319451c6e3e2275392857dd347c442d208713d2c58e8681`。

发布证书 SHA-256 为 `55c2cecb49badaf50f05a61a17db6d9b83ec04a2ac78765c7a6b4790a15a183a`。

已用 Android SDK 核对包名、名称、版本、签名及对齐。通过 353 项离线检查和 Chromium 模拟测试。安卓 11 模拟器验证了从版本 7 覆盖升级到 8，系统锁屏流程使用相同原生模块和本地测试页面。未使用实体手机、真实账号或运营商网络。

[维护补丁和测试](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v8/JMComic-8-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues)

仅限成年人使用。原应用为 JMComic3。基于 Tom6814 和贡献者维护的 [JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15)。原 MIT 许可证署名 Copyright (c) 2026 Silver whale，见附件 UPSTREAM-LICENSE.txt。
