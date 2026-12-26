# JMComic · Android

基于 JMComic3 的非官方改版，原名 JM 阅藏。支持黑白主题、收藏管理和网络自动选线。

## [2.1.18 正式版](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.18)

**[下载 APK（5.37 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.18/JMComic-2.1.18.apk)** · [备用 ZIP（4.50 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.18/JMComic-2.1.18.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/blob/main/v2.1.18/SHA256SUMS.txt) · [更新说明](./v2.1.18/README.md)

**旧版检查更新失败时，请用上方 APK 直接覆盖 2.1.16 或 2.1.17。** 不需要卸载或清除账号数据。Fix5 和更早版本使用不同签名与包名。

| 功能 | 使用方法 |
| --- | --- |
| 检查更新 | 接口受限时自动尝试仓库的公开更新清单。更新接口报错无需重新登录漫画账号 |
| 图片优选 | 依次尝试多个公共测速文件。均失败时保留原线路，能读取到实际图片耗时才单独显示 |
| 直连优选 | 关闭加速器后在个人中心实测现有线路，择优复测。未新增大陆服务器，无法保证所有网络可达 |
| 关注作者 | 在详情页点「＋ 关注」，或在首页、个人中心、设置中管理名单。点作者名查看最新作品 |
| 黑名单 | 按标题关键词、作者、标签或编号隐藏漫画。在详情页也可添加规则。仅在本机保存，不删除收藏 |
| 清理广告 | 移除首页空白轮播、推广横幅、赞助入口、阅读器广告页等固定栏位。保留必要的年龄确认 |
| 屏蔽 NTR、AI 漫画 | 首页和个人中心各有两个独立开关，默认开启。依赖标题、分类与已知标签，未标注作品可能漏过 |
| 自动签到 | 登录后在个人中心手动开启。应用打开或回到前台时检查签到，不自动补签或领奖 |
| 纯爱爱心榜 | 点首页「纯爱」，按服务端最多爱心排序浏览，支持翻页 |

作者和标签信息不完整时可能漏筛。已通过 184 项离线检查，未完成 Android 真机与大陆运营商验证。

