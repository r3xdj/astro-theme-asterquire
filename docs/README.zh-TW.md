# 星冊主題功能指南

[English](README.md) · **繁體中文** · [安裝主題](../README.zh-TW.md) · [設定索引](../CONFIGURATION.md) · [Cloudflare Pages 與 GitHub Pages 部署](pages.zh-TW.md) · [Asterquire Studio](https://github.com/r3xdj/asterquire-studio)

[建立個站](#建立個站) · [寫作與發布](#寫作與發布) · [分類與文章關聯](#分類與文章關聯) · [閱讀密碼](#閱讀密碼) · [長文閱讀位置](#長文閱讀位置) · [碎片](#碎片) · [文庫與小說](#文庫與小說) · [自介與資料頁](#自介與資料頁) · [便利貼](#便利貼) · [獨立頁面](#獨立頁面) · [版面設計](#版面設計) · [外部服務](#外部服務) · [搜尋與部署](#搜尋與部署) · [升級與回退](#升級與回退)

## 建立個站

在已核對版本的主題目錄執行 `node scripts/create.mjs ../my-site`。需要空站就加上 `--blank`，建立時會略過範例文章及觀測站。請選擇主題與既有網站之外的新資料夾，上一層目錄必須存在。要使用英文介面和英文預設頁名，可執行 `node scripts/create.mjs ../my-site --blank --lang en`。日後想看範例，可以用另一個名稱再建一站。

接下來都在**新建的個站**操作。依序執行 `cd ../my-site`、`npm ci`、`npm run dev`，打開 Astro 顯示的網址。建議使用 Node.js 24.24.0。Windows PowerShell 可將 `npm` 換成 `npm.cmd`。切換預覽模式前，按 Ctrl+C 停止目前的伺服器。

下列檔案連結開啟的是公開範例，實際編輯請使用個站中的相同路徑。檔案請用 UTF-8 儲存，只修改現有 JSON 中需要的欄位，改完設定後重新啟動預覽。若使用 Studio，請選取個站根目錄，檢查內容並確認信任後再編輯。切換編輯器前先儲存。

## 寫作與發布

1. 執行 `node scripts/post.mjs draft "屋頂上的夜晚" rooftop`，開啟 `source/_drafts/rooftop.md`，從第二個 `---` 下方寫正文。保留 `title`，補上 `description` 摘要及 `categories` 分類。代號不能與其他月份文章、文庫作品或獨立頁面重複。例如 `source/public/observatory/index.html` 已經使用 `/observatory/`。如果撞名，發布會停止，草稿和素材會留在原位。取名前可查閱[保留路徑](../src/lib/content-paths.mjs)。
2. 把 `moon.jpg` 放在原稿旁的 `rooftop/` 資料夾，內文用 `![月出](moon.jpg)` 插圖。若要當封面，填 `cover: moon.jpg`。共用圖片放 `source/img/`，以 `/img/jetty.svg` 這類路徑引用。即使只有草稿使用，共用圖片仍會公開。
3. 執行 `npm run dev -- --draft`，在本機打開預覽網址下的 `/rooftop/`，檢查圖片與排版。請勿對外開放草稿預覽，也不要上傳預覽檔案。
4. 停止預覽後執行 `node scripts/post.mjs publish rooftop`。原稿與素材會移到 `source/_posts/YYYY-MM/`，並依台北時間填入發布日期、移除草稿標記。文章網址仍是 `/rooftop/`。推送到會觸發部署的分支前，先核對實際內容。

若想直接建立公開文章，可以改用 `node scripts/post.mjs post "屋頂上的夜晚" rooftop`。把 `date` 改為未來日期**不會排程發布**。正式建置會排除 `source/_drafts/`、`draft: true` 或 `published: false` 的文章。需要置頂時加 `pinned: true`，創作日期另填 `writtenAt`。

**分享連結時**，公開文章優先使用 `cover`，沒有可用封面時會找正文第一張可用的圖片。建議使用公開的 JPEG 或 PNG。部署前請確認網站網址與子路徑正確。草稿與上鎖文章不提供分享圖。社群平台可能暫時沿用舊預覽。

### 表格

在表格前留一行空白。分隔列的冒號決定各欄對齊方式。下例的時間靠左、教室置中、座位數靠右。

```markdown
| 時間          | 教室  | 座位數 |
| :------------ | :---: | -----: |
| 09:00 - 10:30 | A12   |     24 |
```

短標籤與時間區間會保持在同一行，長說明會自動換行。螢幕放不下時，在表格內左右滑動，或按 Tab 將焦點移到表格後使用左右方向鍵。

### 數學、程式碼與自訂模組

對照[紙上的星軌](../source/_posts/2025-10/polar-paper.md)裡的行內公式 `$…$`、獨立公式 `$$…$$`、備註與站內 SVG。[把夜晚分成十二份](../source/_posts/2025-10/clock-dots.md)的程式碼圍欄以 `js dial.js` 指定語言與檔名。檔名可省略。要調整複製、摺疊或放大按鈕，請編輯 [appearance.json](../src/lib/appearance.json) 下 `features` 的 `copy`、`fold`、`zoom`。正文也能使用腳註、工作清單和 `tikzcd` 圖表。

開頭和結尾的冒號數量要配對。巢狀區塊的外層多加一個冒號。

```md
:::: theorem + 半徑相等
圓周上的每一點到圓心等距。

::: proof
由圓的定義可得。
:::
::::
```

內建 `thm` 也接受 `theorem`。標題前的 `+` 表示編號，`::: remark -` 可以省略標頭。想讓讀者自行展開證明，把 `features.proofOpen` 設成 `false`。只改定理的外觀時，在 `blocks` 裡加上 `"thm": {"shape":"outline","label":"定理"}` 即可。新增指令時，可從[預設模組清單](../src/lib/module-defaults.mjs)開始，或使用 Studio 的模組編輯器。`modules` 陣列會整份取代預設值，`[]` 代表全部停用。舊指令留在 `aliases`，需要共用編號的模組使用相同 `group`，編號格式要含 `{n}`。改完請重建一篇舊文，核對原有區塊與編號。

## 分類與文章關聯

| 想做的事 | 操作 | 檢查 |
| --- | --- | --- |
| 建立多層分類 | 填 `categories: [Math, Geometry]`。在 [category-settings.mjs](../src/lib/category-settings.mjs) 的 `categorySettings` 內加入 `'Math/Geometry': { slug: 'geo', label: '幾何', order: 1 }`。 | 開啟 `/categories/Math/geo/`。原稿保留分類原名，`tab` 可另外設定頁籤短名。 |
| 跨分類標籤 | 在 [site.json](../src/lib/site.json) 設定 `"tags": true`，原稿加上 `tags: [SVG, 座標]`。每個標籤最多 32 字元。 | 從 `/tags/` 點進各標籤。網址會編碼標點和大寫字母，請沿用網站產生的連結。 |
| 連載一個系列 | 每篇填相同 `series` 名稱，指定不同的非負整數 `order`，可以跳號預留空間。 | 開啟第一篇，檢查系列目錄及下一篇連結。`features.seriesOpen` 控制預設展開，`features.seriesNext` 控制前後篇導覽。 |
| 引用其他文章 | 使用 `[[clock-dots\|刻度程式]]` 或一般連往 `/clock-dots/` 的連結。用代號引用，日後改標題時仍能找到原文。 | 打開被引用的文章，檢查反向連結。確認 `features.backlinks` 已開啟。 |

若想直接顯示另一篇文章的段落，將 `![[polar-paper#找到北方|角度的選擇]]` 獨立成行。摘錄到下一個同級或更高層標題為止，省略錨點則嵌入全文。請選用已公開、能直接閱讀的原稿。摘錄內的再引用仍會保留連結。

打開 `/map/`，點一下節點定位，再點一次進入目的頁。拖曳背景平移，滑動滾輪縮放。鍵盤焦點在星圖上時可用方向鍵平移。點空白處取消選取。文章內的星圖定位入口由 `features.locate` 控制。

## 閱讀密碼

要建立會出現在文章列表的上鎖文章，執行 `node scripts/post.mjs locked "讀書會" reading-circle`。程式會在 `source/_protected/_posts/YYYY-MM/` 建立原稿與同名素材夾。開啟或建立 `source/_protected/.post-passwords.json`，在 JSON 物件內用 `reading-circle` 作為鍵，值為獨立的非空密碼字串。請勿把密碼寫入文章標頭或可能公開顯示的 `message` 提示。

不列在文章清單的頁面可放 `source/_protected/room/index.md`，密碼鍵填 `room`。上鎖便利貼放 `source/_protected/stickies/room/index.md`，密碼鍵填 `stickies/room`。請填上 `title` 與引號括住的 `date`。私人圖片放在頁面旁或上鎖文章的專屬素材夾，用相對路徑引用。

在可信任的本機建置，開新的瀏覽器工作階段，輸入密碼前先確認出現閱讀鎖。從內文挑一段有辨識度的文字，核對公開 HTML、訂閱與搜尋都找不到。**網址、標題、日期、分類與提示可能公開。** 靜態閱讀鎖無法阻止離線猜密碼，也無法撤回已下載的副本。機密內容請勿上站。被 Git 忽略的原稿和密碼表要另外私下備份。遠端建置若沒取得這些檔案，就不會產生相應的上鎖頁。

## 長文閱讀位置

一般文章和散文估讀時間達三分鐘時，標題下方會有「記住閱讀位置」，預設關閉。按下後往下讀幾段，先離開再回來，按「繼續閱讀」就能回到上次的段落。從目錄連到特定標題，或按瀏覽器的上一頁，仍依原本的位置開啟。只有按下「繼續閱讀」才會跳到儲存的位置。

- 「清除此篇位置」只移除目前這一篇的紀錄。再往下讀會記住新位置。「關閉並清除所有長文位置」會停止記錄，並移除這個瀏覽器中本站的長文位置，小說書籤會保留。
- 最多保留 40 篇，瀏覽器的本機儲存空間只記錄文章識別碼與內文版本的雜湊值、區塊序號及位置比例。這項功能不儲存標題、內文或閱讀時間，也不傳送進度到伺服器。同源網站的其他腳本可以讀取本機儲存空間。在共用電腦上，離開前請關閉並清除位置。
- 內文變更時，下次開啟會清除舊位置。更改文章代號或網站儲存鍵後，會另外建立紀錄。瀏覽器若禁止本機儲存，依然可以閱讀。
- 作者可執行 `npm run build` 再用 `npm run preview` 試讀。上鎖文章、草稿和編輯預覽不記錄位置。小說與合集沿用各自的章節和書籤功能。

## 碎片

想在首頁「碎片」側欄顯示作品集篇目，請在 [site.json](../src/lib/site.json) 加入 `"includeCollectionWorks": true`。省略或設為 `false` 即可關閉。輪播和隨機模式會交錯選取最新碎片與依書架順序排列的公開篇目，選文上限沿用 `shelf.limit`。同一篇收進多本書只選一次。有獨立文章就開啟原文，作品集限定篇目會直接翻到第一本公開收錄它的書中對應章節。草稿、上鎖文章及隱藏篇目不會透過書籍選入。固定與手動字卡仍依原本指定的來源顯示。

在文章第一層分類填 `Fragments`，再依下表設定 `fragment`。請分別打開 `/categories/Fragments/` 的卡片和文章全文核對。

| 版型 | 寫法 |
| --- | --- |
| `postcard` | 短文後另起一段署名或寫地點，參考[十月的風](../source/_posts/2025-10/air.md)。 |
| `poem` | 每行寫一句，詩節之間留空行，可用 `cover` 加上配圖。參考[小燈](../source/_posts/2025-10/lamp.md)。 |
| `essay` | 把重要句子放在開頭，卡片會摘錄前幾段。 |
| `photo` | 第一段只放一張圖片，圖說寫在下方。 |
| `carousel` | 可先寫一段引言，再寫至少兩個獨立的 Markdown 引用區塊。區塊之間空一行，保持結構簡單，完成後用卡片箭頭翻頁。 |

寫作品心得時可新增 `work` 物件，在裡面填作品的 `title`、選填的 `creator` 與 `label`。`links` 以顯示名稱為鍵，值為 HTTP 或 HTTPS 網址。讀者可在卡片打開作品連結。文章自身的 `title` 仍是心得標題。

## 文庫與小說

**發布小說**時可參考[最後一班郵車](../source/_posts/2025-10/mail.md)。文章加上 `categories: [Fiction]` 和 `novel` 物件。連載用 `status: serial`，可在 `next` 預告下回。完結後改成 `status: complete`。每個 `##` 標題開啟新章，沒有二級標題時全篇視為一章。`scenes` 陣列依章節指定光景，可選 `auto`、`rain`、`dawn`、`dusk`、`night` 或 `none`。開啟文章後，試著從目錄切換章節。

**編成一本書**時，先從 [library.json](../source/_collections/library.json) 複製完整的 `before-dawn` 物件，放到 `books` 陣列。空站也可從連結中的範例開始，記得在發布前換成自己的作品代號。`notes` 陣列與 `books` 保持同一層。

1. 先把 `visibility` 設為 `draft`，取一個不重複的 `id`，使用小寫英文字母、數字與連字號。編輯 `title`、`author`、`subtitle`、`dedication`、`preface`、`afterword`。未用的選填文字留空字串。`type` 可選 `poetry`、`essays`、`novels` 或 `collections`，`status` 選 `ongoing` 或 `complete`。封面、字型、季節和氛圍可查[書目欄位](../src/lib/library-schema.ts)。
2. 各輯填 `title`，在 `works` 按閱讀順序列出各篇的 `slug` 和布林值 `hidden`。同一本書內一篇只能列一次。隱藏書中某篇不會撤下已公開的獨立文章。
3. 若希望某篇只收進合集，不建立獨立文章網址，請在 `source/_works/poetry/`、`essays/` 或 `fiction/` 中新增含 `title` 的 Markdown 原稿，參考[留白](../source/_works/poetry/margin.md)。檔名去掉 `.md` 就是作品代號。限定稿只要被任一本公開書收錄並顯示，就**人人可讀**。此類原稿不支援密碼。
4. 確認後將 `visibility` 改為 `public` 並建置。示例書網址是 `/library/collections/before-dawn/`，請換成自己的書籍代號。逐篇點開，核對順序。

**閱讀作品集**時，[目錄頁](https://asterquire.pages.dev/library/collections/before-dawn/#volume-intro)與「目錄與書籤」都按輯列出篇目。獻詞（`dedication`）只在目錄頁的標題上方顯示，不另加標題。填寫 `preface` 才會產生獨立的[序](https://asterquire.pages.dev/library/collections/before-dawn/#preface)頁。序文留空時直接從第一篇開始。已有閱讀進度時可從封面繼續上次的篇章。即使使用連續閱讀，也可以從文末按「目錄」返回。封面的「書籤」直接開啟收藏段落。閱讀途中打開目錄，可對照目前篇目與輯名。手機翻頁前也能看見前後兩篇的篇名。

**分享單篇**時，從目錄點開篇目後複製網址，例如[《在天亮以前》〈留白〉](https://asterquire.pages.dev/library/collections/before-dawn/#work-margin)。只要書籍代號和作品代號維持不變，重排後 `#work-margin` 仍指向同一篇。舊式 `#chapter-3` 連結仍會開啟當時排在第三位的可見篇目。

**時間書架**可在 [site.json](../src/lib/site.json) 加入 `"includeCollectionWorksInTimeline": true`，顯示公開書籍中可見的作品集限定篇目。跨書收錄只顯示一次，點選後翻到第一本公開收錄的書。依寫作日 `writtenAt` 排序，未註日期的限定作品排在最後。這項設定與首頁碎片的 `includeCollectionWorks` 互相獨立。範例站兩者皆開啟，空白站皆關閉。既有網站沿用原設定，未設定的項目預設關閉。

在 Studio「序與跋」填寫後記，或編輯書籍的 `afterword` 欄位。讀者能從目錄或末篇下方打開[獨立的後記頁](https://asterquire.pages.dev/library/collections/before-dawn/#afterword)。連續閱讀也會在末篇停下。後記不占篇號，不影響書籤與正文進度。留空時不會出現後記連結。

新詩在原稿設定 `fragment: poem`，需要配圖時可加上 `cover: /img/margin.svg`。空間足夠時圖與詩並排，窄螢幕上下排列。用空行分隔詩節。已知寫作日期可填 `writtenAt`。留空時，已發布的新詩與散文會標明發布日期。沒有日期的限定作品只顯示署名。

詩行預設靠左。可在每篇 Markdown 開頭的兩行 `---` 之間加入 `poemAlign: center` 置中，或用 `poemAlign: right` 靠右。刪除這一行或填 `poemAlign: left` 即可恢復靠左。詩卡、單篇文章和文庫都會沿用同一設定。單獨預覽文庫限定新詩時，採用書架上第一本收錄且未隱藏該詩的書所設定的字型。尚未收錄時使用霞鶩文楷。若要確認其他版本的字型，請開啟該書預覽。

文庫也會列出小說，以及沒有作品心得卡的獨立詩作和散文。在 `notes` 裡新增一筆記錄，填 `slug`、`quotes`、`note`、`date`（ISO 日期或空字串）與 `listing`（`auto`、`show` 或 `hide`）。摘句請使用原文。到 `/library/works/` 和 `/library/timeline/` 檢查結果。在時間軸按年份可跳到對應時期。變更列出方式不會變更文章的存取權。如果書架上找不到新書，請確認至少收錄一篇已發布且未隱藏的作品。

**書籤與續讀**可在閱讀器中操作。選一章，讀到某段時按書籤按鈕。打開閱讀面板即可跳至書籤、移除書籤、標記章節已讀，也能調整字級、行距、紙色和光景。重新整理後試用續讀。進度保存在目前瀏覽器，清除網站資料、換網域或換瀏覽器都可能找不到舊記錄。請盡量保留文章與書籍代號。同網域改子路徑時，可在 [services.json](../src/lib/services.json) 沿用先前的 `readerKey` 和 `themeKey`。

## 自介與資料頁

編輯[關於我](../source/about/index.md)，保留必要欄位，填寫 `name`、`handle`、`headline`、`summary`、`avatar` 與下方 Markdown 自介。每個社群欄位可填完整 HTTPS 個人頁網址，不用的欄位留空字串。`appearance.json` 省略 `identity.author` 時，文章沿用 `name`。省略 `identity.penName` 時，文學作品沿用文章作者。

領域 `fields` 和技能 `skills` 可填名稱或物件。例如 `{ name: 素描, symbol: "✎", color: "#8068ac" }` 自訂圖文，`{ name: 製圖, icon: Python }` 使用[內建圖示](../src/lib/profile-icons.ts)。要用自己的圖片，可把有使用權的圖檔放入 `source/img/`，`image` 填如 `/img/jetty.svg` 的站內路徑。請在深淺模式下都檢查對比。

舊站用純文字或明示的 `icon` 指向已下架圖示時，會保留原圖。新增同名的自訂領域時，用 `{ name: 素描 }` 這種寫法。名稱未對應目前的內建項目時，預設顯示首字，可另填 `symbol` 或 `image`。

各資料頁的標題與引言在 `source/<頁名>/index.md`，清單則寫在對應的 YAML。注意縮排。完整規則見[內容欄位](../src/content.config.ts)。

| 頁面 | 操作與檢查 |
| --- | --- |
| [個人經歷](../source/about/timeline.yml) | 在 `groups` 新增一個分頁，用 `title` 命名。每則 `items` 填 `date` 和 `title`，可自訂 `category` 及多個 `tags`，例如 `category: 計畫`、`tags: [協作, 設計]`。到「關於」切換分頁，試按分類和標籤篩選。舊版三組資料可保留。 |
| [專案](../source/projects/projects.yml) | 各項填 `title`、`kind`、`description`，可加 `details`、`note` 或含 `label` 與 `url` 的 `links`。從 `/projects/` 點開連結。 |
| [目標](../source/goals/goals.yml) | 設 `title`、`period` 和 `status`。`progress` 內填 `completed` 與正整數 `total`。若有 `tasks`，會優先加總各項的進度，每項另填 `title`。檢查進度條，完成後明確設定 `achieved`。 |
| [資源](../source/resources/resources.yml) | 新增 `title`、`url` 和 `kind`，可補 `badge`、`description`、`note`。逐一檢查目錄連結。 |
| [友站](../source/links/friends.yml) | 在 `friends` 中填 `name` 和 `link`，另可加 `avatar` 與 `descr`。開啟 `/links/`，點中央星星隨機選一位友站，按 Esc 清除選取，也可改用列表模式。 |

**替單一專案加圖示。** 開啟 `source/projects/projects.yml`，找到想調整的專案，在與 `kind` 相同的縮排層級加一行 `icon: Astro`，即可使用[內建圖示](../src/lib/profile-icons.ts)。也可以改成單一符號，例如 `icon: "🧭"`。若要用自己的圖片，把檔案放在 `source/img/projects/compass.svg`，填入 `icon: /img/projects/compass.svg`。不必加網站子路徑，也不支援外部網址。到 `/projects/` 預覽。刪除 `icon` 就能恢復原本的標題排版。找不到圖片時，建置會顯示警告，卡片只顯示標題文字。

**讓專案和文章互相連結。** 在專案的 `kind` 旁加一行 `relatedArticles: [part-one, part-two, field-notes]`。填入文章檔名，不含日期資料夾或 `.md`。清單順序就是專案卡上的閱讀順序。同一篇文章能連到多個專案，文末會自動出現各專案卡的連結。除了技術系列文，也能選活動心得或製作筆記。

網站只列出公開且未上鎖的文章。找不到的代號會留在原稿，網站略過不顯示。停用專案頁也會隱藏文末連結。在 Studio 以外改文章網址代號時，請同步更新清單。若要把舊代號用於無關的新文章，請先解除舊關聯。

**在 Markdown 使用 HTML。** 可以混用標題、清單、表格、`<details>`、`<kbd>`、連結和圖片。網站依[各標籤的允許清單](../src/lib/content-html.mjs)保留排版與必要屬性，不執行文章內的腳本，也不套用事件處理器或行內樣式。HTML 教學請用程式碼區塊。互動作品可連到獨立頁面，或使用 Studio 的沙箱嵌入功能。獨立頁面的程式碼需另外審查。這些規則在顯示內容時套用，不會改寫原稿。從舊版升級時，先在副本建置並檢查用過自訂 HTML 的文章、資料頁與上鎖文章。若版面依賴行內樣式，請把樣式移到 `assets/custom.css`，並對照允許清單確認可用的元素與屬性。

**調整經歷篩選列。** 在 `timeline.yml` 最上方加一行 `filters: { category: false, tag: true }`，再到「關於」確認分頁上方只有標籤篩選列。要在某分頁恢復分類篩選，與該分頁的 `items` 對齊加上 `filters: { category: true }`。兩個開關預設開啟，分頁未指定的選項沿用頂層值。關閉後，記錄上的分類和標籤仍會公開顯示。

專案、目標和資源都採 `groups` 分組，每組有供頁內連結使用的固定 `id`、標題 `title` 和項目陣列 `items`。

## 便利貼

編輯 [stickies.yml](../source/stickies/stickies.yml) 的 `intro` 和 `notes`。每張便利貼都要有不重複的小寫 `id`、用引號括住的 `YYYY-MM-DD` 日期 `date`、`text` 和 `state`。只有 `public` 會上板。草稿填 `draft`，收起已張貼的內容可改成 `archived`。兩者仍存在原始檔內。另可填 `title`、`label`、`pinned` 和 `color`（`sky`、`mint`、`rose`、`violet` 或 `sand`）。到 `/stickies/` 確認置頂項目排在前面。便利貼不進入全站搜尋。請在板上使用文字搜尋和標籤篩選，點日期取得固定連結。上鎖便利貼請依[閱讀密碼](#閱讀密碼)操作。

## 獨立頁面

[觀測站](../source/public/observatory/index.html)是位於 `/observatory/` 的獨立 HTML 頁面。把它的目錄複製到 `source/public/` 下，取一個未使用的路徑。修改標題、正文、導覽和相對路徑素材。例如建好 `source/public/garden/index.html` 後，在 [navigation.json](../src/lib/navigation.json) 陣列尾端加入 `["/garden/", "花園"]`。直接開網址、從選單進入，再按頁內連結回首頁。移除時要一起移除資料夾和導覽項目。若已公開的頁面改了網址，且主機支援轉址規則，可在 `source/public/_redirects` 加入 301 轉址，部署後核對新舊網址。這裡的檔案直接公開，並與網站共用來源，請只放可信任的程式。

## 版面設計

從 [site.json](../src/lib/site.json) 設定介面語言 `language`（`en` 或 `zh-TW`）、`hero`、`subtitle`、`homeTitle`、`description` 和各頁的 `titles`。`homePageSize` 與 `archivePageSize` 請用正整數。切換語言會更換介面，原稿和自訂標籤仍保留原文。

在 [presentation.json](../src/lib/presentation.json) 設 `brand`、`footer`、`theme`（`system`、`light` 或 `dark`）、`sky`（`animated`、`still` 或 `plain`）與 `sidebar`。打開一篇長文，在寬窄畫面對照調整 `desktopSize`、`mobileSize`、`lineHeight` 和 `articleWidth`。讀者的明暗偏好優先，檢查預設配色時請使用新的瀏覽器設定檔。

編輯 [appearance.json](../src/lib/appearance.json) 時保留 `version: 1`。

- **選單**依 `pages` 的順序排列，每個內建 ID 保留一次。`nav` 控制入口，`enabled` 控制路由。請保持 `articles` 啟用。隱藏選單無法限制讀取。若只要改引言，在 [page-intros.json](../src/lib/page-intros.json) 內修改 `text`，保留 `default`。
- **首頁**要固定顯示示例詩作時，把 `home.fragments` 設為 `fixed`，`home.story` 填 `lamp`。固定便利貼則把 `home.board` 設為 `fixed`，`home.note` 填 `light`。也可以選 `latest`、`rotate`、`random` 或 `link`。想加捷徑，在 `home.links` 填 `label`、`href` 與 `newTab`。
- **字卡**的 `shelf.mode` 可選 `auto`、`manual` 或 `mixed`。在 `cards` 加入 `source`（代號或 `work/代號`）、`start`、`lines`、`title`、`signature` 和 `text`。起始行從 1 算起。手填文字視為可公開內容。輪播由 `presentation.json` 的 `autoplay` 和 `seconds` 控制。
- **長文章**可在 `features` 開啟 `toc`、`tocNumbers` 與 `tocProgress`，顯示目錄、章節編號和閱讀進度。把 `articlePermalink` 設成 `true` 可在文末複製文章連結。請用有多層標題的文章核對。
- **排版與圖片**可在 `fonts` 按 `article`、`code` 等用途選字型。例外規則放入 `overrides`，填 `by`、`target` 和 `family`。要換標誌或明暗背景，請調整 `art.logo`、`art.light` 與 `art.dark`。開啟 `images.enabled` 後，請在實際顯示尺寸比較建置圖片。額外樣式寫進 [custom.css](../assets/custom.css)。

### 移動區塊

在 Studio 的視覺設計器移動區塊，可比較手機和桌面布局。若要手動開始，可將 `appearance.json` 內選用的 `designer` 設為下列物件。已有設計時請先備份。

```json
{
  "main": [
    {"id":"hero","kind":"hero","hidden":false},
    {"id":"feed","kind":"feed","hidden":false}
  ],
  "sidebar": [
    {"id":"profile","kind":"profile","hidden":false},
    {"id":"board","kind":"board","hidden":false},
    {"id":"shelf","kind":"shelf","hidden":false}
  ],
  "side":"right",
  "phoneSide":"bottom",
  "tokens":{"light":"#5054aa","dark":"#b7baff","radius":14,"gap":20,"width":1024,"leading":1.8},
  "article":"article",
  "overrides":{"clock-dots":"wide"},
  "categories":{"Math":"notebook"}
}
```

上述設定會將手機版側欄排在文章清單下方。要讓便利貼排在自介前面，把 `sidebar` 內的 `board` 物件移到 `profile` 前。五個內建區塊都要保留一次，`hero` 和 `feed` 留在 `main`，文章清單須保持可見。新增 `text` 或 `divider` 時給它獨立的 `id`。只改手機版時在區塊內設 `phone`。若要排其他頁面，請保留 [designPages](../src/lib/appearance-schema.ts) 所列該頁所有原生區段。有 `content` 的頁面須保留其可見狀態。

開啟 `/clock-dots/` 和 `/polar-paper/`，分別核對寬版與筆記本版。文章代號的設定優先，其次是符合的最深分類，最後才採全域 `article` 布局。小說與碎片各有自己的閱讀版面。

## 外部服務

在 [services.json](../src/lib/services.json) 的 `siteUrl` 填寫含 HTTP(S) 的網站來源，不帶子路徑。`base` 填 `/`，或主機已掛載的 `/notes/` 之類路徑。`icon` 填站內圖示路徑。環境變數 `SITE_URL` 與 `SITE_BASE` 優先。請勿在這些檔案內放入任何憑證。

- **留言**需從 [Giscus](https://giscus.app/) 取得公開的 `repo`（`owner/name`）、`repoId` 與 `categoryId`，一起填入 `giscus`。確認 `features.comments` 已開啟，捲到文章留言區檢查。請盡量保留 `mapping`，以免文章對應到不同討論串。停用時三欄一起清空。
- **貢獻圖**可從自介的 GitHub 個人頁網址取得帳號，或在 `identity.github` 直接填帳號。將 `contributions` 設成相容的動態 SVG HTTPS 網址樣板，`{theme}` 代表 `light` 或 `dark`。開啟 `features.contributions`，在自介檢查兩種配色與備用連結。樣板留空即可停用。
- **訪問統計與字型**預設不向這些外部服務發送請求。在 `presentation.json` 啟用 `statistics` 或在 `appearance.json` 啟用 `googleFonts` 前，請確認第三方請求的隱私影響。自備字型須有發布授權。

### 訪客與瀏覽次數

把 `statistics` 設為 `true`，並在首頁保留個人簡介區塊。文章與字數在建站時統計，訪客與瀏覽次數由[不蒜子](https://busuanzi.ibruce.info/)在各頁計算，包含文章頁。若只看到文章和字數，請確認 `siteUrl` 或 `SITE_URL` 的通訊協定與主機名稱符合正式站。Studio 預覽及其他網域不載入計數服務。

網站可以先完成載入。等候 4 秒後會提示統計回應較慢，20 秒後顯示「暫時無法取得」。若資料稍後送達，數字仍會自動更新。腳本下載失敗時可按「重試」。計數已開始時，主題不會再次送出請求，以免同一次瀏覽被計算兩次。

## 搜尋與部署

1. 執行 `npm test` 檢查已安裝的主題檔案，再依序執行 `npm run check`、`npm run build`、`npm run preview`。正式建置會產生 Pagefind 索引，請從預覽網址查驗搜尋。
2. 在首頁輸入欄外按 `/`，輸入公開文章裡的字詞並切換分類頁籤。要搜尋整站，使用全站搜尋按鈕。若無法使用，確認 `features.search`、重新建置，並檢查設定的子路徑下是否有 `pagefind/pagefind.js`。
3. 打開 `/archives/`、`/rss.xml`、`/atom.xml`、`/sitemap.xml` 和 `/robots.txt`。可在 `site.json` 填寫 `feedTitle`、`feedAuthor`、`feedDescription` 和 `feedLanguage`。確認列出的文章日期與網址。隱藏 RSS 按鈕仍可直接讀取訂閱檔。
4. 依[部署指南](pages.zh-TW.md)設定 Pages。本機上傳只選已審核的 `dist/`。Git 部署選個站根目錄，建置指令填 `npm run build`。預覽環境留空 `SITE_INDEXABLE`，正式站準備好才設為 `1`。到正式主機核對部署提交、深層文章連結、404 和搜尋。

## 升級與回退

Theme 0.2.5-beta 維持格式 1。主題和編輯器獨立編號，也可以使用其他 Markdown 編輯器。

使用 **Studio 0.3.2-beta** 時，先儲存、停止預覽並備份個站。在啟動畫面檢查既有網站，再選「建立新站或更新主題 → 升級與回退」。選取已核對版本的獨立 Theme 資料夾，按「預覽差異」檢查衝突及設定，確認後選「建立備份並在本機套用」。重新開啟並預覽網站，再決定是否提交與推送。若要復原，請在編輯核心檔案前選「回退至上次備份」。

儲存檔案、關閉預覽與 Studio，備份整個個站，包含 Git 忽略的原稿。在**獨立的主題目錄**切換至 `v0.2.5-beta`，核對完整提交 SHA。請用這份主題工具預覽差異和套用更新，尤其是從 0.1 升級時。回到含有 `theme.lock.json` 的**個站目錄**執行下列指令。

```sh
node scripts/theme.mjs verify
node ../astro-theme-asterquire/scripts/theme.mjs plan ../astro-theme-asterquire --site .
```

核對 `from`、`to`、`commit`、檔案清單與 `settings`。若提交顯示為空值，代表無法確認版本來源。將變動的預設值與個站設定比較。先另存自訂內容，解決 `conflicts` 列出的衝突。確認無誤再執行下列指令。

```sh
node ../astro-theme-asterquire/scripts/theme.mjs apply ../astro-theme-asterquire --site .
npm ci --include=optional
npm test
npm run check
npm run build
npm run preview
```

個站的 `npm test` 會依 `theme.lock.json` 核對已更新的核心。請同時保留對應的 `package.json` 與 `package-lock.json`。若主題鎖檔遺失或損壞，請從同一個站的相應備份復原，切勿套用其他個站的鎖檔。

推送前檢查 Git 差異、舊網址與自訂版面。更新工具會保留作者內容與個站設定。最近一次更新的本機回退點在 `.asterquire-backups/previous.json`。需要回退時先關閉伺服器，執行 `node scripts/theme.mjs rollback`，以 `npm ci` 重裝，再重新檢查與建置。若升級後改過相關檔案，請先另存修改並處理衝突。本機回退不會改變已部署的網站。
