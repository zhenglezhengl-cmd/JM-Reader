**JMComic 2.2.0 正式版 · 右侧手势返回与稳定性优化**

**[下载 APK（5.39 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.0/JMComic-2.2.0.apk)** · [备用 ZIP（4.52 MiB）](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.0/JMComic-2.2.0.zip) · [校验值](https://github.com/zhenglezhengl-cmd/JM-Reader/blob/main/v2.2.0/SHA256SUMS.txt)

## 从右边缘左滑，返回上一层

从屏幕最右边缘向左滑约六分之一屏宽，箭头变亮后松手。中途滑回边缘即可取消。竖向滚动、双指缩放、拖动阅读进度条和横滑收藏文件夹都保留原来的操作。

- 在「纯爱漫画」和「作者作品」里，左滑、系统返回和页头「返回」都可以回到上一层。修复这两个栏目被当成首页，按系统返回误弹退出提示的问题。直接打开栏目且没有上一级记录时回首页。
- 从关注列表点进作者作品再返回，会尝试恢复原来的列表、榜单页码和滚动位置。再次左滑收起关注列表。黑名单、标签屏蔽、网络诊断和收藏批量管理也可以用手势收起。
- 在离线书架里，阅读、缓存管理和删除确认逐层返回。离开删除确认不会删除漫画。回到书架时保留原来的滚动位置。

## 下载和阅读修复

- 应用保持运行时，断网中断的章节在恢复联网后自动补齐，手动暂停的章节仍保持暂停。若应用进程已关闭，重开后请点「继续未完成」。
- 修复下载进度刷新时点击暂停容易落空的问题。提交下载、删除或清理后立即返回，迟到的结果不会重新打开已关闭的页面。
- 已下载章节在检查缺页时若无法获取新清单，保留原有离线阅读入口。确有缺页的章节仍需联网修复。
- 修正首尾页的翻页按钮状态、旋转屏幕时的续读位置和损坏的页码记录。优化纯爱和作者分页，优先采用接口返回的每页条数及末页标记。
- 本机写入失败时，筛选开关保持原来的状态并提示保存失败。更新检测会核对各来源中的 APK 附件，避免错误清单覆盖已验证的下载链接。

## 升级与验证

本仓库 2.1.16 至 2.1.19 沿用同一包名与签名，可直接覆盖安装。请勿先卸载或清除应用数据，以免丢失本机书架和设置。包名为 `app.local.jmreader.comic`，版本号 20200，未新增权限。Fix5 及更早版本无法直接覆盖。

通过 223 项离线检查，其中 10 项针对手势，27 项针对下载与阅读。另有 [10 组 Chromium 测试](https://github.com/zhenglezhengl-cmd/JM-Reader/actions/runs/51943906496) 使用安装包中的脚本、真实 IndexedDB 和模拟数据，验证逐层返回、恢复关注列表和分页、断点续传及离线阅读。未在 Android 真机、真实漫画服务或中国大陆运营商网络上验证。仅限成年人使用。

APK SHA-256 为 `f3cda4af722b28e892fd81d86113168e08ebf4c8ed7a59e9322eadbe54fd0ee8`。

[维护补丁与测试](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.0/JMComic-2.2.0-patch.zip) · [反馈问题](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) · [全部版本](https://github.com/zhenglezhengl-cmd/JM-Reader/releases)

原应用为 JMComic3。基于 [Tom6814 及贡献者维护的 JMComic3-APK-NO-Ads v2.1.15](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 的 NoGamesMovies 版本。上游 MIT 许可证署名 Copyright (c) 2026 Silver whale，原文见附件 `UPSTREAM-LICENSE.txt`。
