# Asterquire Theme feature guide

**English** · [繁體中文](README.zh-TW.md) · [Install the theme](../README.md) · [Configuration reference](../CONFIGURATION.md#english-guide) · [Cloudflare Pages & GitHub Pages](pages.md) · [Asterquire Studio](https://github.com/r3xdj/asterquire-studio)

[Start](#start) · [Write](#write) · [Connect posts](#connect-posts) · [Reading locks](#reading-locks) · [Reading positions](#reading-positions) · [Fragments](#fragments) · [Books and fiction](#books-and-fiction) · [Profiles and directories](#profiles-and-directories) · [Stickies](#stickies) · [Standalone pages](#standalone-pages) · [Layout](#layout) · [Services](#services) · [Search and publishing](#search-and-publishing) · [Updates](#updates)

## Start

In a trusted checkout of the theme, run `node scripts/create.mjs ../my-site`. Add `--blank` to start without the example writing or Observatory. Choose a new folder outside the theme and any existing site. For an empty site with English page titles, run `node scripts/create.mjs ../my-site --blank --lang en` instead. To explore the examples later, create a second site with a different name.

Run the remaining commands in **your generated site**, starting with `cd ../my-site`, `npm ci` and `npm run dev`. Use Node.js 24.24.0 and substitute `npm.cmd` in Windows PowerShell. Follow the link printed by Astro. Stop the preview with Ctrl+C before changing modes.

The file links below open the public examples. Edit the corresponding paths in your own site. Save UTF-8 files, merge settings into existing JSON objects and restart the preview after changing configuration. In Studio, open the same folder, inspect its files and confirm trust before editing. Save pending changes before switching editors.

## Write

1. Run `node scripts/post.mjs draft "A night on the roof" rooftop`. Edit `source/_drafts/rooftop.md` below the second `---`. Keep `title`, add a short `description` and set `categories`. Use a unique slug across all months, books and standalone pages. A page at `source/public/observatory/index.html` already uses `/observatory/`. If a conflict blocks publication, your draft and photos stay in place. Check the [reserved routes](../src/lib/content-paths.mjs) before choosing one.
2. Put `moon.jpg` inside the adjacent `rooftop/` directory. Insert `![Moonrise](moon.jpg)` in the body. Set `cover: moon.jpg` for the cover. For shared images use `source/img/` and a path such as `/img/jetty.svg`. Shared files are public even when only a draft links to them.
3. Run `npm run dev -- --draft`. Check the draft at `/rooftop/` on this machine. Keep the server local. Never publish its preview files.
4. Stop the preview. Run `node scripts/post.mjs publish rooftop` to move the text and media into `source/_posts/YYYY-MM/`. This sets the current Taipei date and removes draft flags. The URL stays `/rooftop/`. Review the result before pushing to a deployment branch.

For an immediately listed source file, use `node scripts/post.mjs post "A night on the roof" rooftop` instead of the draft steps. A future `date` does **not** schedule publication. Production excludes `source/_drafts/`, `draft: true` and `published: false`. Set `pinned: true` for a featured post. Use `writtenAt` for a separate creation date.

**Link previews** use the post’s `cover`, then the first eligible image in the body. Use a public JPEG or PNG for broad support. Check the site URL and base path before deploying. Locked posts and drafts never supply a preview image. Social apps may cache an earlier card.

### Tables

Leave a blank line before the table. Use colons in the separator row to align a column. In this example the room is centered and the count is right-aligned.

```markdown
| Time          | Room | Seats |
| :------------ | :---: | ----: |
| 09:00 - 10:30 | A12  |    24 |
```

Short labels and times stay together. Longer descriptions wrap. On narrow screens swipe inside a wide table, or focus it with Tab and press the left or right arrow key.

### Equations, code and custom blocks

Open [Polar paper](../source/_posts/2025-10/polar-paper.md) to compare inline `$…$`, display `$$…$$`, a remark and a local SVG. [Clock dots](../source/_posts/2025-10/clock-dots.md) uses a code fence with `js dial.js` as its opening info string. Add a language for highlighting and an optional filename. Under `features` in [appearance.json](../src/lib/appearance.json), `copy`, `fold` and `zoom` control the code tools. Markdown also supports footnotes, task lists and `tikzcd` diagrams.

Use matching fences to group an argument. Give a nested outer block more colons than the inner one.

```md
:::: theorem + Equal radii
Every point on a circle has the same distance from its center.

::: proof
This follows from the definition of a circle.
:::
::::
```

The default `thm` command accepts `theorem` as an alias. A leading `+` requests numbering. Use `::: remark -` to omit the heading. Set `features.proofOpen` to `false` to collapse proofs initially. To restyle just one block, merge `"thm": {"shape":"outline","label":"Theorem"}` into `blocks`. For new commands, start from the [default module list](../src/lib/module-defaults.mjs) or use Studio’s module editor. The `modules` array replaces the defaults and `[]` disables them. Keep old commands in `aliases`, share a `group` for a common counter and include `{n}` in the numbering pattern. Rebuild an older article and check that its blocks still render.

## Connect posts

| Goal | Change | Check |
| --- | --- | --- |
| Nest a category | Use `categories: [Math, Geometry]`. In [category-settings.mjs](../src/lib/category-settings.mjs) add `'Math/Geometry': { slug: 'geo', label: 'Geometry', order: 1 }` inside `categorySettings`. | Open `/categories/Math/geo/`. Keep the original category names in Markdown. Use `tab` for a shorter tab label. |
| Link across categories | Set `"tags": true` in [site.json](../src/lib/site.json) and add `tags: [SVG, Coordinates]` to posts. Each tag can contain up to 32 characters. | Follow the generated links from `/tags/`. Tag IDs encode punctuation and uppercase letters. |
| Build a series | Give posts the same `series` name and distinct nonnegative `order` numbers. Leave gaps for later additions. | Open the first post. Check the series list and next link. `features.seriesOpen` expands the list and `features.seriesNext` controls navigation. |
| Cite another post | Write `[[clock-dots\|Dial code]]` or a normal link to `/clock-dots/`. A slug remains stable when a title changes. | Open the target and check its backlinks. Keep `features.backlinks` enabled. |

For an excerpt, put `![[polar-paper#找到北方|Angles]]` on a line by itself. It includes the section up to the next heading of the same or higher level. Omit the anchor to include the article. Use public, readable targets. Nested references stay links.

Visit `/map/` to follow connections. Select a node to center it, then select it again to open the destination. Drag the background to pan, scroll to zoom or focus the map and use the arrow keys. Click empty space to clear a selection. The article’s map shortcut depends on `features.locate`.

## Reading locks

For a listed locked post, run `node scripts/post.mjs locked "Reading circle" reading-circle`. It creates a Markdown file in `source/_protected/_posts/YYYY-MM/` and a matching image directory. In `source/_protected/.post-passwords.json` create or extend a JSON object with `reading-circle` as the key and a unique, nonempty password string as its value. Never put the password in the article header or its optional public `message`.

For a page outside the article list use `source/_protected/room/index.md` with the key `room`. For a locked sticky use `source/_protected/stickies/room/index.md` with the key `stickies/room`. Include `title` and a quoted `date`. Keep private images next to the page or in the locked post’s own media directory and use relative links.

Build locally. Open the page in a fresh browser session and check the locked view before entering the password. Verify that a distinctive private phrase is absent from public HTML, feeds and search. **The URL, title, date, categories and prompt may be visible.** Static locks allow offline guessing and cannot revoke copies. Keep confidential material off the site. Back up the ignored originals and password file privately. A Git build without these files cannot publish the locked page.

## Reading positions

On an ordinary article or essay with an estimated reading time of at least three minutes, select **Remember reading positions** under the heading. It starts off. Scroll down, open another page, then revisit the article. **Continue reading** takes you back to the saved paragraph. Opening a link to a heading or using the browser’s Back button still works as usual. The site never jumps to a saved paragraph on its own.

- **Clear this article** removes one position. Scroll again to save a new one. **Turn off and clear article positions** stops saving and removes all of this site’s article positions in the current browser. Novel bookmarks are separate.
- The browser keeps up to 40 positions in local storage. Each has a digest of the article identifier and rendered text, a block number and two ratios. The theme stores no title, body or reading time and sends no progress to a server. Other scripts on the same origin can access local storage. On a shared device, turn off saving before you leave.
- If the body changes, the saved position is discarded on the next visit. Changing the URL slug or the site's storage prefix starts a separate record. A browser that blocks local storage can still read the page.
- To try it as an author, run `npm run build` and `npm run preview`. Locked posts, drafts and editor previews do not record positions. Novels and collections keep their own chapter controls.

## Fragments

To include pieces from public books in the homepage sidebar, add `"includeCollectionWorks": true` to [site.json](../src/lib/site.json). Omit it or set it to `false` to keep the regular selection. In rotation and random mode the automatic selection alternates recent fragments with visible pieces in bookshelf order, up to `shelf.limit`. A piece appears once even if several books include it. Standalone posts open their own page. Book-only pieces open the chapter in the first public book that shows them. Drafts, locked posts and hidden chapters stay out. Fixed and manual cards keep their own sources.

Start with a post whose first category is `Fragments`. Set `fragment` to one of the following values. Check the card in `/categories/Fragments/` and the full article separately.

| Style | How to write it |
| --- | --- |
| `postcard` | Keep it short, with a separate sign-off paragraph. See [Air](../source/_posts/2025-10/air.md). |
| `poem` | Use line breaks within a stanza and a blank line between stanzas. A `cover` adds artwork. See [Lamp](../source/_posts/2025-10/lamp.md). |
| `essay` | Lead with the key paragraph. The card takes an excerpt from the first paragraphs. |
| `photo` | Put one image alone in the first paragraph and the caption below. |
| `carousel` | Optionally open with a paragraph, then write two or more separate Markdown blockquotes. Leave an empty line between quotes. Keep the structure simple and use the arrows on the card. |

For a review, add a `work` object with `title`, optional `creator` and `label`, and `links` mapping display labels to HTTP or HTTPS URLs. The card links to the work. The article’s own `title` remains the review headline.

## Books and fiction

**Publish a novel.** Follow [Mail](../source/_posts/2025-10/mail.md). Give the article `categories: [Fiction]` and a `novel` object. Use `status: serial` with an optional `next` teaser or `status: complete`. Each `##` heading starts a chapter. Without headings the reader displays one chapter. An optional `scenes` array sets each chapter’s lighting in order. Choose `auto`, `rain`, `dawn`, `dusk`, `night` or `none`. Open the post and try the chapter index.

**Assemble a book.** In [library.json](../source/_collections/library.json), copy the complete `before-dawn` object into `books`. On a blank site, copy it from the linked example and replace the work references before publishing. The `notes` array belongs next to `books`.

1. Set `visibility` to `draft`. Give the book a unique lowercase `id` using letters, digits and internal hyphens. Edit `title`, `author`, `subtitle`, `dedication`, `preface` and `afterword`. Keep unused text fields as empty strings. Choose `type` from `poetry`, `essays`, `novels` and `collections`, and `status` from `ongoing` and `complete`. The [book schema](../src/lib/library-schema.ts) lists cover, font, season and atmosphere options.
2. For each section, set `title` and list `works` in reading order. Each item needs a `slug` and a boolean `hidden`. Include each work at most once per book. Hiding a reference does not unpublish an existing article.
3. For a work without a separate article route, create a Markdown file with `title` in `source/_works/poetry/`, `essays/` or `fiction/`. See [Margin](../source/_works/poetry/margin.md). Use its filename without `.md` as the slug. A visible work in any public book is **public**. Book-only manuscripts do not support passwords.
4. Set `visibility` to `public` and build. Check `/library/collections/before-dawn/` in the sample or substitute your book ID. Follow every entry and verify the order.

**Reading a collection.** [Contents](https://asterquire.pages.dev/library/collections/before-dawn/#volume-intro) and the reader menu group pieces by section. The dedication appears above the contents heading without a title of its own. Fill in `preface` to add a separate [preface](https://asterquire.pages.dev/library/collections/before-dawn/#preface) page. Leave it blank to start with the first piece. Returning readers can resume from the cover. The **Contents** link at the bottom returns to the list, even in continuous mode. The cover’s **Bookmarks** button goes straight to saved passages. The in-reader contents menu keeps the section name in view. On a phone, check the titles below the previous and next links before turning the page.

**Share a piece.** Open it from the contents and copy the URL, for example [Before dawn · Margin](https://asterquire.pages.dev/library/collections/before-dawn/#work-margin). The `#work-margin` link stays with the piece when its position changes. Keep the book ID and work slug unchanged. Older `#chapter-3` links still point to the third visible piece.

**Time shelf.** Set `"includeCollectionWorksInTimeline": true` in [site.json](../src/lib/site.json) to include visible book-only works from public collections. Each appears once, linked to its first public placement. Dated pieces use `writtenAt`. Undated pieces appear last. This setting and the homepage `includeCollectionWorks` switch are independent. Both are on for the example site and off for blank sites. Existing sites keep their settings, with missing switches treated as off.

Fill in the book’s `afterword` to add a [separate afterword page](https://asterquire.pages.dev/library/collections/before-dawn/#afterword). Readers can open it from the contents or the end of the last piece, even in continuous mode. It leaves chapter numbers, bookmarks and reading progress intact. Leave the field blank to omit the page and its links.

For a poem, set `fragment: poem` and optionally `cover: /img/margin.svg` on the work itself. The reader pairs the illustration with the verse when both fit and stacks them on narrow screens. Separate stanzas with blank lines. Use `writtenAt` for a known writing date. When omitted, published poems and essays show their publication date. An undated book-only work keeps just the credit.

Verse is left-aligned by default. Set `poemAlign: center` or `poemAlign: right` in a poem’s Markdown front matter to change the alignment of its lines. Remove the field or use `poemAlign: left` to reset it. The setting follows the poem onto cards, article pages and collections. A standalone preview of a book-only poem uses the font of the first book that includes it without hiding it, or LXGW WenKai TC while unbound. Open the full book to check another edition’s font.

The library also lists novels and standalone poems and essays without a review card. In `notes`, add a record with `slug`, `quotes`, `note`, `date` (ISO date or empty string) and `listing` (`auto`, `show` or `hide`). Use exact quotations from the text. Check `/library/works/` and `/library/timeline/`. Use the year buttons on the timeline to jump to a period. A listing preference only changes discovery. If a book is missing, check that it contains at least one visible, published work.

**Keep your place.** Open the reader, choose a chapter and use the bookmark button at the current paragraph. Open the reader panel to revisit or remove marks, mark chapters read and adjust text size, line spacing, paper or lighting. Reload and try Resume. The browser stores these choices locally. Clearing site data, changing origins or switching browsers can lose access. Keep slugs and book IDs stable. When moving a site under a different base on the same origin, preserve the previous `readerKey` and `themeKey` in [services.json](../src/lib/services.json).

## Profiles and directories

Edit [About](../source/about/index.md). Keep the required keys. Set `name`, `handle`, `headline`, `summary`, `avatar` and the Markdown biography. Give each social network a full HTTPS profile URL or leave its value empty. Without an explicit `identity.author` in `appearance.json`, articles use `name`. Without `identity.penName`, literary pieces use the article author.

Add plain names or objects to `fields` and `skills`. For instance, `{ name: Sketching, symbol: "✎", color: "#8068ac" }` uses a symbol and `{ name: Mapping, icon: Python }` uses a [catalog icon](../src/lib/profile-icons.ts). For custom art put a licensed image in `source/img/` and set `image` to its site path, such as `/img/jetty.svg`. Check contrast in light and dark modes.

Plain strings and explicit `icon` keys on older sites still display retired icons. To reuse a name for a custom field, write it as an object such as `{ name: Sketching }`. A name outside the current presets displays its first letter unless you supply a `symbol` or `image`.

For each directory, edit `source/<page>/index.md` for the title and introduction, then use its YAML file for the entries. Keep indentation consistent. The [content schema](../src/content.config.ts) lists the accepted fields.

| Page | Edit and verify |
| --- | --- |
| [About timeline](../source/about/timeline.yml) | Add a tab to `groups` with a `title` and an `items` list. Each item takes a `date`, a `title`, an optional `category` and your own `tags`, for example `category: Projects` and `tags: [Design, Collaboration]`. Open About and try the tabs and filters. Existing legacy groups still work. |
| [Projects](../source/projects/projects.yml) | Give each item `title`, `kind` and `description`. Add `details`, `note` or `links` with `label` and `url`. Follow a link from `/projects/`. |
| [Goals](../source/goals/goals.yml) | Set `title`, `period` and `status`. Add `progress` with `completed` and positive `total`. Named `tasks` with these counts take precedence and are summed. Check the progress bar and set `achieved` explicitly for a completed goal. |
| [Resources](../source/resources/resources.yml) | Add `title`, `url` and `kind`, optionally `badge`, `description` and `note`. Check the directory links. |
| [Friends](../source/links/friends.yml) | Add `name` and `link` to each entry in `friends`. Optionally add `avatar` and `descr`. Open `/links/`. Click the center star for a suggestion, press Esc to clear it or switch to list mode. |

**Give a project an icon.** In `source/projects/projects.yml`, add one `icon` key alongside `kind` on the item you want to change. Try `icon: Astro` for a [built-in icon](../src/lib/profile-icons.ts) or `icon: "🧭"` for a single symbol. For your own artwork, save the file as `source/img/projects/compass.svg` and use `icon: /img/projects/compass.svg`. Leave out the site's base path. Remote URLs are unsupported. Open `/projects/` to check the result. Omit the key to keep the original title layout. If the image is missing, the build warns and shows the title alone.

**Connect a project to articles.** Add `relatedArticles: [part-one, part-two, field-notes]` next to `kind`. Use the article filenames without `.md` or the date folders. The order in this list is the reading order on the card. A post can belong to several projects. Each public post links directly back to its project cards. A journal entry or event recap works just as well as a technical write-up.

Only public, unlocked posts are shown. Missing slugs stay in the source but are skipped on the site. Hiding the Projects page hides backlinks. When editing outside Studio, update the list after changing a slug. Remove the association before reusing an old slug for unrelated work.

**HTML in Markdown.** You can mix Markdown with headings, lists, tables, `<details>`, `<kbd>`, links and images. A [per-element allowlist](../src/lib/content-html.mjs) controls the HTML and attributes that appear on the site. Inline styles, event handlers and executable scripts are not part of the supported markup. To teach HTML, use a fenced code block. For interactive work, link to a standalone page or use Studio's sandboxed embed block. Review the code of standalone sites separately. These rules apply when rendering content and leave the source untouched. When upgrading, build a copy first and inspect posts, directory pages and locked articles that use custom HTML. Move inline styling into `assets/custom.css` and check supported elements and attributes against the allowlist.

**Adjust the timeline filters.** Add `filters: { category: false, tag: true }` at the top of `timeline.yml`. Check About for a tag row only on tabs with tags. To bring back category filtering on one tab, insert `filters: { category: true }` aligned with that tab's `items`. Both switches default to on and inherit independently from the top level. Hidden controls leave the category and tags visible on each entry.

Projects, goals and resources all use `groups`. Each group needs a stable `id` for its anchor, a `title` and an `items` array.

## Stickies

Edit [stickies.yml](../source/stickies/stickies.yml). Set `intro` and add an entry to `notes` with a unique lowercase `id`, quoted `YYYY-MM-DD` date, `text` and `state`. Only `public` appears on the board. Use `draft` to hold a note and `archived` to remove it from the board. Both still exist in the source file. Optionally add `title`, `label`, `pinned` or `color` (`sky`, `mint`, `rose`, `violet` or `sand`). Confirm pinned items come first at `/stickies/`. Filter by label or search on the board itself. Click the date for a permanent link. Stickies are excluded from site search. For restricted notes see [Reading locks](#reading-locks).

## Standalone pages

The [Observatory](../source/public/observatory/index.html) is an ordinary HTML page at `/observatory/`. Copy its directory under `source/public/` using a unique route. Edit the title, content, navigation and relative assets. In [navigation.json](../src/lib/navigation.json), append a pair such as `["/garden/", "Garden"]` after creating `source/public/garden/index.html`. Check the page directly, from the menu and via its return link. Remove both the folder and its navigation entry to retire it. If a public route moves, add a 301 rule to `source/public/_redirects` on hosts that support it, and check both URLs after deployment. Only publish trusted scripts. Files here are copied directly and share the site origin.

## Layout

Use [site.json](../src/lib/site.json) for `language` (`en` or `zh-TW`), `hero`, `subtitle`, `homeTitle`, `description` and page `titles`. Change `homePageSize` and `archivePageSize` to positive integers. The language setting changes the interface. Keep your own posts and labels in the language you want readers to see.

Use [presentation.json](../src/lib/presentation.json) for `brand`, `footer`, `theme` (`system`, `light` or `dark`), `sky` (`animated`, `still` or `plain`) and `sidebar`. Set `desktopSize`, `mobileSize`, `lineHeight` and `articleWidth` while comparing a long article on narrow and wide screens. An existing reader’s color preference wins. Use a fresh browser profile to check the default.

In [appearance.json](../src/lib/appearance.json) keep `version: 1` and edit the following sections.

- **Menu.** Reorder `pages`, keeping each built-in ID once. Set `nav` to hide or show the menu entry. Set `enabled` to control its route. Keep `articles` enabled. Hiding navigation does not restrict access. For introductory text, edit `text` in [page-intros.json](../src/lib/page-intros.json), leaving `default` intact.
- **Home.** To pin the sample poem, set `home.fragments` to `fixed` and `home.story` to `lamp`. Set `home.board` to `fixed` and `home.note` to `light` for the sample sticky. Alternatives are `latest`, `rotate`, `random` and `link`. Add shortcuts to `home.links` with `label`, `href` and `newTab`.
- **Quotation shelf.** Choose `shelf.mode` from `auto`, `manual` or `mixed`. Add cards with `source` (slug or `work/slug`), `start`, `lines`, `title`, `signature` and `text`. Start counting at 1. Treat manually entered text as public. Use `presentation.json` to adjust `autoplay` and `seconds`.
- **Long articles.** Turn on `features.toc`, `tocNumbers` and `tocProgress` to show a numbered outline and reading progress. Set `articlePermalink` to `true` for a copy-link button. Check a post with several heading levels.
- **Type and images.** Set `fonts` by role, such as `article` or `code`. For exceptions use `overrides` with `by`, `target` and `family`. Use `art.logo`, `art.light` and `art.dark` for a logo and backgrounds. Enable `images.enabled` for optimized copies, then compare the built images at your intended size. Put additional styles in [custom.css](../assets/custom.css).

### Arrange blocks

Use Studio’s visual designer to move blocks and compare phone and desktop layouts. To start by hand, set the optional `designer` property in `appearance.json` to the following object. Back up any existing design first.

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

This puts the rail below the feed on phones. Move `board` above `profile` by moving its object earlier in `sidebar`. Keep all five built-in blocks once, keep `hero` and `feed` in `main` and keep the feed visible. Give any new `text` or `divider` block its own `id`. For phone-only changes use `phone` on the block. To customize other pages, keep every native section listed for that page in [designPages](../src/lib/appearance-schema.ts), including the required visible `content` section where present.

Open `/clock-dots/` to see the wide layout and `/polar-paper/` to see the notebook layout. A slug override wins over the deepest matching category, then the general `article` layout applies. Novels and fragments use their own readers.

## Services

Set `siteUrl` in [services.json](../src/lib/services.json) to your HTTP(S) origin with no subdirectory, and `base` to `/` or a mounted path such as `/notes/`. Use the site path to your own `icon`. Environment values `SITE_URL` and `SITE_BASE` take precedence. Never put credentials in these files.

- **Comments.** Copy the public `repo` (`owner/name`), `repoId` and `categoryId` together from [Giscus](https://giscus.app/) into `giscus`. Check `features.comments` and scroll to an article’s comment area. Keep `mapping` stable to preserve thread associations. Clear all three identifiers to disable.
- **Contribution graph.** Provide a GitHub profile URL in About or an account name under `identity.github`. Set `contributions` to an HTTPS URL template for compatible animated SVGs with `{theme}` standing for `light` or `dark`. Enable `features.contributions`. Check both themes and the fallback link on About. An empty template disables the graph.
- **Visitor counts and fonts.** Review third-party requests before enabling `statistics` in `presentation.json` or `googleFonts` in `appearance.json`. Both are off by default. Use only fonts you have permission to publish.

### Visitors and views

Set `statistics` to `true` and keep the profile block visible on the homepage. The article and word totals come from the build. [Busuanzi](https://busuanzi.ibruce.info/) counts visits across pages, including articles. Its script runs only on the configured production origin. Check the protocol and hostname in `siteUrl` or `SITE_URL` if the two live totals are missing. Studio previews and other domains skip the counter.

The page can finish loading while the counter downloads. After four seconds the card indicates a slow response. After twenty seconds it shows “Unavailable” and still accepts a late result. Use **Retry** if the script download failed. Once counting has started, the theme avoids a second request that could count the visit twice.

## Search and publishing

1. Run `npm test` to verify installed theme files, then `npm run check`, `npm run build` and `npm run preview`. The production build creates the Pagefind index. Use the preview URL to check search.
2. On the home page press `/` outside a text field, enter a word from a public article and switch category tabs. Use the site search button for broader results. If search is missing, check `features.search`, rebuild and verify `pagefind/pagefind.js` under the configured base.
3. Visit `/archives/`, `/rss.xml`, `/atom.xml`, `/sitemap.xml` and `/robots.txt`. Set `feedTitle`, `feedAuthor`, `feedDescription` and `feedLanguage` in `site.json` as needed. Check the dates and URLs of listed articles. Hiding the RSS button does not remove a feed.
4. Follow the [Pages instructions](pages.md). Deploy only the reviewed `dist/` directory for a local upload. For Git deployment use the site root and `npm run build`. Leave `SITE_INDEXABLE` unset on previews and set it to `1` only when the production site is ready. Check the deployed revision, a deep link, a missing URL and search on the public host.

## Updates

Theme 0.2.5-beta uses format 1. Theme and Studio versions are independent. You can also edit your site with a Markdown editor.

In **Studio 0.3.2-beta**, save your work, stop previews and back up your site. On the start screen, check your existing site, then choose **Create a site or update a theme → Update or restore**. Select a separate local copy of the verified Theme release. Choose **Review changes**, check conflicts and settings, then **Back up and apply locally**. Reopen and preview the site before committing or pushing. To undo the upgrade, choose **Restore last backup** before editing any core files.

Save your work, stop previews, close Studio and back up the entire site, including ignored originals. In the **separate theme checkout**, switch to `v0.2.5-beta` and verify the full commit SHA. Use this checkout for both planning and applying, especially when upgrading a 0.1 site. From the **site** directory containing `theme.lock.json`, run the following commands.

```sh
node scripts/theme.mjs verify
node ../astro-theme-asterquire/scripts/theme.mjs plan ../astro-theme-asterquire --site .
```

Compare `from`, `to`, `commit`, file changes and `settings`. A null commit cannot establish the revision. Compare changed defaults with your own settings. Keep customizations separate and resolve any `conflicts` before applying. For a clean, reviewed plan run the following commands.

```sh
node ../astro-theme-asterquire/scripts/theme.mjs apply ../astro-theme-asterquire --site .
npm ci --include=optional
npm test
npm run check
npm run build
npm run preview
```

The site's `npm test` checks the updated core against `theme.lock.json`. Keep that file with the matching `package.json` and `package-lock.json`. A missing or damaged lock needs its matching backup. Avoid replacing it with another site's lock.

Review the Git diff, old URLs and customizations before pushing. The updater preserves author content and local settings. The latest update stores a local restore point in `.asterquire-backups/previous.json`. If necessary stop the server, run `node scripts/theme.mjs rollback`, reinstall with `npm ci` and repeat the checks. If a file changed after the update, save it separately and resolve the conflict first. A local rollback does not change an existing deployment.
