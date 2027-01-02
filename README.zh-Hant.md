<p align="center"><img src="./docs/images/jmcomic.png" width="100%" alt="JMComic · Android"></p>

<p align="center"><a href="./README.md">简体中文</a>　·　繁體中文　·　<a href="./README.en.md">English</a></p>

<h1 align="center">JMComic · Android</h1>

<p align="center">追蹤喜歡的作者，隱藏不想看的作品。<br>以 JMComic3 為基礎的非官方 Android 漫畫閱讀器，原名 JM 閱藏。僅限成年人使用。</p>

JMComic 9 沿用版本 1 至 8 的套件名稱與簽章，請直接覆蓋安裝，保留本機資料。

<p align="center">
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9.apk"><img src="./docs/images/download-1.svg" width="288" alt="下載 Android APK · 9"></a>
</p>

<p align="center"><a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9.apk"><b>APK · 5.44 MiB</b></a>　·　<a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9.zip">備用 ZIP</a>　·　<a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/tag/v9">9 正式版</a>　·　<a href="./v9/SHA256SUMS.txt">校驗碼</a></p>

<p align="center">
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases/latest"><img src="https://img.shields.io/github/v/release/zhenglezhengl-cmd/JM-Reader?style=flat&amp;label=Release&amp;labelColor=363636&amp;color=131313" alt="Release"></a>
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/releases"><img src="https://img.shields.io/github/downloads/zhenglezhengl-cmd/JM-Reader/total?style=flat&amp;label=Assets&amp;labelColor=363636&amp;color=131313" alt="Assets"></a>
  <a href="https://github.com/zhenglezhengl-cmd/JM-Reader/stargazers"><img src="https://img.shields.io/github/stars/zhenglezhengl-cmd/JM-Reader?style=flat&amp;label=Stars&amp;labelColor=363636&amp;color=131313" alt="Stars"></a>
</p>

## 版本 9 · 介面語言與外觀

首次開啟版本 9 時，介面預設使用簡體中文。舊版無法區分自動儲存與手動選擇的語言，若偏好繁體，請在設定中切回一次，之後會記住選擇。書名、作者、留言與搜尋詞保留原文。部分自訂工具和離線提示仍使用簡體中文。

搜尋欄、詳細資料、工具列與閱讀設定採用一致的玻璃外觀，漫畫圖片維持原樣。「设置 → 阅读与外观 → 界面动效」可跟隨系統或減少動畫。離線提示支援深淺色，恢復連線後可重新載入。

## 連續捲動與最近閱讀

在閱讀設定的翻頁方式選擇「連續滾動」，線上及離線均可上下連讀。滑到底後可再次上滑或點選下一話。優先載入畫面內的圖片，重用已解碼的圖片，跳頁時釋放舊畫布。

個人中心的「最近閱讀」可依日期瀏覽，依書名、章節或編號搜尋，已下載的章節優先從本機續讀。依帳號分開儲存最近 80 部作品，僅留在本機。可暫停記錄、移除單部或清空清單，保留頁碼與下載。

## 收藏更新與統一閱讀

登入後可在個人中心開啟收藏更新提醒。每部作品首次檢查只記錄目錄，之後列出新章節，可逐話開啟或標為已讀。僅在前景連線時自動檢查，閱讀中和節省流量模式下暫停。關閉應用程式後沒有系統推播。

線上與離線閱讀共用操作介面，支援仿真翻頁，仍可切回經典連續捲動。優先載入目前頁面，跳頁時取消過期請求並釋放舊畫布。線上圖片載入失敗時可自動嘗試備用線路。

個人中心依用途分組。可在設定隱藏首頁捷徑、調整推薦欄目和自訂主題色及玻璃效果。

## 應用程式鎖、備份與網路復原

在個人中心的設定中啟用系統鎖定畫面驗證。開啟後會限制螢幕擷取。備份功能可匯出偏好設定、追蹤與封鎖名單、目前身分的置頂記錄與漫畫頁碼。明文檔案含帳號編號，請妥善保管。還原前可預覽，保留本機已有的頁碼。備份不含登入憑證和下載圖片。

切換網路或帳號後捨棄舊回應。自動預載依連線狀況減少請求。

## 首頁與閱讀體驗

點底部首頁回到頂端，在個人中心的設定內調整分類順序與主題色。統一閱讀和離線閱讀支援縮放、滑動翻頁、亮度與夜間模式。長按可檢視原圖並儲存有權保存的圖片。

離線書架顯示各話的閱讀頁碼，支援依進度篩選。統一閱讀優先使用符合條件的下載，重新連線後自動重試目前頁面。清空暫存時一併移除遺失索引的暫存圖片。

