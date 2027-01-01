# Asterquire Theme · 星冊

[English](README.md) · **繁體中文** · [功能指南](docs/README.zh-TW.md) · [示例文章](source/_posts/2025-10/) · [自訂設定](CONFIGURATION.md) · [部署](docs/pages.zh-TW.md) · [Asterquire Studio](https://github.com/r3xdj/asterquire-studio) · [線上示範](https://asterquire.pages.dev/) · [表格示範](https://asterquire.pages.dev/night-shift/)

用 Astro 寫技術筆記、散文與小說。星圖串起系列與引用，文庫把作品裝訂成書。用熟悉的文字編輯器就能寫 Markdown。想邊寫邊看效果、整理圖片或拖曳調整版面，推薦試試 [Asterquire Studio](https://github.com/r3xdj/asterquire-studio)。

![深色首頁的導覽、搜尋、文章列表與便利貼](docs/guide/observatory.png)

*「觀測站」是虛構場景，示範如何加入獨立 HTML 頁面。要移除或改名，請一併調整 [`source/public/observatory/`](source/public/observatory/) 和 [`src/lib/navigation.json`](src/lib/navigation.json) 的導覽連結。*

## 快速開始

先安裝 [Node.js 24](https://nodejs.org/) 與 [Git](https://git-scm.com/)。Windows PowerShell 使用 `npm.cmd` 執行以下 `npm` 指令。

```sh
git clone https://github.com/r3xdj/astro-theme-asterquire.git
cd astro-theme-asterquire
git switch --detach v0.2.2-beta
git rev-parse HEAD
node scripts/create.mjs ../my-site
cd ../my-site
npm ci
npm run dev
```

開啟終端機顯示的網址，通常是 [localhost:4321](http://localhost:4321/)。先讀置頂的〈紙上的星軌〉，看看公式和刻度圖，或按 `/` 搜尋文章。按 Ctrl+C 停止預覽。

- **想從空白站開始**，在建立網站的指令後加上 `--blank`。請選擇尚不存在的新目錄，上層資料夾須已存在。重複執行不會覆蓋既有網站。
- **想從英文空站開始**，執行 `node scripts/create.mjs ../my-site --blank --lang en`。日後也能在 [`src/lib/site.json`](src/lib/site.json) 設定 `"language": "en"` 後重啟預覽。作者原稿及自訂文字保留原文。
- **想固定版本**，記下 Git 印出的完整提交編號。要重現特定版本，請在建立網站前執行 `git switch --detach 完整提交編號`。

## 寫第一篇文章

```sh
node scripts/post.mjs draft "屋頂上的一夜" rooftop
npm run dev -- --draft
```

開啟 `source/_drafts/rooftop.md`，保留自動產生的檔頭，在下方開始寫作。照片放在相鄰的 `rooftop/`，正文用 `![月升](moon.jpg)` 引用。

停止預覽後執行 `node scripts/post.mjs publish rooftop`。原稿和圖片會移到當月的文章目錄。日後即使更改標題，網址仍是 `/rooftop/`。這條指令只整理本機檔案，部署時才會上線。

## 把網站上線

在 `my-site/` 執行 `npm run build`，再用 `npm run preview` 檢查成品。選一種部署方式就好。

| 想怎麼發布 | 跟著做 |
| --- | --- |
| 私人倉庫，推送後自動部署 | [Cloudflare Pages](docs/pages.zh-TW.md#cloudflare-pages) · 建置指令填 `npm run build`，輸出目錄填 `dist` |
| 用 GitHub 託管 | [GitHub Pages](docs/pages.zh-TW.md#github-pages) · 選 GitHub Actions，複製[工作流程](docs/examples/github-pages.yml)，自動處理專案子路徑 |
| 原稿只留在電腦 | [Cloudflare 直接上傳](docs/pages.zh-TW.md#直接上傳) · 只上傳檢查過的 `dist/` |

第一次用 Git？從[建立個站倉庫](docs/pages.zh-TW.md#把個站放上-github)開始。請先移除範例內容，核對網址，確認沒有把私人資料放進公開目錄。

## 自訂網站

| 想調整的內容 | 編輯檔案 |
| --- | --- |
| 署名、頭貼、技能與領域 | [`source/about/index.md`](source/about/index.md) |
| 站名、頁尾、星空、閱讀版面 | [`presentation.json`](src/lib/presentation.json) |
| 筆名、導覽、字型與功能開關 | [`appearance.json`](src/lib/appearance.json) |
| 語言、頁名、標籤與訂閱 | [`site.json`](src/lib/site.json) |
| 網址、子路徑、留言與圖示 | [`services.json`](src/lib/services.json) |
| 自訂樣式 | [`assets/custom.css`](assets/custom.css) |

[設定與寫作手冊](CONFIGURATION.md) 收錄系列、反向連結、KaTeX、Prism 與作品集限定稿的用法。未填筆名時會沿用作者署名。同一篇文章可以收錄到不同的書，讀者的瀏覽器會為每本書分別記錄進度與書籤。

![淺色文庫中的選集與小說](docs/guide/library.png)

## 常用指令

請在**個站目錄**執行。

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 預覽已發布文章 |
| `npm run dev -- --draft` | 在本機預覽草稿 |
| `npm test` | 核對已安裝的主題核心 |
| `npm run check` | 檢查設定與 TypeScript |
| `npm run build` | 產生靜態網站、Pagefind 全文索引、訂閱與網站地圖 |
| `npm run preview` | 在本機檢查正式建置結果 |

[部署時只上傳 `dist/` 的內容](docs/pages.zh-TW.md)。請另外備份原始碼與被 Git 忽略的檔案。

## 維護

<details>
<summary>相容性、升級與回退</summary>

| 項目 | v0.2.2-beta |
| --- | --- |
| 平台 | Windows x64、Linux x86_64，CI 使用 Node 24.24.0 |
| 框架 | Astro 7，使用 `package-lock.json` 與 `.npmrc` 的安裝設定 |
| 格式 | `package.json` 內 `asterquire.theme`、`format`、書目及設計格式均為 1 |
| 編輯器 | Asterquire Studio 0.3.0-beta 或任意 UTF-8 編輯器 |
| 局部覆寫 | `assets/custom.css`、[作者設定](CONFIGURATION.md)、`source/` 與另建的獨立頁留在個站 |

建立時，安裝程式將 [核心檔案清單](theme.files.json) 指定的版本放進個站，並把來源、提交與各檔案正規化為 LF 後的 SHA-256 寫入 `theme.lock.json`。保留這個檔案。個站可自行 `npm ci` 重裝，不會隨上游分支改變。若用無 Git 資訊的原始碼壓縮檔或改過核心的副本建立，提交欄位可能為空，仍會記錄版本和雜湊。建議使用有完整提交的乾淨 checkout，並在修改前先比對官方來源。

**Studio 和 Theme 獨立編號。** 建議使用 Studio 0.3.0-beta 的新版領域選單。Theme 0.2.2-beta 維持格式 1。升級 0.1 或 0.2 網站時，請使用另外下載的新版主題工具。

升級前先備份整個個站，包含 Git 忽略的目錄。取得另一份已核對提交的 Theme checkout，下例假設它在 `../theme-next`，路徑可任選。在**個站**執行下列指令。

```sh
node scripts/theme.mjs verify
node ../theme-next/scripts/theme.mjs plan ../theme-next --site .
```

核對版本、提交、增刪與修改檔案、設定預設值變更及衝突。手改過的核心會阻止套用，先比對並備份修改，再移至個站覆寫。確認後執行下列指令。

```sh
node ../theme-next/scripts/theme.mjs apply ../theme-next --site .
node scripts/theme.mjs verify
npm ci --include=optional
npm run check
npm run build
```

此流程支援格式 1 的 0.1.x 與 0.2.x 個站，相容性不明時會停止。作者設定只會列出變更，請手動合併需要的欄位。最近一次還原點存於 `.asterquire-backups/previous.json`。在再次升級前可用 `node scripts/theme.mjs rollback` 回退，再重跑安裝與檢查。若升級後又修改核心，還原會提示先保留修改。指令不會提交或推送。升級完成後可移除額外的 Theme checkout。如需移除整個個站，請先另存原稿、圖片、設定及還原點。

</details>

<details>
<summary>隱私與疑難排解</summary>

- 正式輸出會排除草稿及未公開的作品。上鎖頁公開標題、網址、提示等中繼資料與密文，任何人都可下載密文離線猜測密碼。機密資料請保留在站外。原始碼庫、備份和建置環境必須可信。
- 預設不連線留言、統計、貢獻圖或線上字型服務。作者貼入的遠端圖片、嵌入內容及 HTML 包可能使讀者瀏覽器連線至第三方。只使用可信內容，勿對陌生專案執行安裝或建置。
- 空站可能顯示集合為空的警告。若內容消失，先核對 `draft`、`published`、檔名與分類大小寫。變更語言、網址或路由後重啟預覽。搜尋不到正文時重建並確認完整部署 `dist/pagefind/`。
- `npm ci` 失敗時先核對 Node、鎖檔、`.npmrc` 和 `scripts/domutils-compat/`。安裝配套的 DOM 介面用來維持 HTML 與 SVG 解析相容性。跨平台時請重新安裝相依。

</details>

<details>
<summary>參與開發與執行完整測試</summary>

請在 **Theme 版本庫** 執行以下指令。測試在系統暫存目錄內產生資料並清理。

```sh
git config core.hooksPath .githooks
npm ci
npm run check
npm test
npm run build
node scripts/verify-demo.mjs
node scripts/public-check.mjs --history --clean
```

歡迎提供重現步驟與修正。請只提交測試程式與產生器，避免上傳真實原稿、個人資訊、測試截圖或建置輸出。發行前請確認兩個平台的檢查結果。手動標籤工作流只檢查原始碼版本，不會建立或覆蓋發行版。

</details>

## 製作與授權

由 r3xdj 與 OpenAI Codex 共同設計與開發。[MIT 授權](LICENSE) · [第三方授權與致謝](CREDITS.md)。你自行創作的文章與素材仍屬於你。
