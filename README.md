# Asterquire Theme · 星冊

[English](#english) · [設定與寫作 / Configuration](CONFIGURATION.md) · [Cloudflare Pages](docs/deploy.md) · [Asterquire Studio](https://github.com/r3xdj/asterquire-studio)

在同一個 Astro 網站裡寫技術筆記、散文與小說。星圖串起系列、引用和反向連結。文庫能把同一篇作品編入不同的書，讓讀者留下書籤。網站輸出為靜態檔案，包含 Pagefind 全文搜尋、RSS、Atom、sitemap 與深淺兩色。可直接用文字編輯器工作。

![示範網站的星空首頁，導覽、搜尋、文章和便利貼](docs/guide/observatory.png)

## 先看示例

在 Windows PowerShell 使用 `npm.cmd`。以下指令也適用於 Linux 的 `npm`。先安裝 [Node.js](https://nodejs.org/) 24 與 [Git](https://git-scm.com/)，再於自己的工作目錄執行。

```sh
git clone https://github.com/r3xdj/astro-theme-asterquire.git
cd astro-theme-asterquire
git rev-parse HEAD
git switch --detach
npm ci
npm run dev
```

記下上面輸出的完整提交編號。要重現指定版本，在安裝前執行 `git switch --detach 完整提交編號`。開啟終端機顯示的網址（通常為 `http://localhost:4321/`）。讀〈紙上的星軌〉看公式、刻度圖與系列導覽，按 `/` 搜尋，或在文庫選《在天亮以前》試讀。按 Ctrl+C 關閉預覽。

## 建立自己的站

在上述 Theme 根目錄選一條指令。新目錄的上層必須存在。指定現有目錄會中止，重複執行不會重置文章。

| 目的 | 指令 |
| --- | --- |
| 含原創示例 | `node scripts/create.mjs ../my-site` |
| 空白站 | `node scripts/create.mjs ../my-site --blank` |

```sh
cd ../my-site
npm ci
npm test
node scripts/post.mjs draft "第一篇筆記" first-note
npm run dev -- --draft
```

1. 編輯 `source/_drafts/first-note.md`，把圖片放在相鄰的 `first-note/`。預覽僅限本機。
2. 在 `source/about/index.md` 設定署名，於 `src/lib/presentation.json` 修改品牌與頁尾，於 `src/lib/services.json` 填入正式站點網址。
3. 停止預覽，執行 `node scripts/post.mjs publish first-note`，把原稿和圖片移到當月的文章目錄。文章網址為 `/first-note/`。
4. 執行 `npm run check`、`npm run build`、`npm run preview` 檢查 `dist/`。只部署這個資料夾。建立自己的私人版本庫或其他備份，另外備份被 Git 忽略的原稿。

![淺色文庫、跨書收錄和小說入口](docs/guide/library.png)

## 相容性與升級

| 項目 | v0.1.0-beta |
| --- | --- |
| 平台 | Windows x64、Linux x86_64，CI 使用 Node 24.24.0 |
| 框架 | Astro 7，使用 `package-lock.json` 與 `.npmrc` 的安裝設定 |
| 格式 | `package.json` 內 `asterquire.theme`、`format`、書目及設計格式均為 1 |
| 編輯器 | Asterquire Studio 0.1.0-beta 或任意 UTF-8 編輯器 |
| 局部覆寫 | `assets/custom.css`、[作者設定](CONFIGURATION.md)、`source/` 與另建的獨立頁留在個站 |

建立時，安裝程式將 [核心檔案清單](theme.files.json) 指定的版本放進個站，並把來源、提交與各檔案正規化為 LF 後的 SHA-256 寫入 `theme.lock.json`。保留這個檔案。個站可自行 `npm ci` 重裝，不會隨上游分支改變。若用無 Git 資訊的原始碼壓縮檔或改過核心的副本建立，提交欄位可能為空，仍會記錄版本和雜湊。建議使用有完整提交的乾淨 checkout，並在修改前先比對官方來源。

升級前先備份整個個站，包含 Git 忽略的目錄。取得另一份已核對提交的 Theme checkout，下例假設它在 `../theme-next`，路徑可任選。在**個站**執行下列指令。

```sh
node scripts/theme.mjs verify
node scripts/theme.mjs plan ../theme-next
```

核對版本、提交、增刪與修改檔案、設定預設值變更及衝突。手改過的核心會阻止套用，先比對並備份修改，再移至個站覆寫。確認後執行下列指令。

```sh
node scripts/theme.mjs apply ../theme-next
npm ci
npm run check
npm run build
```

此流程支援同格式 0.1.x，相容性不明時會停止。作者設定只會列出變更，請手動合併需要的欄位。最近一次還原點存於 `.asterquire-backups/previous.json`。在再次升級前可用 `node scripts/theme.mjs rollback` 回退，再重跑安裝與檢查。若升級後又修改核心，還原會提示先保留修改。指令不會提交或推送。升級完成後可移除額外的 Theme checkout。如需移除整個個站，請先另存原稿、圖片、設定及還原點。

## 隱私與疑難排解

- 正式輸出會排除草稿及未公開的作品。上鎖頁公開標題、網址、提示等中繼資料與密文，任何人都可下載密文離線猜測密碼。機密資料請保留在站外。原始碼庫、備份和建置環境必須可信。
- 預設不連線留言、統計、貢獻圖或線上字型服務。作者貼入的遠端圖片、嵌入內容及 HTML 包可能使讀者瀏覽器連線至第三方。只使用可信內容，勿對陌生專案執行安裝或建置。
- 空站可能顯示集合為空的警告。若內容消失，先核對 `draft`、`published`、檔名與分類大小寫。變更語言、網址或路由後重啟預覽。搜尋不到正文時重建並確認完整部署 `dist/pagefind/`。
- `npm ci` 失敗時先核對 Node、鎖檔、`.npmrc` 和 `scripts/domutils-compat/`。安裝配套的 DOM 介面用來維持 HTML 與 SVG 解析相容性。跨平台時請重新安裝相依。

## English

Asterquire Theme combines a static Astro starter with a versioned theme. Write technical articles with KaTeX and Prism, connect notes through backlinks, or publish poems and fiction in a library with local bookmarks. The bundled observatory is an ordinary editable site. Asterquire Studio is optional.

### Install and write

Use Git, Node 24 (CI uses 24.24.0), and npm on Windows x64 or Linux x86_64. Use `npm.cmd` in PowerShell. Clone the repository using the first command block above. Save the full SHA from `git rev-parse HEAD`, then detach at that SHA to reproduce the same version. Run `npm ci` and `npm run dev` to tour the starter. Stop with Ctrl+C.

From the Theme checkout run `node scripts/create.mjs ../my-site` for sample writing, or add `--blank` for an empty site. Existing directories are refused. In the new site run `npm ci`, `npm test` and `node scripts/post.mjs draft "My first note" first-note`. Edit `source/_drafts/first-note.md`, preview with `npm run dev -- --draft`, then stop the server and run `node scripts/post.mjs publish first-note`. This moves the post and its media locally. Set `language` to `en` in `src/lib/site.json`, configure [your name, navigation, fonts and domain](CONFIGURATION.md), then run `npm run check`, `npm run build` and `npm run preview`. [Deploy only dist](docs/deploy.md).

### Upgrade, rollback and remove

Version 0.1.0-beta uses Astro 7, site format 1 and the same contract as Studio 0.1.0-beta. The installer vendors a source version from the checkout and records the repository, commit, and LF-normalized SHA-256 digests in `theme.lock.json`. A dirty checkout or source archive may produce a null commit. Use a reviewed, pinned Git checkout. Your site remains independent after creation and you can remove the starter checkout.

Back up your site including ignored drafts and protected originals first. From your site run `node scripts/theme.mjs verify`, then `node scripts/theme.mjs plan ../theme-next` with a trusted new checkout. Check the exact revision and file changes. Local core edits block installation. Move style changes to `assets/custom.css`, preserve custom pages and merge any new settings by hand. Run `node scripts/theme.mjs apply ../theme-next` only after review. Updates in the 0.1.x line support format 1. Restore the most recent snapshot with `node scripts/theme.mjs rollback`. Reinstall with `npm ci` and repeat checks after either operation. Nothing is committed or pushed automatically. To remove the site, archive your content and settings before deleting your working copy.

### Privacy and troubleshooting

Protect the source repository and deployment system. Drafts and protected originals are ignored by default. A reading lock publishes metadata and ciphertext that anyone can download for offline password guessing. Never use it for confidential data. External services are off by default. Remote media or embedded HTML may contact third parties. Build only trusted code.

Empty collections may produce warnings. Check article visibility and file name case, restart after route changes and deploy the entire search index. If dependencies fail to install, keep the lockfile, `.npmrc` and the local DOM compatibility adapter together. Reinstall when switching operating systems.

## 開發、授權與貢獻 · Development and credits

在 Theme 版本庫執行以下指令。新建個站的 `npm test` 僅檢查已安裝核心。In the Theme repository run the commands below. On a generated site `npm test` verifies the installed core instead.

```sh
git config core.hooksPath .githooks
npm ci
npm run check
npm test
npm run build
node scripts/verify-demo.mjs
node scripts/public-check.mjs --history --clean
```

測試在系統暫存目錄產生資料並清理。歡迎提交可重現步驟和修正，請只提交測試程式與產生器，避免上傳真實原稿、個人資訊、測試截圖或建置輸出。Contributions should include reproducible steps and runnable generators. Keep all temporary data, private documents and build output out of commits. Run both platform checks before a release. The manual tag workflow checks the source version without creating or overwriting a release.

[MIT](LICENSE) · [Credits and third-party notices](CREDITS.md) · r3xdj 與 OpenAI Codex 共同設計與開發。Your original writing and media remain yours.
