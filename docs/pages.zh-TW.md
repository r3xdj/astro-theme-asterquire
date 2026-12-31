# 第一次把網站上線

[English](pages.md) · [快速開始](../README.zh-TW.md#快速開始) · [主題設定](../CONFIGURATION.md)

照快速開始做完，電腦裡會有兩個資料夾。接下來請進入有 `theme.lock.json` 的 **`my-site/`**。另一個 `astro-theme-asterquire/` 留著更新主題。若預覽還在執行，先按 Ctrl+C。

| 我想要 | 選這個 | 網址範例 |
| --- | --- | --- |
| 原始碼放在私人倉庫，網站公開 | [Cloudflare Pages](#cloudflare-pages) | `https://my-site.pages.dev/` |
| 在 GitHub 管理原始碼和網站 | [GitHub Pages](#github-pages) | `https://octo-example.github.io/my-site/` |
| 原稿只放自己電腦 | [直接上傳](#直接上傳) | `https://my-site.pages.dev/` |

選一種就好。先完成[上線前準備](#上線前準備)，選自動部署的話，再[把個站放上 GitHub](#把個站放上-github)。下方的帳號與站名請換成自己的。GitHub Free 使用 GitHub Pages 時須用公開倉庫。即使原始碼放在私人倉庫，也請把上線的內容當作任何人都能讀取的資料。

## 上線前準備

1. 在 `source/about/index.md` 改署名與頭貼，在 `src/lib/presentation.json` 改站名，在 `src/lib/site.json` 改簡介。檢查範例文章、圖片、連結與獨立頁。想從空白站開始，可在建立新站時加上 `--blank`。
2. 打開 `src/lib/services.json`，照下表填 `siteUrl` 與 `base`，保留其他欄位。建置時環境變數會優先於檔案設定。若平台最後分配了不同網址，記得兩邊都改。
3. 用 Node.js 24.24.0 在個站目錄執行以下指令。Windows PowerShell 請將 `npm` 換成 `npm.cmd`。

```sh
npm ci
npm test
npm run check
npm run build
npm run preview
```

| 網站 | `siteUrl` 或 `SITE_URL` | `base` 或 `SITE_BASE` |
| --- | --- | --- |
| Cloudflare Pages | `https://my-site.pages.dev` | `/` |
| GitHub 專案倉庫 `my-site` | `https://octo-example.github.io` | `/my-site/` |
| GitHub 個人倉庫 `octo-example.github.io` | `https://octo-example.github.io` | `/` |
| 自訂網域根目錄 | `https://blog.example.org` | `/` |

開啟終端機顯示的預覽網址，記得包含子路徑。試讀一篇文章、看圖片、搜尋內文，再按 Ctrl+C。上傳前請檢查 `dist/`。放進 `source/public/` 的檔案會公開。關閉搜尋引擎索引、加上瀏覽器閱讀密碼都無法保護機密資料。

## 把個站放上 GitHub

選直接上傳可跳過這節。若已用 Studio 推送個站，直接在下方選平台，沿用原倉庫。

1. 登入 GitHub，[建立空倉庫](https://github.com/new)，例如 `my-site`。先決定公開或私人，略過 README、授權和 gitignore 選項。
2. 在電腦的**個站目錄**初始化 Git，保留建站時產生的 `.gitignore`。只需初始化一次。

```sh
git init -b main
git add .
git status --short
```

3. 先讀完清單。保留 `theme.lock.json`、`package-lock.json`、`.node-version`、`.npmrc` 和 `scripts/domutils-compat/`。不要提交憑證、草稿、受保護原稿、密碼表、`node_modules/` 或 `dist/`。平台從 Git 建置時讀不到被忽略的檔案。若建置需要本機的受保護原稿，請選直接上傳。
4. 首次提交前請設定 [Git 署名](https://docs.github.com/en/get-started/git-basics/setting-your-username-in-git)和[提交信箱](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address)。從 GitHub 複製自己倉庫的 HTTPS 網址，替換第二行的範例。第一次推送可能會要求登入。

```sh
git commit -m "Create my site"
git remote add origin https://github.com/octo-example/my-site.git
git push -u origin main
```

## Cloudflare Pages

1. 在 [Cloudflare 控制台](https://dash.cloudflare.com/) 開啟 **Workers & Pages → Create application**。在頁面下方選 **Get started** 或 **Continue to Pages**，再選 **Import an existing Git repository**。連接 GitHub，只授權自己的個站倉庫，選取後進入設定。
2. 填專案名稱。框架預設值選 **None**。若打開倉庫就能看到 `package.json`，根目錄留空。

| 欄位 | 填入 |
| --- | --- |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| 環境變數 `NODE_VERSION` | `24.24.0` |
| `SITE_URL` | `https://my-site.pages.dev`，請替換成實際站名 |
| `SITE_BASE` | `/` |
| `SITE_INDEXABLE` | 上線檢查期間填 `0` |

3. 按 **Save and Deploy**。到 **Deployments** 開啟正式網址。若站名後面多了一串字，請到 **Settings → Variables and Secrets** 修正 `SITE_URL` 後重新建置。打開 `/rss.xml` 和 `/sitemap.xml` 確認連結使用正確網域。
4. 日後推送到 `main` 就會自動部署。另見[轉址與回退方法](deploy.md#建置設定)和 [Cloudflare Git 整合指南](https://developers.cloudflare.com/pages/get-started/git-integration/)。

## GitHub Pages

1. 進入**個站倉庫**的 **Settings → Pages → Build and deployment**，把 **Source** 選成 **GitHub Actions**。
2. 打開[可直接複製的工作流程](examples/github-pages.yml)，複製原始 YAML。回到個站倉庫，選 **Add file → Create new file**，檔名填 `.github/workflows/pages.yml`，貼上內容，提交到 `main`。若你的正式分支名稱不同，請一起改掉範例裡兩處 `main`。
3. 點 **Actions → Publish Asterquire to GitHub Pages**。兩個工作都出現綠色勾號後，點 **deploy** 下方的網址。流程會向 Pages 取得網域和子路徑、驗證主題鎖檔、用 Node 24 建置，最後只上傳 `dist/`。不需要自行建立存取權杖。
4. 若在 GitHub 網頁新增了工作流程，下次編輯前請在電腦執行 `git pull --ff-only`。日後推送 `main` 會自動部署。更換網域後，請到 **Actions** 手動重跑一次。

專案站的 `/my-site/` 前後都有斜線。主題的子路徑不支援句點，建議用 `my-site` 這類簡單倉庫名稱，或改用根網域。GitHub Pages 不會套用 Cloudflare 的 `_redirects`。另見 [GitHub 發布來源設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)和 [Pages 工作流程](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 直接上傳

把 `siteUrl` 設為自己的 Cloudflare 網址，`base` 填 `/`，在本機建置。從 **Workers & Pages** 建立 Pages 專案，選 **Drag and drop your files**，輸入站名，只拖入建好的 `dist/` 資料夾並部署。若超過網頁上傳限制，可用 [Wrangler](https://developers.cloudflare.com/pages/get-started/direct-upload/)。每次改稿後都要重新建置和上傳。日後若要在直接上傳與 Git 整合間切換，須另建專案。

## 日後怎麼更新

選擇 Git 自動部署後，每次改稿先儲存，再跑 `npm run build`。可以用 Studio 勾選變更、提交並推送。若用終端機，只改了自我介紹時可以這樣做。

```sh
git add source/about/index.md
git diff --cached
git commit -m "Update my About page"
git push
```

## 上線後檢查

- 從正式網址開首頁、文章、搜尋、`rss.xml`、`sitemap.xml` 和不存在的頁面。若只有文字、沒有樣式，先檢查 `base` 再重新建置。自訂 HTML、CSS 內部連結請用相對路徑。
- 找不到 `theme.lock.json` 時，先確認推送的是建立好的個站。GitHub 權限錯誤請核對 Pages 發布來源、正式分支、Actions 權限與部署環境規則。
- 準備讓搜尋引擎收錄時，到 Cloudflare 正式環境或 GitHub 工作流程把 `SITE_INDEXABLE` 改成 `1`，重新部署。直接上傳時，Bash 可用 `SITE_INDEXABLE=1 npm run build`。PowerShell 先執行 `$env:SITE_INDEXABLE='1'` 再執行 `npm.cmd run build`。預覽環境維持 `0`。
- 出錯時，可在 Git 還原引起問題的提交，再推送一次。原稿與被 Git 忽略的檔案請另行備份。
