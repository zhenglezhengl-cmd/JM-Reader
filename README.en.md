<p align="center"><img src="./docs/images/jmcomic.png" width="100%" alt="JMComic · Android"></p>

<p align="center"><a href="./README.md">简体中文</a>　·　<a href="./README.zh-Hant.md">繁體中文</a>　·　English</p>

<h1 align="center">JMComic · Android</h1>

<p align="center">Follow favorite authors and hide titles without losing your bookmarks.<br>An unofficial Android manga reader based on JMComic3. For adults only.</p>

Install JMComic 9 over versions 1 through 8 to keep your data. All nine versions use the same package ID and signing certificate.

<p align="center">
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9.apk"><img src="./docs/images/download-2.svg" width="288" alt="Download Android APK · 9"></a>
</p>

<p align="center"><a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9.apk"><b>APK · 5.44 MiB</b></a>　·　<a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9.zip">ZIP</a>　·　<a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v9">9 release</a>　·　<a href="./v9/SHA256SUMS.txt">SHA-256</a></p>

<p align="center">
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/latest"><img src="https://img.shields.io/github/v/release/zhenglezhengl-cmd/JM-Reader?style=flat&amp;label=Release&amp;labelColor=363636&amp;color=131313" alt="Release"></a>
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases"><img src="https://img.shields.io/github/downloads/zhenglezhengl-cmd/JM-Reader/total?style=flat&amp;label=Assets&amp;labelColor=363636&amp;color=131313" alt="Assets"></a>
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/stargazers"><img src="https://img.shields.io/github/stars/zhenglezhengl-cmd/JM-Reader?style=flat&amp;label=Stars&amp;labelColor=363636&amp;color=131313" alt="Stars"></a>
</p>

## Version 9 · Language and appearance

The interface starts in Simplified Chinese on the first launch after installation or upgrade. Previous builds stored the same value for the default and a manual selection. If you prefer Traditional Chinese, switch back once in settings. Titles, authors, comments and search terms keep their original text. Some custom tools and offline messages remain in Simplified Chinese.

Search, details, toolbars and reader settings share a glass appearance. Artwork stays unchanged. Under **设置 → 阅读与外观 → 界面动效**, follow the system motion preference or reduce motion. The offline page supports light and dark themes and a retry button.

## Continuous scrolling and reading history

Select 连续滚动 in the page-turn settings for vertical scrolling online or offline. At the bottom, swipe up again or tap the next chapter button. The reader reuses decoded images for visible pages and releases obsolete requests and canvases on a jump.

Open 最近阅读 in Profile to browse by day, search by title, chapter or ID and resume a downloaded chapter locally. This list holds the latest chapter for up to 80 titles per account or guest profile. It stays on the device. Pause recording, remove one title or clear the list without deleting page positions or downloads.

## Favorite updates and a shared reader

Sign in and enable chapter alerts in Profile. The first check records a baseline for each title. Later checks list new unread chapters. Open a chapter or mark a title as read. Checks run in the foreground and pause during reading or data saver mode. There are no system notifications after the app closes.

The same controls now work online and offline. Choose the interactive page curl or return to classic continuous scrolling. The reader prioritizes visible pages, cancels superseded image requests, releases old canvases and can automatically try an alternate image server on failure.

Profile groups related controls. Settings let you hide home shortcuts, reorder or hide recommendation sections, select a custom color and adjust glass transparency.

## App lock, local backups and connection recovery

Under Profile → Settings, enable the optional system screen lock prompt. Enabling it restricts screenshots. Export reading preferences, follows, block lists, pins and comic page positions to a local plaintext JSON file. Keep this file private as it includes the account number. Preview changes before restoring to the same account. Existing page positions take priority. Downloads and login credentials stay out of the backup.

Switching accounts or networks discards stale responses. Automatic preloading adapts to slow connections.

## Home and reader controls

Tap Home to return to the top. Reorder shortcuts and choose a theme in Settings. Online and offline reading now support pinch and double-tap zoom, swipe gestures, dimming and warm night colors. Long press to inspect or save a page you have permission to keep.

