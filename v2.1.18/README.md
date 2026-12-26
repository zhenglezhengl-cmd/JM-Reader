**JMComic 2.1.18 正式版** · 更新检查与图片测速修复，新增直连优选

**[下载 APK（5.37 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.18/JMComic-2.1.18.apk)** · [备用 ZIP（4.50 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.18/JMComic-2.1.18.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/blob/main/v2.1.18/SHA256SUMS.txt)

## 从旧版升级

**2.1.16 或 2.1.17 若检查更新失败，请直接下载本页 APK 覆盖安装。无需卸载或退出漫画账号。** 两个旧版本只会查询 GitHub API，需要先安装本版才能使用备用更新清单。包名沿用 `app.local.jmreader.comic`，versionCode 增至 20123，证书与这两个版本一致。Fix5 和更早版本仍不能覆盖升级。

## 修复更新检查

- 旧版将更新服务器的 HTTP 401、403 和漫画账号登录异常归为同一提示。本版分别显示更新源访问受限、请求超时和数据异常。
- GitHub 最新版接口受限、超时或响应无效时，尝试读取本仓库的公开清单 `update/stable.json`，必要时通过 jsDelivr 读取同一份清单。请求不带登录凭据。限流后暂缓重复访问主接口。备用清单可能有缓存延迟。
- 只接受本仓库中与正式版本号一致的 APK 下载地址，不打开清单指定的任意外部链接。所有来源均不可达时显示失败原因，并保留本次运行上次确认过的下载链接。

## 修复图片测速

- 旧版依赖一张固定占位图，并额外要求跨域读取授权。现在通过普通图片加载事件计时，依次尝试多个公共占位图。分别限制配置查询和图片加载耗时，同一图片源只测一次。
- 所有探测均失败时不自动更换图片线路。如果页面里有近期成功加载的图片且系统提供耗时，另列实际耗时中位数，不计为测速成功。诊断不保存图片地址。

## 直连优选

在个人中心、设置或选线页点击「直连优选」。如要验证不使用加速器能否连接，请先关闭加速器，分别在 Wi-Fi 和移动网络测试。

客户端合并上游实时和内置的 Server 列表，按当前网络的响应、稳定性与成功率筛选，再次验证候选。首选复测失败后尝试次选，均不通过则保留原配置。没有引入第三方漫画代理、改变系统代理或新增自建大陆服务器。可用性取决于所在地网络和服务端。

## 验证范围

184 项离线检查通过。使用 2.1.16 发布包复现 GitHub 403、占位图失效与跨域授权缺失情况下的旧提示，验证新版在同类模拟条件下的恢复行为。已校验证书、包名、版本、资源和备用 ZIP。未在 Android 真机或中国大陆运营商网络上完成实测，模拟故障不能确定某台设备的唯一成因。

- APK SHA-256 为 `3eb25c64fe4864c995badbeff16015c94d9eb626d7237b4cfc9bf11abce2f365`。
- 签名证书 SHA-256 为 `1b0c6b8594eb3b8fd725f1ce61d6521da41b3d1b98354569ed76d08923e5222e`。

[维护补丁和测试记录](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.18/JMComic-2.1.18-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) · [全部版本](https://github.com/zhenglezhengl-cmd/JM-Reader/releases)

原应用为 JMComic3。基于 [Tom6814 及贡献者维护的 JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 的 NoGamesMovies 版本。上游 MIT 许可证署名 Copyright (c) 2026 Silver whale，原文见附件 `UPSTREAM-LICENSE.txt`。
