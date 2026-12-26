**JMComic 2.1.16 正式版** · 基于 JMComic3 的非官方 Android 改版

**[下载 APK（5.37 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.16/JMComic-2.1.16.apk)** · [备用 ZIP（4.50 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.16/JMComic-2.1.16.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/blob/main/v2.1.16/SHA256SUMS.txt)

## 纯爱栏目恢复加载

Fix5 把搜索结果当成 `data.list` 处理，原应用的搜索模块从 `data.content` 读取书目。新版优先读取 content，同时兼容 list。沿用「純愛」标签与爱心最多排序。翻页请求失败会保留上一页，可重试原页。没有结果、全部被屏蔽和请求失败会分别提示。

## 连接与稳定性

- 接口选线参考历史延迟、近期加权成功率和波动。启动时重新检测候选线路，网络变化后清除旧测量结果。只对允许重试的读取请求切线，不自动重发写入。
- 图片优选单独测试服务端提供的普通图片分流，最多三路并发。使用小型占位图测量，实际漫画加载速度会有差异。测速全部失败时保留原线路。正在阅读时优选结果留待下次进入，手动选择优先。
- 首页分组与漫画卡片分别处理渲染错误。单项异常时可以点该项重试，其他作品继续显示。刷新后新数据可以恢复异常栏目。
- 个人中心或设置中打开「查看网络诊断」，可以查看和复制本次运行最近 16 条错误分类和线路统计。只保留时间、类型和匿名线路编号等信息，不记录登录凭证、书名、请求地址或返回正文。诊断记录不会自动上传。
- 联网启动或回到前台时检查本仓库最新正式版。可手动点击「检查更新」。点击更新链接由系统浏览器下载 APK，下载后打开并确认安装。未增加安装权限。GitHub 无法访问时不阻塞阅读。

## 安装与升级

**本次请保留旧版。** Fix5 的临时签名无法继续使用。2.1.16 从独立包名 `app.local.jmreader.comic` 开始使用固定签名，安装后需要重新登录。原本机下载、阅读进度和设置不会自动迁移。后续使用同一密钥、相同包名和递增版本号构建的版本才可覆盖此版。

可直接下载安装包，也可将备用 ZIP 解压后安装其中相同的 APK。维护补丁和 Source code 压缩包供开发使用。

## 验证范围

已用旧版脚本和模拟搜索响应复现原错误。新版通过 161 项离线检查，其中包括使用 APK 内 React 与 ReactDOM 在内存中渲染纯爱榜、首页栏目及异常卡片。已核对签名、版本、权限和文件对齐，并用同一密钥再次签署递增版本号的本地测试包。

尚未在 Android 真机上验证安装、覆盖升级、系统下载跳转、实时书目、登录或运营商线路延迟。离线测试不能证明所有设备和服务器均正常。

- APK SHA-256 为 `1eed7d292faf480b2c36b4ef1e0994f5a58f347018d95ca642cbadf7582386bd`。
- 签名证书 SHA-256 为 `1b0c6b8594eb3b8fd725f1ce61d6521da41b3d1b98354569ed76d08923e5222e`。

[维护补丁和测试记录](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.16/JMComic-2.1.16-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) · [全部版本](https://github.com/zhenglezhengl-cmd/JM-Reader/releases)

原应用为 JMComic3。基于 [Tom6814 及贡献者维护的 JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 的 NoGamesMovies 版本。上游 MIT 许可证署名 Copyright (c) 2026 Silver whale，原文见附件 `UPSTREAM-LICENSE.txt`。
