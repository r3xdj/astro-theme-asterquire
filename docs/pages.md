# Publish your first site

[繁體中文](pages.zh-TW.md) · [Quick start](../README.md#quick-start) · [Configuration](../CONFIGURATION.md#english-guide)

After the quick start, you have two folders. Work in **`my-site/`**, the one containing `theme.lock.json`. Keep `astro-theme-asterquire/` for theme updates. Stop the preview with Ctrl+C.

| If you want… | Start here | Example address |
| --- | --- | --- |
| A private source repository and a public website | [Cloudflare Pages](#cloudflare-pages) | `https://my-site.pages.dev/` |
| A site hosted on GitHub | [GitHub Pages](#github-pages) | `https://octo-example.github.io/my-site/` |
| To keep the source on your computer | [Direct Upload](#direct-upload) | `https://my-site.pages.dev/` |

Choose one. [Prepare the site](#prepare-the-site) first, then [put it on GitHub](#put-the-site-on-github) for either automatic deployment. Replace the example names with your own. With GitHub Free, GitHub Pages requires a public repository. Treat the published site as public even if your repository is private.

## Prepare the site

1. Set your name and avatar in `source/about/index.md`, the site name in `src/lib/presentation.json` and the description in `src/lib/site.json`. Replace any sample posts, images, links and standalone pages you do not want online. To start empty, use `--blank` when creating a new site.
2. In `src/lib/services.json`, set `siteUrl` to the origin and `base` to the path from the table below. Keep the other entries. Build-time environment variables override these two fields. When the host assigns a different address, update both the settings and the host configuration.
3. Run the following in the site folder with Node.js 24.24.0. In Windows PowerShell, use `npm.cmd` wherever you see `npm`.

```sh
npm ci
npm test
npm run check
npm run build
npm run preview
```

| Website | `siteUrl` / `SITE_URL` | `base` / `SITE_BASE` |
| --- | --- | --- |
| Cloudflare Pages | `https://my-site.pages.dev` | `/` |
| GitHub project named `my-site` | `https://octo-example.github.io` | `/my-site/` |
| GitHub repository named `octo-example.github.io` | `https://octo-example.github.io` | `/` |
| Custom domain at the root | `https://blog.example.org` | `/` |

Open the printed preview URL, including the base path. Check a post, its images and search. Stop with Ctrl+C. Review `dist/` before publishing. Anything in `source/public/` is public. Search indexing settings and browser passwords cannot make private data safe to publish.

## Put the site on GitHub

Skip this section for Direct Upload. If Studio already pushed your site, use that repository and go straight to your host.

1. Sign in to GitHub and [create an empty repository](https://github.com/new), for example `my-site`. Leave the README, license and gitignore options unchecked. Choose the visibility before committing anything.
2. In your local **site folder**, initialize Git once. Keep the starter’s `.gitignore`.

```sh
git init -b main
git add .
git status --short
```

3. Read the list before continuing. Keep both lockfiles, `.node-version`, `.npmrc` and `scripts/domutils-compat/`. Exclude credentials, drafts, protected originals, password files, `node_modules/` and `dist/`. Git builds cannot use ignored files. If you need locally protected originals during the build, use Direct Upload.
4. If this is your first commit, set your [Git name](https://docs.github.com/en/get-started/git-basics/setting-your-username-in-git) and [commit email](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address) first. Copy your repository’s HTTPS address from GitHub and substitute it below. Sign in if Git prompts you.

```sh
git commit -m "Create my site"
git remote add origin https://github.com/octo-example/my-site.git
git push -u origin main
```

## Cloudflare Pages

1. In [Workers & Pages](https://dash.cloudflare.com/), choose **Create application**, then **Get started** or **Continue to Pages** and **Import an existing Git repository**. Connect GitHub and grant access to the site repository. Select it and start setup.
2. Give the project a name. Choose **None** for the framework preset and fill in these fields. Leave the root directory blank when `package.json` lives at the repository root.

| Field | Value |
| --- | --- |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Environment variable `NODE_VERSION` | `24.24.0` |
| `SITE_URL` | `https://my-site.pages.dev` using your actual project name |
| `SITE_BASE` | `/` |
| `SITE_INDEXABLE` | `0` until launch |

3. Choose **Save and Deploy**. In **Deployments**, open the production URL. If Cloudflare assigned a suffix, correct `SITE_URL` under **Settings → Variables and Secrets** and rebuild. Check the links in `/rss.xml` and `/sitemap.xml`.
4. Future pushes to `main` deploy automatically. For redirects and recovery, see [Cloudflare details](deploy.md#english) and the [Git integration guide](https://developers.cloudflare.com/pages/get-started/git-integration/).

## GitHub Pages

1. In the **site repository**, go to **Settings → Pages → Build and deployment**. Set **Source** to **GitHub Actions**.
2. Open the [ready-to-copy workflow](examples/github-pages.yml) and copy its raw contents. In your site repository, choose **Add file → Create new file**. Name it `.github/workflows/pages.yml`, paste the YAML, and commit to `main`. If you use a different production branch, change both mentions of `main` in the workflow.
3. Open **Actions → Publish Asterquire to GitHub Pages**. Once both jobs pass, open the URL under **deploy**. The workflow reads the domain and path from Pages, verifies the theme lock, builds with Node 24 and uploads only `dist/`. No personal access token is required.
4. If you created the workflow on GitHub, run `git pull --ff-only` locally before your next edit. Pushes to `main` rebuild the site. After a domain change, rerun the workflow from **Actions**.

For a project site, keep the leading and trailing slash in `/my-site/`. A repository name containing a dot does not fit the theme’s base path rules. Use a simple name like `my-site` or publish at the root. GitHub Pages ignores Cloudflare’s `_redirects`. See [GitHub’s publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Direct Upload

Build locally with your Cloudflare address and `base` set to `/`. In **Workers & Pages**, create a Pages project using **Drag and drop your files**. Enter the project name, upload only the built `dist/` folder and deploy. If the site exceeds the dashboard upload limits, use [Wrangler](https://developers.cloudflare.com/pages/get-started/direct-upload/). Repeat the build and upload after edits. Switching between Direct Upload and Git integration requires a new project.

## Publish the next change

With either Git integration, save your edits and run `npm run build` again. Studio can commit and push the files you select. From a terminal, here is the same process for a change to your About page.

```sh
git add source/about/index.md
git diff --cached
git commit -m "Update my About page"
git push
```

## Check the live site

- Open the homepage, a deep link, search, `rss.xml`, `sitemap.xml` and a missing page under the deployed base path. If styles disappear, check the base and rebuild. Use relative links in standalone HTML and custom CSS.
- If the build cannot find `theme.lock.json`, check that you uploaded the generated site. If GitHub reports a Pages permission error, recheck the publishing source, branch, Actions permissions and environment rules.
- When ready for indexing, change `SITE_INDEXABLE` to `1` in Cloudflare production settings or the GitHub workflow, then redeploy. For a local upload, run `SITE_INDEXABLE=1 npm run build` in Bash or `$env:SITE_INDEXABLE='1'` followed by `npm.cmd run build` in PowerShell. Keep previews at `0`.
- To undo a bad deployment, revert the offending commit and push the fix. Keep a backup of your original writing and ignored files.
