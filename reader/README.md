# JMComic · 版本 5

首页移除悬浮按钮，点底栏首页回顶。个人中心的设置可调整分类顺序、主题色和阅读选项。增强阅读与离线阅读支持双击放大、双指缩放、滑动翻页、阅读亮度、夜间暖色、预加载及工具栏自动隐藏。长按可查看原图并保存有权保存的图片，绘制后的页面以 PNG 导出。亮度调整仅影响阅读区域。

增强阅读会优先读取本账号已完成且清单一致的下载。断网导致当前页加载失败时，联网后自动重试。离线书架可筛选有进度和未读的已下载章节。清空临时缓存也会清除没有索引的临时图片，不触碰手动下载。

离线书架会跳过异常任务并保留原始数据。临时缓存索引读取失败时仍可读取下载。两个页面修改内容筛选时保留另一项设置，批量操作提交前重新核对筛选。自动签到提交前复查本机记录。图片重试次数按地址分别计算。

首页只保留六个快捷分类，分类下方直接显示书目。离线书架、下载管理、关注作者、黑名单在个人中心和设置内。分类和书目共用连续背景。

独立 Android 应用，桌面名称为 JMComic。源自 2.2.3 开发分支，包名为 `app.local.jmreader.glass`，可直接覆盖 JMComic 版本 1 至 4，与 2.2.x 系列独立安装。只在个人中心的「设置 → 内容筛选」显示 NTR 和 AI 开关。应用保留原来的筛选逻辑，使用独立的本机存储。玻璃界面包含浅色、深色和降低透明度样式。阅读图片不加滤镜。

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
python3 tests/upgrade.py ../v5/JMComic-5.apk
```

浏览器测试使用模拟书目和图片，不需要真实账号。

```sh
npm install --prefix "$work" --ignore-scripts --no-save --no-package-lock playwright-core@1.54.2
python3 -m zipfile -e "$work/unsigned.apk" "$work/web"
export NODE_PATH="$work/node_modules" CHROME="$(command -v google-chrome)"
node tests/home.cjs "$work/web/assets/public"
node tests/browser.cjs "$work/web/assets/public"
```

## 保持更新兼容

正式版只使用固定包名和版本 1 的签名。后续使用递增整数版本，例如 `6`、`7`，同步调整版本名、版本码、设置页、诊断报告、更新逻辑及缓存名。标签格式为 `v6`，对应附件 `JMComic-6.apk`。应用从 GitHub Latest 和 `main/update/jmcomic.json` 检查整数版本，忽略旧系列。模拟更新不代表真机已验证。

在可信的本机执行 `python3 sign_release.py "$JM_KEYSTORE_PATH" "$NEW_OUTPUT_DIRECTORY"`。密钥和密码不得存入仓库或构建日志。发布前用 Android SDK 校验签名、对齐、应用标识及版本。测试用的 `--preview` 使用其他包名，不能升级正式版。

原应用及上游信息见[项目说明](../README.md#原作者与来源)和[上游许可](UPSTREAM-LICENSE.txt)。仅限成年人使用。