[维护补丁和测试记录](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.1.18/JMComic-2.1.18-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) · [全部版本](https://github.com/zhenglezhengl-cmd/JM-Reader/releases) · [发布约定](./.github/RELEASING.md)

## 历史版本

[JMComic 2.1.17](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.17) · 关注作者与自定义黑名单。

[JMComic 2.1.16](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.16) · 启用固定签名、更新检查、网络诊断与图片优选，修复纯爱榜。

[JMComic 2.1.15 Fix5](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.15-fix5) · 已知纯爱栏目加载异常，请使用 2.1.16。

[JMComic 2.1.15 Fix4](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.15-fix4) · 已知首页加载问题，请使用 Fix5。

[JMComic 2.1.15 Fix3 · 黑白主题、自动选线和收藏修复](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.1.15-fix3)

<details>
<summary>JM 阅藏 2.1.15 · 旧版下载、界面预览和使用说明</summary>

以下截图展示旧版界面。Fix3 已改用黑白主题。

**[下载 JM 阅藏 2.1.15 APK · 5.36 MiB](https://github.com/zhenglezhengl-cmd/JM-Reader/raw/refs/heads/main/v2.1.15/JM-Reader-2.1.15.apk)**　·　[SHA-256 校验值](./v2.1.15/SHA256SUMS.txt)　·　[上游项目](https://github.com/Tom6814/JMComic3-APK-NO-Ads)

## 收藏夹预览

| 浅色列表 | 深色网格 |
| --- | --- |
| <img src="./sample-list.png" alt="浅色模式下的漫画收藏列表" width="310"> | <img src="./sample-dark.png" alt="深色模式下的封面网格" width="310"> |

预览使用虚构书目和示意封面。[查看平板布局](./sample-tablet.png)

## 2.1.15 改动

- **更快找到收藏**。首页顶栏新增书签入口。漫画和小说都能按标题、作者、分类或编号搜索已加载的作品，也能按未读、读过或置顶状态筛选。
- **更方便整理文件夹**。点加号直接新建。管理页支持按名称搜索、点按进入。批量模式显示已选数量，支持全选当前结果、清空选择和移动到其他文件夹。
- **列表和网格随时切换**。列表适合看标题和作者，网格适合按封面找书。应用会记住布局偏好。点封面上的书签可在本机置顶，漫画和小说分别记录。
- **改进排版**。重新调整首页、分类、搜索页、底栏和收藏卡片的间距、字号与按钮大小，适配浅色、深色、小屏手机和平板。
- **修复分页问题**。切换收藏文件夹或更改收藏时间、更新时间排序时回到第一页，避免沿用旧页码后显示空列表。

## 安装与使用

- 点击上方的旧版下载链接，安装 `JM-Reader-2.1.15.apk`。独立包名为 `app.local.jmreader.shelf`，可与原包共存，无需卸载旧版。新版需重新登录，本地记录和设置不会自动迁移。
- 搜索、阅读状态筛选、标题排序和置顶作用于当前页或已加载的作品。阅读状态根据本机记录判断，置顶信息不跨设备同步。
- 已通过 APK 签名、文件对齐和资源一致性检查。使用模拟书目离线测试了收藏管理与不同屏幕尺寸的布局。尚未在安卓真机上验证启动、登录和在线同步。

</details>

## 原作者与来源

原应用为 **JMComic3**。本版基于 [Tom6814](https://github.com/Tom6814) 及贡献者维护的 [JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 中的 `v2.1.15-NoGamesMovies.apk` 制作。去广告及游戏、小电影板块精简来自上游。本仓库的改动集中在界面、收藏管理、阅读记录、线路选择和独立安装。

上游项目的 [MIT 许可证](https://github.com/Tom6814/JMComic3-APK-NO-Ads/blob/v2.1.15/LICENSE) 署名 **Copyright (c) 2026 Silver whale**。本仓库保留了 `UPSTREAM-LICENSE.txt` 原文。原应用与第三方组件、素材的权利归各自权利人所有。

**JMComic（原 JM 阅藏）** 的界面与收藏优化由 [zhenglezhengl-cmd](https://github.com/zhenglezhengl-cmd) 发布。

[查看上游许可证原文](./UPSTREAM-LICENSE.txt) · [核对上游安装包校验值](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/expanded_assets/v2.1.15)

| 文件 | SHA-256 |
| --- | --- |
| 上游 `v2.1.15-NoGamesMovies.apk` | `7684d89d65d97b8c3e8588eb0ad504c8ff6d3b45ae909976d4d093872447a5e3` |
| JM 阅藏 2.1.15 安装包 | `5327c8a2b6fa2c2ac0d9af9c194a4a3cec7e85f73fc0ec6388b83c6fc35ce789` |
| JMComic 2.1.15 Fix3 安装包 | `9bb0855fbbd7904df7bc8d6097eacd8c85740f0a0042e5fb3d507e473144fd20` |
| JMComic 2.1.15 Fix4 安装包 | `029844d259ed4b2901c6ef7923021e0c629c398db00f01a02f7f783821828325` |
| JMComic 2.1.15 Fix5 安装包 | `da30ee3d9057b698fcc25b28ca2dc05eab4897a98f4bdc60f56207540a04d3f3` |
| JMComic 2.1.16 安装包 | `1eed7d292faf480b2c36b4ef1e0994f5a58f347018d95ca642cbadf7582386bd` |
| 2.1.16 固定签名证书 | `1b0c6b8594eb3b8fd725f1ce61d6521da41b3d1b98354569ed76d08923e5222e` |
| JMComic 2.1.17 安装包 | `d5282283333a12542a421ab7edbb328cac0365bf712a91230896f9b7e4a371e8` |
| JMComic 2.1.18 安装包 | `3eb25c64fe4864c995badbeff16015c94d9eb626d7237b4cfc9bf11abce2f365` |