Filter downloaded chapters by local reading progress. The shared reader reuses matching downloads and retries the current page when connectivity returns. Clearing the temporary cache now removes unindexed images as well.

Damaged download records no longer hide healthy chapters. Filters sync across pages. The reader retries each image independently, and automatic check-in checks for a recent submission before sending a request.

Book lists now follow the six categories directly. The category bar shares the page background in both themes. Open Profile for the offline shelf, downloads, followed authors and blocklist.

If a page fails to load, the online and offline readers keep your last working position. Resume a downloaded chapter from the offline shelf. Search by title, chapter or ID, or filter by status. Batch controls apply only to the results. Select All skips existing downloads. Returning from a title preserves your favorites search, filters and title order.

## On-device diagnostics

Open **诊断中心** in Profile or on the startup network screen. Tap **开始记录**, reproduce the issue and select **停止记录**. Preview the report, copy it or export a TXT file to Documents. The latest recording survives an app restart. Each recording lasts up to 15 minutes, keeps up to 80 events and expires after 24 hours. Reports are never uploaded automatically.

## Swipe back from the right edge

Open an author from your follow list, then swipe left from the right edge to return to the same ranking page with the list expanded. Swipe again to collapse it. This gesture also works in the blocklist, network diagnostics, batch selection and offline library.

Interrupted downloads resume when connectivity returns while the app is running. Tasks you paused yourself stay paused.

## Download chapters and read offline

Tap **下载** on a book page and choose chapters. Open **离线书架** from Profile or the startup network screen to pause, resume by page, repair missing pages or read completed chapters. Only download content you have permission to save. Keep the app in the foreground. Downloads stay in the app under the current account. Uninstalling or clearing app data removes them.

Use the shared reader for position restore, adaptive preloading, image retries, route selection, immersive mode and landscape spreads. The temporary cache defaults to 128 MB and seven days. Clearing it leaves manual downloads intact.

## Make the library yours

Tap **＋ 关注** on a book page to follow its author. Tap their name in **关注作者** to find recent work. To hide a series without removing it from your favorites, add its ID to **黑名单**. Remove the rule to see the series again.

[![Following authors in light mode and managing filters in dark mode](./docs/images/preferences.png)](./docs/images/preferences.png)

*Illustration of the Chinese interface in 2.1.18 with fictional data. Follows and filters stay on this device.*

- **Library** — Pin favorites, switch between grid and list views, and search loaded books by author or title.
- **Filters** — Hide titles by keyword or match an author, tag or ID exactly. NTR and AI switches are under Profile → Settings → Content filters. They work independently and may miss books with incomplete metadata.
- **Reading** — Browse the romance chart by likes. The glass interface removes homepage ad slots, sponsorship shortcuts and reader ad pages. Age confirmation remains in place.
- **Check-in** — Sign in and enable automatic check-in to run it when the app opens or returns to the foreground.

## Install or upgrade

Download the APK or extract the backup ZIP and verify the checksum. The package ID and signing certificate changed in 1. It can coexist with older releases and the preview. Keep the previous app and its data to retain local downloads, progress and settings.

For slow connections, open your profile and try **直连优选** for API routes, then **图片优选** for images. Turn off any network accelerator first to test direct access. The app compares existing routes. It adds no mainland China servers. Release 9 passed 362 offline checks and Chromium tests. Physical Android devices and mainland Chinese carrier networks remain untested.

If JMComic helps you manage your library, consider starring the project. [Report an issue](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) with the app version, Android version, network type and steps to reproduce. Remove account details and reading history first. The Assets badge counts downloads of all release files, including archives and patches.

[Latest release](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/latest) · [Patch and tests](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9-patch.zip) · [Release history and credits](./README.md)

Published by [zhenglezhengl-cmd](https://github.com/zhenglezhengl-cmd). Based on [JMComic3-APK-NO-Ads](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15), maintained by Tom6814 and contributors. [Upstream MIT license](./UPSTREAM-LICENSE.txt) © 2026 Silver whale.
