**JMComic 2.2.1 正式版 · 本机诊断中心**

**[下载 APK（5.39 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.1/JMComic-2.2.1.apk)** · [备用 ZIP（4.52 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.1/JMComic-2.2.1.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/blob/main/v2.2.1/SHA256SUMS.txt)

## 用手机排查异常

1. 在「个人中心」打开 **诊断中心**。无法进入首页时，可以从启动选线页或应用的页面加载失败提示进入。点「本机自检」可检查设置读写和离线书架数据库是否可读。
2. 点 **开始记录**，返回应用，重复一次出问题的操作。无需连接电脑，也无需打开 USB 调试。
3. 回到诊断中心，点 **停止记录**。如果应用已重启，直接查看「最近记录」。查看预览，点 **复制报告**，或点 **导出 TXT** 后去手机的 Documents（文档）目录查找。无法写入时可改用复制或长按选择文本。
4. 反馈时附上复现步骤和报告即可，请先检查报告内容。清空记录需在 6 秒内再点一次确认。已导出的文件请在文件管理器中单独删除。

## 记录范围

- 诊断中心默认只在本次运行的内存中保留故障与部分状态变化。主动开启的详细记录最长持续 15 分钟，最多保留最近 80 条，保存到本机。重启后不自动续录。记录开始 24 小时后过期，应用再次打开时会清理过期记录。
- 可记录接口超时与换线、图片测速、更新检查、下载和阅读异常、页面脚本错误及返回手势。事件时间相对记录开始计算，报告中的线路和系统信息以刷新预览时为准。
- 不自动上传诊断报告，不记录账号、书名、作品编号、网址、令牌、请求正文或原始异常信息。导出文件和剪贴板中的副本不随应用内清空而删除。
- 这是应用内诊断工具，能保留发生异常前已写入的事件，无法读取 Android 系统崩溃日志。设备存储不可用时，记录只在本次运行有效。

## 安装与验证

2.1.16 至 2.2.0 的本仓库正式版使用相同包名与签名，可直接覆盖安装。请勿先卸载或清除数据，以免丢失离线书架与本机偏好。包名为 `app.local.jmreader.comic`，版本号 20201，未新增权限。Fix5 及更早版本不能直接覆盖。

通过 234 项离线检查（含 11 项诊断检查）和 [14 组 Chromium 测试](https://github.com/zhenglezhengl-cmd/JM-Reader/actions/runs/51945701151)。使用安装包内的脚本和模拟数据，验证本机自检、记录恢复、脱敏、浏览器 TXT 下载、清空确认和手势返回。Android 文件写入接口与剪贴板采用模拟测试，尚未完成安卓真机或真实漫画服务验证。仅限成年人使用。

APK SHA-256 为 `63bfab0bd2aa004e5e022bf913b3d7e7d29aebc41d74e26375c1648a8795461e`。

[维护补丁与测试](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.1/JMComic-2.2.1-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) · [全部版本](https://github.com/zhenglezhengl-cmd/JM-Reader/releases)

原应用为 JMComic3。基于 [Tom6814 及贡献者维护的 JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 的 NoGamesMovies 版本。上游 MIT 许可证署名 Copyright (c) 2026 Silver whale，原文见附件 `UPSTREAM-LICENSE.txt`。
