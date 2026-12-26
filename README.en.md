<p align="center"><img src="./docs/images/jmcomic.png" width="100%" alt="JMComic · Android"></p>

<p align="center"><a href="./README.md">简体中文</a>　·　<a href="./README.zh-Hant.md">繁體中文</a>　·　English</p>

<h1 align="center">JMComic · Android</h1>

<p align="center">Follow favorite authors and hide titles without losing your bookmarks.<br>An unofficial Android manga reader based on JMComic3. For adults only.</p>

<p align="center">
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.1/JMComic-2.2.1.apk"><img src="./docs/images/download-2.svg" width="288" alt="Download Android APK · 2.2.1"></a>
</p>

<p align="center"><a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.1/JMComic-2.2.1.apk"><b>APK · 5.39 MiB</b></a>　·　<a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.1/JMComic-2.2.1.zip">ZIP</a>　·　<a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v2.2.1">2.2.1 release</a>　·　<a href="./v2.2.1/SHA256SUMS.txt">SHA-256</a></p>

<p align="center">
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/latest"><img src="https://img.shields.io/github/v/release/zhenglezhengl-cmd/JM-Reader?style=flat&amp;label=Release&amp;labelColor=363636&amp;color=131313" alt="Release"></a>
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases"><img src="https://img.shields.io/github/downloads/zhenglezhengl-cmd/JM-Reader/total?style=flat&amp;label=Assets&amp;labelColor=363636&amp;color=131313" alt="Assets"></a>
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/stargazers"><img src="https://img.shields.io/github/stars/zhenglezhengl-cmd/JM-Reader?style=flat&amp;label=Stars&amp;labelColor=363636&amp;color=131313" alt="Stars"></a>
</p>

## 2.2.1 · On-device diagnostics

Open **诊断中心** in Profile or on the startup network screen. Tap **开始记录**, reproduce the issue and select **停止记录**. Preview the report, copy it or export a TXT file to Documents. The latest recording survives an app restart. Each recording lasts up to 15 minutes, keeps up to 80 events and expires after 24 hours. Reports are never uploaded automatically.

## Swipe back from the right edge

Open an author from your follow list, then swipe left from the right edge to return to the same ranking page with the list expanded. Swipe again to collapse it. This gesture also works in the blocklist, network diagnostics, batch selection and offline library.

Interrupted downloads resume when connectivity returns while the app is running. Tasks you paused yourself stay paused.

## Download chapters and read offline

Tap **下载** on a book page and choose chapters. Open **离线书架** from Home, Profile or the startup network screen to pause, resume by page, repair missing pages or read completed chapters. Only download content you have permission to save. Keep the app in the foreground. Downloads stay in the app under the current account. Uninstalling or clearing app data removes them.

Tap **增强阅读** in the reader for position restore, adaptive preloading, image retries, route selection, immersive mode and landscape spreads. The temporary cache defaults to 128 MB and seven days. Clearing it leaves manual downloads intact.

## Make the library yours

Tap **＋ 关注** on a book page to follow its author. Tap their name in **关注作者** to find recent work. To hide a series without removing it from your favorites, add its ID to **黑名单**. Remove the rule to see the series again.

[![Following authors in light mode and managing filters in dark mode](./docs/images/preferences.png)](./docs/images/preferences.png)

*Illustration of the Chinese interface in 2.1.18 with fictional data. Follows and filters stay on this device.*

- **Library** — Pin favorites, switch between grid and list views, and search loaded books by author or title.
- **Filters** — Hide titles by keyword or match an author, tag or ID exactly. NTR and AI filters work independently and may miss books with incomplete metadata.
- **Reading** — Browse the romance chart by likes. The monochrome interface removes homepage ad slots, sponsorship shortcuts and reader ad pages. Age confirmation remains in place.
- **Check-in** — Sign in and enable automatic check-in to run it when the app opens or returns to the foreground.

## Install or upgrade

Download the APK or unzip the backup archive. Verify the checksum before installing. You can install 2.2.1 over 2.1.16, 2.1.17, 2.1.18, 2.1.19 or 2.2.0 without uninstalling. If the old updater fails, install this release manually once to enable fallback update checks. Fix5 and earlier builds cannot upgrade in place. Keep your old installation and local data.

For slow connections, open your profile and try **直连优选** for API routes, then **图片优选** for images. Turn off any network accelerator first to test direct access. The app compares existing routes. It adds no mainland China servers. Release 2.2.1 passed 234 offline checks. Physical Android devices and mainland Chinese carrier networks remain untested.

If JMComic helps you manage your library, consider starring the project. [Report an issue](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) with the app version, Android version, network type and steps to reproduce. Remove account details and reading history first. The Assets badge counts downloads of all release files, including archives and patches.

[Latest release](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/latest) · [Patch and tests](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v2.2.1/JMComic-2.2.1-patch.zip) · [Release history and credits](./README.md)

Published by [zhenglezhengl-cmd](https://github.com/zhenglezhengl-cmd). Based on [JMComic3-APK-NO-Ads](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15), maintained by Tom6814 and contributors. [Upstream MIT license](./UPSTREAM-LICENSE.txt) © 2026 Silver whale.
