# JMComic · 版本 7

[下载 Android APK](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v7/JMComic-7.apk)　·　[备用 ZIP](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v7/JMComic-7.zip)　·　[校验文件](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v7/SHA256SUMS.txt)

已安装 JMComic 1 至 6 的用户可直接覆盖安装，**请勿卸载或清除数据**。2.2.2 和 2.2.3 预览版属于另一套应用，本机数据不会自动迁移。

## 版本 7 的变化

- 登录后在「个人中心 → 收藏更新」开启应用内更新提醒。每部作品首次检查只记录目录，之后按账号列出新增未读章节，可逐话打开或按作品标为已读。支持手动检查。自动检查仅在前台联网时进行，阅读中和省流量时会暂停。关闭应用后没有系统推送。
- 在线和离线共用一套阅读控件。打开「阅读设置 → 翻页方式 → 仿真翻页」可拖动页角并松手翻页或回弹。喜欢连续滚动可切换经典阅读。
- 优先加载当前页，快速跳页会取消过期请求，回收旧画布和图片地址。临时图片按页数和内存预算保留。
- 在线图片失败时可自动尝试备用线路。手动选线优先，遇到权限或限流错误不自动换线。带查询参数的图片地址留在原线路。
- 个人中心合并常用入口，统一图标与玻璃效果。到「阅读与外观」自选主题色和玻璃透明度。可隐藏首页快捷分类，在「首页栏目」调整已加载的推荐栏目。最新列表固定在末尾。
- 修复部分设置页显示过期版本号的问题。

## 怎么更新

在应用内点「检查更新」，下载新版 APK 后按系统提示确认安装。这个系列使用固定包名 `app.local.jmreader.glass` 和固定发布签名。以后使用递增的整数版本号。请勿先卸载应用。

APK SHA-256 为 `87dfa4b6d736acdabf8f8d8b48723924c700e3cb99dac18bf1f7447dcda7c683`。

发布证书 SHA-256 为 `55c2cecb49badaf50f05a61a17db6d9b83ec04a2ac78765c7a6b4790a15a183a`。

已用 Android SDK 核对包名、名称、版本、签名及对齐。通过 346 项离线检查和 Chromium 模拟测试。安卓 11 模拟器验证了从版本 6 覆盖升级到 7，系统锁屏流程使用相同原生模块和本地测试页面。未使用实体手机、真实账号或运营商网络。

[维护补丁和测试](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v7/JMComic-7-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues)

仅限成年人使用。原应用为 JMComic3。基于 Tom6814 和贡献者维护的 [JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15)。原 MIT 许可证署名 Copyright (c) 2026 Silver whale，见附件 UPSTREAM-LICENSE.txt。
