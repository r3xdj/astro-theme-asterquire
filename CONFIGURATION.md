# 星冊設定與寫作 · Configuration and writing

[回到 README](README.md) · [English guide](#english-guide) · [部署](docs/pages.zh-TW.md) · [Deployment](docs/pages.md)

## 設定入口與覆寫順序

在個站修改下列檔案，保留 UTF-8。這些路徑在升級時留給作者。手改與 Studio 共用檔案，編輯前先儲存另一邊的變更。

| 路徑 | 設定 |
| --- | --- |
| [site.json](src/lib/site.json) · [JSON Schema](src/lib/site.schema.json) | 介面語言、標籤、分頁、頁名、SEO、訂閱 |
| [presentation.json](src/lib/presentation.json) · [範圍](src/lib/presentation.ts) | 首頁品牌、頁尾、星空、閱讀和側欄 |
| [appearance.json](src/lib/appearance.json) · [完整欄位與限制](src/lib/appearance-schema.ts) | 導覽、設計器、字型、區塊、功能、圖片 |
| [services.json](src/lib/services.json) · [驗證](src/lib/services.mjs) | 網址、圖示、外部服務、本機偏好鍵 |
| [page-intros.json](src/lib/page-intros.json) | 引言改 `text`，留空隱藏，保留 `default` 作為還原與切換語言的基準 |
| [navigation.json](src/lib/navigation.json) | 追加導覽連結，每筆為網址和文字，如 `[["/about/", "About"]]` |
| [category-settings.mjs](src/lib/category-settings.mjs) | 在 `categorySettings` 編輯分類、網址和排序，僅執行可信的程式 |
| [custom.css](assets/custom.css) | 追加本機樣式，保留內建響應式規則 |
| [source/](source/) | 自介、文章、文庫、資料頁、HTML 包和圖片 |

先讀取 [雙語字典](src/lib/i18n/)，再套用作者文字。頁名依序採 `site.titles`、不同於預設值的 Markdown 標題、語言檔。導覽另有 `appearance.pages[].label` 時優先使用。封面依序採設計器的區塊內容、`site.hero` 與 `subtitle`、導覽品牌。系統語言切換不改動作者的原稿、網址和分類。

### 介面、訂閱與版面

- `site.language` 選 `zh-TW` 或 `en`，`homePageSize`、`archivePageSize` 為正整數。預設每頁 8 或 10 篇。首頁瀏覽器標題用 `homeTitle`，頁面描述用 `description`。 `tags` 開啟後產生 `/tags/`。
- `feedLanguage` 留空會沿用語言。可指定 `feedTitle`、`feedDescription`、`feedAuthor`。署名內的 `useBrand`、`feedDescription`、`author` 優先。RSS 與 Atom 只收錄有有效發布日期的列表文章。
- `presentation.brand` 必填，`footer` 可留空。 `theme` 選 `system`、`light`、`dark`，讀者已選的顏色優先。 `sky` 選 `animated`、`still`、`plain`。 `articleLink`、`mapLink`、`fragmentsLink`、`libraryLink` 逐一控制封面入口文字，清空即隱藏。
- `sidebar` 選 `left`、`right`、`below`。 `board`、`shelf` 控制首頁便利貼與字卡。 `autoplay` 搭配 `seconds`（5 到 120 秒）。 `statistics` 開啟後在指定正式網域載入外部訪問計數腳本，啟用前請確認隱私要求。
- 閱讀設定是 `desktopSize`（16–24 px）、`mobileSize`（16–22 px）、`lineHeight`（1.5–2.6）、`tracking`（0–12）、`paragraphGap`（0.5–2 em）、`articleWidth`（680–1200 px）、`contentsWidth`（200–360 px）。

### 設計與功能

`appearance.version` 保持 1。以下欄位請合併至現有 JSON。

- `identity.author` 省略時取自 About 的 `name`。 `identity.penName` 省略時跟隨文章作者。書目保留獨立作者。 `identity.github` 可覆寫 About 的 GitHub 帳號。
- `pages` 保留每個內建 ID 各一次，排列順序就是導覽順序。 `nav` 控制入口，`enabled` 影響路由。隱藏入口不會保護資料。 `features` 的 `search`、`rss`、`comments`、`toc`、`series`、`backlinks`、`related`、`copy`、`fold`、`zoom` 等分別控制元件，完整清單見 [switchNames](src/lib/appearance-schema.ts)。
- `home.board` 與 `home.fragments` 各選 `latest`、`fixed`、`rotate`、`random`、`link`。固定時 `note` 填便利貼 ID，`story` 填碎片 slug。 `storyRange` 可以 `start` 和 `lines` 擷取段落。 `boardLink` 控制封面便利貼入口，`links` 可加 12 筆含 `label`、`href`、`newTab` 的捷徑。
- `shelf.mode` 選 `auto`、`manual`、`mixed`。 `limit` 為 1–40。 `cards` 的 `source` 是文章代號或 `work/代號`，搭配 `start`、`lines`、`title`、`signature`、`text`。未公開作品不自動節錄。手填文字視為可公開資料。
- `fonts` 可分開設定 `body`、`heading`、`article`、`literary`、`code`、`card`。 `overrides` 先套用較淺分類，再套用深層分類，最後是頁面。例 `{"by":"category","target":"Math/Geometry","family":"Georgia","size":19,"mobile":17}`。 `googleFonts` 預設關閉，`webFonts` 可指向另行取得授權的 HTTPS 或本機字型，詳見 [目錄](src/lib/font-catalog.ts)。
- `art` 包含 `logo`、`light`、`dark` 圖片，以及 `fit`、`position`、`veil`、`radius` 和 `sidebarWidth`。 `images.enabled` 啟用 Sharp 壓縮後，只採用比原稿小的輸出，保留網址與原稿。 `quality` 1–100，`maxWidth` 320–8192。略過動圖、上鎖檔與獨立 HTML 包。
- `designer` 是選用欄位。 `main`、`sidebar` 和 `pages` 決定原生區塊及文字卡順序。 `tokens` 控制色彩和間距，`box` 設定欄寬與定位，`phone` 對 760 px 以下裝置覆寫排列。一般文章版面依 slug、最深分類、全域設定排序。移除前請另存完整設計。修改後檢查兩種裝置和明暗色。
- `modules` 省略時載入 [預設模組](src/lib/module-defaults.mjs)，空陣列代表停用。 `blocks` 為個別模組設定 `label`、`shape`、`fill`、`light`、`dark`，`syntax` 可設定標題、程式碼等的雙色、大小和粗體。改指令前請搜尋舊原稿並保留別名。

### 網址與外部服務

在 `services.json` 設 `siteUrl` 為 HTTP(S) 來源，`base` 為 `/` 或 `/notes/` 之類的路徑。環境變數 `SITE_URL`、`SITE_BASE` 各自優先。 `icon` 填本站圖示路徑。 `readerKey`、`themeKey` 遷移時可沿用原有瀏覽器 localStorage 鍵，避免改動讀者在相同網域上的偏好與書籤。

- Giscus 使用 `giscus.repo`、`repoId`、`categoryId`，請從 [Giscus](https://giscus.app/) 取得公開設定，停用時三欄一起清空。 `lang` 可選 auto、zh-TW、en，`mapping` 選 pathname、title、url。勿填入存取權杖。
- `contributions` 可指定受信任的 HTTPS SVG 樣板，以 `{theme}` 代表 light、dark。需要 GitHub 帳號與相容的貢獻圖格式。留空停用。
- 社群連結位於 `source/about/index.md` 的 `socials`。不使用的欄位填空字串。 `skills` 與 `fields` 接受任意名稱，亦可設定 `name`、`color`、`symbol`、[內建圖示名稱](src/lib/profile-icons.ts) `icon`，或自己的 `/img/` 圖片 `image`。

## 寫作與頁面

- `source/_posts/YYYY-MM/slug.md` 對應 `/slug/`。更改標題不改網址。 `date` 控制排序，`writtenAt` 是創作日。日期指令使用台北時區。同名資料夾放單篇圖片，共用圖片放 `source/img/`。 `pinned: true` 讓文章在列表置頂。
- `categories: [Math, Geometry]` 建立分類樹。 `categorySettings` 內對應的 `'Math/Geometry': {slug:'geo',label:'幾何',order:1}` 控制子層網址、名稱與順序，`tab` 可更改首頁標籤。 `tags` 每項最多 32 字元，跨分類使用。更改分類代號前在 `source/public/_redirects` 設置舊網址轉址。
- 同一 `series` 以非負 `order` 排序，可以預留編號。用 `[[slug#章節|連結文字]]` 或獨立成段的 `![[slug]]` 引用或展開公開內容。一般站內文章連結也會建立反向關聯。星圖點一下定位，再點開啟。
- 內文支援 Markdown、KaTeX、`tikzcd`、Prism、腳註、工作清單與 TOC。程式碼圍欄的語言後可接檔名。區塊用 `::: theorem` 與等長冒號包圍，巢狀外層多加一個冒號。參考 [數學](source/_posts/2025-10/polar-paper.md) 與 [程式碼](source/_posts/2025-10/clock-dots.md)。
- 碎片使用 `categories: [Fragments]`，`fragment` 可選 poem、essay、postcard、carousel、photo。 `work` 附作品名稱、作者與連結。小說用 Fiction、`novel.status` 選 serial 或 complete，二級標題分章，`next` 與 `scenes` 補上下回預告及章節光景。
- [書目](source/_collections/library.json) 的 `books[].sections[].works` 依 slug 排列。 `visibility: public` 才輸出，`hidden: true` 暫緩收錄。限定稿放 `source/_works/poetry`、`essays` 或 `fiction`。公開書的限定稿可供所有人閱讀，只省略獨立文章入口。更改書籍 ID 和章節排序可能影響已存書籤。
- 便利貼在 [stickies.yml](source/stickies/stickies.yml)，狀態只有 public 會發布。上鎖便利貼改用 `source/_protected/stickies/slug/index.md`，密碼表鍵為 `stickies/slug`。
- `source/about`、`projects`、`goals`、`resources`、`links` 都有 Markdown 和 YAML。請保留資料結構並按 [內容欄位](src/content.config.ts) 編輯。目標進度可依 tasks 加總。HTML 包放在 `source/public/代號/index.html`，內部連結請用相對路徑。亦可另建 `src/pages/代號.astro` 並加入導覽。
- `source/_drafts/`、`draft: true` 或 `published: false` 的文章從正式建置排除。所有共用素材視為公開。使用 `node scripts/post.mjs locked "標題" slug` 建立上鎖文章，於 `source/_protected/.post-passwords.json` 填 slug 對應的閱讀密碼，絕對不要把密碼放在 front matter。只在可信環境建置，切勿公開原稿與密碼。靜態閱讀鎖無法撤銷已下載的副本，也無法阻止離線猜密碼。
- 示範網站可直接修改。若只需清空示例，建議在另一個目錄建立空站，再移入自己的作品。保留現有個站時，逐篇比對原稿後移除示例、同名素材夾、書目引用、限定稿、便利貼及 `observatory` 導覽與資料夾，另行更新 About、頁面清單和設定。

### 關於我 → 個人經歷

在 [source/about/timeline.yml](source/about/timeline.yml) 編輯分頁。每組的 `title` 是分頁名稱，`items` 是這一頁的記錄。分頁和記錄都照檔案順序顯示。

```yaml
groups:
  - title: 生活
    items:
      - date: "2025/10"
        title: 在碼頭記下月亮升起的時間
        category: 散步
        tags: [觀測, 湖畔]
      - date: "2025/09"
        title: 畫出秋季四邊形
        category: 日記
        tags: [觀測]
```

點「觀測」會看到兩筆，再選「散步」只剩第一筆。每筆填入 `date` 和 `title`，日期用引號包起來，以 `YYYY/MM` 或 `YYYY-MM` 開頭就能依月份篩選。`category` 可選一個分類，`tags` 可填多個標籤，兩者都能省略。分頁名稱、分類和每個標籤各限 1–40 字元。選項依該分頁的內容自動產生，和文章分類、標籤互相獨立。

**只顯示需要的篩選列。** 在 `groups` 同一層填入 `filters: { category: true, tag: false }`，所有分頁（含舊版）就只會顯示分類篩選列。若想在「生活」分頁也能按標籤篩選，請在該組的 `title` 下方加入 `filters: { tag: true }`，與 `items` 對齊。分頁沒指定的開關會沿用頂層值。兩個開關預設皆為 `true`，無選項的列會自動略過。

要隱藏兩列，填入 `filters: { category: false, tag: false }`。每筆經歷旁的分類和標籤仍公開顯示，也能照常使用月份篩選。注意篩選開關用單數 `tag`，記錄上的標籤清單用複數 `tags`。

在 `src/lib/site.json` 設定 `titles.experience` 可改區塊標題。空分頁會略過，空站只有 `groups: []`，不顯示經歷。想保留資料、暫時隱藏整個區塊，可將 `src/lib/appearance.json` 的 `features.timeline` 設為 `false`。

舊站可以繼續使用 `certificate`、`competition`、`activity` 陣列。若同時有 `groups`，自訂分頁會排在前面。要改舊分頁的名稱，將原陣列移到新分頁的 `items`，並移除舊鍵以免重複。新分頁直接顯示所填的分類文字，如 `camp` 可以一併改為「營隊」。

## English guide

The table above links to every editable setting and the complete field constraints. Edit UTF-8 files directly or use Studio. Keep the JSON keys you are not changing. Author settings, `source/`, custom CSS and additional page routes stay on the site during updates.

- **Language and metadata.** In `site.json` set `language` to `en` or `zh-TW`, choose positive page sizes, enable `tags` if needed and customize `titles`. Labels fall back to explicit Markdown titles and then the locale catalog. Navigation labels override page names. Designer hero text overrides `hero` and `subtitle`. Set feed language, title, author and description independently. Explicit identity overrides take priority.
- **Presentation.** In `presentation.json` choose system, light or dark and animated, still or plain skies. Saved reader preferences win. Clear a shortcut label to hide it. Adjust desktop and mobile type sizes, reading width, line height, spacing, sidebar and carousel interval. Visitor statistics require opt-in and contact a third-party service.
- **Design.** In `appearance.json`, edit `identity`, `pages`, `home`, `shelf`, `art`, `features`, `designer`, `fonts`, `webFonts`, `modules`, `blocks`, `syntax` and `images`. More specific categories take precedence over parent categories, then page-specific typography overrides both. Google Fonts are off by default. Image optimization affects only published copies. Keep all page identifiers and enable articles. Hidden navigation is public. Put local rules in `assets/custom.css`.
- **Services.** In `services.json` set an HTTP(S) origin and a separate `base` such as `/journal/`. Environment overrides win. Leave the three Giscus identifiers empty to disable comments. An optional contribution SVG URL must use HTTPS and contain `{theme}`. Use only public identifiers here. Leave unused social links empty in About. Skills and fields accept labels or objects with name, color, icon, symbol or a local image.
- **Publishing.** Filenames determine URLs. Set title, date, categories, tags, description, cover, series and order in front matter. Use the category file to map nested category paths to slugs, labels, tab names and display order. The site supports WikiLinks, embeds, KaTeX, diagram fences, footnotes and numbered Markdown blocks. Articles, fragments and fiction can be collected into books. Follow the linked examples and the [library schema](src/lib/library-schema.ts). Only public books include visible works. A book-only work inside a public book is public. Stickies require public status. Standalone HTML bundles live in `source/public/` and should use relative links.
- **Privacy.** Drafts under `_drafts` and posts marked `draft: true` or `published: false` are excluded. Shared images and HTML assets are public. Create a locked post with `node scripts/post.mjs locked "Title" slug` and keep its passphrase in the private `source/_protected/.post-passwords.json` map keyed by slug. Never include a password in the article header. Metadata and ciphertext are public, and downloaded material cannot be recalled.
- **Removing samples.** Create a separate blank site to start fresh. When retaining an edited sample site, compare each file before removing original sample posts, media, collection references, stickies, example pages and the observatory navigation entry. Never replace the whole content folder after writing your own work.

### About → Timeline

In [source/about/timeline.yml](source/about/timeline.yml), give each group a tab title and a list of entries. Tabs and entries appear in file order.

```yaml
groups:
  - title: Outdoors
    items:
      - date: "2025/10"
        title: Timed the moonrise from the pier
        category: Walks
        tags: [Stargazing, Lakeside]
      - date: "2025/09"
        title: Sketched the Great Square of Pegasus
        category: Journal
        tags: [Stargazing]
```

Select **Stargazing** to see both entries, then **Walks** to narrow it down to the first. Each entry needs a `date` and a `title`. Quote dates and start with `YYYY/MM` or `YYYY-MM` for month filtering. You can add one `category` and any number of `tags`. Use 1–40 characters per tab title, category or tag. Filters come from the entries on each tab, independently of post categories and tags.

**Choose which filter rows to show.** Add `filters: { category: true, tag: false }` at the same indentation as `groups` to show only the category row across all tabs, including older ones. To allow tag filtering on Outdoors, add `filters: { tag: true }` under that group's title, aligned with `items`. Each omitted switch inherits the top-level value. Both default to `true`. Empty rows disappear automatically.

Use `filters: { category: false, tag: false }` to hide both rows. Categories and tags on entries remain public, and readers can still filter by month. Use singular `tag` for the switch and plural `tags` for the list on an entry.

Set `titles.experience` in `src/lib/site.json` to rename the section. Empty tabs disappear. A blank site contains just `groups: []` and shows no timeline. To keep your entries while hiding the section, set `features.timeline` to `false` in `src/lib/appearance.json`.

Existing `certificate`, `competition` and `activity` arrays still work. Their tabs follow any custom groups. To rename an old tab, move its entries into a new group's `items` list and remove the old key to avoid duplicates. New groups display categories verbatim, so you can change a code like `camp` to “Summer camp” during the move.
