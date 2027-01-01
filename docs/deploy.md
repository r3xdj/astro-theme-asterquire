# Cloudflare Pages · 部署與復原

[First deployment on Cloudflare or GitHub Pages](pages.md) · [第一次部署到 Cloudflare 或 GitHub Pages](pages.zh-TW.md)

## 線上示範 / Live demo

[asterquire.pages.dev](https://asterquire.pages.dev/) 使用[這份公開範例](https://github.com/r3xdj/astro-theme-asterquire/tree/main)。文章、圖像和獨立頁放在 `source/`，設定在 `src/lib/`。示範站直接建置主題庫根目錄，以 Pages Direct Upload 部署 `dist/`。沒有另設內容庫。部署由 Release 觸發，推送到 main 不會更新示範站。

The [live demo](https://asterquire.pages.dev/) uses the [public starter](https://github.com/r3xdj/astro-theme-asterquire/tree/main) directly. Its sample writing, images and standalone pages live in `source/`. Settings live in `src/lib/`. The demo serves the reviewed output of the repository root via Pages Direct Upload. There is no separate content repository or automatic deployment on push.

[觀測站夜班表 / Table example](https://asterquire.pages.dev/night-shift/) · [Markdown](../source/_posts/2025-10/night-shift.md)

### 每次發行 / Every release

正式庫發布 GitHub Release（含 beta）後，[Live demo](../.github/workflows/demo.yml) 會從該標籤的提交建置公開範例，核對檔案後上傳到 `asterquire` 的 `main`，再從正式網址驗證首頁、版本、夜班表和樣式。請先確認三平台 CI 通過，並從 GitHub 網頁或已授權的 `gh` 發行。一般推送、PR、草稿及只建立標籤都不會部署。手動執行工作流程只演練建置、下載與線上檢查。若部署失敗，請修復後重跑最新 Release 的工作流程，切勿移動標籤。

Publishing a GitHub release, including a prerelease, builds the exact release commit, deploys the checked static files to the official demo and verifies the live site. Publish after CI passes using GitHub or an authenticated `gh` session. A push, PR, draft or tag alone does not deploy. Manual runs rehearse the build and check the live site without uploading. After a failure, fix the configuration and rerun the newest release workflow. The deploy job rejects stale releases.

**維護者設定 / Maintainer setup**

1. 在正式庫建立 GitHub Environment `demo-pages`，只允許符合 `v*.*.*` 的標籤。不要開放分支。Create the environment on the official repository only. Allow matching release tags only.
2. 依 [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/) 建立限指定帳戶、僅有 Pages 編輯權的專用 API 權杖。此權限可能適用同帳戶的其他 Pages 專案。Use a dedicated Pages Edit token for the selected account. It may cover other Pages projects in that account.
3. 在該環境加入 `CLOUDFLARE_ACCOUNT_ID` 和 `CLOUDFLARE_API_TOKEN` 兩個 Secrets。只在上傳步驟使用，勿提交到 Git。Store both values as environment secrets, never in source. Only the upload step receives them.
4. 若使用另一個 Actions 工作流程發行，預設的 `GITHUB_TOKEN` 通常不會觸發後續工作流程。A release created by another workflow with the default token does not normally trigger this workflow. See [GitHub event rules](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).

**手動復原 / Manual recovery**　維護者請用全新的公開副本，選取通過 CI 的提交，核對輸出與專案名稱後再上傳。以下是 Bash 範例。部署自己的網站時，請改用自己的 Pages 專案、網址和內容。

For maintainers, start in a fresh public clone at a reviewed revision. Inspect the output and destination before the last command. For your own site, use your project name, domain and site files instead.

```sh
export SITE_URL=https://asterquire.pages.dev SITE_BASE=/ SITE_INDEXABLE=0
npm ci
npm run check
npm test
npm run build
node scripts/verify-demo.mjs
node scripts/public-check.mjs --history --clean
npx wrangler@4.177.0 pages deploy dist --project-name asterquire --branch main --commit-hash "$(git rev-parse HEAD)"
node scripts/verify-demo.mjs --live
```

[README](../README.md) · [Configuration](../CONFIGURATION.md) · [Cloudflare build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Build image](https://developers.cloudflare.com/pages/configuration/build-image/) · [Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)

星冊輸出純靜態檔案。Cloudflare 現行的 [Astro 指南](https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/) 也提供 Workers 路徑。以下適用於 Pages 的靜態部署。

## 建置設定

| Pages setting | Value |
| --- | --- |
| Root directory | 個站根目錄 / site root |
| Production branch | 個站正式分支，例如 `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| `NODE_VERSION` | `24.24.0` |
| `SITE_URL` | 正式來源，例如 `https://example.org`，不含路徑 |
| `SITE_BASE` | 預設 `/`，僅當主機已將子路徑對應到輸出目錄時改用 `/notes/` 等路徑 |
| `SITE_INDEXABLE` | 正式站準備好後才設 `1`，預覽環境留空 |

1. 在**個站**執行 `npm ci`、`npm test`、`npm run check`、`npm run build` 和 `npm run preview`。核對首頁、深層文章、圖片、獨立頁、搜尋、訂閱與手機版。保留原始碼備份和已知可用的提交。
2. 選擇 Pages 的 Git 整合，僅授予目標個站所需的存取權，套用上表設定。鎖檔、`.npmrc`、`scripts/domutils-compat/`、`theme.lock.json` 和完整核心都要保留。請勿連接包含其他私人資料的版本庫。此程式不需要 CMS、資料庫或伺服端適配器。
3. 若希望原稿只留本機，可用 [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) 部署已核對的 `dist/`。根目錄的 `.gitignore` 預設排除草稿與上鎖原稿。Git 建置不會收到被忽略的檔案，未取得原稿與密碼表就無法產出相應上鎖頁。請勿把這些資料提交至公開庫。
4. `source/public/_redirects` 可放舊網址的 301 轉址。停用標籤時會另加標籤轉址。子路徑主機請加上實際前綴。HTML 包內部連結、作者的自訂 CSS 和 JavaScript 請使用相對路徑。只部署一份 `dist/`，不要把工作目錄、`.astro/`、`.generated-assets/` 或本機預覽輸出上傳。
5. 在 Pages 的 Deployments 核對實際正式部署提交與狀態。用獨立瀏覽器驗證 `/rss.xml`、`/atom.xml`、`/sitemap.xml`、`/robots.txt`、`/pagefind/pagefind.js`、典型舊網址與 404。上鎖頁不應公開內文；`noindex` 不能阻止讀取。首次使用時先檢查 HTTPS 與正式網址，再開放索引。
6. 發生問題時，在 Pages 選擇先前可用的正式部署執行回退。另在個站以 Git 還原變更，或用 `node scripts/theme.mjs rollback` 還原最近一次主題升級。核對相依、內容和設定後重建，避免下次推送重新帶入問題版本。

## English

Use the generated **site** root with the settings above. The site produces static files and requires no server adapter. Verify `npm ci`, `npm test`, `npm run check`, `npm run build` and `npm run preview` locally before connecting Pages to Git. Give the integration access only to your own site. Keep the full installed theme, both locks and the local DOM adapter. A push to your production branch can deploy immediately.

Set `SITE_URL` to your HTTPS origin without a path. Keep `SITE_BASE` at `/` unless the host explicitly mounts your output under a subdirectory. Use relative links inside custom bundles. Add redirects to `source/public/_redirects`. Enable indexing only on production when ready. Keep source and build logs private. Ignored drafts and protected originals never reach Git-based builds. For local-only originals, use a Direct Upload project with reviewed `dist/` output.

Check the actual deployment SHA, status, feeds, sitemap, search, assets, legacy URLs, 404 and locked pages. Roll back to a known production deployment in Pages if needed. Also revert the source change or restore your last theme snapshot before the next push.