異常下載紀錄不再影響其他章節。跨頁面同步篩選，批次操作前重新核對可見作品。簽到前再次確認本機紀錄，閱讀器換圖後重新計算重試次數。

六個分類下方直接顯示書目，移除了分類卡片後方的灰黑色塊。可從個人中心開啟離線書架、下載管理、追蹤清單與黑名單。

統一閱讀和離線閱讀載入失敗時，保留上次的頁碼與頁內位置。可從離線書架繼續閱讀，依書名、章節、編號或下載狀態篩選。批次暫停和繼續只影響篩選結果。下載時全選會略過已有任務，從作品詳情返回收藏會保留搜尋詞、篩選和標題排序。

## 手機診斷中心

從個人中心或啟動時的線路選擇頁開啟「診斷中心」，開始記錄後重現問題，再停止記錄。報告可預覽、複製或匯出為 TXT。重新開啟應用程式後可檢視最近記錄。每次最多 15 分鐘，保留最近 80 筆，24 小時後過期。診斷報告不會自動上傳。

## 從右側邊緣向左滑返回

從追蹤清單進入作者作品後，從螢幕右側邊緣向左滑即可回到先前的榜單頁和追蹤清單。再次滑動即可收合清單。黑名單、網路診斷、收藏批次管理和離線書架也支援逐層返回。

連線中斷時會保留下載進度。應用程式持續執行並恢復連線後，下載會自動繼續。手動暫停的項目仍會保持暫停。

## 下載與離線閱讀

從漫畫詳情點「下載」選取章節。個人中心與啟動選線頁均可進入離線書架。支援批次下載、暫停、按頁續傳及修復缺頁。請只儲存有權離線閱讀的內容，下載時讓應用程式保持在前景。解除安裝或清除資料會移除本機下載。

「統一閱讀」提供進度記憶、預載、圖片重試與換線、沉浸模式和橫向雙頁。臨時快取預設 128 MB，保留 7 天，清理快取不會刪除手動下載的章節。

## 快速上手

在作品詳情點 **＋ 關注**，往後從追蹤清單點作者名稱，就能查看最新作品。想暫時隱藏連載中的漫畫，可在黑名單加入標題關鍵字「未完結」。移除規則就能恢復顯示，原本的收藏會保留。

[![淺色追蹤清單與深色黑名單示意](./docs/images/preferences.png)](./docs/images/preferences.png)

*2.1.18 介面示意，採用虛構資料。追蹤清單與黑名單只儲存在本機。*

- **收藏管理**　從首頁書籤切換清單或格狀檢視，搜尋已載入的標題與作者，也能將常看的作品置頂。
- **內容篩選**　在「個人中心 → 設定 → 內容篩選」可分別隱藏 NTR、AI 漫畫，或指定作者、標籤及編號。資料不完整的作品仍可能出現。首頁的純愛榜依愛心數排序。
- **閱讀體驗**　玻璃介面移除了首頁廣告欄、贊助入口及閱讀器廣告頁，保留年齡確認。登入後可開啟自動簽到，在啟動或切回應用程式時執行。

## 安裝與更新

下載 APK 或解壓縮備用 ZIP，核對 SHA-256 後安裝。從版本 1 起使用新套件名稱和簽章，可與舊版及預覽版共存。請勿解除安裝舊版或清除資料。下載、閱讀進度與設定仍保留在舊版。

連線不穩時，請從個人中心依序測試「直連優選」和「圖片優選」。如要測試直連，請先關閉加速器。應用程式只測試現有線路，沒有新增中國大陸伺服器。版本 9 通過 362 項離線檢查與 Chromium 模擬測試，尚未在 Android 實機或中國大陸電信網路上驗證。

歡迎點 **Star** 或到 [Issues](https://github.com/zhenglezhengl-cmd/JM-Reader/issues) 回報問題。請提供版本、網路類型及重現步驟，並遮住帳號與閱讀紀錄。Assets 統計各版本所有附件的下載次數。

[最新正式版](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/latest) · [維護補丁與測試紀錄](https://github.com/zhenglezhengl-cmd/JM-Reader/releases/download/v9/JMComic-9-patch.zip) · [歷史版本及來源](./README.md)

本版由 [zhenglezhengl-cmd](https://github.com/zhenglezhengl-cmd) 發布，以 Tom6814 及貢獻者維護的 [JMComic3-APK-NO-Ads](https://github.com/Tom6814/JMComic3-APK-NO-Ads/releases/tag/v2.1.15) 為基礎。[上游 MIT 授權](./UPSTREAM-LICENSE.txt) © 2026 Silver whale。
