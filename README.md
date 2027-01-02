# Asterquire Theme

**English** · [繁體中文](README.zh-TW.md) · [Feature guide](docs/README.md) · [Examples](source/_posts/2025-10/) · [Configuration](CONFIGURATION.md#english-guide) · [Deployment](docs/pages.md) · [Asterquire Studio](https://github.com/r3xdj/asterquire-studio) · [Live demo](https://asterquire.pages.dev/) · [Table example](https://asterquire.pages.dev/night-shift/)

An Astro theme for technical notes, poems and fiction. Connect posts on a star map or collect them into books. Write in Markdown with any editor. For live previews, image management and visual layout editing, we recommend the optional desktop editor [Asterquire Studio](https://github.com/r3xdj/asterquire-studio).

![Dark home page with an article list, search and a notes sidebar](docs/guide/observatory-en.png)

*“Observatory” is a fictional setting on a standalone HTML page. To rename or remove it, update [`source/public/observatory/`](source/public/observatory/) and its link in [`src/lib/navigation.json`](src/lib/navigation.json).*

## Quick start

Install [Node.js 24](https://nodejs.org/) and [Git](https://git-scm.com/). In Windows PowerShell, use `npm.cmd` for `npm`.

```sh
git clone https://github.com/r3xdj/astro-theme-asterquire.git
cd astro-theme-asterquire
git switch --detach v0.2.3-beta
git rev-parse HEAD
node scripts/create.mjs ../my-site --lang en
cd ../my-site
npm ci
npm run dev
```

Open the address printed by Astro, usually [localhost:4321](http://localhost:4321/). Press `/` to search. Stop with Ctrl+C.

- **Empty site** — Add `--blank` to the creation command. Pick a new directory with an existing parent. The installer refuses to overwrite a site.
- **Language** — The command above sets the interface to English. Omit `--lang en` for Traditional Chinese. To switch later, edit [`src/lib/site.json`](src/lib/site.json) and restart the preview. The sample writing stays in Traditional Chinese.
- **Reproducible version** — Save the full SHA printed by Git. For a specific version, use `git switch --detach <full-commit-id>` before creating the site.

## Write your first post

```sh
node scripts/post.mjs draft "A night on the roof" rooftop
npm run dev -- --draft
```

Edit `source/_drafts/rooftop.md`. Keep the generated header and write below it. Put a photo in the adjacent `rooftop/` folder and reference it as `![Moonrise](moon.jpg)`.

Stop the preview, then run `node scripts/post.mjs publish rooftop`. This moves the post and photos into the current month’s folder. The URL stays `/rooftop/` even if you change the title. Publishing locally does not deploy the site.

## Publish your site

In `my-site/`, run `npm run build` and inspect the result with `npm run preview`. Pick one host.

| How you want to publish | Walkthrough |
| --- | --- |
| Push to a private repository | [Cloudflare Pages](docs/pages.md#cloudflare-pages) · Set the build command to `npm run build` and output directory to `dist` |
| Host everything on GitHub | [GitHub Pages](docs/pages.md#github-pages) · Select GitHub Actions and copy the [workflow](docs/examples/github-pages.yml). It detects the project path. |
| Keep the source on your computer | [Cloudflare Direct Upload](docs/pages.md#direct-upload) · Upload only the reviewed `dist/` folder |

New to Git? Start with [creating a site repository](docs/pages.md#put-the-site-on-github). Replace the samples, check your domain and review public files before publishing.

## Customize

| To change | Edit |
| --- | --- |
| Author, avatar, skills and interests | [`source/about/index.md`](source/about/index.md) |
| Site name, footer, sky and reading layout | [`presentation.json`](src/lib/presentation.json) |
| Pen name, navigation, fonts and features | [`appearance.json`](src/lib/appearance.json) |
| Language, page titles, tags and feeds | [`site.json`](src/lib/site.json) |
| Domain, base path, comments and icons | [`services.json`](src/lib/services.json) |
| Local styles | [`assets/custom.css`](assets/custom.css) |

See the [writing guide](CONFIGURATION.md#english-guide) for series, backlinks, KaTeX, Prism and book-only works. The pen name defaults to the author. A post can appear in several books, each with its own reading progress and bookmarks stored in the reader’s browser.

![Light library with a collection of short works and a novel](docs/guide/library-en.png)

## Common commands

Run these from **your site**.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Preview published posts |
| `npm run dev -- --draft` | Include local drafts |
| `npm test` | Check installed theme files |
| `npm run check` | Validate settings and TypeScript |
| `npm run build` | Generate the site, Pagefind index, feeds and sitemap |
| `npm run preview` | Inspect the production build locally |

[Deploy only the contents of `dist/`](docs/pages.md). Back up your source separately, including files ignored by Git.

## Maintenance

<details>
<summary>Compatibility, updates and rollback</summary>

| Component | v0.2.3-beta |
| --- | --- |
| Platforms | Windows x64 and Linux x86_64. CI uses Node 24.24.0. |
| Framework | Astro 7 with `package-lock.json` and `.npmrc` |
| Formats | Theme, site, library and design format 1 |
| Editor | Asterquire Studio 0.3.0-beta or any UTF-8 editor |

The installer copies the [theme core](theme.files.json) into your site and records the source, commit and SHA-256 digests of files with LF line endings in `theme.lock.json`. Keep this file. A modified checkout or an archive without Git history can produce a null commit. Use a clean checkout pinned to a trusted revision.

**Studio and Theme have independent versions.** Studio 0.3.0-beta is recommended for the new profile picker. Theme 0.2.3-beta keeps format 1. Upgrade a 0.1 or 0.2 site from a separate checkout of the new Theme.

Back up the entire site, including ignored files. Check out the new theme at a verified commit in a separate directory, here `../theme-next`. In your site, run the following.

```sh
node scripts/theme.mjs verify
node ../theme-next/scripts/theme.mjs plan ../theme-next --site .
```

Review the version, commit, file changes, changed defaults and conflicts. Local core edits block installation. Preserve your changes before resolving conflicts. Keep styles in `assets/custom.css`. The updater leaves your writing, author settings and custom pages in place. Merge any new settings manually.

```sh
node ../theme-next/scripts/theme.mjs apply ../theme-next --site .
node scripts/theme.mjs verify
npm ci --include=optional
npm run check
npm run build
```

The installer accepts format 1 sites on 0.1.x and 0.2.x. To restore the most recent snapshot in `.asterquire-backups/previous.json`, run `node scripts/theme.mjs rollback`, reinstall dependencies and repeat the checks. Later core edits block rollback until you preserve and resolve them. These commands never commit or push.

Your site can reinstall independently. You may remove the theme checkout after creation. Archive manuscripts, images, settings and recovery files before removing the site itself.

</details>

<details>
<summary>Privacy and troubleshooting</summary>

- Drafts and protected originals are ignored by default. Keep the source and build environment private. Reading locks publish metadata and ciphertext that anyone can download for offline password guessing. Keep confidential material off the site.
- Comments, analytics, contribution graphs and external fonts are off by default. Remote images, embeds and HTML bundles may contact other services. Build only trusted projects.
- Empty collections may produce warnings. If a post is missing, check `draft`, `published` and filename case. Restart after changing routes or language. If search misses the body text, rebuild and deploy the entire `dist/pagefind/` directory.
- If installation fails, check the Node version, lockfile, `.npmrc` and `scripts/domutils-compat/`. Keep this local adapter for HTML and SVG parsing. Reinstall when changing operating systems.

</details>

<details>
<summary>Contributing and running the full suite</summary>

Run these commands in the **Theme repository**. The suite generates and cleans up temporary inputs outside the worktree.

```sh
git config core.hooksPath .githooks
npm ci
npm run check
npm test
npm run build
node scripts/verify-demo.mjs
node scripts/public-check.mjs --history --clean
```

Please include reproduction steps and runnable generators. Keep private files, generated data, test captures and build output out of commits. Check both platforms before a release. The manual tag workflow checks the source version without publishing or overwriting a release.

</details>

## Credits

Designed and built by r3xdj with OpenAI Codex. [MIT license](LICENSE) · [Third-party credits](CREDITS.md). Your original writing and media remain yours.
