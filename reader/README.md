# JMComic · 版本 9

首次进入版本 9 时，应用界面默认使用简体中文。旧版自动保存的繁体选项与手动选择使用同一个值，因此升级时统一初始化一次。仍可在设置里切回繁体，之后保留你的选择。程序只调整界面词条，书名、搜索词、作者和评论保留原文。部分自定义工具和离线页使用简体中文。

搜索、详情、章节工具栏及设置面板沿用首页的玻璃样式。模糊效果限于小面积控件，列表和漫画图片不加模糊。打开「设置 → 阅读与外观 → 界面动效」可以选择「跟随系统」或「减少动效」。减少动效时，关闭面板动画、仿真翻页和返回页首的平滑滚动。断网提示页提供重新加载入口。

在统一阅读的「阅读设置 → 翻页方式」里选择「连续滚动」。在线与已下载漫画都能上下连读整话，滚动到底后可再次上滑进入可读的下一话。页码滑块、目录、缩放和原有分页方式继续可用。阅读进度记录页码与页内位置。屏幕附近保留有限数量的图片，跳页时释放旧画布，当前页复用校验阶段解码的图片。

「个人中心 → 最近阅读」按天列出最近打开的 80 部漫画，每部保留最近章节。支持按书名、章节和编号搜索，已下载章节可在本机续读。此列表按账号和访客身份分开保存在本机，不参与备份。可暂停记录、移除单部或确认清空列表，均保留页码、下载及原有阅读记录。

在个人中心打开「收藏更新 → 应用内更新提醒」。按账号和作品逐步建立基准，首次不提醒。之后检查收藏列表和章节目录，显示新增未读章节。支持手动检查、进入章节及标为已读。应用在前台且网络可用时自动检查，阅读中和省流量时暂停自动检查。退出应用后没有系统推送。提醒记录留在本机，不随备份迁移。

在线与离线默认使用同一阅读界面，可选「仿真翻页」，支持跟手拖动和松手回弹。阅读设置可切回经典连续滚动。优先获取当前页，跳页时取消过期请求，回收旧画布。在线图片加载失败时可自动尝试本章备用图片线路，保留手动切换；不转发带查询参数的地址，权限和限流错误不触发换线。

在「阅读与外观」选择自定义主题色、玻璃效果和默认阅读器。「首页分类排序」可隐藏快捷分类，「首页栏目」可调整已加载的推荐栏目，最新列表仍在末尾。个人中心集中显示书架、收藏更新和关注管理。

个人中心的设置中新增「应用锁」和「备份与恢复」。应用锁默认关闭，开启和关闭均需要系统锁屏验证。开启后系统限制截图，离开应用再返回时点「解锁 JMComic」。移除系统锁屏密码后请先在安卓设置中重新设置锁屏密码。应用锁保护界面，未对文件加密。

备份为文档目录中的明文 JSON，包含账号编号或访客标记、个人偏好、关注与屏蔽、当前身份的置顶及漫画页码。请勿公开。恢复仅适用于同一身份。先预览，再确认。导入的设置会覆盖同名设置，名单和置顶合并，保留本机已有的页码。下载图片、登录凭据、签到和应用锁不参与迁移。

离线启动等到联网才选线。切换网络时取消旧目录查询，切换账号后拒绝迟到的旧书架数据。自动预加载随网络延迟及带宽调整，省流量模式下关闭。拖动时取消待处理的点击。

首页移除悬浮按钮，点底栏首页回顶。个人中心的设置可调整分类顺序、主题色和阅读选项。增强阅读与离线阅读支持双击放大、双指缩放、滑动翻页、阅读亮度、夜间暖色、预加载及工具栏自动隐藏。长按可查看原图并保存有权保存的图片，绘制后的页面以 PNG 导出。亮度调整仅影响阅读区域。

增强阅读会优先读取本账号已完成且清单一致的下载。断网导致当前页加载失败时，联网后自动重试。离线书架可筛选有进度和未读的已下载章节。清空临时缓存也会清除没有索引的临时图片，不触碰手动下载。

离线书架会跳过异常任务并保留原始数据。临时缓存索引读取失败时仍可读取下载。两个页面修改内容筛选时保留另一项设置，批量操作提交前重新核对筛选。自动签到提交前复查本机记录。图片重试次数按地址分别计算。

首页默认显示六个快捷分类，分类下方直接显示书目。离线书架、下载管理、关注作者、黑名单在个人中心和设置内。分类和书目共用连续背景。

独立 Android 应用，桌面名称为 JMComic。源自 2.2.3 开发分支，包名为 `app.local.jmreader.glass`，可直接覆盖 JMComic 版本 1 至 8，与 2.2.x 系列独立安装。只在个人中心的「设置 → 内容筛选」显示 NTR 和 AI 开关。应用保留原来的筛选逻辑，使用独立的本机存储。玻璃界面包含浅色、深色和降低透明度样式。阅读图片不加滤镜。

## 构建与验证

使用 Python 3.12、Node.js 22 或更新版本、JDK 及 Android SDK Build Tools。请在包含完整历史的仓库里进入 reader，运行以下命令。构建脚本会在处理基准 APK 前验证 SHA-256。

```sh
work=$(mktemp -d)
git show 6eb723472df480a6c4d5796933cb2120e543f7f3:v2.1.15/JM-Reader-2.1.15.apk > "$work/base.apk"
python3 build.py "$work/base.apk" "$work/unsigned.apk"
python3 tests/check.py "$work/base.apk" "$work/unsigned.apk"
python3 tests/signing.py
python3 tests/upgrade.py "$work/unsigned.apk" --unsigned
python3 tests/verify.py ../v1/JMComic-1.apk --version 1 --code 1
python3 tests/verify.py ../v2/JMComic-2.apk --version 2 --code 2
python3 tests/verify.py ../v3/JMComic-3.apk --version 3 --code 3
python3 tests/verify.py ../v4/JMComic-4.apk --version 4 --code 4
python3 tests/verify.py ../v5/JMComic-5.apk --version 5 --code 5
python3 tests/verify.py ../v6/JMComic-6.apk --version 6 --code 6
python3 tests/verify.py ../v7/JMComic-7.apk --version 7 --code 7
python3 tests/verify.py ../v8/JMComic-8.apk --version 8 --code 8
python3 tests/upgrade.py ../v9/JMComic-9.apk
```

保留原始 classes.dex 和启动组件。新增的 classes2.dex 由 native 目录中的两个 Java 文件构建，未增加系统权限。使用 Android SDK 35 和 Build Tools 35.0.0 运行 `bash native/build.sh`，校验值固定于 privacy.py。tests/device.sh 仅在 GitHub 的一次性 Android 模拟器执行，测试签名覆盖安装和离线测试界面的锁屏流程。

浏览器测试使用模拟书目和图片，不需要真实账号。

```sh
npm install --prefix "$work" --ignore-scripts --no-save --no-package-lock playwright-core@1.54.2
python3 -m zipfile -e "$work/unsigned.apk" "$work/web"
export NODE_PATH="$work/node_modules" CHROME="$(command -v google-chrome)"
node tests/home.cjs "$work/web/assets/public"
node tests/browser.cjs "$work/web/assets/public"
```

## 保持更新兼容

正式版只使用固定包名和版本 1 的签名。后续使用递增整数版本，例如 `10`、`11`，同步调整版本名、版本码、设置页、诊断报告、更新逻辑及缓存名。标签格式为 `v10`，对应附件 `JMComic-10.apk`。应用从 GitHub Latest 和 `main/update/jmcomic.json` 检查整数版本，忽略旧系列。模拟更新不代表真机已验证。

在可信的本机执行 `python3 sign_release.py "$JM_KEYSTORE_PATH" "$NEW_OUTPUT_DIRECTORY"`。密钥和密码不得存入仓库或构建日志。发布前用 Android SDK 校验签名、对齐、应用标识及版本。测试用的 `--preview` 使用其他包名，不能升级正式版。

原应用及上游信息见[项目说明](../README.md#原作者与来源)和[上游许可](UPSTREAM-LICENSE.txt)。仅限成年人使用。
